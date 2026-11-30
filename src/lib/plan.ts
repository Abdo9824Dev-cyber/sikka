// خطة التعلّم: منطق ثابت يُستخدم في الخادم (وكيل التعلّم) وفي المتصفح (تحديث الأثر فورًا).

import { resourcesFor } from "./data/resources";
import { skillName } from "./data/skills";
import { TRACK_BY_ID } from "./data/tracks";
import { applyGrants, computeReadiness, grantImpact, pointsToLevel } from "./readiness";
import type { Gap, Level, Plan, PlanTask, Profile, Station, Verification } from "./types";

type ProfileLike = Pick<Profile, "skills" | "projects" | "certificates" | "experiences">;

let seq = 0;
const tid = () => `tsk-${Date.now().toString(36)}-${++seq}`;

function levelAfterStudy(gap: Gap): Level {
  // الدورة أو المصدر ترفع المهارة درجة واحدة نحو المستوى المطلوب
  return Math.min(pointsToLevel(gap.current) + 1, pointsToLevel(gap.target)) as Level;
}

/** يحسب أثر كل مهمة على المؤشر بالتتابع، كأن المهام السابقة أُنجزت */
function scoreImpacts(profile: ProfileLike, trackId: string, stations: Station[]): Station[] {
  let simulated = profile;
  return stations.map((st) => ({
    ...st,
    tasks: st.tasks.map((t) => {
      const impact = t.status === "done" ? t.impact : grantImpact(simulated, trackId, t.grants);
      if (t.status !== "done") simulated = applyGrants(simulated, t.grants);
      return { ...t, impact };
    }),
  }));
}

/** يحذف مهام التعلّم التي لن تضيف شيئًا لأن مهامًا قبلها تغطي المهارة نفسها */
function dropRedundant(stations: Station[]): Station[] {
  return stations
    .map((st) => ({ ...st, tasks: st.tasks.filter((t) => t.impact > 0 || t.type === "project" || t.type === "certificate") }))
    .filter((st) => st.tasks.length > 0);
}

export function buildLocally(profile: ProfileLike, trackId: string, weeklyHours: number): Plan {
  const track = TRACK_BY_ID[trackId];
  const { gaps } = computeReadiness(profile, trackId);

  const studyTask = (g: Gap): PlanTask => {
    const res = resourcesFor(g.skillId, g.name);
    // مصدر واحد إن كان المطلوب درجة واحدة، وإلا المصدر الأشمل
    const r = res[0];
    const to = levelAfterStudy(g);
    return {
      id: tid(),
      type: r.type,
      title: r.title,
      description: `تعلّم ${g.name} حتى مستوى ${to === 3 ? "متقدم" : to === 2 ? "متوسط" : "مبتدئ"}.`,
      hours: r.hours,
      skillIds: [g.skillId],
      grants: { skills: [{ id: g.skillId, level: to }] },
      impact: 0,
      why: g.why,
      url: r.url,
      status: "todo",
    };
  };

  // المحطة 1: الأساسيات — أهم الفجوات الأساسية
  const coreGaps = gaps.filter((g) => g.priority === "core").slice(0, 3);
  const foundations = coreGaps.map(studyTask);

  // المحطة 2: التطبيق العملي — مشاريع المسار التي تغطي الفجوات
  const haveProjects = new Set(profile.projects.map((p) => p.title));
  const practice: PlanTask[] = track.projectIdeas
    .filter((idea) => !haveProjects.has(idea.title))
    .map((idea) => ({
      id: tid(),
      type: "project" as const,
      title: `مشروع: ${idea.title}`,
      description: idea.description,
      hours: idea.hours,
      skillIds: idea.skills,
      grants: {
        project: { title: idea.title, skills: idea.skills },
        skills: idea.skills.map((s) => ({ id: s, level: 2 as Level })),
      },
      impact: 0,
      why: `المشروع العملي يثبت مهاراتك بدليل يراه أصحاب العمل، ويغطي: ${idea.skills.map(skillName).join("، ")}.`,
      status: "todo" as const,
    }));
  // باقي الفجوات الأساسية تُضاف للتطبيق العملي
  for (const g of gaps.filter((g) => g.priority === "core").slice(3)) practice.push(studyTask(g));

  // المحطة 3: الاستعداد — الشهادة وأهم المهارات المفضّلة
  const readiness: PlanTask[] = [];
  const hasCert = profile.certificates.some((c) => c.title.includes(track.certificate.title.replace("شهادة ", "")));
  if (!hasCert) {
    readiness.push({
      id: tid(),
      type: "certificate",
      title: track.certificate.title,
      description: "استعد للاختبار ثم ارفع رابط الشهادة أو صورتها.",
      hours: track.certificate.hours,
      skillIds: track.certificate.skills,
      grants: {
        certificate: { title: track.certificate.title, skills: track.certificate.skills },
        skills: track.certificate.skills.map((s) => ({ id: s, level: 2 as Level })),
      },
      impact: 0,
      why: "الشهادة المعتمدة دليل مستقل على مستواك وتميّز سيرتك عند الفرز الأول.",
      url: track.certificate.url,
      status: "todo",
    });
  }
  for (const g of gaps.filter((g) => g.priority === "preferred").slice(0, 2)) readiness.push(studyTask(g));

  const stations: Station[] = [
    { id: "st-1", title: "الأساسيات", tasks: foundations },
    { id: "st-2", title: "التطبيق العملي", tasks: practice },
    { id: "st-3", title: "الاستعداد", tasks: readiness },
  ].filter((s) => s.tasks.length > 0);

  return {
    trackId,
    weeklyHours,
    stations: dropRedundant(scoreImpacts(profile, trackId, stations)),
    createdAt: new Date().toISOString(),
    engine: "local",
  };
}

