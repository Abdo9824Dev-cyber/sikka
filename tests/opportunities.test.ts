import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CITIES, OPPORTUNITIES } from "../src/lib/data/opportunities";
import { SKILL_BY_ID } from "../src/lib/data/skills";
import { TRACK_BY_ID } from "../src/lib/data/tracks";
import {
  CV_MAX_BYTES,
  analyzeAdRequirements,
  cvTooLargeMessage,
  extractAdRequirementsLocally,
  matchOne,
  mergeSkills,
  rankOpportunities,
} from "../src/lib/opportunities";
import type { Level, SkillEntry } from "../src/lib/types";

const skill = (id: string, level: Level): SkillEntry => ({ id, name: id, category: "x", level, sources: ["manual"] });
const NOW = new Date("2026-12-01T09:00:00");

describe("بيانات الفرص", () => {
  it("تغطي المدن الأربع بفرص متنوعة", () => {
    for (const c of CITIES) assert.ok(OPPORTUNITIES.filter((o) => o.city === c).length >= 4, c);
    assert.deepEqual(new Set(OPPORTUNITIES.map((o) => o.city)), new Set(CITIES));
    for (const t of ["internship", "job", "graduate-program"]) assert.ok(OPPORTUNITIES.some((o) => o.type === t), t);
    assert.equal(new Set(OPPORTUNITIES.map((o) => o.trackId)).size, Object.keys(TRACK_BY_ID).length);
  });

  it("معرّفات فريدة ومهارات ومسارات موجودة في القاموس", () => {
    assert.equal(new Set(OPPORTUNITIES.map((o) => o.id)).size, OPPORTUNITIES.length);
    for (const o of OPPORTUNITIES) {
      assert.ok(TRACK_BY_ID[o.trackId], `${o.id}: ${o.trackId}`);
      assert.ok(o.requirements.length > 0, o.id);
      for (const r of [...o.requirements, ...o.niceToHave]) assert.ok(SKILL_BY_ID[r.skillId], `${o.id}: ${r.skillId}`);
      assert.match(o.deadline, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(o.forStatus.length > 0);
    }
  });
});

describe("التطابق", () => {
  const o = OPPORTUNITIES.find((x) => x.id === "ruh-02")!;

  it("100% لمن يملك كل المتطلبات، و0 لملف فارغ", () => {
    const full = [...o.requirements, ...o.niceToHave].map((r) => skill(r.skillId, r.level));
    const m = matchOne(o, { skills: full }, NOW);
    assert.equal(m.match, 100);
    assert.equal(m.missing.length, 0);
    assert.equal(matchOne(o, { skills: [] }, NOW).match, 0);
  });

  it("المطلوبة 80% والمفضّلة 20%", () => {
    const requiredOnly = o.requirements.map((r) => skill(r.skillId, r.level));
    assert.equal(matchOne(o, { skills: requiredOnly }, NOW).match, 80);
  });

  it("يذكر الناقص، والمطلوب قبل المفضّل", () => {
    const m = matchOne(o, { skills: [skill("nodejs", 2), skill("git", 2)] }, NOW);
    assert.ok(m.match > 0 && m.match < 100);
    assert.equal(m.missingSkills[0].priority, "required");
    assert.ok(m.missing.some((x) => x.startsWith("REST")));
    assert.ok(m.why.length > 10);
  });

  it("المستوى الأقل من المطلوب يُحسب جزئيًا وليس صفرًا", () => {
    const low = matchOne(o, { skills: [skill("nodejs", 1)] }, NOW).match;
    const high = matchOne(o, { skills: [skill("nodejs", 2)] }, NOW).match;
    assert.ok(low > 0 && low < high);
  });

  it("يرتّب حسب التطابق ويؤخر المنتهية، ويعرف الأهلية ونوع البحث", () => {
    const ranked = rankOpportunities({ skills: [skill("html-css", 3), skill("javascript", 3), skill("react", 2)], status: "student", seeking: "internship", trackId: "frontend" }, OPPORTUNITIES, NOW);
    assert.equal(ranked[0].opportunity.trackId, "frontend");
    for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].match >= ranked[i].match);
    const intern = ranked.find((m) => m.opportunity.type === "internship")!;
    assert.ok(intern.fitsSeeking);
    const gradOnly = ranked.find((m) => m.opportunity.forStatus.length === 1 && m.opportunity.forStatus[0] === "graduate")!;
    assert.equal(gradOnly.eligible, false);

    const later = rankOpportunities({ skills: [] }, OPPORTUNITIES, new Date("2027-02-01T09:00:00"));
    const firstClosed = later.findIndex((m) => m.closed);
    assert.ok(firstClosed > 0);
    assert.ok(later.slice(firstClosed).every((m) => m.closed));
  });
});

describe("تحليل إعلان خارجي (محليًا)", () => {
  it("يستخرج المطلوب والمفضّل من نص عربي وإنجليزي", () => {
    const ad = `Junior Backend Developer
المتطلبات:
- Python و SQL
- Git
يفضّل:
- Docker`;
    const r = extractAdRequirementsLocally(ad);
    assert.equal(r.title, "Junior Backend Developer");
    assert.deepEqual(r.required.map((x) => x.skillId).sort(), ["git", "python", "sql"]);
    assert.deepEqual(r.nice.map((x) => x.skillId), ["docker"]);
    assert.ok(r.required.every((x) => x.level === 1), "إعلان junior = مستوى مبتدئ");
  });

  it("يحسب التطابق والناقص للإعلان", () => {
    const ad = extractAdRequirementsLocally("Data Engineer\nRequirements: Python, SQL, Airflow\nNice to have: Kafka");
    const res = analyzeAdRequirements({ skills: [skill("python", 3), skill("sql", 3)] }, ad, "local");
    assert.ok(res.match > 0 && res.match < 100);
    assert.ok(res.gaps.some((g) => g.includes("Airflow")));
    assert.ok(res.summary.includes(`${res.match}%`));
  });

  it("إعلان بلا مهارات معروفة لا يُعطي تطابقًا", () => {
    const res = analyzeAdRequirements({ skills: [] }, extractAdRequirementsLocally("نبحث عن موظف استقبال بخبرة في خدمة الضيوف"), "local");
    assert.equal(res.match, 0);
    assert.equal(res.requirements.length, 0);
  });
});

describe("السيرة الذاتية", () => {
  it("حد الحجم أقل من حد Vercel (4.5 ميجابايت) مع هامش", () => {
    assert.ok(CV_MAX_BYTES < 4.5 * 1000 * 1000 - 200 * 1024);
    assert.match(cvTooLargeMessage(6 * 1024 * 1024), /6\.0 ميجابايت.*4 ميجابايت/);
  });

  it("دمج مهارات السيرة يبقي الأعلى ويعيد الجديد فقط", () => {
    const { skills, added } = mergeSkills([skill("python", 3), skill("sql", 1)], [skill("python", 1), skill("sql", 2), skill("docker", 1)]);
    assert.equal(skills.find((s) => s.id === "python")?.level, 3);
    assert.equal(skills.find((s) => s.id === "sql")?.level, 2);
    assert.deepEqual(added.map((s) => s.id).sort(), ["docker", "sql"]);
  });
});
