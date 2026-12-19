/** Sixteen apps in a circle. One is yours; the other fifteen test it. */
export function CohortRing({ className }: { className?: string }) {
  const R = 150;
  const C = 200;
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    return { x: C + Math.cos(a) * R, y: C + Math.sin(a) * R };
  });
  const you = pts[0];

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label="A cohort of 16 apps arranged in a circle. One is yours, and the other 15 each test it."
    >
      <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" strokeWidth="1" />
      {pts.slice(1).map((p, i) => (
        <line
          key={i}
          x1={you.x}
          y1={you.y}
          x2={p.x}
          y2={p.y}
          pathLength={1}
          stroke="var(--signal)"
          strokeOpacity="0.45"
          strokeWidth="1"
          className="ring-spoke"
          style={{ animationDelay: `${150 + i * 45}ms` }}
        />
      ))}
      {pts.slice(1).map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="7"
          fill="var(--foreground)"
          className="ring-node"
          style={{ animationDelay: `${i * 45}ms` }}
        />
      ))}
      <circle cx={you.x} cy={you.y} r="11" fill="var(--signal)" className="ring-pulse" />
      <circle cx={you.x} cy={you.y} r="11" fill="var(--signal)" className="ring-node" />
      <text
        x={you.x + 20}
        y={you.y + 4}
        fontSize="13"
        fill="var(--signal-ink)"
        style={{ fontFamily: "var(--font-geist-sans)", fontWeight: 500, paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 4 }}
      >
        your app
      </text>
    </svg>
  );
}
