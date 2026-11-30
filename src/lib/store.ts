"use client";

// حالة التطبيق في المتصفح (الإصدار الأول بلا قاعدة بيانات): تُحفظ في localStorage.

import { useSyncExternalStore } from "react";
import type { ChatMessage, Plan, Profile, Readiness } from "./types";

export interface AppState {
  profile?: Profile;
  plan?: Plan;
  /** آخر نتيجة من وكيل الجاهزية (مع الشرح) */
  readiness?: Readiness;
  /** المؤشر قبل آخر تحديث، لإظهار «+6 منذ آخر تحديث» */
  previousScore?: number;
  chat: ChatMessage[];
}

const KEY = "sikka:v1";
const EMPTY: AppState = { chat: [] };

let state: AppState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as AppState) };
  } catch {
    state = EMPTY;
  }
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // التخزين غير متاح (وضع التصفح الخاص مثلًا): نكمل بالحالة في الذاكرة
  }
}

export function getState(): AppState {
  load();
  return state;
}

export function setState(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  load();
  const patch = typeof update === "function" ? update(state) : update;
  state = { ...state, ...patch };
  persist();
  listeners.forEach((l) => l());
}

export function resetState() {
  state = EMPTY;
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** يعيد الحالة، و hydrated = false قبل قراءة التخزين في المتصفح */
export function useAppState(): AppState & { hydrated: boolean } {
  const s = useSyncExternalStore(subscribe, getState, () => EMPTY);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return { ...s, hydrated };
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
  verify: (task: Plan["stations"][number]["tasks"][number], evidence: string) =>
    post<import("./types").Verification>("/api/agents/learning/verify", { task, evidence }),
  assistant: (body: { message: string; history: ChatMessage[]; page: string; profile: Profile; plan?: Plan }) =>
    post<import("./types").AssistantReply>("/api/assistant", body),
};
