import { memo } from 'react';

// Security-print line work for each note: fine interference bands plus an
// epitrochoid rosette. Geometry is never stretched (slice, not none), so the
// rosette stays round however tall the note grows.
const W = 400;
const H = 400;

function bands(seed) {
  const out = [];
  const count = 34;
  for (let b = 0; b < count; b++) {
    const y0 = (H / count) * b;
    const amp = 6 + ((b * 5 + seed * 3) % 5);
    const f1 = 3 + (seed % 3) * 0.5;
    const ph = b * 0.32 + seed * 1.7;
    let d = '';
    for (let x = 0; x <= W; x += 3) {
      const t = (x / W) * Math.PI * 2;
      const y = y0 + amp * Math.sin(t * f1 + ph) + amp * 0.45 * Math.sin(t * 11 - ph * 1.6);
      d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
    }
    out.push(d);
  }
  return out;
}

function rosette(cx, cy, R, r, d, turns) {
  let path = '';
  const steps = 900;
  const k = (R + r) / r;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const x = cx + (R + r) * Math.cos(t) - d * Math.cos(k * t);
    const y = cy + (R + r) * Math.sin(t) - d * Math.sin(k * t);
    path += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return path;
}

const cache = new Map();
function build(seed) {
  if (!cache.has(seed)) {
    const petals = 7 + (seed % 4);
    cache.set(seed, {
      bands: bands(seed),
      rosettes: [
        rosette(320, 70, 28, 28 / petals, 20, 1),
        rosette(320, 70, 22, 22 / (petals + 2), 16, 1),
        rosette(320, 70, 12, 12 / petals, 9, 1),
      ],
    });
  }
  return cache.get(seed);
}

export const Guilloche = memo(function Guilloche({ seed = 0 }) {
  const g = build(seed);
  return (
    <svg className="guilloche" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" aria-hidden focusable="false">
      <g className="g-bands">
        {g.bands.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g className="g-rosette">
        {g.rosettes.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
});
