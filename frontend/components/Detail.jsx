'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { drop } from '../lib/sound';
import Art from './Art';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function FlipTile({ tile: [name, value, note] }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <motion.button
      type="button"
      className="tile"
      animate={{ rotateY: flipped ? 180 : 0 }}
      transition={{ type: 'spring', stiffness: 140, damping: 14 }}
      whileHover={{ y: -6 }}
      onClick={() => {
        drop(flipped ? 0.9 : 1.15);
        setFlipped(!flipped);
      }}
    >
      <span className="face" aria-hidden={flipped}>
        <span>{name}</span>
        <strong>{value}</strong>
      </span>
      <span className="face back" aria-hidden={!flipped}>{note}</span>
    </motion.button>
  );
}

export default function Detail({ domain, origin, onBack }) {
  const [day, setDay] = useState(6);
  const back = useRef(null);
  const max = Math.max(...domain.week);

  useEffect(() => back.current.focus({ preventScroll: true }), []);

  // Where the tapped card sits, relative to the screen. Opening starts here and closing returns here.
  const from = {
    x: origin.left + origin.width / 2 - innerWidth / 2,
    y: origin.top + origin.height / 2 - innerHeight / 2,
    scale: Math.max(origin.width / innerWidth, 0.12),
    rotateY: -180,
    opacity: 0,
    borderRadius: 80,
  };

  return (
    <motion.div
      className="detail"
      role="dialog"
      aria-modal="true"
      aria-label={domain.name}
      style={{ '--hue': domain.color, '--deep': domain.glow, transformPerspective: 1600 }}
      initial={from}
      animate={{ x: 0, y: 0, scale: 1, rotateY: 0, opacity: 1, borderRadius: 0 }}
      exit={from}
      transition={{ type: 'spring', duration: 0.75, bounce: 0.18, opacity: { duration: 0.3 } }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 0.6 }}
      onDragEnd={(_, info) => info.offset.x > 110 && onBack()}
    >
      <div className="detail-inner">
        <header>
          <button ref={back} type="button" className="pill" onClick={onBack}>Back</button>
          <h1>{domain.name}</h1>
          <Art domain={domain} />
        </header>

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
              transition={{ delay: 0.35, type: 'spring', duration: 1.5 }}
            />
          </svg>
          <div>
            <strong>{domain.value}</strong>
            <span>{Math.round(domain.progress * 100)}% {domain.ring}</span>
          </div>
        </section>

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
                    transition={{ delay: 0.25 + i * 0.06, type: 'spring', bounce: 0.4 }}
                  />
                </span>
                {DAYS[i]}
              </button>
            ))}
          </div>
        </section>

        <div className="tiles">
          {domain.tiles.map((tile) => <FlipTile key={tile[0]} tile={tile} />)}
        </div>
      </div>
    </motion.div>
  );
}
