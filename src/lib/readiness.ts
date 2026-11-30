// حساب مؤشر الجاهزية (0–100) — منطق ثابت وقابل للاختبار يستخدمه وكيل الجاهزية.
//
// المؤشر = المهارات الأساسية × 50% + المهارات المفضّلة × 20%
//        + المشاريع العملية × 20% + الشهادات والخبرات × 10%

import { SKILL_BY_ID, skillName } from "./data/skills";
import { TRACKS, TRACK_BY_ID, type Requirement, type Track } from "./data/tracks";
import type { Band, Gap, Level, Profile, Readiness, SkillEntry, TaskGrants, TrackMatch } from "./types";

export const WEIGHTS = { core: 0.5, preferred: 0.2, projects: 0.2, certs: 0.1 } as const;

/** تحويل المستوى إلى نقاط من 100 */
export const LEVEL_POINTS: Record<Level, number> = { 1: 35, 2: 65, 3: 90 };

/** تحويل النقاط إلى مستوى (0 = لا يملك المهارة) */
export function pointsToLevel(points: number): 0 | Level {
  if (points >= LEVEL_POINTS[3]) return 3;
  if (points >= LEVEL_POINTS[2]) return 2;
  if (points >= LEVEL_POINTS[1]) return 1;
  return 0;
}

export const BANDS: { band: Band; label: string; min: number; max: number; color: string }[] = [
  { band: "start", label: "في البداية", min: 0, max: 39, color: "var(--band-start)" },
  { band: "onway", label: "في الطريق", min: 40, max: 69, color: "var(--band-onway)" },
  { band: "almost", label: "شبه جاهز", min: 70, max: 84, color: "var(--band-almost)" },
  { band: "ready", label: "جاهز", min: 85, max: 100, color: "var(--band-ready)" },
];

export function bandOf(score: number): Band {
  if (score >= 85) return "ready";
  if (score >= 70) return "almost";
  if (score >= 40) return "onway";
  return "start";
}

export function bandLabel(band: Band): string {
  return BANDS.find((b) => b.band === band)!.label;
}

type ProfileLike = Pick<Profile, "skills" | "projects" | "certificates" | "experiences">;

function skillPoints(skills: SkillEntry[], id: string): number {
  const s = skills.find((x) => x.id === id);
  return s ? LEVEL_POINTS[s.level] : 0;
}

function requirementScore(skills: SkillEntry[], reqs: Requirement[]): number {
  if (reqs.length === 0) return 100;
  const sum = reqs.reduce((acc, r) => acc + Math.min(skillPoints(skills, r.id) / LEVEL_POINTS[r.level], 1), 0);
  return (sum / reqs.length) * 100;
}

function trackSkillIds(track: Track): Set<string> {
  return new Set([...track.core, ...track.preferred].map((r) => r.id));
}

function projectsScore(p: ProfileLike, track: Track): number {
  const ids = trackSkillIds(track);
  const relevant = p.projects.filter((pr) => pr.skills.some((s) => ids.has(s))).length;
  return Math.min(relevant / track.projectsExpected, 1) * 100;
}

function certsScore(p: ProfileLike, track: Track): number {
  const ids = trackSkillIds(track);
  const certs = p.certificates.filter((c) => c.skills.length === 0 || c.skills.some((s) => ids.has(s))).length;
  const months = p.experiences.reduce((acc, e) => acc + (e.months ?? 3), 0);
  // شهادة ذات صلة = 40 نقطة (حتى 80)، والخبرة حتى 40 نقطة (10 نقاط لكل 3 أشهر)
  return Math.min(Math.min(certs, 2) * 40 + Math.min(months / 3, 4) * 10, 100);
}

function gapWhy(name: string, current: number, target: number, priority: Gap["priority"]): string {
  const kind = priority === "core" ? "مهارة أساسية" : "مهارة مفضّلة";
  if (current === 0) return `${name} ${kind} في هذا المسار ولم نجد لها دليلًا في ملفك بعد.`;
  return `${name} ${kind} في هذا المسار، ومستواك ${current} من ${target} المطلوبة.`;
}

