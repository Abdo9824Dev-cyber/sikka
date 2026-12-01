// وكيل الفرص: تحليل إعلان خارجي يلصقه الطالب (نص الإعلان).

import { NextResponse } from "next/server";
import { analyzeAd } from "@/agents/opportunities/agent";
import { parseMatchProfile } from "@/agents/opportunities/request";
import { bad, readJson } from "@/lib/api";
import { AD_MAX_CHARS, AD_MIN_CHARS } from "@/lib/opportunities";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await readJson<{ profile: unknown; adText?: unknown }>(req);
  const profile = parseMatchProfile(body?.profile);
  if (!profile || typeof body?.adText !== "string") return bad("بيانات غير مكتملة");
  const adText = body.adText.trim();
  if (adText.length < AD_MIN_CHARS) return bad("الصق نص الإعلان كاملًا (المسمى والمتطلبات)، لا الرابط فقط.");
  if (adText.length > AD_MAX_CHARS) return bad(`نص الإعلان أطول من ${AD_MAX_CHARS} حرف. احذف الأجزاء غير المتعلقة بالمتطلبات.`);
  return NextResponse.json(await analyzeAd(profile, adText));
}
