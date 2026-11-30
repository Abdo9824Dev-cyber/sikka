import { NextResponse } from "next/server";
import { getClaude, MODEL } from "@/lib/ai/claude";

export function GET() {
  const claude = Boolean(getClaude());
  return NextResponse.json({ engine: claude ? "claude" : "local", model: claude ? MODEL : null });
}
