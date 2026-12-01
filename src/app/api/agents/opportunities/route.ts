// وكيل الفرص: الفرص مرتبة حسب تطابقها مع ملف الطالب، مع سبب الاقتراح والناقص.

import { NextResponse } from "next/server";
import { rankForProfile } from "@/agents/opportunities/agent";
import { parseMatchProfile } from "@/agents/opportunities/request";
import { bad, readJson } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await readJson<{ profile: unknown; explain?: boolean }>(req);
  const profile = parseMatchProfile(body?.profile);
  if (!profile) return bad("بيانات غير مكتملة");
  const matches = await rankForProfile(profile, { explain: body?.explain ?? true });
  return NextResponse.json({ matches });
}
