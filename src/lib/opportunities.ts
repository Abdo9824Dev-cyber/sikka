// منطق وكيل الفرص الثابت: نسبة التطابق، والناقص، وسبب الاقتراح، واستخراج المتطلبات محليًا.
// مثل مؤشر الجاهزية: نسبة التطابق معادلة ثابتة وليست من النموذج اللغوي، حتى تكون عادلة وقابلة للاختبار.
// Claude (في src/agents/opportunities/agent.ts) يكتب «لماذا» ويستخرج متطلبات الإعلان فقط.
// هذا الملف بلا server-only لأنه يُستخدم في الخادم والاختبارات والمتصفح.

import type { ExternalAdAnalysis, OpportunityMatch } from "../agents/opportunities-agent";
import { OPPORTUNITIES, TYPE_LABEL, type OpportunityListing, type SkillRequirement } from "./data/opportunities";
import { LEVEL_LABEL, detectSkills, skillName } from "./data/skills";
import { TRACK_BY_ID } from "./data/tracks";
import { LEVEL_POINTS } from "./readiness";
import type { Engine, Level, Profile, SkillEntry } from "./types";

/**
 * حد حجم السيرة الذاتية في وكيل الفرص.
 * Vercel يرفض أي طلب أكبر من 4.5 ميجابايت قبل أن يصل للكود،
 * فنضع 4 ميجابايت ليبقى هامش لبقية حقول الطلب.
 */
export const CV_MAX_BYTES = 4 * 1024 * 1024;
export const CV_MAX_LABEL = "4 ميجابايت";

/** أقصى طول لنص الإعلان الخارجي */
export const AD_MAX_CHARS = 8000;
export const AD_MIN_CHARS = 40;

/** وزن المهارات المطلوبة مقابل المفضّلة في نسبة التطابق */
export const MATCH_WEIGHTS = { required: 0.8, niceToHave: 0.2 } as const;

export function formatMegabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

/** رسالة خطأ الحجم بالعربية (مشتركة بين المتصفح والخادم) */
export function cvTooLargeMessage(bytes: number): string {
  return `حجم الملف ${formatMegabytes(bytes)} ميجابايت، والحد المسموح ${CV_MAX_LABEL}. صغّر الملف (مثلًا: احفظه PDF بدون صور أو بجودة أقل) ثم ارفعه مرة أخرى.`;
}

export type MatchProfile = Pick<Profile, "skills"> & Partial<Pick<Profile, "status" | "seeking" | "trackId">>;

export interface RequirementStatus {
  skillId: string;
  name: string;
  /** المستوى المطلوب */
  required: Level;
  /** مستوى الطالب الحالي (0 = لا يملكها) */
  current: 0 | Level;
  priority: "required" | "nice";
  met: boolean;
}

/** تطابق فرصة مع التفاصيل التي تحتاجها الواجهة (يوسّع العقد OpportunityMatch) */
export interface OpportunityMatchDetail extends OpportunityMatch {
  opportunity: OpportunityListing;
  have: RequirementStatus[];
  missingSkills: RequirementStatus[];
  /** النوع يطابق ما يبحث عنه (تدريب أو وظيفة) */
  fitsSeeking: boolean;
  /** يحق للطالب التقديم حسب حالته (طالب أو خريج) */
  eligible: boolean;
  /** انتهى موعد التقديم */
  closed: boolean;
  daysLeft: number;
  engine: Engine;
}

export interface ExternalAdDetail extends ExternalAdAnalysis {
  title: string;
  org?: string;
  requirements: RequirementStatus[];
  have: RequirementStatus[];
  missingSkills: RequirementStatus[];
  engine: Engine;
}

// ───────────── التطابق ─────────────

function levelOf(skills: SkillEntry[], id: string): 0 | Level {
  return skills.find((s) => s.id === id)?.level ?? 0;
}

export function requirementStatuses(skills: SkillEntry[], required: SkillRequirement[], nice: SkillRequirement[] = []): RequirementStatus[] {
  const row = (r: SkillRequirement, priority: RequirementStatus["priority"]): RequirementStatus => {
    const current = levelOf(skills, r.skillId);
    return { skillId: r.skillId, name: skillName(r.skillId), required: r.level, current, priority, met: current >= r.level };
  };
  return [...required.map((r) => row(r, "required")), ...nice.map((r) => row(r, "nice"))];
}

function coverage(rows: RequirementStatus[]): number {
  if (rows.length === 0) return 1;
  const sum = rows.reduce((acc, r) => acc + Math.min((r.current ? LEVEL_POINTS[r.current] : 0) / LEVEL_POINTS[r.required], 1), 0);
  return sum / rows.length;
}

