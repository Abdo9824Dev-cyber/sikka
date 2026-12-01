// التحقق من مدخلات مسارات API لوكيل الفرص.
// أشد من isProfile العام: نتحقق من شكل المهارات ونضع حدًا لأحجامها،
// ولا نأخذ من ملف الطالب إلا ما تحتاجه المطابقة.

import "server-only";
import { z } from "zod";
import type { MatchProfile } from "@/lib/opportunities";

const SkillSchema = z.object({
  id: z.string().max(60),
  name: z.string().max(120),
  category: z.string().max(120),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  sources: z.array(z.enum(["cv", "github", "manual", "project", "certificate", "task"])).max(10),
});

export const MatchProfileSchema = z.object({
  skills: z.array(SkillSchema).max(200),
  status: z.enum(["student", "graduate"]).optional(),
  seeking: z.enum(["internship", "job"]).optional(),
  trackId: z.string().max(60).optional(),
});

/** يستخرج من الملف المرسل الحقول اللازمة للمطابقة فقط، أو null إن كان غير صالح */
export function parseMatchProfile(raw: unknown): MatchProfile | null {
  const r = MatchProfileSchema.safeParse(raw);
  return r.success ? r.data : null;
}
