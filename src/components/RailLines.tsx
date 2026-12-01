// رسم السكة الكامل: خطوط متوازية تعبر البطاقة، وسكة خردلية بمحطات.

import { useId } from "react";

// المسار: يبدأ منخفضًا من اليسار، يصعد مرتين، وينتهي أعلى اليمين
const TRACK = "M-20 150 H70 C120 150 130 105 180 105 H250 C300 105 310 55 360 55 H420";
const OFFSETS = [-48, -36, -24, -12, 12, 24, 36, 48];
const STATIONS: [number, number][] = [
  [150, 120],
  [215, 105],
  [325, 70],
];

export function RailLines({
  faint = "color-mix(in srgb, var(--text) 14%, transparent)",
  align = "xMidYMid slice",
  style,
}: {
  faint?: string;
  /** preserveAspectRatio: أي جزء من الرسم يبقى ظاهرًا عند القص */
  align?: string;
  style?: React.CSSProperties;
}) {
  const gid = useId().replace(/:/g, "");
  return (
    <svg
      className="rail-bg"
      viewBox="0 0 400 200"
      preserveAspectRatio={align}
      aria-hidden="true"
      style={style}
    >
      <defs>
        <linearGradient id={`rail-${gid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--mustard)" stopOpacity="1" />
          <stop offset="0.75" stopColor="var(--mustard)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--mustard)" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {OFFSETS.map((o) => (
        <path key={o} d={TRACK} transform={`translate(0 ${o})`} stroke={faint} strokeWidth="1.2" fill="none" />
      ))}
      <path d={TRACK} stroke={`url(#rail-${gid})`} strokeWidth="3.2" fill="none" strokeLinecap="round" />
      {STATIONS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 1 ? 4.5 : 3.2} fill="var(--muted)" stroke="var(--bg)" strokeWidth="1.5" />
      ))}
    </svg>
  );
}
