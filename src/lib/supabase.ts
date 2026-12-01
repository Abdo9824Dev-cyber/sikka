"use client";

// اتصال Supabase (قاعدة البيانات وتسجيل الدخول). يُفعَّل فقط عند وجود المتغيرين؛
// بدونهما تُحفظ الحسابات في المتصفح كما في الإصدار الأول.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const SUPABASE_ENABLED = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!SUPABASE_ENABLED) throw new Error("Supabase غير مفعّل");
  client ??= createClient(url!, anonKey!, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return client;
}

/** اسم الجدول الذي يحفظ حالة كل مستخدم (انظر supabase/schema.sql) */
export const STATE_TABLE = "user_state";
