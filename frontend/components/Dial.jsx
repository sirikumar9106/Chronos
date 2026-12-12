'use client';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BLOCKS, DOMAINS } from '../lib/data';
import { dayLeft } from '../lib/day';

const R = 108;
const xy = (hour, radius) => {
  const a = (hour / 24) * 2 * Math.PI - Math.PI / 2;
  return [+(130 + radius * Math.cos(a)).toFixed(2), +(130 + radius * Math.sin(a)).toFixed(2)];
};
const arc = (from, to) => `M${xy(from, R)}A${R} ${R} 0 ${to - from > 12 ? 1 : 0} 1 ${xy(to, R)}`;

export default function Dial({ onPick }) {
  const [now, setNow] = useState(null); // set after mount: the build has no real clock

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const left = now && dayLeft(now);
  const nowHour = left ? left.fraction * 24 : 0;

  return (
    <div className="dial">
      <svg viewBox="0 0 260 260" role="group" aria-label="Your day as a 24 hour ring">
        <circle cx="130" cy="130" r={R} className="track" />
        {left && (
          <motion.path
            d={arc(0, Math.max(nowHour, 0.01))}
            className="passed"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: [0.2, 0.8, 0.2, 1] }}
          />
        )}
        {BLOCKS.map((block) => {
          const domain = DOMAINS.find((d) => d.id === block.id);
          const open = (e) => onPick(domain, e.currentTarget.getBoundingClientRect());
          return (
            <motion.path
              key={block.id}
              d={arc(block.from, block.to)}
              className="block"
              stroke={domain.color}
              role="button"
              tabIndex={0}
              aria-label={`Open ${domain.name}`}
              initial={{ strokeWidth: 24 }}
              whileHover={{ strokeWidth: 32 }}
              whileTap={{ strokeWidth: 36 }}
              onClick={open}
              onKeyDown={(e) => e.key === 'Enter' && open(e)}
            />
          );
        })}
        {left && <circle r="8" className="now" cx={xy(nowHour, R)[0]} cy={xy(nowHour, R)[1]} />}
        {[0, 6, 12, 18].map((h) => (
          <text key={h} x={xy(h, 80)[0]} y={xy(h, 80)[1] + 4} className="hour">{h}</text>
        ))}
      </svg>
      <div className="dial-center">
        <strong>{left ? `${left.hours}h ${String(left.minutes).padStart(2, '0')}m` : ''}</strong>
        <span>left today</span>
      </div>
    </div>
  );
}
