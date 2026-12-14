'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { drop } from '../lib/sound';
import Runner from './Runner';
import Scene from './Scene';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SCENE_LABELS = {
  activity: 'Hourglass pouring sand',
  gym: 'Barbell doing repetitions',
  calories: 'A salad bowl, a milk carton and a glass of juice',
};
// Each room's statistic buttons react in their own way.
const EFFECTS = { activity: 'flip', cardio: 'pop', gym: 'roll', calories: 'fill' };
const EASE = [0.65, 0, 0.35, 1];

function Stat({ stat: [name, value, note], effect, index }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      className={`stat ${effect}`}
      style={{ '--i': index }}
      data-on={on}
      onClick={() => {
        drop(on ? 0.9 : 1.15);
        setOn(!on);
      }}
    >
      <span className="stat-body">
        <span className="face" aria-hidden={on}>
          <span>{name}</span>
          <strong>{value}</strong>
        </span>
        <span className="face back" aria-hidden={!on}>{note}</span>
      </span>
    </button>
  );
}

export default function Detail({ domain, origin, onBack }) {
  const [day, setDay] = useState(6);
  const back = useRef(null);
  const max = Math.max(...domain.week);
  const half = Math.ceil(domain.stats.length / 2);
  const stats = (list, start) => (
    <div className="stats">
      {list.map((stat, i) => <Stat key={stat[0]} stat={stat} effect={EFFECTS[domain.id]} index={start + i} />)}
    </div>
  );

  useEffect(() => back.current.focus({ preventScroll: true }), []);

  // The room starts as the card's window and opens to fill the screen. Closing runs it backwards.
  const window_ = `inset(${origin.top}px ${innerWidth - origin.right}px ${innerHeight - origin.bottom}px ${origin.left}px round 30px)`;
  const shut = { clipPath: window_, opacity: 0 };
  const far = {
    x: origin.left + origin.width / 2 - innerWidth / 2,
    y: origin.top + origin.height / 2 - innerHeight / 2,
    scale: 0.3,
  };
  const timing = { duration: 0.85, ease: EASE };

  return (
    <motion.div
      className="detail"
      role="dialog"
      aria-modal="true"
      aria-label={domain.name}
      style={{ '--hue': domain.color, '--deep': domain.glow }}
      initial={shut}
      animate={{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1, transition: { ...timing, opacity: { duration: 0.25 } } }}
      exit={{ ...shut, transition: { ...timing, opacity: { duration: 0.25, delay: 0.6 } } }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 0.6 }}
      onDragEnd={(_, info) => info.offset.x > 110 && onBack()}
    >
      <div className="room" aria-hidden="true">
        <i className="floor" />
        <i className="ceiling" />
      </div>
      <motion.div className="detail-inner" initial={far} animate={{ x: 0, y: 0, scale: 1 }} exit={far} transition={timing}>
        <header>
          <button ref={back} type="button" className="pill" onClick={onBack}>Back</button>
          <h1>{domain.name}</h1>
        </header>

        <div className="stage">
          <div className="centre">
            {domain.id === 'cardio' ? <Runner /> : <Scene id={domain.id} label={SCENE_LABELS[domain.id]} />}
          </div>

          <div className="side left">
            <section className="panel ring-panel">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="50" className="ring-track" />
                <motion.circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="ring-fill"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: domain.progress }}
                  transition={{ delay: 0.5, type: 'spring', duration: 1.5 }}
                />
              </svg>
              <div>
                <strong>{domain.value}</strong>
                <span>{Math.round(domain.progress * 100)}% {domain.ring}</span>
              </div>
            </section>
            {stats(domain.stats.slice(0, half), 0)}
          </div>

          <div className="side right">
            <section className="panel">
              <h2>This week</h2>
              <p aria-live="polite">{DAYS[day]}: {domain.week[day]}{domain.unit}</p>
              <div className="bars">
                {domain.week.map((v, i) => (
                  <button
                    type="button"
                    key={DAYS[i]}
                    aria-label={`${DAYS[i]}: ${v}${domain.unit}`}
                    aria-pressed={day === i}
                    onClick={() => {
                      drop(0.8 + i * 0.08);
                      setDay(i);
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setDay(i)}
                  >
                    <span className="column">
                      <motion.span
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max((v / max) * 100, 3)}%` }}
                        transition={{ delay: 0.5 + i * 0.06, type: 'spring', bounce: 0.4 }}
                      />
                    </span>
                    {DAYS[i]}
                  </button>
                ))}
              </div>
            </section>
            {stats(domain.stats.slice(half), half)}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
