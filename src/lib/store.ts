"use client";

// حالة التطبيق والحسابات.
// - مع Supabase: تسجيل دخول حقيقي، وبيانات كل مستخدم محفوظة في قاعدة البيانات.
// - بدونه: الحسابات محفوظة في هذا المتصفح فقط (للتجربة المحلية).
// في الحالتين: تسجيل الخروج لا يحذف شيئًا، وتعود بياناتك عند الدخول مرة أخرى.

import { useSyncExternalStore } from "react";
import { STATE_TABLE, SUPABASE_ENABLED, supabase } from "./supabase";
import type { AssistantReply, ChatMessage, Plan, Profile, Readiness, Verification } from "./types";

export interface AppState {
  profile?: Profile;
  plan?: Plan;
  /** آخر نتيجة من وكيل الجاهزية (مع الشرح) */
  readiness?: Readiness;
  /** المؤشر قبل آخر تحديث، لإظهار «+6 منذ آخر تحديث» */
  previousScore?: number;
  chat: ChatMessage[];
}

export interface Account {
  id: string;
  email: string;
}

const EMPTY: AppState = { chat: [] };

let state: AppState = EMPTY;
let account: Account | null = null;
let ready = false;
let initStarted = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// ───────────── التخزين المحلي ─────────────

const LOCAL_ACCOUNTS = "sikka:accounts";
const LOCAL_SESSION = "sikka:session";
const LEGACY_KEY = "sikka:v1";
const stateKey = (email: string) => `sikka:state:${email}`;

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // التخزين غير متاح (وضع التصفح الخاص مثلًا): نكمل بالحالة في الذاكرة
  }
}

