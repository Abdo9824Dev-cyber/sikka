// المساعد الذكي (الوكيل الماستر): الواجهة الوحيدة التي يتحدث معها الطالب.
// يفهم الطلب، يختار الوكيل المناسب، يجمع النتائج، ولا يعدّل شيئًا إلا باقتراح يوافق عليه الطالب.

import "server-only";
import { z } from "zod";
import { callStructured, withFallback } from "@/lib/ai/claude";
import { LEVEL_LABEL, findSkill, skillName } from "@/lib/data/skills";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { estimateWeeks } from "@/lib/plan";
import { bandLabel, computeReadiness } from "@/lib/readiness";
import type { AssistantReply, ChatMessage, Level, Plan, Profile, Proposal, Readiness } from "@/lib/types";

export interface AssistantInput {
  message: string;
  history: ChatMessage[];
  page: string;
  profile: Profile;
  plan?: Plan;
}

const OPPORTUNITIES_SOON =
  "وكيل الفرص ما زال قيد التطوير، وسيقترح عليك قريبًا فرصًا بنسبة تطابقها مع ملفك. حتى ذلك الحين أستطيع أن أخبرك بفجواتك لأي مسار أو أعدّل خطتك.";

function nextTask(plan?: Plan) {
  for (const st of plan?.stations ?? []) {
    const t = st.tasks.find((x) => x.status === "todo");
    if (t) return { station: st, task: t };
  }
  return null;
}

// ───────────── المنطق المحلي (توجيه بالكلمات المفتاحية) ─────────────

const AR_DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
function parseNumber(text: string): number | null {
  const m = text.replace(/[٠-٩]/g, (d) => AR_DIGITS[d]).match(/\d+/);
  return m ? Number(m[0]) : null;
}

function readinessText(r: Readiness): string {
  const track = TRACK_BY_ID[r.trackId];
  const top = r.gaps.slice(0, 3);
  if (top.length === 0) return `مؤشرك لمسار ${track.name} هو ${r.score} من 100 (${bandLabel(r.band)}). لا توجد فجوات مهارية؛ ركّز على المشاريع والشهادات.`;
  return [
    `مؤشرك لمسار ${track.name} هو ${r.score} من 100 (${bandLabel(r.band)}).`,
    "أهم ما ينقصك حسب الأولوية:",
    ...top.map((g, i) => `${i + 1}. ${g.name}: ${g.current} من ${g.target} (+${g.impact} على مؤشرك)`),
  ].join("\n");
}

