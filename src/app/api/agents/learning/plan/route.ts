// وكيل التعلّم: بناء خارطة التعلّم.

import { NextResponse } from "next/server";
import { buildPlan } from "@/agents/learning-agent";
import { bad, isProfile, isTrack, readJson } from "@/lib/api";
import type { Profile } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await readJson<{ profile: Profile; trackId: string; weeklyHours?: number }>(req);
  if (!body || !isProfile(body.profile) || !isTrack(body.trackId)) return bad("بيانات غير مكتملة");
  const hours = Math.min(40, Math.max(1, Math.round(body.weeklyHours ?? 6)));
  const plan = await buildPlan(body.profile, body.trackId, hours, { personalize: true });
  return NextResponse.json(plan);
}
