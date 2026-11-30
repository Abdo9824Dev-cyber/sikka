// المساعد الذكي: يوجّه رسالة الطالب للوكيل المناسب.

import { NextResponse } from "next/server";
import { askAssistant, type AssistantInput } from "@/agents/master-agent";
import { bad, isProfile, readJson } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await readJson<AssistantInput>(req);
  if (!body || typeof body.message !== "string" || !body.message.trim() || !isProfile(body.profile)) return bad("بيانات غير مكتملة");
  if (body.message.length > 1000) return bad("الرسالة أطول من اللازم");
  const reply = await askAssistant({ ...body, history: Array.isArray(body.history) ? body.history : [], page: body.page ?? "" });
  return NextResponse.json(reply);
}