function routeLocally(input: AssistantInput): AssistantReply {
  const msg = input.message.trim();
  const { profile, plan } = input;
  const trackId = profile.trackId;
  const readiness = trackId ? computeReadiness(profile, trackId) : null;

  // الفرص والوظائف
  if (/(وظيف|فرص|فرصة|إعلان|اعلان|تقديم|أتقدم|اتقدم)/.test(msg) && !/(جاهز.*لهذه|ينقصني)/.test(msg)) {
    return { agent: "opportunities", text: OPPORTUNITIES_SOON, engine: "local" };
  }

  // تعديل الوقت والخطة
  if (/(ساع|وقت|مشغول|اختبار|ضغط|أجّل|اجل|خفّف|خفف)/.test(msg) && plan) {
    const n = parseNumber(msg);
    const hours = n && n > 0 && n <= 40 ? n : Math.max(2, Math.round(plan.weeklyHours / 3));
    if (hours !== plan.weeklyHours) {
      const before = estimateWeeks(plan);
      const after = estimateWeeks({ ...plan, weeklyHours: hours });
      const proposal: Proposal = {
        kind: "set_weekly_hours",
        hours,
        summary: [`الساعات الأسبوعية من ${plan.weeklyHours} إلى ${hours}`, `المدة المتوقعة للخطة من ${before} إلى ${after} أسبوع`],
      };
      return { agent: "learning", text: "بالتوفيق! هذا اقتراح لتخفيف خطتك:", proposal, engine: "local" };
    }
  }

  // إضافة مهارة أو تعديل مستواها
  const skillMention = msg.match(/(?:أعرف|اعرف|أجيد|اجيد|عندي|أضف|اضف)\s+([^\s،,.]+)/);
  if (skillMention) {
    const def = findSkill(skillMention[1]);
    if (def) {
      const level: Level = /متقدم|ممتاز|محترف/.test(msg) ? 3 : /مبتدئ|بسيط|قليل/.test(msg) ? 1 : 2;
      const proposal: Proposal = {
        kind: "set_skill_level",
        skillId: def.id,
        level,
        summary: [`إضافة ${def.name} إلى ملفك بمستوى ${LEVEL_LABEL[level]}`, "سيُعاد حساب مؤشرك فورًا"],
      };
      return { agent: "profile", text: `فهمت أنك تعرف ${def.name}. هل أضيفها لملفك؟`, proposal, engine: "local" };
    }
  }

  // الفجوات والجاهزية
  if (/(ينقص|فجو|جاهز|مؤشر|مستواي|ضعيف)/.test(msg) && readiness) {
    const top = readiness.gaps[0];
    const inPlan = top && plan?.stations.some((s) => s.tasks.some((t) => t.skillIds.includes(top.skillId) && t.status === "todo"));
    const proposal: Proposal | undefined =
      top && plan && !inPlan ? { kind: "add_gap_to_plan", skillId: top.skillId, summary: [`إضافة ${top.name} إلى خطتك`] } : undefined;
    return { agent: "readiness", text: readinessText(readiness), proposal, engine: "local" };
  }

  // الخطة والخطوة التالية
  if (/(خطت|خطة|التالي|أبدأ|ابدأ|أذاكر|اذاكر|أتعلم|اتعلم)/.test(msg)) {
    const next = nextTask(plan);
    if (!next) return { agent: "learning", text: "لا توجد مهام متبقية في خطتك. أحسنت! هل أعيد بناء الخطة لمستوى أعلى؟", proposal: plan ? { kind: "rebuild_plan", summary: ["خطة جديدة من فجواتك الحالية"] } : undefined, engine: "local" };
    return {
      agent: "learning",
      text: `خطوتك التالية في محطة «${next.station.title}»: ${next.task.title} (قرابة ${next.task.hours} ساعات، +${next.task.impact} على مؤشرك).\nلماذا؟ ${next.task.why}`,
      engine: "local",
    };
  }

  // الملف والمهارات
  if (/(مهار|سيرت|سيرة|ملفي|راجع|github)/i.test(msg)) {
    const strong = profile.skills.filter((s) => s.level >= 2).map((s) => s.name);
    return {
      agent: "profile",
      text: `في ملفك ${profile.skills.length} مهارة و${profile.projects.length} مشروع. أقوى مهاراتك: ${strong.slice(0, 5).join("، ") || "لا يوجد بعد"}.\nإن كانت هناك مهارة تعرفها ولم تظهر، اكتب مثلًا: «أعرف Docker بمستوى متوسط».`,
      engine: "local",
    };
  }

  return {
    agent: "master",
    text: "أستطيع مساعدتك في:\n• معرفة ما ينقصك لمسارك\n• خطوتك التالية في الخطة\n• تعديل ساعاتك الأسبوعية\n• إضافة مهارة لملفك",
    engine: "local",
  };
}

// ───────────── نسخة Claude ─────────────

const ReplySchema = z.object({
  agent: z.enum(["profile", "readiness", "learning", "opportunities", "master"]),
  text: z.string(),
  proposal: z
    .object({
      kind: z.enum(["set_weekly_hours", "add_gap_to_plan", "set_skill_level", "rebuild_plan"]),
      hours: z.number().int().nullable(),
      skillId: z.string().nullable(),
      level: z.number().int().nullable(),
      summary: z.array(z.string()),
    })
    .nullable(),
});

