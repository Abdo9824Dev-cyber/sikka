// رسم السكة الكامل: خطوط متوازية تعبر البطاقة، وسكة خردلية بمحطات،
// وتنتهي (اختياريًا) بشعار سِكّة كما في الهوية البصرية.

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
  withMark = false,
  faint = "rgba(246, 239, 226, 0.16)",
  align = "xMidYMid slice",
  style,
}: {
  withMark?: boolean;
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
        <circle key={i} cx={x} cy={y} r={i === 1 ? 4.5 : 3.2} fill="#d9d4c3" stroke="var(--featured)" strokeWidth="1.5" />
      ))}
      {withMark && (
        <g transform="translate(354 22) scale(1.2)">
          <path d="M6 30c6-1 8-5 12-11s7-9 12-10" stroke="#f6efe2" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="5" cy="31" r="4.2" stroke="#f6efe2" strokeWidth="3" fill="none" />
          <circle cx="31" cy="8" r="5.5" fill="var(--mustard)" />
        </g>
      )}
    </svg>
  );
}
