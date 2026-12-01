// نسبة التطابق مع شريط ملوّن بألوان نطاقات المؤشر.

import { BANDS, bandOf } from "@/lib/readiness";

export function matchColor(match: number): string {
  return BANDS.find((b) => b.band === bandOf(match))!.color;
}

export function MatchMeter({ match, size = "md" }: { match: number; size?: "md" | "lg" }) {
  const color = matchColor(match);
  return (
    <div style={{ minWidth: size === "lg" ? 120 : 64, textAlign: "center" }} role="img" aria-label={`نسبة التطابق ${match}%`}>
      <strong className="ltr" style={{ fontSize: size === "lg" ? 30 : 20, lineHeight: 1.1, display: "block" }}>
        {match}%
      </strong>
      <div className="progress" style={{ marginTop: 4 }}>
        <span style={{ width: `${match}%`, background: color }} />
      </div>
      <span className="muted tiny">تطابق</span>
    </div>
  );
}