/** نسبة التطابق 0–100: المطلوبة 80% والمفضّلة 20% (أو المطلوبة 100% إن لم توجد مفضّلة) */
export function matchScore(rows: RequirementStatus[]): number {
  const required = rows.filter((r) => r.priority === "required");
  const nice = rows.filter((r) => r.priority === "nice");
  if (required.length === 0 && nice.length === 0) return 0;
  const raw =
    nice.length === 0
      ? coverage(required)
      : required.length === 0
        ? coverage(nice)
        : coverage(required) * MATCH_WEIGHTS.required + coverage(nice) * MATCH_WEIGHTS.niceToHave;
  return Math.round(raw * 100);
}

/** «Docker (متوسط)»: للعرض المختصر */
export function missingLabel(r: RequirementStatus): string {
  return `${r.name} (${LEVEL_LABEL[r.required]})`;
}

/** يرتّب الناقص: المطلوب قبل المفضّل، والأبعد عن المستوى أولًا */
function sortMissing(rows: RequirementStatus[]): RequirementStatus[] {
  return rows
    .filter((r) => !r.met)
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "required" ? -1 : 1) || b.required - b.current - (a.required - a.current));
}

const SEEKING_TYPES: Record<Profile["seeking"], OpportunityListing["type"][]> = {
  internship: ["internship"],
  job: ["job", "graduate-program"],
};

function daysBetween(from: Date, isoDate: string): number {
  const end = new Date(`${isoDate}T23:59:59`);
  return Math.ceil((end.getTime() - from.getTime()) / 86_400_000);
}

/** سبب الاقتراح بلغة بسيطة (النسخة المحلية؛ Claude يعيد كتابته لأعلى الفرص) */
export function localWhy(o: OpportunityListing, rows: RequirementStatus[], p: MatchProfile, fitsSeeking: boolean): string {
  const required = rows.filter((r) => r.priority === "required");
  const metRequired = required.filter((r) => r.met);
  const missing = sortMissing(rows).filter((r) => r.priority === "required");
  const parts: string[] = [];
  if (missing.length === 0) parts.push(`تملك كل المهارات المطلوبة (${required.length}) بالمستوى الكافي`);
  else if (metRequired.length === 0) parts.push(`تحتاج بناء أساس في ${missing.slice(0, 2).map((m) => m.name).join(" ثم ")} قبل التقديم`);
  else
    parts.push(
      `تملك ${metRequired.length} من ${required.length} مهارات مطلوبة، وأهم ما ينقصك ${missing
        .slice(0, 2)
        .map((m) => m.name)
        .join(" ثم ")}`,
    );
  if (p.trackId && p.trackId === o.trackId) parts.push(`وهي ضمن مسارك (${TRACK_BY_ID[o.trackId]?.name})`);
  if (fitsSeeking) parts.push(`وتناسب بحثك عن ${TYPE_LABEL[o.type]}`);
  return `${parts.join("، ")}.`;
}

export function matchOne(o: OpportunityListing, p: MatchProfile, now: Date = new Date()): OpportunityMatchDetail {
  const rows = requirementStatuses(p.skills, o.requirements, o.niceToHave);
  const missingSkills = sortMissing(rows);
  const fitsSeeking = p.seeking ? SEEKING_TYPES[p.seeking].includes(o.type) : false;
  const daysLeft = daysBetween(now, o.deadline);
  return {
    opportunity: o,
    match: matchScore(rows),
    missing: missingSkills.map(missingLabel),
    why: localWhy(o, rows, p, fitsSeeking),
    have: rows.filter((r) => r.met),
    missingSkills,
    fitsSeeking,
    eligible: p.status ? o.forStatus.includes(p.status) : true,
    closed: daysLeft < 0,
    daysLeft,
    engine: "local",
  };
}

/**
 * ترتيب الفرص: المفتوحة أولًا، ثم الأعلى تطابقًا،
 * وعند التساوي: ما يحق له التقديم عليه، ثم ما يناسب بحثه، ثم مساره، ثم الأقرب موعدًا.
 */
export function compareMatches(a: OpportunityMatchDetail, b: OpportunityMatchDetail, trackId?: string): number {
  const flag = (x: boolean) => (x ? 1 : 0);
  return (
    flag(a.closed) - flag(b.closed) ||
    b.match - a.match ||
    flag(b.eligible) - flag(a.eligible) ||
    flag(b.fitsSeeking) - flag(a.fitsSeeking) ||
    flag(b.opportunity.trackId === trackId) - flag(a.opportunity.trackId === trackId) ||
    a.daysLeft - b.daysLeft ||
    a.opportunity.id.localeCompare(b.opportunity.id)
  );
}

export function rankOpportunities(p: MatchProfile, list: OpportunityListing[] = OPPORTUNITIES, now: Date = new Date()): OpportunityMatchDetail[] {
  return list.map((o) => matchOne(o, p, now)).sort((a, b) => compareMatches(a, b, p.trackId));
}

// ───────────── الإعلان الخارجي ─────────────

