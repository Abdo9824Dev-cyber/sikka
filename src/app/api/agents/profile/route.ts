// وكيل الملف المهني: يستقبل السيرة (PDF) و/أو اسم GitHub و/أو إدخالًا يدويًا.

import { NextResponse } from "next/server";
import { analyzeProfile, type ManualInput, type ProfileInput } from "@/agents/profile-agent";
import { bad } from "@/lib/api";
import { fetchGithubSummary, normalizeGithubUsername } from "@/lib/github";
import { rankTracks } from "@/lib/readiness";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_CV_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("طلب غير صالح");
  }

  const input: ProfileInput = {};
  const warnings: string[] = [];

  const cv = form.get("cv");
  if (cv instanceof File && cv.size > 0) {
    if (cv.size > MAX_CV_BYTES) return bad("حجم السيرة أكبر من 8 ميجابايت");
    if (cv.type !== "application/pdf" && !cv.name.toLowerCase().endsWith(".pdf")) return bad("السيرة يجب أن تكون ملف PDF");
    input.cv = { fileName: cv.name, bytes: new Uint8Array(await cv.arrayBuffer()) };
  }

  const ghRaw = form.get("github");
  if (typeof ghRaw === "string" && ghRaw.trim()) {
    const username = normalizeGithubUsername(ghRaw);
    if (!username) return bad("اسم مستخدم GitHub غير صالح");
    try {
      input.github = await fetchGithubSummary(username);
    } catch (e) {
      warnings.push(e instanceof Error ? e.message : "تعذّرت قراءة GitHub");
    }
  }

  const manualRaw = form.get("manual");
  if (typeof manualRaw === "string" && manualRaw.trim()) {
    try {
      const m = JSON.parse(manualRaw) as ManualInput;
      if (m.skills?.length || m.notes?.trim()) input.manual = { skills: m.skills ?? [], notes: m.notes ?? "" };
    } catch {
      return bad("بيانات الإدخال اليدوي غير صالحة");
    }
  }

  if (!input.cv && !input.github && !input.manual) {
    return bad(warnings[0] ?? "أضف مصدرًا واحدًا على الأقل: السيرة أو GitHub أو إدخالًا يدويًا");
  }

  const extraction = await analyzeProfile(input);
  const tracks = rankTracks({ ...extraction });
  return NextResponse.json({ extraction, tracks, warnings, github: input.github?.username ?? null });
}
