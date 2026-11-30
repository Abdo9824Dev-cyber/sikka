"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, Clock, Plus, Check } from "lucide-react";
import { RailLines } from "@/components/RailLines";
import { ReadinessSheet } from "@/components/ReadinessSheet";
import { Ring } from "@/components/Ring";
import { ThemeToggle } from "@/components/ThemeToggle";
import { applyProposal } from "@/lib/actions";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { BANDS, bandLabel, computeReadiness } from "@/lib/readiness";
import { useAppState } from "@/lib/store";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "صباح الخير" : "مساء الخير";
}

export default function Journey() {
  const { profile, plan, readiness: stored, previousScore } = useAppState();
  const [detailOpen, setDetailOpen] = useState(false);

  const readiness = useMemo(
    () => (profile?.trackId && stored?.trackId === profile.trackId ? stored : profile?.trackId ? computeReadiness(profile, profile.trackId) : null),
    [profile, stored],
  );
  if (!profile || !readiness) return null;

  const track = TRACK_BY_ID[readiness.trackId];
  const band = BANDS.find((b) => b.band === readiness.band)!;
  const delta = previousScore !== undefined ? readiness.score - previousScore : 0;

  const n = (() => {
    for (const [i, st] of (plan?.stations ?? []).entries()) {
      const t = st.tasks.find((x) => x.status === "todo");
      if (t) return { title: t.title, hours: t.hours, impact: t.impact, stationIndex: i + 1 };
    }
    return null;
  })();

  const inPlan = (skillId: string) => plan?.stations.some((s) => s.tasks.some((t) => t.status === "todo" && t.skillIds.includes(skillId)));

  return (
    <main className="screen">
      <header className="topbar">
        <div className="row">
          <span className="icon-btn" style={{ fontWeight: 800 }}>{profile.name.trim()[0]}</span>
          <div>
            <div className="muted tiny">{greeting()}</div>
            <h2>رحلتك يا {profile.name.split(" ")[0]}</h2>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <div className="stack">
        <section className="card featured" style={{ minHeight: 190 }}>
          <RailLines style={{ bottom: -10, left: -30, opacity: 0.8 }} />
          <div className="row between" style={{ alignItems: "flex-start", position: "relative" }}>
            <div className="stack" style={{ gap: 6 }}>
              <span className="small" style={{ opacity: 0.85 }}>جاهزيتك لمسار</span>
              <h2>{track.name}</h2>
              <span className="chip" style={{ background: "var(--cream)", color: "var(--black)", alignSelf: "flex-start" }}>
                <span className="dot" style={{ background: band.color }} /> {bandLabel(readiness.band)}
              </span>
              {delta !== 0 && (
                <span className="small" style={{ fontWeight: 700 }}>
                  <span className="ltr">{delta > 0 ? `+${delta}` : delta}</span> منذ آخر تحديث
                </span>
              )}
            </div>
            <Ring score={readiness.score} />
          </div>
          <button className="btn light sm" style={{ marginTop: 14, position: "relative" }} onClick={() => setDetailOpen(true)}>
            تفصيل المؤشر <ChevronLeft size={16} />
          </button>
        </section>

        {n ? (
          <Link href="/plan" className="card next" style={{ textDecoration: "none" }}>
            <div className="row between">
              <span className="small" style={{ fontWeight: 700 }}>خطوتك التالية</span>
              <span className="chip" style={{ background: "var(--white)", color: "var(--black)" }}><span className="ltr">+{n.impact}</span> على مؤشرك</span>
            </div>
            <h2 style={{ marginTop: 8 }}>{n.title}</h2>
            <span className="row small" style={{ marginTop: 6, gap: 6 }}>
              <Clock size={14} /> قرابة {n.hours} ساعات · المحطة {n.stationIndex}
            </span>
          </Link>
        ) : (
          <div className="card next">
            <h3>أنهيت خطتك! 🎉</h3>
            <p className="small">اسأل المساعد لبناء خطة جديدة لمستوى أعلى.</p>
          </div>
        )}

        <section className="card">
          <div className="row between" style={{ marginBottom: 4 }}>
            <h3>فجواتك حسب الأولوية</h3>
            <span className="muted tiny">مستواك من المطلوب</span>
          </div>
          {readiness.gaps.length === 0 && <p className="muted small">لا توجد فجوات مهارية في هذا المسار. ركّز على المشاريع والشهادات.</p>}
          {readiness.gaps.slice(0, 6).map((g, i) => (
            <div key={g.skillId} className="list-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
              <div className="row between">
                <strong className="row" style={{ gap: 8 }}>
                  <span className="muted small">{i + 1}</span> {g.name}
                  {g.priority === "preferred" && <span className="chip tiny">مفضّلة</span>}
                </strong>
                {inPlan(g.skillId) ? (
                  <span className="chip accent tiny"><Check size={12} /> في خطتك</span>
                ) : (
                  <button className="chip accent tiny" style={{ border: 0 }} onClick={() => applyProposal({ kind: "add_gap_to_plan", skillId: g.skillId, summary: [] })}>
                    <Plus size={12} /> أضف للخطة
                  </button>
                )}
              </div>
              <div className="row" style={{ gap: 8 }}>
                <span className="muted tiny" style={{ minWidth: 52 }}>{g.current} من {g.target}</span>
                <div className="progress grow" style={{ position: "relative" }}>
                  <span style={{ width: `${g.current}%` }} />
                  <i style={{ position: "absolute", top: -3, bottom: -3, insetInlineStart: `${g.target}%`, width: 2, background: "var(--text)" }} aria-hidden="true" />
                </div>
              </div>
              <p className="muted tiny">{g.why}</p>
            </div>
          ))}
        </section>
      </div>

      <ReadinessSheet open={detailOpen} onClose={() => setDetailOpen(false)} readiness={readiness} />
    </main>
  );
}