function removeKey(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

async function hashPassword(email: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`sikka:${email}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type LocalAccounts = Record<string, { hash: string | null }>;

/** ينقل بيانات الإصدار الأول (بدون حسابات) إلى حساب محلي باسم بريد الطالب */
function migrateLegacy() {
  const legacy = readJson<AppState>(LEGACY_KEY);
  if (!legacy?.profile?.email) return;
  const email = legacy.profile.email;
  const accounts = readJson<LocalAccounts>(LOCAL_ACCOUNTS) ?? {};
  // بلا كلمة مرور: أول كلمة مرور يدخل بها تصبح كلمته
  if (!accounts[email]) accounts[email] = { hash: null };
  writeJson(LOCAL_ACCOUNTS, accounts);
  writeJson(stateKey(email), { ...EMPTY, ...legacy });
  writeJson(LOCAL_SESSION, { id: email, email });
  removeKey(LEGACY_KEY);
}

// ───────────── قاعدة البيانات ─────────────

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveChain: Promise<void> = Promise.resolve();

async function saveRemote(acc: Account, data: AppState) {
  const { error } = await supabase()
    .from(STATE_TABLE)
    .upsert({ user_id: acc.id, data, updated_at: new Date().toISOString() });
  if (error) console.error("[sikka] تعذّر حفظ البيانات:", error.message);
}

async function loadRemote(acc: Account): Promise<AppState> {
  const { data, error } = await supabase().from(STATE_TABLE).select("data").eq("user_id", acc.id).maybeSingle();
  if (error) {
    console.error("[sikka] تعذّر تحميل البيانات:", error.code, error.message);
    // 42501 / 42P01: الجدول غير موجود أو بلا صلاحيات (شغّل supabase/schema.sql)
    const hint = error.code === "42501" || error.code === "42P01" ? " (إعداد قاعدة البيانات ناقص)" : "";
    throw new Error(`تعذّر تحميل بياناتك${hint}`);
  }
  return { ...EMPTY, ...((data?.data as AppState | undefined) ?? {}) };
}

function persist() {
  if (!account) return;
  const acc = account;
  if (SUPABASE_ENABLED) {
    writeJson(stateKey(acc.email), state); // نسخة سريعة للعرض قبل وصول قاعدة البيانات
    if (saveTimer) clearTimeout(saveTimer);
    const snapshot = state;
    saveTimer = setTimeout(() => {
      saveChain = saveChain.then(() => saveRemote(acc, snapshot));
    }, 600);
  } else {
    writeJson(stateKey(acc.email), state);
  }
}

/** ينتظر اكتمال آخر حفظ (قبل تسجيل الخروج مثلًا) */
async function flush() {
  if (saveTimer && account && SUPABASE_ENABLED) {
    clearTimeout(saveTimer);
    saveTimer = null;
    const acc = account;
    const snapshot = state;
    saveChain = saveChain.then(() => saveRemote(acc, snapshot));
  }
  await saveChain;
}

// ───────────── التهيئة ─────────────

async function init() {
  if (initStarted || typeof window === "undefined") return;
  initStarted = true;
  try {
    if (SUPABASE_ENABLED) {
      const { data } = await supabase().auth.getSession();
      const user = data.session?.user;
      if (user?.email) {
        account = { id: user.id, email: user.email };
        state = readJson<AppState>(stateKey(user.email)) ?? EMPTY;
        emit();
        state = await loadRemote(account);
      }
    } else {
      migrateLegacy();
      const session = readJson<Account>(LOCAL_SESSION);
      if (session) {
        account = session;
        state = { ...EMPTY, ...(readJson<AppState>(stateKey(session.email)) ?? {}) };
      }
    }
  } catch (e) {
    console.error("[sikka]", e);
  } finally {
    ready = true;
    emit();
  }
}

// ───────────── الواجهة العامة ─────────────

export function getState(): AppState {
  return state;
}

export function getAccount(): Account | null {
  return account;
}

export function setState(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const patch = typeof update === "function" ? update(state) : update;
  state = { ...state, ...patch };
  persist();
  emit();
}

const normalizeEmail = (e: string) => e.trim().toLowerCase();

const AUTH_ERRORS: Record<string, string> = {
  "Invalid login credentials": "البريد أو كلمة المرور غير صحيحة.",
  "User already registered": "يوجد حساب بهذا البريد. سجّل الدخول بدلًا من ذلك.",
  "Email not confirmed": "أكّد بريدك أولًا من الرسالة التي وصلتك، ثم سجّل الدخول.",
};
const authError = (msg: string) =>
  AUTH_ERRORS[msg] ?? (/fetch|network/i.test(msg) ? "تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى." : msg);

export type SignUpResult = { ok: true } | { ok: false; error: string } | { ok: "confirm-email" };

/** إنشاء حساب جديد مع ملف الطالب الأولي */
export async function signUp(emailRaw: string, password: string, profile: Profile): Promise<SignUpResult> {
  const email = normalizeEmail(emailRaw);
  const initial: AppState = { ...EMPTY, profile: { ...profile, email } };

  if (SUPABASE_ENABLED) {
    const { data, error } = await supabase()
      .auth.signUp({ email, password, options: { data: { name: profile.name }, emailRedirectTo: `${window.location.origin}/signup?mode=login` } });
    if (error) return { ok: false, error: authError(error.message) };
    // تأكيد البريد مفعّل في Supabase: لا توجد جلسة بعد. نحفظ الملف محليًا حتى أول دخول.
    if (!data.session || !data.user) {
      writeJson(stateKey(email), initial);
      return { ok: "confirm-email" };
    }
    account = { id: data.user.id, email };
    state = initial;
    await saveRemote(account, state);
  } else {
    const accounts = readJson<LocalAccounts>(LOCAL_ACCOUNTS) ?? {};
    if (accounts[email]) return { ok: false, error: AUTH_ERRORS["User already registered"] };
    accounts[email] = { hash: await hashPassword(email, password) };
    writeJson(LOCAL_ACCOUNTS, accounts);
    account = { id: email, email };
    writeJson(LOCAL_SESSION, account);
    state = initial;
    persist();
  }
  emit();
  return { ok: true };
}

export async function signIn(emailRaw: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normalizeEmail(emailRaw);

  if (SUPABASE_ENABLED) {
    const { data, error } = await supabase().auth.signInWithPassword({ email, password });
    if (error || !data.user) return { ok: false, error: authError(error?.message ?? "") };
    account = { id: data.user.id, email };
    let loaded = await loadRemote(account);
    // أول دخول بعد تأكيد البريد: نرفع الملف الذي حُفظ عند التسجيل
    if (!loaded.profile) {
      const pending = readJson<AppState>(stateKey(email));
      if (pending?.profile) {
        loaded = pending;
        await saveRemote(account, loaded);
      }
    }
    state = loaded;
  } else {
    const accounts = readJson<LocalAccounts>(LOCAL_ACCOUNTS) ?? {};
    const entry = accounts[email];
    if (!entry) return { ok: false, error: "لا يوجد حساب بهذا البريد على هذا الجهاز." };
    const hash = await hashPassword(email, password);
    if (entry.hash === null) {
      accounts[email] = { hash };
      writeJson(LOCAL_ACCOUNTS, accounts);
    } else if (entry.hash !== hash) {
      return { ok: false, error: AUTH_ERRORS["Invalid login credentials"] };
    }
    account = { id: email, email };
    writeJson(LOCAL_SESSION, account);
    state = { ...EMPTY, ...(readJson<AppState>(stateKey(email)) ?? {}) };
  }
  emit();
  return { ok: true };
}

/** تسجيل الخروج فقط: البيانات تبقى محفوظة */
export async function signOut() {
  await flush();
  if (SUPABASE_ENABLED) {
    if (account) removeKey(stateKey(account.email)); // النسخة المؤقتة فقط؛ الأصل في قاعدة البيانات
    await supabase().auth.signOut();
  } else {
    removeKey(LOCAL_SESSION);
  }
  account = null;
  state = EMPTY;
  emit();
}

/** حذف بيانات الحساب نهائيًا ثم الخروج */
export async function deleteMyData() {
  if (!account) return;
  const acc = account;
  if (saveTimer) clearTimeout(saveTimer);
  if (SUPABASE_ENABLED) {
    const { error } = await supabase().from(STATE_TABLE).delete().eq("user_id", acc.id);
    if (error) throw new Error("تعذّر حذف بياناتك");
    removeKey(stateKey(acc.email));
    await supabase().auth.signOut();
  } else {
    const accounts = readJson<LocalAccounts>(LOCAL_ACCOUNTS) ?? {};
    delete accounts[acc.email];
    writeJson(LOCAL_ACCOUNTS, accounts);
    removeKey(stateKey(acc.email));
    removeKey(LOCAL_SESSION);
  }
  account = null;
  state = EMPTY;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void init();
  return () => listeners.delete(listener);
}

/** الحالة + الحساب الحالي. hydrated = false حتى نعرف من المستخدم ونحمّل بياناته */
export function useAppState(): AppState & { hydrated: boolean; account: Account | null } {
  const s = useSyncExternalStore(subscribe, getState, () => EMPTY);
  const acc = useSyncExternalStore(subscribe, getAccount, () => null);
  const hydrated = useSyncExternalStore(subscribe, () => ready, () => false);
  return { ...s, hydrated, account: acc };
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "حدث خطأ غير متوقع");
  return data as T;
}

export const api = {
  readiness: (profile: Profile, trackId: string) => post<Readiness>("/api/agents/readiness", { profile, trackId }),
  plan: (profile: Profile, trackId: string, weeklyHours: number) => post<Plan>("/api/agents/learning/plan", { profile, trackId, weeklyHours }),
  verify: (task: Plan["stations"][number]["tasks"][number], evidence: string) => post<Verification>("/api/agents/learning/verify", { task, evidence }),
  assistant: (body: { message: string; history: ChatMessage[]; page: string; profile: Profile; plan?: Plan }) =>
    post<AssistantReply>("/api/assistant", body),
};
