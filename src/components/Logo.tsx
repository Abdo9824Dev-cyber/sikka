// شعار سِكّة: خط سكة يصل نقطة البداية بالفرصة.

export function RailMark({ size = 28, color = "var(--accent)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={(size * 34) / 44} viewBox="0 0 44 34" fill="none" aria-hidden="true">
      <path d="M10 26c6 0 8-4 12-10s7-9 13-9" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <circle cx="7" cy="27" r="4.5" stroke={color} strokeWidth="3" fill="none" />
      <circle cx="37" cy="7" r="4.5" fill="currentColor" />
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
