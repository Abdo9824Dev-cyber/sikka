// وكيل التعلّم والمتابعة: يبني خارطة تعلّم من الفجوات، ويتحقق من الإنجاز، ويحدّث الخطة.
// بناء الخطة نفسه ثابت (src/lib/plan.ts)؛ Claude يخصّص شرح المهام ويحكم على دليل الإنجاز.

import "server-only";
import { z } from "zod";
import { callStructured, withFallback } from "@/lib/ai/claude";
import { skillName } from "@/lib/data/skills";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { buildLocally, verifyLocally } from "@/lib/plan";
import type { Plan, PlanTask, Profile, Verification } from "@/lib/types";

type ProfileLike = Pick<Profile, "skills" | "projects" | "certificates" | "experiences">;

// ───────────── Claude: تخصيص شرح المهام ─────────────

const PersonalizeSchema = z.object({
  tasks: z.array(z.object({ id: z.string(), why: z.string(), description: z.string() })),
});

const PLAN_SYSTEM = `أنت "وكيل التعلّم والمتابعة" في منصة سِكّة. لديك خطة تعلّم جاهزة لطالب حاسب.
لكل مهمة: أعد كتابة description بجملة أو جملتين عمليتين (ماذا يفعل بالضبط وما الناتج المتوقع)، و why بجملة واحدة تربط المهمة بفجوة الطالب ومساره.
اكتب بالعربية، بنبرة ودودة ومشجعة ومحددة. لا تغيّر العناوين ولا الساعات ولا تضف مهام.`;

async function buildWithClaude(profile: ProfileLike, trackId: string, weeklyHours: number): Promise<Plan> {
  const plan = buildLocally(profile, trackId, weeklyHours);
  const tasks = plan.stations.flatMap((s) => s.tasks.map((t) => ({ id: t.id, station: s.title, title: t.title, hours: t.hours, skills: t.skillIds.map(skillName), description: t.description, why: t.why })));
  const out = await callStructured({
    system: PLAN_SYSTEM,
    schema: PersonalizeSchema,
    effort: "low",
    maxTokens: 8000,
    content: JSON.stringify({
      track: TRACK_BY_ID[trackId].name,
      weeklyHours,
      studentSkills: profile.skills.map((s) => ({ name: s.name, level: s.level })),
      tasks,
    }),
  });
  const byId = new Map(out.tasks.map((t) => [t.id, t]));
  return {
    ...plan,
    engine: "claude",
    stations: plan.stations.map((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        const p = byId.get(t.id);
        return p ? { ...t, why: p.why || t.why, description: p.description || t.description } : t;
      }),
    })),
  };
}

export function buildPlan(profile: ProfileLike, trackId: string, weeklyHours: number, opts: { personalize?: boolean } = {}): Promise<Plan> {
  if (!opts.personalize) return Promise.resolve(buildLocally(profile, trackId, weeklyHours));
  return withFallback(() => buildWithClaude(profile, trackId, weeklyHours), () => buildLocally(profile, trackId, weeklyHours));
}

const VerifySchema = z.object({ verified: z.boolean(), note: z.string() });

const VERIFY_SYSTEM = `أنت "وكيل التعلّم والمتابعة" في منصة سِكّة. تتحقق من دليل إنجاز مهمة تعلّم قدّمه طالب.
اقبل الدليل إن كان معقولًا ومرتبطًا بالمهمة: رابط مستودع أو مشروع منشور للمشاريع، رابط تحقق للشهادات، أو شرح محدد لما تعلّمه (ليس عامًا أو منسوخًا من العنوان) للدورات والمصادر.
لا تستطيع فتح الروابط؛ احكم على الرابط من شكله وارتباطه بالمهمة.
note: جملة واحدة بالعربية للطالب — تشجيع عند القبول، أو ما ينقص بالضبط عند الرفض.`;

async function verifyWithClaude(task: PlanTask, evidence: string): Promise<Verification> {
  const out = await callStructured({
    system: VERIFY_SYSTEM,
    schema: VerifySchema,
    effort: "low",
    maxTokens: 2000,
    content: JSON.stringify({ task: { type: task.type, title: task.title, description: task.description, skills: task.skillIds.map(skillName) }, evidence }),
  });
  return { ...out, engine: "claude" };
}

export function verifyTask(task: PlanTask, evidence: string): Promise<Verification> {
  if (!evidence.trim()) return Promise.resolve({ verified: false, note: "أرفق رابطًا أو اكتب ما أنجزته.", engine: "local" });
  return withFallback(() => verifyWithClaude(task, evidence), () => verifyLocally(task, evidence));
}

