import type { CSSProperties } from "react";

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const at = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return { x: (radius * Math.cos(angle)).toFixed(1), y: (radius * Math.sin(angle)).toFixed(1) };
};

/** Alpona: the white rice-paste floor painting drawn for Bengali weddings. */
export function Alpona({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="-200 -200 400 400" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle r="196" strokeWidth="1.2" />
      <circle r="188" strokeWidth="3" />
      {range(32).map((i) => <path key={i} transform={`rotate(${i * 11.25})`} d="M-15-184C-14-160-5-154 0-146 5-154 14-160 15-184" />)}
      {range(32).map((i) => { const p = at(166, i * 11.25 - 84.4); return <circle key={i} cx={p.x} cy={p.y} r="3" fill="currentColor" stroke="none" />; })}
      <circle r="140" strokeWidth="1.2" />
      {range(16).map((i) => (
        <g key={i} transform={`rotate(${i * 22.5})`}>
          <path d="M0-136C-22-122-24-98 0-82 24-98 22-122 0-136Z" />
          <path d="M0-126C-10-116-11-104 0-95 11-104 10-116 0-126Z" fill="currentColor" stroke="none" opacity=".55" />
          <path d="M27-134c-9 4-12 14-5 19 6 3 11-3 7-8" />
        </g>
      ))}
      <circle r="76" strokeWidth="3" />
      <circle r="68" strokeWidth="1.2" />
    </svg>
  );
}

// Outer to inner: count, lift from the floor, length and width in px, tint.
const rings = [
  { count: 10, lift: 16, length: 150, width: 62, tone: "outer" },
  { count: 9, lift: 38, length: 132, width: 56, tone: "middle" },
  { count: 7, lift: 60, length: 108, width: 46, tone: "inner" },
  { count: 5, lift: 78, length: 82, width: 34, tone: "heart" },
] as const;

/** Shapla, the national flower, opening in 3D above a painted alpona floor. */
export function Shapla() {
  return (
    <div aria-hidden="true" className="shapla">
      <div className="shapla-floor">
        <Alpona className="shapla-alpona" />
        <div className="shapla-glow" />
        <div className="shapla-flower">
          {rings.flatMap((ring, r) => range(ring.count).map((i) => (
            <span key={`${ring.tone}-${i}`} className={`petal petal-${ring.tone}`} style={{
              "--turn": `${((360 / ring.count) * i + r * 17).toFixed(1)}deg`, "--lift": `${-ring.lift}deg`,
              "--delay": `${r * 140 + i * 25}ms`, width: ring.width, height: ring.length,
            } as Vars} />
          )))}
          {range(14).map((i) => (
            <span key={i} className="stamen" style={{ "--turn": `${(i * 25.7).toFixed(1)}deg`, "--lift": `${i % 2 ? -72 : -82}deg` } as Vars} />
          ))}
        </div>
      </div>
    </div>
  );
}

const strands = [6, 4, 4, 3, 2, 2, 1, 2, 1, 2, 2, 3, 4, 4, 6];

/** Marigold strands hung along the top edge, as on a gaye holud stage. */
export function Garland() {
  return (
    <div aria-hidden="true" className="garland">
      {strands.map((flowers, s) => (
        <span key={s} className="strand" style={{ "--delay": `${-(s * 0.7).toFixed(1)}s` } as Vars}>
          {range(flowers).map((i) => <i key={i} className={(i + s) % 3 === 0 ? "marigold marigold-holud" : "marigold"} />)}
          <i className="leaf" />
        </span>
      ))}
    </div>
  );
}

/** Loose petals drifting through the hero; positions are fixed so server and browser agree. */
export function DriftingPetals() {
  return (
    <div aria-hidden="true" className="drift">
      {range(14).map((i) => (
        <span key={i} style={{
          left: `${(i * 37 + 6) % 100}%`, "--delay": `${-((i * 23) % 17)}s`, "--time": `${13 + ((i * 5) % 9)}s`,
          "--sway": `${((i % 5) - 2) * 34}px`, "--size": `${8 + ((i * 3) % 7)}px`,
        } as Vars} />
      ))}
    </div>
  );
}

const icons: Record<string, string> = {
  photography: "M6 17h8l4-6h12l4 6h8v22H6zM24 34a7 7 0 1 0 0-14 7 7 0 0 0 0 14M37 22h1",
  videography: "M5 14h26v20H5zM31 21l12-6v18l-12-6M12 20h6",
  makeup: "M18 24V12l8-6v18M16 24h12v7H16zM14 31h16v11H14zM36 10c3 4 3 7 0 10-3-3-3-6 0-10",
  catering: "M7 34a17 17 0 0 1 34 0zM4 39h40M24 17v-4M21 10c0-3 6-3 6 0s-6 3-6 0M14 30a10 10 0 0 1 7-7",
  mehendi: "M24 43C10 38 7 25 14 15 19 8 29 5 38 6c-6 3-8 6-6 10 5 10 1 22-8 27M24 36c-6-3-8-10-4-16 3-4 7-5 10-5M23 29c-2-3 0-7 4-8",
  decoration: "M5 8c6 14 13 14 19 0 6 14 13 14 19 0M14.500 19v8M33.500 19v8M24 9v19M14.500 27a4 4 0 1 0 0 8 4 4 0 0 0 0-8M33.500 27a4 4 0 1 0 0 8 4 4 0 0 0 0-8M24 28a5 5 0 1 0 0 10 5 5 0 0 0 0-10",
};

export function ServiceIcon({ slug }: { slug: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[slug] ?? "M24 6l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"} />
    </svg>
  );
}
