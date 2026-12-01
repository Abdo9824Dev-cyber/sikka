"use client";

// وكيل الفرص في المتصفح: استدعاء مسارات API، وإضافة الناقص لخطة الطالب بعد موافقته.

import { resourcesFor } from "./data/resources";
import { LEVEL_LABEL, SKILL_BY_ID } from "./data/skills";
import { CV_MAX_BYTES, cvTooLargeMessage, type ExternalAdDetail, type MatchProfile, type OpportunityMatchDetail } from "./opportunities";
import { refreshImpacts } from "./plan";
import { getState, setState } from "./store";
import type { Level, PlanTask, Profile, SkillEntry, Station } from "./types";

export interface CvMatchResponse {
  fileName: string;
  added: SkillEntry[];
  matches: OpportunityMatchDetail[];
  engine: "claude" | "local";
  warning?: string;
}

/** نرسل للخادم ما تحتاجه المطابقة فقط، لا الملف كاملًا */
export function matchProfileOf(p: Profile): MatchProfile {
  return { skills: p.skills, status: p.status, seeking: p.seeking, trackId: p.trackId };
}

async function readResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 413) throw new Error(`الملف أكبر من الحد المسموح (${(CV_MAX_BYTES / 1024 / 1024).toFixed(0)} ميجابايت).`);
    throw new Error((data as { error?: string }).error ?? "حدث خطأ غير متوقع");
  }
  return data as T;
}

const postJson = <T,>(url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => readResponse<T>(r));

/** يتحقق من ملف السيرة في المتصفح قبل الرفع. يعيد رسالة الخطأ أو null */
export function validateCvFile(file: File): string | null {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return "السيرة يجب أن تكون ملف PDF.";
  if (file.size === 0) return "الملف فارغ.";
  if (file.size > CV_MAX_BYTES) return cvTooLargeMessage(file.size);
  return null;
}

export const opportunitiesApi = {
  match: (profile: Profile) => postJson<{ matches: OpportunityMatchDetail[] }>("/api/agents/opportunities", { profile: matchProfileOf(profile) }),
  analyzeAd: (profile: Profile, adText: string) => postJson<ExternalAdDetail>("/api/agents/opportunities/analyze", { profile: matchProfileOf(profile), adText }),
  matchCv: (profile: Profile, file: File) => {
    // خط دفاع أخير: لا نرسل ملفًا أكبر من الحد حتى لو تجاوز أحد التحقق في الواجهة
    const invalid = validateCvFile(file);
    if (invalid) return Promise.reject(new Error(invalid));
    const fd = new FormData();
    fd.append("cv", file);
    fd.append("profile", JSON.stringify(matchProfileOf(profile)));
    return fetch("/api/agents/opportunities/cv", { method: "POST", body: fd }).then((r) => readResponse<CvMatchResponse>(r));
  },
};

// ───────────── إضافة الناقص للخطة ─────────────

export interface SkillToLearn {
  skillId: string;
  /** المستوى الذي تطلبه الفرصة */
  target: Level;
}

/** هل في الخطة مهمة متبقية لهذه المهارة؟ */
export function skillInPlan(skillId: string, plan = getState().plan): boolean {
  return Boolean(plan?.stations.some((s) => s.tasks.some((t) => t.status === "todo" && t.skillIds.includes(skillId))));
}

const taskId = () => `tsk-opp-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)}`;

/**
 * يضيف مهام تعلّم للمهارات الناقصة لفرصة (بعد أن يضغط الطالب «أضف لخطتي»).
 * كل مهمة ترفع المهارة درجة واحدة نحو مستوى الفرصة، مثل مهام وكيل التعلّم.
 * يعيد عدد المهام المضافة.
 */
export function addSkillsToPlan(items: SkillToLearn[], reason: string): number {
  const { profile, plan } = getState();
  if (!profile || !plan) return 0;

  const tasks: PlanTask[] = [];
  for (const { skillId, target } of items) {
    const def = SKILL_BY_ID[skillId];
    if (!def || skillInPlan(skillId, plan) || tasks.some((t) => t.skillIds.includes(skillId))) continue;
    const current = profile.skills.find((s) => s.id === skillId)?.level ?? 0;
    if (current >= target) continue;
    const to = Math.min(current + 1, target) as Level;
    const r = resourcesFor(skillId, def.name)[0];
    tasks.push({
      id: taskId(),
      type: r.type,
      title: r.title,
      description: `تعلّم ${def.name} حتى مستوى ${LEVEL_LABEL[to]} لتقترب من الفرصة.`,
      hours: r.hours,
      skillIds: [skillId],
      grants: { skills: [{ id: skillId, level: to }] },
      impact: 0,
      why: reason,
      url: r.url,
      status: "todo",
    });
  }
  if (tasks.length === 0) return 0;

  // مثل وكيل التعلّم: الإضافات تذهب لمحطة «التطبيق العملي» إن وُجدت وإلا لآخر محطة
  let stations: Station[] = plan.stations;
  const idx = stations.findIndex((s) => s.id === "st-2");
  const target = idx >= 0 ? idx : stations.length - 1;
  stations =
    target >= 0
      ? stations.map((s, i) => (i === target ? { ...s, tasks: [...s.tasks, ...tasks] } : s))
      : [{ id: "st-1", title: "الأساسيات", tasks }];

  setState({ plan: refreshImpacts(profile, { ...plan, stations }) });
  return tasks.length;
}
