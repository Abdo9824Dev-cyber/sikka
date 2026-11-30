// خطوط السكك الزخرفية في البطاقات المميزة.

export function RailLines({ color = "var(--mustard)", faint = "rgba(246,239,226,0.35)", style }: { color?: string; faint?: string; style?: React.CSSProperties }) {
  const paths = [0, 8, 16, 24];
  return (
    <svg className="shape" viewBox="0 0 220 90" style={{ width: 220, height: 90, ...style }} aria-hidden="true">
      {paths.map((o) => (
        <path key={o} d={`M0 ${70 + o / 2}c40 0 50-40 90-40s60 ${-20 + o} 130 ${-20 + o}`} stroke={faint} strokeWidth="2" fill="none" />
      ))}
      <path d="M0 74c40 0 50-40 90-40s60-12 130-12" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="50" r="5" fill="#f6efe2" />
      <circle cx="140" cy="24" r="5" fill="#f6efe2" />
    </svg>
  );
}
