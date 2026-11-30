// وكيل المتابعة: التحقق من دليل الإنجاز.

import { NextResponse } from "next/server";
import { verifyTask } from "@/agents/learning-agent";
import { bad, readJson } from "@/lib/api";
import type { PlanTask } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readJson<{ task: PlanTask; evidence: string }>(req);
  if (!body?.task?.title || typeof body.evidence !== "string") return bad("بيانات غير مكتملة");
  if (body.evidence.length > 2000) return bad("الدليل أطول من اللازم");
  return NextResponse.json(await verifyTask(body.task, body.evidence));
}
