// وكيل الجاهزية: يحسب مؤشر الجاهزية ويرتّب الفجوات بالأولوية.
// الحساب نفسه ثابت (src/lib/readiness.ts) حتى يكون عادلًا وقابلًا للتفسير؛
// Claude يكتب فقط شرح «لماذا» لكل فجوة بلغة شخصية.

import "server-only";
import { z } from "zod";
import { callStructured, withFallback } from "@/lib/ai/claude";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { computeReadiness } from "@/lib/readiness";
import type { Profile, Readiness } from "@/lib/types";

type ProfileLike = Pick<Profile, "skills" | "projects" | "certificates" | "experiences">;

const WhySchema = z.object({
  gaps: z.array(z.object({ skillId: z.string(), why: z.string() })),
});

const SYSTEM = `أنت "وكيل الجاهزية" في منصة سِكّة. تشرح للطالب سبب أولوية كل فجوة في مساره.
اكتب لكل فجوة جملة واحدة قصيرة (أقل من 25 كلمة) بالعربية، ودودة ومحددة، تذكر لماذا تهم هذه المهارة لأصحاب العمل في هذا المسار وكيف يرتبط ذلك بمستوى الطالب الحالي.
لا تغيّر الأرقام ولا تضف فجوات جديدة.`;

async function explainWithClaude(base: Readiness, profile: ProfileLike): Promise<Readiness> {
  const top = base.gaps.slice(0, 6);
  if (top.length === 0) return base;
  const track = TRACK_BY_ID[base.trackId];
  const out = await callStructured({
    system: SYSTEM,
    schema: WhySchema,
    effort: "low",
    maxTokens: 4000,
    content: JSON.stringify({
      track: track.name,
      score: base.score,
      studentSkills: profile.skills.map((s) => ({ name: s.name, level: s.level })),
      projects: profile.projects.map((p) => p.title),
      gaps: top.map((g) => ({ skillId: g.skillId, name: g.name, current: g.current, target: g.target, priority: g.priority })),
    }),
  });
  const why = new Map(out.gaps.map((g) => [g.skillId, g.why]));
  return { ...base, gaps: base.gaps.map((g) => ({ ...g, why: why.get(g.skillId) || g.why })) };
}

export function assessReadiness(profile: ProfileLike, trackId: string, opts: { explain?: boolean } = {}): Promise<Readiness> {
  const base = computeReadiness(profile, trackId);
  if (!opts.explain) return Promise.resolve(base);
  return withFallback(() => explainWithClaude(base, profile), () => base);
}