export function computeReadiness(p: ProfileLike, trackId: string): Readiness {
  const track = TRACK_BY_ID[trackId];
  if (!track) throw new Error(`مسار غير معروف: ${trackId}`);

  const components = {
    core: requirementScore(p.skills, track.core),
    preferred: requirementScore(p.skills, track.preferred),
    projects: projectsScore(p, track),
    certs: certsScore(p, track),
  };
  const raw =
    components.core * WEIGHTS.core +
    components.preferred * WEIGHTS.preferred +
    components.projects * WEIGHTS.projects +
    components.certs * WEIGHTS.certs;
  const score = Math.round(raw);

  const gaps: Gap[] = [];
  for (const [priority, reqs, weight] of [
    ["core", track.core, WEIGHTS.core],
    ["preferred", track.preferred, WEIGHTS.preferred],
  ] as const) {
    for (const r of reqs) {
      const current = skillPoints(p.skills, r.id);
      const target = LEVEL_POINTS[r.level];
      if (current >= target) continue;
      const impact = ((1 - current / target) / reqs.length) * weight * 100;
      const name = skillName(r.id);
      gaps.push({
        skillId: r.id,
        name,
        current,
        target,
        priority,
        impact: Math.max(1, Math.round(impact)),
        why: gapWhy(name, current, target, priority),
      });
    }
  }
  // الأولوية: الأكبر أثرًا على المؤشر أولًا، والأساسية قبل المفضّلة عند التساوي
  gaps.sort((a, b) => b.impact - a.impact || (a.priority === "core" ? -1 : 1));

  return {
    trackId,
    score,
    band: bandOf(score),
    components: {
      core: Math.round(components.core),
      preferred: Math.round(components.preferred),
      projects: Math.round(components.projects),
      certs: Math.round(components.certs),
    },
    gaps,
  };
}

/** أقرب المسارات لملف الطالب حسب نسبة التطابق */
export function rankTracks(p: ProfileLike): TrackMatch[] {
  return TRACKS.map((t) => ({ trackId: t.id, name: t.name, match: computeReadiness(p, t.id).score }))
    .sort((a, b) => b.match - a.match);
}

let idCounter = 0;
function newId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

/** يطبّق ما يمنحه إنجاز مهمة على الملف (رفع مستوى مهارة، إضافة مشروع أو شهادة) */
export function applyGrants<T extends ProfileLike>(p: T, grants: TaskGrants): T {
  const skills = p.skills.map((s) => ({ ...s, sources: [...s.sources] }));
  for (const g of grants.skills ?? []) {
    const existing = skills.find((s) => s.id === g.id);
    if (existing) {
      if (g.level > existing.level) existing.level = g.level;
      if (!existing.sources.includes("task")) existing.sources.push("task");
    } else {
      const def = skillName(g.id);
      skills.push({ id: g.id, name: def, category: categoryOf(g.id), level: g.level, sources: ["task"] });
    }
  }
  const projects = grants.project
    ? [...p.projects, { id: newId("prj"), title: grants.project.title, skills: grants.project.skills, source: "task" as const }]
    : p.projects;
  const certificates = grants.certificate
    ? [...p.certificates, { id: newId("crt"), title: grants.certificate.title, skills: grants.certificate.skills, source: "task" as const }]
    : p.certificates;
  return { ...p, skills, projects, certificates };
}

function categoryOf(id: string): string {
  return SKILL_BY_ID[id]?.category ?? "أخرى";
}

/** كم نقطة يرتفع المؤشر لو أُنجز ما يمنحه هذا الإنجاز */
export function grantImpact(p: ProfileLike, trackId: string, grants: TaskGrants): number {
  const before = computeReadiness(p, trackId).score;
  const after = computeReadiness(applyGrants(p, grants), trackId).score;
  return Math.max(0, after - before);
}
