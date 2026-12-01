"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAppState } from "@/lib/store";

/** يوجّه الطالب حسب حالته: تسجيل، أو إكمال الملف، أو رحلته */
export function useStartHref() {
  const { profile, account, hydrated } = useAppState();
  if (!hydrated || !account || !profile) return "/signup";
  return profile.trackId ? "/journey" : "/onboarding";
}

export function StartButton({ className = "btn light", children }: { className?: string; children?: React.ReactNode }) {
  const href = useStartHref();
  return (
    <Link href={href} className={className}>
      {children ?? "اكتشف جاهزيتك مجانًا"}
      <ArrowLeft size={18} />
    </Link>
  );
}

export function LoginLink() {
  const { profile, account, hydrated } = useAppState();
  const signedIn = hydrated && account && profile;
  const href = signedIn ? (profile.trackId ? "/journey" : "/onboarding") : "/signup?mode=login";
  return (
    <Link href={href} className="btn soft sm">
      {signedIn ? "رحلتي" : "تسجيل الدخول"}
    </Link>
  );
}
