"use client";

// أفعال تغيّر حالة الطالب بعد موافقته، ثم تعيد حساب المؤشر فورًا.

import { SKILL_BY_ID } from "./data/skills";
import { addGapToPlan, refreshImpacts } from "./plan";
import { applyGrants, computeReadiness } from "./readiness";
import { api, getState, setState } from "./store";
import type { PlanTask, Profile, Proposal, Readiness } from "./types";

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
