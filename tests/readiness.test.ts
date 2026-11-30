import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyGrants, bandOf, computeReadiness, grantImpact, rankTracks } from "../src/lib/readiness";
import { addGapToPlan, buildLocally, estimateWeeks, refreshImpacts, verifyLocally } from "../src/lib/plan";
import { detectSkills } from "../src/lib/data/skills";
import { TRACKS } from "../src/lib/data/tracks";
import type { Level, SkillEntry } from "../src/lib/types";

const skill = (id: string, level: Level): SkillEntry => ({ id, name: id, category: "x", level, sources: ["manual"] });
const empty = { skills: [], projects: [], certificates: [], experiences: [] };

describe("مؤشر الجاهزية", () => {
  it("يعطي صفرًا لملف فارغ", () => {
    const r = computeReadiness(empty, "data-engineer");
    assert.equal(r.score, 0);
    assert.equal(r.band, "start");
    assert.equal(r.gaps.length, 10);
  });

  it("يعطي 100 لملف يحقق كل المتطلبات", () => {
    for (const t of TRACKS) {
      const p = {
        skills: [...t.core, ...t.preferred].map((r) => skill(r.id, 3)),
        projects: t.projectIdeas.map((x, i) => ({ id: `p${i}`, title: x.title, skills: x.skills, source: "manual" as const })),
        certificates: [
          { id: "c1", title: "a", skills: [t.core[0].id], source: "manual" as const },
          { id: "c2", title: "b", skills: [t.core[0].id], source: "manual" as const },
        ],
        experiences: [{ title: "intern", months: 12 }],
      };
      const r = computeReadiness(p, t.id);
      assert.equal(r.score, 100, t.id);
      assert.equal(r.gaps.length, 0);
      assert.equal(r.band, "ready");
    }
  });

  it("يطبّق الأوزان 50/20/20/10", () => {
    const t = TRACKS[0];
    const coreOnly = { ...empty, skills: t.core.map((r) => skill(r.id, 3)) };
    assert.equal(computeReadiness(coreOnly, t.id).score, 50);
  });

  it("يرتّب الفجوات الأساسية الأكبر أثرًا أولًا", () => {
    const r = computeReadiness({ ...empty, skills: [skill("python", 3), skill("sql", 1)] }, "data-engineer");
    assert.equal(r.gaps[0].priority, "core");
    for (let i = 1; i < r.gaps.length; i++) assert.ok(r.gaps[i - 1].impact >= r.gaps[i].impact);
    assert.ok(!r.gaps.some((g) => g.skillId === "python"));
  });

  it("حدود النطاقات", () => {
    assert.equal(bandOf(39), "start");
    assert.equal(bandOf(40), "onway");
    assert.equal(bandOf(70), "almost");
    assert.equal(bandOf(85), "ready");
  });

  it("يرتّب المسارات حسب التطابق", () => {
    const ranked = rankTracks({ ...empty, skills: [skill("html-css", 3), skill("javascript", 3), skill("react", 2)] });
    assert.equal(ranked[0].trackId, "frontend");
    assert.equal(ranked.length, TRACKS.length);
  });

  it("الإنجاز يرفع المؤشر ولا يخفضه", () => {
    const p = { ...empty, skills: [skill("sql", 1)] };
    const grants = { skills: [{ id: "sql", level: 3 as Level }], project: { title: "db", skills: ["sql"] } };
    const impact = grantImpact(p, "data-engineer", grants);
    assert.ok(impact > 0);
    const after = applyGrants(p, grants);
    assert.equal(after.skills.find((s) => s.id === "sql")?.level, 3);
    assert.equal(after.projects.length, 1);
    assert.equal(grantImpact(after, "data-engineer", { skills: [{ id: "sql", level: 1 }] }), 0);
  });
});

describe("خطة التعلّم", () => {
  it("تبني محطات بمهام لها أثر", () => {
    const plan = buildLocally({ ...empty, skills: [skill("python", 2)] }, "data-engineer", 6);
    assert.ok(plan.stations.length >= 2);
    assert.equal(plan.stations[0].title, "الأساسيات");
    const tasks = plan.stations.flatMap((s) => s.tasks);
    assert.ok(tasks.every((t) => t.impact >= 0));
    assert.ok(tasks.some((t) => t.impact > 0));
    assert.ok(estimateWeeks(plan) > 0);
  });

  it("إنهاء كل المهام يرفع المؤشر بمجموع آثارها تقريبًا", () => {
    const profile = { ...empty, skills: [skill("python", 2)] };
    const plan = buildLocally(profile, "data-engineer", 6);
    const tasks = plan.stations.flatMap((s) => s.tasks);
    const finalProfile = tasks.reduce((p, t) => applyGrants(p, t.grants), profile);
    const gain = computeReadiness(finalProfile, "data-engineer").score - computeReadiness(profile, "data-engineer").score;
    const sum = tasks.reduce((a, t) => a + t.impact, 0);
    assert.ok(Math.abs(gain - sum) <= tasks.length, `gain ${gain} vs sum ${sum}`);
  });

  it("تضيف فجوة غير موجودة في الخطة مرة واحدة", () => {
    const profile = { ...empty, skills: [skill("python", 3), skill("sql", 3)] };
    const plan = buildLocally(profile, "data-engineer", 6);
    const once = addGapToPlan(profile, plan, "kafka");
    const twice = addGapToPlan(profile, once, "kafka");
    const count = (p: typeof plan) => p.stations.flatMap((s) => s.tasks).filter((t) => t.skillIds.includes("kafka")).length;
    assert.equal(count(once), count(plan) + 1);
    assert.equal(count(twice), count(once));
    assert.deepEqual(refreshImpacts(profile, twice).stations.length, twice.stations.length);
  });

  it("التحقق المحلي يطلب رابطًا للمشاريع", () => {
    const plan = buildLocally(empty, "data-engineer", 6);
    const project = plan.stations.flatMap((s) => s.tasks).find((t) => t.type === "project")!;
    assert.equal(verifyLocally(project, "خلصته").verified, false);
    assert.equal(verifyLocally(project, "https://github.com/me/shop-db").verified, true);
  });
});

describe("اكتشاف المهارات", () => {
  it("يلتقط المهارات من نص عربي وإنجليزي دون مطابقة جزئية", () => {
    const found = detectSkills("خبرة في Python و SQL، مشروع بـ React و Node.js، وأعرف الإحصاء. I enjoy javascript");
    for (const id of ["python", "sql", "react", "nodejs", "statistics", "javascript"]) assert.ok(found.includes(id), id);
    assert.ok(!found.includes("java"), "java يجب ألا تُلتقط من javascript");
    assert.ok(!detectSkills("I need some rest today").includes("rest-api"));
  });
});