const SYSTEM = `أنت "المساعد الذكي" في منصة سِكّة، منصة ترافق طلاب الحاسب من اكتشاف مهاراتهم حتى فرصتهم.
أنت الواجهة الوحيدة للطالب، وخلفك وكلاء متخصصون؛ بياناتهم مرفقة لك في السياق:
- profile: وكيل الملف المهني (المهارات ومستوياتها ومصادرها، المشاريع، الشهادات).
- readiness: وكيل الجاهزية (المؤشر 0–100 والفجوات بالأولوية).
- learning: وكيل التعلّم والمتابعة (الخطة، المحطات، المهام، الساعات الأسبوعية).
- opportunities: وكيل الفرص — قيد التطوير. إن سأل الطالب عن وظائف أو فرص محددة فاعتذر بلطف وقل إنه قريبًا، واعرض ما تستطيعه الآن.

القواعد:
- اختر في agent الوكيل الذي يجيب فعلًا، أو master للتحية والأسئلة العامة.
- اعتمد على الأرقام في السياق فقط ولا تخترع أرقامًا أو فرصًا أو روابط.
- الطالب هو من يقرر: لا تقل إنك عدّلت شيئًا. إن كان الطلب يستدعي تعديلًا فاقترحه في proposal فقط:
  • set_weekly_hours مع hours (1–40)
  • add_gap_to_plan مع skillId من الفجوات
  • set_skill_level مع skillId من القاموس و level (1 مبتدئ، 2 متوسط، 3 متقدم) عندما يذكر الطالب مهارة يعرفها
  • rebuild_plan لإعادة بناء الخطة
  summary: 1–3 نقاط قصيرة تصف التعديل.
- إن لم يلزم تعديل فاجعل proposal = null.
- اكتب بالعربية، بإيجاز (أقل من 80 كلمة)، بنبرة ودودة ومشجعة، وكل اقتراح يشرح «لماذا».`;

async function routeWithClaude(input: AssistantInput): Promise<AssistantReply> {
  const { profile, plan } = input;
  const readiness = profile.trackId ? computeReadiness(profile, profile.trackId) : null;
  const next = nextTask(plan);
  const context = {
    page: input.page,
    student: { name: profile.name, status: profile.status, seeking: profile.seeking },
    track: profile.trackId ? TRACK_BY_ID[profile.trackId]?.name : null,
    profile: {
      skills: profile.skills.map((s) => ({ id: s.id, name: s.name, level: s.level, sources: s.sources })),
      projects: profile.projects.map((p) => p.title),
      certificates: profile.certificates.map((c) => c.title),
    },
    readiness: readiness && {
      score: readiness.score,
      band: bandLabel(readiness.band),
      gaps: readiness.gaps.slice(0, 6).map((g) => ({ skillId: g.skillId, name: g.name, current: g.current, target: g.target, impact: g.impact })),
    },
    learning: plan && {
      weeklyHours: plan.weeklyHours,
      weeksLeft: estimateWeeks(plan),
      next: next && { station: next.station.title, task: next.task.title, hours: next.task.hours, impact: next.task.impact },
      stations: plan.stations.map((s) => ({ title: s.title, done: s.tasks.filter((t) => t.status === "done").length, total: s.tasks.length })),
    },
  };
  const history = input.history.slice(-8).map((m) => `${m.role === "user" ? "الطالب" : "المساعد"}: ${m.text}`).join("\n");

  const out = await callStructured({
    system: SYSTEM,
    schema: ReplySchema,
    effort: "low",
    maxTokens: 4000,
    content: `السياق:\n${JSON.stringify(context)}\n\nالمحادثة السابقة:\n${history || "(لا يوجد)"}\n\nرسالة الطالب الآن:\n${input.message}`,
  });

  return { agent: out.agent, text: out.text, proposal: toProposal(out.proposal, input), engine: "claude" };
}

/** يتحقق من اقتراح Claude قبل عرضه على الطالب */
function toProposal(p: z.infer<typeof ReplySchema>["proposal"], input: AssistantInput): Proposal | undefined {
  if (!p) return undefined;
  const summary = p.summary.slice(0, 3);
  switch (p.kind) {
    case "set_weekly_hours":
      return p.hours && p.hours >= 1 && p.hours <= 40 && input.plan ? { kind: p.kind, hours: p.hours, summary } : undefined;
    case "add_gap_to_plan":
      return p.skillId && input.plan ? { kind: p.kind, skillId: p.skillId, summary } : undefined;
    case "set_skill_level": {
      const def = p.skillId ? findSkill(p.skillId) : undefined;
      const level = p.level as Level;
      return def && [1, 2, 3].includes(level) ? { kind: p.kind, skillId: def.id, level, summary: summary.length ? summary : [`${skillName(def.id)}: ${LEVEL_LABEL[level]}`] } : undefined;
    }
    case "rebuild_plan":
      return input.profile.trackId ? { kind: p.kind, summary } : undefined;
  }
}

export function askAssistant(input: AssistantInput): Promise<AssistantReply> {
  return withFallback(() => routeWithClaude(input), () => routeLocally(input));
}