const NICE_LINE = /(nice to have|preferred|is a plus|a plus|bonus|advantage|يفضل|يُفضّل|يفضّل|ميزة|ميزه|إضافية|اضافية)/i;
const SENIOR = /(senior|lead|expert|advanced|\b[5-9]\+?\s*years|خبرة\s*(?:[5-9]|خمس|ست|سبع)|متقدم|خبير)/i;
const JUNIOR = /(junior|intern|internship|entry[- ]level|graduate|trainee|fresh|مبتدئ|متدرب|تدريب|حديث التخرج|حديثي التخرج|خريج)/i;

/** يستخرج متطلبات إعلان من نصه بالكلمات المفتاحية (النسخة المحلية) */
export function extractAdRequirementsLocally(text: string): { title: string; required: SkillRequirement[]; nice: SkillRequirement[] } {
  const level: Level = SENIOR.test(text) ? 3 : JUNIOR.test(text) ? 1 : 2;
  const lines = text.split(/\r?\n|•|·|•|;|؛/).map((l) => l.trim()).filter(Boolean);
  const nice = new Set<string>();
  const all = new Set<string>();
  let inNiceSection = false;
  for (const line of lines) {
    const skills = detectSkills(line);
    // عنوان قسم مثل «يفضّل:» أو «Nice to have» يجعل ما بعده مفضّلًا حتى قسم جديد
    if (NICE_LINE.test(line) && skills.length === 0) {
      inNiceSection = true;
      continue;
    }
    if (/^(requirements|qualifications|المتطلبات|المؤهلات|الشروط)\b/i.test(line)) inNiceSection = false;
    for (const s of skills) {
      all.add(s);
      if (inNiceSection || NICE_LINE.test(line)) nice.add(s);
    }
  }
  const required = [...all].filter((s) => !nice.has(s));
  // إن صُنّف كل شيء مفضّلًا فالإعلان غالبًا لم يفصل؛ نعامل الكل كمطلوب
  const finalRequired = required.length ? required : [...nice];
  const finalNice = required.length ? [...nice] : [];
  const firstLine = lines.find((l) => l.length >= 4 && l.length <= 80 && !/^https?:/i.test(l));
  return {
    title: firstLine ?? "إعلان خارجي",
    required: finalRequired.map((skillId) => ({ skillId, level })),
    nice: finalNice.map((skillId) => ({ skillId, level: 1 as Level })),
  };
}

export function analyzeAdRequirements(
  p: MatchProfile,
  ad: { title: string; org?: string; required: SkillRequirement[]; nice: SkillRequirement[]; roleSummary?: string },
  engine: Engine,
): ExternalAdDetail {
  const rows = requirementStatuses(p.skills, ad.required, ad.nice);
  const missingSkills = sortMissing(rows);
  const match = matchScore(rows);
  const missingRequired = missingSkills.filter((r) => r.priority === "required");
  const verdict =
    rows.length === 0
      ? "لم نجد في الإعلان مهارات تقنية نعرفها، فلم نحسب التطابق."
      : match >= 85
        ? "أنت جاهز تقريبًا لهذه الفرصة، تقدّم بثقة."
        : match >= 60
          ? `قريب منها؛ سدّ ${missingRequired.slice(0, 2).map((m) => m.name).join(" ثم ") || "الفجوات المفضّلة"} لتصبح منافسًا.`
          : `ما زالت بعيدة نسبيًا؛ ابدأ بـ ${missingRequired.slice(0, 2).map((m) => m.name).join(" ثم ") || "المهارات الناقصة"}.`;
  const summary = [ad.roleSummary?.trim(), rows.length ? `تطابقك ${match}%: تملك ${rows.filter((r) => r.met).length} من ${rows.length} مهارات في الإعلان.` : "", verdict]
    .filter(Boolean)
    .join(" ");
  return {
    title: ad.title,
    org: ad.org,
    match,
    gaps: missingSkills.map(missingLabel),
    summary,
    requirements: rows,
    have: rows.filter((r) => r.met),
    missingSkills,
    engine,
  };
}

/** يدمج مهارات سيرة جديدة مع ملف الطالب (الأعلى مستوى يبقى) ويعيد ما استجد */
export function mergeSkills(base: SkillEntry[], extra: SkillEntry[]): { skills: SkillEntry[]; added: SkillEntry[] } {
  const map = new Map(base.map((s) => [s.id, { ...s, sources: [...s.sources] }]));
  const added: SkillEntry[] = [];
  for (const s of extra) {
    const cur = map.get(s.id);
    if (!cur) {
      map.set(s.id, { ...s, sources: [...s.sources] });
      added.push(s);
    } else if (s.level > cur.level) {
      cur.level = s.level;
      for (const src of s.sources) if (!cur.sources.includes(src)) cur.sources.push(src);
      added.push(s);
    }
  }
  return { skills: [...map.values()], added };
}
