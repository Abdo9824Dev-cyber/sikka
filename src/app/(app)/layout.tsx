"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Briefcase, Gauge, Route, User } from "lucide-react";
import { AssistantButton, AssistantPanel } from "@/components/Assistant";
import { useAppState } from "@/lib/store";

const NAV = [
  { href: "/profile", label: "ملفي", icon: User },
  { href: "/opportunities/match", label: "الفرص", icon: Briefcase },
  { href: "/plan", label: "خطتي", icon: Route },
  { href: "/journey", label: "رحلتي", icon: Gauge },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, account, hydrated } = useAppState();
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!account) router.replace("/signup?mode=login");
    else if (!profile) router.replace("/signup");
    else if (!profile.trackId) router.replace("/onboarding");
  }, [hydrated, account, profile, router]);

  if (!hydrated || !profile?.trackId) {
    return <main className="screen" aria-busy="true" />;
  }

  return (
    <>
      {children}
      <div className="bottom-nav">
        <nav aria-label="التنقل الرئيسي">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} className={`nav-item ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} aria-label={label}>
                <Icon size={19} />
                {active && <span>{label}</span>}
              </Link>
            );
          })}
          <AssistantButton onOpen={() => setAssistantOpen(true)} />
        </nav>
      </div>
      <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </>
  );
}
