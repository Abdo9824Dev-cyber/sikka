// وكيل الجاهزية: المؤشر والفجوات بالأولوية مع شرح «لماذا».

import { NextResponse } from "next/server";
import { assessReadiness } from "@/agents/readiness-agent";
import { bad, isProfile, isTrack, readJson } from "@/lib/api";
import type { Profile } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readJson<{ profile: Profile; trackId: string; explain?: boolean }>(req);
  if (!body || !isProfile(body.profile) || !isTrack(body.trackId)) return bad("بيانات غير مكتملة");
  const readiness = await assessReadiness(body.profile, body.trackId, { explain: body.explain ?? true });
  return NextResponse.json(readiness);
}
