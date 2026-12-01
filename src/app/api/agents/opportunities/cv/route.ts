// وكيل الفرص: مطابقة الفرص بسيرة ذاتية (PDF) دون تغيير ملف الطالب.
// الحد 4 ميجابايت لأن Vercel يرفض الطلبات الأكبر من 4.5 ميجابايت قبل وصولها للكود.

import { NextResponse } from "next/server";
import { matchWithCv } from "@/agents/opportunities/agent";
import { parseMatchProfile } from "@/agents/opportunities/request";
import { bad } from "@/lib/api";
import { CV_MAX_BYTES, cvTooLargeMessage } from "@/lib/opportunities";

export const runtime = "nodejs";
export const maxDuration = 120;

/** هامش لحقول الطلب الأخرى (الملف المهني وترويسات multipart) */
const FORM_OVERHEAD = 256 * 1024;

export async function POST(req: Request) {
  // رفض مبكر قبل قراءة الجسم إن كان الطلب أكبر من المسموح
  const length = Number(req.headers.get("content-length"));
  if (Number.isFinite(length) && length > CV_MAX_BYTES + FORM_OVERHEAD) return bad(cvTooLargeMessage(length), 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("طلب غير صالح");
  }

  const cv = form.get("cv");
  if (!(cv instanceof File) || cv.size === 0) return bad("أرفق ملف السيرة الذاتية (PDF).");
  if (cv.size > CV_MAX_BYTES) return bad(cvTooLargeMessage(cv.size), 413);
  if (cv.type !== "application/pdf" && !cv.name.toLowerCase().endsWith(".pdf")) return bad("السيرة يجب أن تكون ملف PDF.");

  let profileRaw: unknown;
  try {
    profileRaw = JSON.parse(String(form.get("profile") ?? ""));
  } catch {
    return bad("بيانات غير مكتملة");
  }
  const profile = parseMatchProfile(profileRaw);
  if (!profile) return bad("بيانات غير مكتملة");

  const bytes = new Uint8Array(await cv.arrayBuffer());
  // تحقق خفيف من أن المحتوى PDF فعلًا (يبدأ بـ %PDF)
  if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) return bad("الملف ليس PDF صالحًا.");

  return NextResponse.json(await matchWithCv(profile, { fileName: cv.name, bytes }));
}