/** يعيد حساب أثر المهام المتبقية بعد تغيّر الملف (مثلًا بعد إنجاز مهمة) */
export function refreshImpacts(profile: ProfileLike, plan: Plan): Plan {
  return { ...plan, stations: scoreImpacts(profile, plan.trackId, plan.stations) };
}

/** يضيف فجوة محددة إلى الخطة (في محطة التطبيق العملي أو آخر محطة) */
export function addGapToPlan(profile: ProfileLike, plan: Plan, skillId: string): Plan {
  const gap = computeReadiness(profile, plan.trackId).gaps.find((g) => g.skillId === skillId);
  const already = plan.stations.some((s) => s.tasks.some((t) => t.status === "todo" && t.skillIds.includes(skillId)));
  if (!gap || already) return plan;
  const r = resourcesFor(gap.skillId, gap.name)[0];
  const task: PlanTask = {
    id: tid(),
    type: r.type,
    title: r.title,
    description: `تعلّم ${gap.name} وطبّقه في تمرين قصير.`,
    hours: r.hours,
    skillIds: [gap.skillId],
    grants: { skills: [{ id: gap.skillId, level: levelAfterStudy(gap) }] },
    impact: 0,
    why: gap.why,
    url: r.url,
    status: "todo",
  };
  const idx = Math.max(0, plan.stations.findIndex((s) => s.id === "st-2"));
  const stations = plan.stations.map((s, i) => (i === idx ? { ...s, tasks: [...s.tasks, task] } : s));
  if (stations.length === 0) stations.push({ id: "st-1", title: "الأساسيات", tasks: [task] });
  return refreshImpacts(profile, { ...plan, stations });
}

// ───────────── التحقق من الإنجاز ─────────────

const URL_RE = /https?:\/\/[^\s]+/i;

export function verifyLocally(task: PlanTask, evidence: string): Verification {
  const url = evidence.match(URL_RE)?.[0];
  const text = evidence.replace(URL_RE, "").trim();
  if (task.type === "project") {
    if (url && /github\.com|gitlab\.com|kaggle\.com|vercel\.app|netlify\.app/i.test(url))
      return { verified: true, note: "استلمنا رابط المشروع وأضفناه لملفك.", engine: "local" };
    return { verified: false, note: "للمشروع نحتاج رابطًا منشورًا (GitHub مثلًا) يمكن فتحه.", engine: "local" };
  }
  if (task.type === "certificate") {
    if (url) return { verified: true, note: "استلمنا رابط الشهادة وأضفناها لملفك.", engine: "local" };
    return { verified: false, note: "أرفق رابط التحقق من الشهادة.", engine: "local" };
  }
  if (url || text.length >= 40)
    return { verified: true, note: "سجّلنا إنجازك. استمر!", engine: "local" };
  return { verified: false, note: "اكتب في سطرين ماذا تعلّمت أو أرفق رابطًا (شهادة إتمام، ملاحظات، تمرين).", engine: "local" };
}

/** عدد الأسابيع المتوقعة لإنهاء الخطة حسب الساعات الأسبوعية */
export function estimateWeeks(plan: Plan): number {
  const remaining = plan.stations.flatMap((s) => s.tasks).filter((t) => t.status === "todo").reduce((a, t) => a + t.hours, 0);
  return Math.ceil(remaining / Math.max(plan.weeklyHours, 1));
}
