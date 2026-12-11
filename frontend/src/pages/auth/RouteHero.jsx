import React from 'react';
import network from './routeNetwork';

// Labels that would collide with a neighbour or a route go on the other side / below
const LABEL_OFFSET = { Mumbai: [-18, 10, 'end'], Pune: [16, 34, 'start'], Bengaluru: [-16, 8, 'end'], Surat: [-16, 8, 'end'], Mundra: [-16, 8, 'end'] };

const ROUTES = [...network.paths, network.highlight];
const CX = network.hubs.reduce((t, h) => t + h.x, 0) / network.hubs.length;
const CY = network.hubs.reduce((t, h) => t + h.y, 0) / network.hubs.length;
// Every route draws from its hub, a little after the last one; a light rides each tip.
// Glow, line and light share one clock per route so the light stays on the tip.
const EASE = '0.45 0 0.2 1';
const STEP = 0.14; // seconds between route starts
const DUR = 2.2;   // seconds to draw one route
const begin = (i) => `${0.3 + i * STEP}s`;
const ARRIVE = `${0.3 + (ROUTES.length - 1) * STEP + DUR}s`; // when the last route lands: every hub pulses
const draw = (i) => (
  <animate attributeName="stroke-dashoffset" from="1" to="0" begin={begin(i)} dur={`${DUR}s`}
    fill="freeze" calcMode="spline" keyTimes="0;1" keySplines={EASE} />
);

// The left half of the sign-in and register pages: the real road network the planner works on
const RouteHero = () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
  <section className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-slate-800 px-14 py-12">
    <svg
      viewBox={`-170 -40 ${network.width + 330} ${network.height + 80}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute left-10 right-10 top-24 bottom-[15.5rem] h-[calc(100%-21.5rem)] w-[calc(100%-5rem)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="route-glow">
          <stop offset="0" stopColor="#cee49f" stopOpacity="0.13" />
          <stop offset="1" stopColor="#cee49f" stopOpacity="0" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>

      {/* Latitude / longitude lines: it's a map of India, not lines in space */}
      {network.grid.map((g) => (
        <g key={g.label}>
          <path d={g.d} stroke="#1c1c1a" strokeWidth="1.5" />
          <text
            x={g.x != null ? g.x + 8 : -160}
            y={g.y != null ? g.y - 8 : -14}
            fill="#3a3a36" fontSize="18" fontFamily="'JetBrains Mono', monospace"
          >
            {g.label}
          </text>
        </g>
      ))}

      <ellipse cx={CX} cy={CY} rx="560" ry="620" fill="url(#route-glow)" />

      {ROUTES.map((d, i) => (
        <g key={i}>
          <path d={d} pathLength="1" strokeDasharray="1" strokeDashoffset={reducedMotion ? 0 : 1} fill="none" stroke="#cee49f"
            strokeWidth="13" strokeOpacity="0.2" strokeLinecap="round" filter="url(#soft)">
            {!reducedMotion && draw(i)}
          </path>
          <path d={d} pathLength="1" strokeDasharray="1" strokeDashoffset={reducedMotion ? 0 : 1} fill="none" stroke="#cee49f"
            strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {!reducedMotion && draw(i)}
          </path>
        </g>
      ))}

      {network.hubs.map((h) => {
        const [dx, dy, anchor] = LABEL_OFFSET[h.name] || [16, 8, 'start'];
        return (
          <g key={h.name}>
            {/* each city answers once when the whole network has arrived */}
            {!reducedMotion && (
              <circle cx={h.x} cy={h.y} r="8" fill="none" stroke="#cee49f" strokeWidth="2" opacity="0">
                <animate attributeName="r" from="8" to="38" begin={ARRIVE} dur="1.6s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.7 0.2 1" />
                <animate attributeName="opacity" values="0.8;0" begin={ARRIVE} dur="1.6s" fill="freeze" />
              </circle>
            )}
            <circle cx={h.x} cy={h.y} r="7.5" fill="#cee49f" />
            <text x={h.x + dx} y={h.y + dy} textAnchor={anchor} fill="#deded7" fontSize="26" fontWeight="500" fontFamily="Inter, sans-serif"
              stroke="#0b0b0b" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">
              {h.name}
            </text>
          </g>
        );
      })}

      {/* the lights at the tips of the routes as they draw */}
      {!reducedMotion && ROUTES.map((d, i) => (
        <g key={i} opacity="0">
          <set attributeName="opacity" to="1" begin={begin(i)} />
          <set attributeName="opacity" to="0" begin={`${0.3 + i * STEP + DUR}s`} />
          <circle r="14" fill="#cee49f" opacity="0.25" filter="url(#soft)" />
          <circle r="4.5" fill="#f6faeb" />
          <animateMotion dur={`${DUR}s`} begin={begin(i)} fill="freeze" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines={EASE} path={d} />
        </g>
      ))}
    </svg>

    <div className="relative flex items-center gap-3">
      <span className="w-8 h-8 bg-blue-400 text-slate-950 flex items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor"><path d="M12 4l6 7h-4v9h-4v-9H6z" /></svg>
      </span>
      <span className="font-display text-lg font-bold tracking-[-0.02em] text-slate-100">SmartFleet</span>
    </div>

    <div className="relative">
      <dl className="flex gap-10">
        {[[network.stats.hubs, 'freight hubs'], [network.stats.routes, 'road routes'], [network.stats.km.toLocaleString('en-IN'), 'km of road']].map(([n, label]) => (
          <div key={label}>
            <dt className="sr-only">{label}</dt>
            <dd className="font-display text-[1.9rem] font-semibold tracking-[-0.03em] text-slate-100 leading-none">{n}</dd>
            <dd className="mt-1.5 text-sm text-slate-500">{label}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-xs text-sm leading-relaxed text-slate-500">
        <span className="text-slate-300">Real roads, not straight lines.</span> Every route here is the road the planner uses.
      </p>
    </div>
  </section>
  );
};

export default RouteHero;
