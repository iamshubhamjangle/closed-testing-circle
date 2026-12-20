/**
 * Sixteen apps in a circle. One is yours; the other fifteen test it.
 * Drawn for a `bg-panel` surface; every colour is a theme token.
 */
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
      overflow="visible"
      className={className}
      role="img"
      aria-label="A cohort of 16 apps arranged in a circle. One is yours, and the other 15 each test it."
    >
      <circle
        cx={C}
        cy={C}
        r={R}
        fill="none"
        strokeOpacity="0.3"
        strokeWidth="1"
        strokeDasharray="2 6"
        className="stroke-panel-foreground"
      />
      {pts.slice(1).map((p, i) => (
        <line
          key={i}
          x1={you.x}
          y1={you.y}
          x2={p.x}
          y2={p.y}
          pathLength={1}
          strokeOpacity="0.35"
          strokeWidth="1.25"
          className="ring-spoke stroke-panel-foreground"
          style={{ animationDelay: `${150 + i * 45}ms` }}
        />
      ))}
      {pts.slice(1).map((p, i) => (
        <g key={i} className="ring-node" style={{ animationDelay: `${i * 45}ms` }}>
          {/* A tiny phone: each tester is a device. */}
          <rect x={p.x - 7} y={p.y - 11} width="14" height="22" rx="3.5" fillOpacity="0.9" className="fill-panel-foreground" />
          <rect x={p.x - 2.5} y={p.y + 6} width="5" height="1.6" rx="0.8" className="fill-panel" />
        </g>
      ))}
      {/* Hub: keeps the count legible over the spokes. */}
      <circle cx={C} cy={C} r="62" className="fill-panel" />
      <circle cx={C} cy={C} r="62" fill="none" strokeOpacity="0.2" className="stroke-panel-foreground" />
      <circle cx={you.x} cy={you.y} r="14" className="ring-pulse fill-signal" />
      <g className="ring-node">
        <rect x={you.x - 10} y={you.y - 15} width="20" height="30" rx="5" strokeWidth="1.5" className="fill-signal stroke-panel-foreground" />
        <rect x={you.x - 3.5} y={you.y + 8.5} width="7" height="2" rx="1" className="fill-signal-foreground" />
      </g>
      <g>
        <rect x={you.x - 36} y={you.y - 42} width="72" height="22" rx="11" className="fill-signal" />
        <text
          x={you.x}
          y={you.y - 26.5}
          textAnchor="middle"
          fontSize="13"
          className="fill-signal-foreground"
          style={{ fontFamily: "var(--font-body)", fontWeight: 600 }}
        >
          your app
        </text>
      </g>
      <text
        x={C}
        y={C + 4}
        textAnchor="middle"
        fontSize="64"
        className="fill-panel-foreground"
        style={{ fontFamily: "var(--font-bricolage)", fontWeight: 800, fontVariationSettings: '"wdth" 80' }}
      >
        15
      </text>
      <text
        x={C}
        y={C + 22}
        textAnchor="middle"
        fontSize="13"
        fillOpacity="0.8"
        className="fill-panel-foreground"
        style={{ fontFamily: "var(--font-body)", fontWeight: 500 }}
      >
        testers on your app
      </text>
    </svg>
  );
}
