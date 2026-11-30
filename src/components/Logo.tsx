// شعار سِكّة: سكة تبدأ بحلقة (نقطة البداية) وتنتهي بنقطة خردلية (الفرصة).

export function RailMark({ size = 28, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={(size * 34) / 40} viewBox="0 0 40 34" fill="none" aria-hidden="true">
      <path d="M9 26c6-1 9-5 13-11s7-9 11-9.5" stroke={color} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="7" cy="27" r="4.2" stroke={color} strokeWidth="3" />
      <circle cx="33" cy="6.5" r="5" fill="var(--mustard)" />
    </svg>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="row" style={{ gap: 6 }}>
      <span style={{ fontSize: size, fontWeight: 800 }}>سِكّة</span>
      <RailMark size={size * 1.2} />
    </span>
  );
}
