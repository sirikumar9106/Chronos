'use client';
import { useEffect, useRef, useState } from 'react';
import { BLOCKS, DOMAINS } from '../lib/data';
import { dayLeft } from '../lib/day';
import Crown, { DISTANCE, TILT } from './Crown';

const R = 108;
const xy = (hour, radius) => {
  const a = (hour / 24) * 2 * Math.PI - Math.PI / 2;
  return [+(130 + radius * Math.cos(a)).toFixed(2), +(130 + radius * Math.sin(a)).toFixed(2)];
};
const arc = (from, to) => `M${xy(from, R)}A${R} ${R} 0 ${to - from > 12 ? 1 : 0} 1 ${xy(to, R)}`;

export default function Dial({ onPick, hot, paused }) {
  const svg = useRef(null);
  const [now, setNow] = useState(null); // set after mount: the build has no real clock

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const left = now && dayLeft(now);

  return (
    <div className="dial">
      <Crown now={left?.fraction} paused={paused} hot={hot} svg={svg} />
      <svg ref={svg} style={{ transform: `perspective(${DISTANCE * 560}px) rotateX(${TILT}deg)` }} viewBox="0 0 260 260" role="group" aria-label="Your day as a 24 hour ring">
        <circle cx="130" cy="130" r={R} className="track" />
        {BLOCKS.map((block) => {
          const domain = DOMAINS.find((d) => d.id === block.id);
          const open = (e) => onPick(domain, e.currentTarget.getBoundingClientRect());
          return (
            <path
              key={block.id}
              d={arc(block.from, block.to)}
              className="block"
              stroke={domain.color}
              role="button"
              tabIndex={0}
              aria-label={`Open ${domain.name}`}
              onPointerEnter={() => { hot.current = block.id; }}
              onPointerLeave={() => { hot.current = null; }}
              onFocus={() => { hot.current = block.id; }}
              onBlur={() => { hot.current = null; }}
              onClick={open}
              onKeyDown={(e) => e.key === 'Enter' && open(e)}
            />
          );
        })}
        {[0, 6, 12, 18].map((h) => (
          <text key={h} x={xy(h, 80)[0]} y={xy(h, 80)[1] + 5} className="hour">{h}</text>
        ))}
      </svg>
      <div className="dial-center">
        <strong>{left ? `${left.hours}h ${String(left.minutes).padStart(2, '0')}m` : ''}</strong>
        <span>left today</span>
      </div>
    </div>
  );
}
