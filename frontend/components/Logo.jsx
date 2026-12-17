'use client';
import { useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';
import { opening } from '../lib/sound';
import { CRATERS, NEEDLES, PIECES, SHARDS, THORN, blade, outline, place, random, vines, xy } from '../lib/wreck';

const SCALE = 14.6;
const path = (points, flip = 1) => `M${points.map(([x, y]) => `${(24 + x * SCALE).toFixed(2)} ${(24 + y * SCALE * flip).toFixed(2)}`).join('L')}Z`;
const arc = (from, to, r) => {
  const [a, b] = [from, to].map((d) => xy([d, r]).map((v) => (24 + v * SCALE).toFixed(2)).join(' '));
  return `M${a}A${r * SCALE} ${r * SCALE} 0 0 1 ${b}`;
};
const BODY = PIECES.map((p) => ({ body: path(outline(p)), light: path(outline(p, 0.52, 1)) }));
const LOOSE = SHARDS.map((p) => path(outline(p)));
const DENTS = CRATERS.map(([degrees, u, r]) => {
  const p = PIECES.find((q) => degrees > q.from && degrees < q.to);
  const [x, y] = xy([degrees, place(p, (degrees - p.from) / (p.to - p.from), u)[1]]);
  const hole = Array.from({ length: 7 }, (_, i) => xy([i * 51, r * (0.7 + 0.6 * random(degrees + i))]));
  return { d: path(hole.map(([a, b]) => [x + a, y + b])), piece: PIECES.indexOf(p) };
});
// A hand drawn flat: the stems behind the needle, the needle, then the stems in front of it.
const draw = (shape) => {
  const half = blade(shape);
  const back = [];
  const front = [];
  const thorns = [];
  for (const { at, thick, thorns: barbs } of vines(shape)) {
    for (let i = 0; i < 120; i++) {
      const [a, b] = [at(i / 120), at((i + 1.3) / 120)];
      (a[2] < 0 ? back : front).push({ d: path([a, b], -1).slice(0, -1), w: (thick(i / 120) * 2 * SCALE).toFixed(2) });
    }
    for (const { t, size } of barbs) {
      const [x, y] = at(t);
      thorns.push(path(THORN.map(([u, v]) => [x + Math.sign(x) * u * size, y + v * size]), -1));
    }
  }
  // neighbouring pieces of the same width become one path
  const join = (parts) => Object.entries(Object.groupBy(parts, (p) => p.w)).map(([w, list]) => ({ w, d: list.map((p) => p.d).join('') }));
  return { needle: path([...half, ...half.toReversed().map(([x, y]) => [-x, y])], -1), back: join(back), front: join(front), thorns: thorns.join('') };
};
const HOUR = draw({ ...NEEDLES.hour, length: 0.98, width: 0.04 });
const SECOND = draw({ ...NEEDLES.second, length: 0.84, width: 0.018, turns: 3.6 });

function Hand({ shape, needle, stem, thorn }) {
  const strands = (list) => list.map(({ w, d }) => <path key={w} d={d} fill="none" stroke={stem} strokeWidth={w} strokeLinecap="round" />);
  return (
    <>
      {strands(shape.back)}
      <path d={shape.needle} fill={needle} />
      <path d={shape.thorns} fill={thorn} />
      {strands(shape.front)}
    </>
  );
}

const GLIDE = { duration: 0.55, ease: [0.7, 0, 0.2, 1] };

// Seconds after the opening starts. Each hand is slammed on with a thud; then on every tick the needle
// sweeps and one piece of the ring follows in its wake.
export const THUDS = [0.14, 0.32];
export const TICKS = [0.5, 0.69, 0.88];
export const OPENING = 1.35; // then the logo glides to its corner, so all of it is over in under two seconds
const WAKE = 0.05; // the metal appears this long after the needle has swept over it

const shake = (size) => ({
  translate: [[0, 0], [-0.5, 1], [0.8, -0.7], [-0.6, 0.45], [0.35, -0.3], [-0.15, 0.1], [0, 0]].map(([x, y]) => `${x * size}px ${y * size}px`),
  rotate: [0, 0.035, -0.03, 0.018, -0.01, 0, 0].map((a) => `${a * size}deg`),
  scale: [1, 1.03, 1.03, 1.03, 1.02, 1.01, 1], // a little larger, so no edge shows while it moves
});

// The broken clock at its simplest, still telling the time. The long hand is the hour of the day, once round in 24 hours
// like the big clock; the faint one goes round every minute. `big` is the version that opens the app.
export default function Logo({ big }) {
  const id = useId();
  const [now, setNow] = useState(null); // set after mount: the build has no real clock

  useEffect(() => {
    setNow(new Date());
    if (!big) {
      const timer = setInterval(() => setNow(new Date()), 60000);
      return () => clearInterval(timer);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hush = opening(THUDS, TICKS);
    // The whole screen jumps, sky included, the way a table does when something is slammed down on it.
    const shakes = [...document.querySelectorAll('.galaxy, .home')].flatMap((el) => [
      ...THUDS.map((t) => el.animate(shake(13), { delay: t * 1000, duration: 200 })),
      ...TICKS.map((t) => el.animate(shake(3), { delay: t * 1000, duration: 130 })),
    ]);
    return () => {
      hush();
      for (const s of shakes) s.cancel();
    };
  }, [big]);

  const hour = now ? now.getHours() + now.getMinutes() / 60 : 0;
  const beat = (t) => ({ '--at': `${t}s` });

  return (
    <span className={big ? 'logo big' : 'logo'}>
      <motion.span layoutId="logo-mark" className="mark" transition={big ? { duration: 0 } : GLIDE}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="8" y1="4" x2="36" y2="46">
              <stop offset="0" stopColor="#a39a92" />
              <stop offset=".6" stopColor="#6f6a6c" />
              <stop offset="1" stopColor="#8d4a33" />
            </linearGradient>
            <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="8" y1="4" x2="36" y2="46">
              <stop offset="0" stopColor="#fbf1de" />
              <stop offset=".6" stopColor="#bdb2a8" />
              <stop offset="1" stopColor="#e08a5c" />
            </linearGradient>
            {big && PIECES.map((p, i) => (
              <mask key={i} id={`${id}w${i}`} maskUnits="userSpaceOnUse" x="-6" y="-6" width="60" height="60">
                <path className="wipe" style={beat(TICKS[i] + WAKE)} pathLength="1" d={arc(p.from - 2, p.to + 2, 1.34)} fill="none" stroke="#fff" strokeWidth="9" />
              </mask>
            ))}
          </defs>
          {(now || !big) && BODY.map(({ body, light }, i) => (
            <g key={i} mask={big ? `url(#${id}w${i})` : undefined}>
              <path d={body} fill={`url(#${id}m)`} />
              <path d={light} fill={`url(#${id}l)`} />
              {DENTS.filter((d) => d.piece === i).map((d) => <path key={d.d} d={d.d} fill="#2a2326" opacity=".6" />)}
            </g>
          ))}
          {(now || !big) && LOOSE.map((d, i) => <path key={i} className="logo-shard" style={beat(TICKS[i < 3 ? 2 : 0] + (i < 3 ? 0.18 : 0.08) + (i % 3) * 0.02)} d={d} fill={i < 3 ? '#c9b9a6' : '#c8764c'} />)}
          {now && (
            <>
              <g className="logo-stamp" style={beat(THUDS[1])}>
                <g className="logo-second" style={{ animationDelay: big ? `${TICKS[0]}s` : `${-now.getSeconds()}s`, '--end': `${410 + (((now.getSeconds() + OPENING) * 6 + 310) % 360)}deg` }}>
                  <g opacity={big ? 1 : 0.6}><Hand shape={SECOND} needle="#ff6a3d" stem="#8f3a22" thorn="#d4572f" /></g>
                </g>
              </g>
              <g className="logo-stamp" style={beat(THUDS[0])}>
                <g className="logo-hour" style={{ rotate: `${hour * 15}deg` }}><Hand shape={HOUR} needle="#fbf4e6" stem="#8a5236" thorn="#c98a5e" /></g>
                <circle cx="24" cy="24" r="1.7" fill="#fbf4e6" />
              </g>
              {big && THUDS.map((t) => <circle key={t} className="logo-shock" style={beat(t)} cx="24" cy="24" r="20" fill="none" stroke="#fbe6cc" />)}
            </>
          )}
        </svg>
      </motion.span>
      <motion.span layoutId="logo-word" className="wordmark" transition={big ? { duration: 0 } : GLIDE}>Chronos</motion.span>
    </span>
  );
}
