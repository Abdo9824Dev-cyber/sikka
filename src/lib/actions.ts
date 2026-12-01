"use client";

// أفعال تغيّر حالة الطالب بعد موافقته، ثم تعيد حساب المؤشر فورًا.

import { SKILL_BY_ID } from "./data/skills";
import { addGapToPlan, refreshImpacts } from "./plan";
import { applyGrants, computeReadiness } from "./readiness";
import { api, getState, setState } from "./store";
import type { Certificate, EvidenceSource, PlanTask, Profile, Project, Proposal, Readiness } from "./types";

/** يحدّث المؤشر محليًا مع الإبقاء على شرح «لماذا» الذي كتبه الوكيل */
function rescore(profile: Profile, previous?: Readiness): Readiness | undefined {
  if (!profile.trackId) return undefined;
  const fresh = computeReadiness(profile, profile.trackId);
  if (!previous || previous.trackId !== fresh.trackId) return fresh;
  const whys = new Map(previous.gaps.map((g) => [g.skillId, g.why]));
  return { ...fresh, gaps: fresh.gaps.map((g) => ({ ...g, why: whys.get(g.skillId) ?? g.why })) };
}

export function completeTask(taskId: string, evidence: string, note: string) {
  const { profile, plan, readiness } = getState();
  if (!profile || !plan) return;
  let task: PlanTask | undefined;
  for (const st of plan.stations) task ??= st.tasks.find((t) => t.id === taskId);
  if (!task || task.status === "done") return;

  const updatedProfile = applyGrants(profile, task.grants);
  const stations = plan.stations.map((st) => ({
    ...st,
    tasks: st.tasks.map((t) => (t.id === taskId ? { ...t, status: "done" as const, evidence, verifiedNote: note } : t)),
  }));
  const updatedPlan = refreshImpacts(updatedProfile, { ...plan, stations });
  setState({
    profile: updatedProfile,
    plan: updatedPlan,
    readiness: rescore(updatedProfile, readiness),
    previousScore: readiness?.score,
  });
}

export async function applyProposal(p: Proposal): Promise<void> {
  const { profile, plan, readiness } = getState();
  if (!profile) return;

  switch (p.kind) {
    case "set_weekly_hours": {
      setState({ profile: { ...profile, weeklyHours: p.hours }, plan: plan && { ...plan, weeklyHours: p.hours } });
      return;
    }
    case "add_gap_to_plan": {
      if (!plan) return;
      setState({ plan: addGapToPlan(profile, plan, p.skillId) });
      return;
    }
    case "set_skill_level": {
      const def = SKILL_BY_ID[p.skillId];
      if (!def) return;
      const exists = profile.skills.some((s) => s.id === p.skillId);
      const skills = exists
        ? profile.skills.map((s) => (s.id === p.skillId ? { ...s, level: p.level, sources: s.sources.includes("manual") ? s.sources : [...s.sources, "manual" as const] } : s))
        : [...profile.skills, { id: def.id, name: def.name, category: def.category, level: p.level, sources: ["manual" as const] }];
      const updated = { ...profile, skills };
      setState({
        profile: updated,
        plan: plan && refreshImpacts(updated, plan),
        readiness: rescore(updated, readiness),
        previousScore: readiness?.score,
      });
      return;
    }
    case "rebuild_plan": {
      if (!profile.trackId) return;
      const fresh = await api.plan(profile, profile.trackId, profile.weeklyHours);
      setState({ plan: fresh });
      return;
    }
  }
}

/** تغيير المسار المستهدف: مؤشر وخطة جديدان */
export async function changeTrack(trackId: string) {
  const { profile, readiness } = getState();
  if (!profile) return;
  const updated = { ...profile, trackId };
  const [r, plan] = await Promise.all([api.readiness(updated, trackId), api.plan(updated, trackId, updated.weeklyHours)]);
  setState({ profile: updated, readiness: r, plan, previousScore: readiness?.trackId === trackId ? readiness.score : undefined });
}

export function setWeeklyHours(hours: number) {
  const { profile, plan } = getState();
  if (!profile) return;
  const h = Math.min(40, Math.max(1, hours));
  setState({ profile: { ...profile, weeklyHours: h }, plan: plan && { ...plan, weeklyHours: h } });
}

// ───────────── المشاريع والشهادات اليدوية (بدون الخطة) ─────────────

let seq = 0;
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`;

/** يحفظ الملف بعد تعديل يدوي ويعيد حساب المؤشر، ويعيد التغيّر في المؤشر */
function commitProfile(updated: Profile): number {
  const { plan, readiness } = getState();
  const next = rescore(updated, readiness);
  setState({
    profile: updated,
    plan: plan && refreshImpacts(updated, plan),
    readiness: next,
    previousScore: readiness?.score,
  });
  return (next?.score ?? 0) - (readiness?.score ?? 0);
}

/** يضيف مهارات المشروع أو الشهادة إلى الملف كدليل (مستوى مبتدئ إن لم تكن موجودة) */
function withEvidence(profile: Profile, skillIds: string[], source: EvidenceSource): Profile["skills"] {
  const skills = profile.skills.map((s) => ({ ...s, sources: [...s.sources] }));
  for (const id of skillIds) {
    const def = SKILL_BY_ID[id];
    if (!def) continue;
    const existing = skills.find((s) => s.id === id);
    if (existing) {
      if (!existing.sources.includes(source)) existing.sources.push(source);
    } else {
      skills.push({ id, name: def.name, category: def.category, level: 1, sources: [source] });
    }
  }
  return skills;
}

export interface ManualItem {
  title: string;
  description?: string;
  issuer?: string;
  url?: string;
  skills: string[];
}

export function addProject(item: ManualItem): number {
  const { profile } = getState();
  if (!profile) return 0;
  const project: Project = {
    id: newId("prj"),
    title: item.title.trim(),
    description: item.description?.trim() || undefined,
    url: item.url?.trim() || undefined,
    skills: item.skills,
    source: "manual",
  };
  return commitProfile({ ...profile, projects: [...profile.projects, project], skills: withEvidence(profile, item.skills, "project") });
}

export function addCertificate(item: ManualItem): number {
  const { profile } = getState();
  if (!profile) return 0;
  const cert: Certificate = {
    id: newId("crt"),
    title: item.title.trim(),
    issuer: item.issuer?.trim() || undefined,
    url: item.url?.trim() || undefined,
    skills: item.skills,
    source: "manual",
  };
  return commitProfile({ ...profile, certificates: [...profile.certificates, cert], skills: withEvidence(profile, item.skills, "certificate") });
}

export function removeProject(id: string): number {
  const { profile } = getState();
  if (!profile) return 0;
  return commitProfile({ ...profile, projects: profile.projects.filter((p) => p.id !== id) });
}

export function removeCertificate(id: string): number {
  const { profile } = getState();
  if (!profile) return 0;
  return commitProfile({ ...profile, certificates: profile.certificates.filter((c) => c.id !== id) });
}
