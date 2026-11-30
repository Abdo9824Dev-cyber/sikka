// مخطط رادار لمكوّنات المؤشر الأربعة.

const AXES = [
  { key: "core", label: "المهارات الأساسية" },
  { key: "preferred", label: "المفضّلة" },
  { key: "certs", label: "الشهادات والخبرات" },
  { key: "projects", label: "المشاريع" },
] as const;

export function Radar({ values }: { values: Record<(typeof AXES)[number]["key"], number> }) {
  const size = 220;
  const c = size / 2;
  const R = 70;
  // الأعلى، اليسار، الأسفل، اليمين (مثل التصميم)
  const dirs = [
    [0, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
  ];
  const pts = AXES.map((a, i) => {
    const v = Math.max(0.04, values[a.key] / 100);
    return [c + dirs[i][0] * R * v, c + dirs[i][1] * R * v];
  });
  const outline = dirs.map(([x, y]) => `${c + x * R},${c + y * R}`).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 260, display: "block", margin: "0 auto" }} role="img" aria-label="توزيع المؤشر على مكوّناته">
      {[1, 0.66, 0.33].map((s) => (
        <polygon key={s} points={dirs.map(([x, y]) => `${c + x * R * s},${c + y * R * s}`).join(" ")} fill="none" stroke="var(--line)" />
      ))}
      <polygon points={outline} fill="none" stroke="var(--line)" />
      <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.5" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4" fill="var(--accent)" />
      ))}
      {AXES.map((a, i) => {
        const [dx, dy] = dirs[i];
        return (
          <text
            key={a.key}
            x={c + dx * (R + 14)}
            y={c + dy * (R + 14) + (dy === 0 ? 4 : dy > 0 ? 8 : 0)}
            textAnchor={dx === 0 ? "middle" : dx > 0 ? "start" : "end"}
            fontSize="11"
            fill="var(--muted)"
          >
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}
