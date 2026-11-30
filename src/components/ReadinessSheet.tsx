"use client";

import { Radar } from "./Radar";
import { Sheet } from "./Sheet";
import { BANDS, WEIGHTS, bandLabel } from "@/lib/readiness";
import type { Readiness } from "@/lib/types";

const ROWS = [
  { key: "core", label: "المهارات الأساسية", weight: WEIGHTS.core },
  { key: "preferred", label: "المهارات المفضّلة", weight: WEIGHTS.preferred },
  { key: "certs", label: "الشهادات والخبرات", weight: WEIGHTS.certs },
  { key: "projects", label: "المشاريع العملية", weight: WEIGHTS.projects },
] as const;

export function ReadinessSheet({ open, onClose, readiness }: { open: boolean; onClose: () => void; readiness: Readiness }) {
  const band = BANDS.find((b) => b.band === readiness.band)!;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="تفصيل المؤشر"
      subtitle={
        <span className="row" style={{ gap: 6 }}>
          {readiness.score} من 100 · <span className="dot" style={{ background: band.color }} /> {bandLabel(readiness.band)}
        </span>
      }
    >
      <div className="stack">
        <Radar values={readiness.components} />
        <div className="card stack">
          {ROWS.map((r) => (
            <div key={r.key}>
              <div className="row between small">
                <strong>{r.label}</strong>
                <span className="muted">
                  الوزن {Math.round(r.weight * 100)}% · <strong style={{ color: "var(--text)" }}>{readiness.components[r.key]}</strong>
                </span>
              </div>
              <div className="progress" style={{ marginTop: 6 }}>
                <span style={{ width: `${readiness.components[r.key]}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="grid-2 small">
          {BANDS.map((b) => (
            <span key={b.band} className="row" style={{ gap: 6 }}>
              <span className="dot" style={{ background: b.color }} /> {b.label} · {b.min}–{b.max}
            </span>
          ))}
        </div>
        <p className="muted tiny">
          المؤشر = الأساسية × 50% + المفضّلة × 20% + المشاريع × 20% + الشهادات والخبرات × 10%
        </p>
      </div>
    </Sheet>
  );
}
