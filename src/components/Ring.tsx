// حلقة مؤشر الجاهزية.

export function Ring({ score, size = 104, track = "rgba(246,239,226,0.25)", color = "var(--mustard)" }: { score: number; size?: number; track?: string; color?: string }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * c;
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }} role="img" aria-label={`مؤشر الجاهزية ${score} من 100`}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth="10" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center", lineHeight: 1 }}>
        <div>
          <div style={{ fontSize: size * 0.3, fontWeight: 800 }}>{score}</div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>من 100</div>
        </div>
      </div>
    </div>
  );
}
