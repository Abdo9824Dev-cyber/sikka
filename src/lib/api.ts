// أدوات مشتركة لمسارات API.

import "server-only";
import { NextResponse } from "next/server";
import { TRACK_BY_ID } from "./data/tracks";
import type { Profile } from "./types";

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export function isProfile(p: unknown): p is Profile {
  const x = p as Profile;
  return Boolean(x && Array.isArray(x.skills) && Array.isArray(x.projects) && Array.isArray(x.certificates) && Array.isArray(x.experiences));
}

export function isTrack(id: unknown): id is string {
  return typeof id === "string" && id in TRACK_BY_ID;
}
