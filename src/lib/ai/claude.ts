// اتصال Claude المشترك بين الوكلاء.
// إن لم يوجد مفتاح، أو فشل الطلب، يعود كل وكيل إلى منطقه المحلي.

import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export const MODEL = process.env.SIKKA_MODEL || "claude-opus-5-5";

let client: Anthropic | null | undefined;

/** يعيد عميل Claude إن وُجدت بيانات اعتماد، وإلا null */
export function getClaude(): Anthropic | null {
  if (client !== undefined) return client;
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  client = hasKey ? new Anthropic({ maxRetries: 2, timeout: 90_000 }) : null;
  return client;
}

export class ClaudeUnavailable extends Error {}

interface StructuredCall<S extends z.ZodType> {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[] | string;
  schema: S;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}

/**
 * طلب واحد يعيد JSON مطابقًا للمخطط (Structured Outputs).
 * يرمي ClaudeUnavailable عند غياب المفتاح أو الرفض أو فشل التحليل، ليعود الوكيل للمنطق المحلي.
 */
export async function callStructured<S extends z.ZodType>({
  system,
  content,
  schema,
  effort = "low",
  maxTokens = 16000,
}: StructuredCall<S>): Promise<z.infer<S>> {
  const claude = getClaude();
  if (!claude) throw new ClaudeUnavailable("لا يوجد مفتاح Claude");

  try {
    const response = await claude.beta.messages.parse({
      model: MODEL,
      max_tokens: maxTokens,
      // عند رفض النموذج للطلب لأسباب أمان، يعيد الخادم المحاولة على نموذج بديل مناسب
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages: [{ role: "user", content }],
    });

    if (response.stop_reason === "refusal") throw new ClaudeUnavailable("رفض النموذج الطلب");
    if (response.stop_reason === "max_tokens") throw new ClaudeUnavailable("انقطع الرد قبل اكتماله");
    if (response.parsed_output == null) throw new ClaudeUnavailable("تعذّر تحليل الرد");
    return response.parsed_output as z.infer<S>;
  } catch (error) {
    if (error instanceof ClaudeUnavailable) throw error;
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("[sikka] مفتاح Claude غير صالح");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("[sikka] تجاوز حد الطلبات في Claude");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`[sikka] خطأ من Claude API (${error.status}):`, error.message);
    } else {
      console.error("[sikka] تعذّر الاتصال بـ Claude:", error);
    }
    throw new ClaudeUnavailable("فشل طلب Claude");
  }
}

/** يشغّل نسخة Claude من الوكيل، ويعود للنسخة المحلية عند أي تعذّر */
export async function withFallback<T>(viaClaude: () => Promise<T>, local: () => T | Promise<T>): Promise<T> {
  if (!getClaude()) return local();
  try {
    return await viaClaude();
  } catch (error) {
    if (error instanceof ClaudeUnavailable) return local();
    throw error;
  }
}
