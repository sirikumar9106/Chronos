'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { drop } from '../lib/sound';
import Room from './Room';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Each room's statistic buttons turn over in their own way.
const EFFECTS = { activity: 'flip', cardio: 'pop', gym: 'roll', calories: 'fill' };
const TAPPABLE = ['gym', 'calories']; // rooms whose objects can be tapped for a close-up
const ARRIVE = 1.55; // the panels wait for the camera to reach the subject

function Stat({ stat: [name, value, note], effect, index, on, onToggle }) {
  return (
    <button type="button" className={`stat ${effect}`} style={{ '--i': index }} data-on={on} aria-pressed={on} onClick={onToggle}>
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

// A side column, sliding in from its own edge once the camera has arrived.
const Side = ({ from, className, children }) => (
  <motion.div
    className="side-wrap"
    initial={{ opacity: 0, x: from * 60 }}
    animate={{ opacity: 1, x: 0, transition: { delay: ARRIVE, type: 'spring', bounce: 0.2, duration: 0.9 } }}
    exit={{ opacity: 0, x: from * 60, transition: { duration: 0.3 } }}
  >
    <div className={`side ${className}`}>{children}</div>
  </motion.div>
);

export default function Detail({ domain, origin, onBack }) {
  const [day, setDay] = useState(6);
  const [turn, setTurn] = useState(6);
  const [focus, setFocus] = useState(-1);
  const back = useRef(null);
  const max = Math.max(...domain.week);
  const half = Math.ceil(domain.stats.length / 2);

  useEffect(() => back.current.focus({ preventScroll: true }), []);

  // Opening a statistic flies the camera to the part of the scene it is about.
  const toggle = (i) => {
    drop(focus === i ? 0.9 : 1.15);
    setFocus(focus === i ? -1 : i);
  };
  const stats = (from, to) => (
    <div className="stats">
      {domain.stats.slice(from, to).map((stat, i) => (
        <Stat key={stat[0]} stat={stat} effect={EFFECTS[domain.id]} index={from + i} on={focus === from + i} onToggle={() => toggle(from + i)} />
      ))}
    </div>
  );

  return (
    <motion.div
      className="detail"
      role="dialog"
      aria-modal="true"
      aria-label={domain.name}
      style={{ '--hue': domain.color, '--deep': domain.glow }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.35 } }}
      exit={{ opacity: 0, transition: { delay: 0.72, duration: 0.28 } }}
    >
      <Room domain={domain} origin={origin} shot={focus + 1} yaw={(turn - 6) * 0.07} />
      <div className="detail-inner">
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0, transition: { delay: ARRIVE, duration: 0.5 } }}
          exit={{ opacity: 0, y: -16, transition: { duration: 0.25 } }}
        >
          <button ref={back} type="button" className="pill" onClick={onBack}>Back</button>
          <h1>{domain.name}</h1>
        </motion.header>

        <div className="stage">
          <Side from={-1} className="left">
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
                  transition={{ delay: ARRIVE + 0.3, type: 'spring', duration: 1.5 }}
                />
              </svg>
              <div>
                <strong>{domain.value}</strong>
                <span>{Math.round(domain.progress * 100)}% {domain.ring}</span>
              </div>
            </section>
            {stats(0, half)}
          </Side>

          <div className="centre">
            <motion.p
              className="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: ARRIVE + 0.6 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              {TAPPABLE.includes(domain.id) ? 'Drag to look around. Tap an item for a closer look, tap empty space to step back.' : 'Drag to look around.'}
            </motion.p>
          </div>

          <Side from={1} className="right">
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
                      setTurn(i);
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setDay(i)}
                  >
                    <span className="column">
                      <motion.span
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max((v / max) * 100, 3)}%` }}
                        transition={{ delay: ARRIVE + 0.3 + i * 0.06, type: 'spring', bounce: 0.4 }}
                      />
                    </span>
                    {DAYS[i]}
                  </button>
                ))}
              </div>
            </section>
            {stats(half, domain.stats.length)}
          </Side>
        </div>
      </div>
    </motion.div>
  );
}
