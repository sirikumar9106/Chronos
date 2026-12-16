'use client';
import { motion, useMotionValue, useSpring } from 'motion/react';
import Art from './Art';

export default function DomainCard({ domain, onOpen, focus, hot }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 220, damping: 16 });
  const rotateY = useSpring(y, { stiffness: 220, damping: 16 });

  // --lx and --ly run from -1 to 1 and move the far wall, so you seem to look into the box.
  const look = (el, lx, ly) => {
    el.style.setProperty('--lx', lx);
    el.style.setProperty('--ly', ly);
  };
  const tilt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    x.set(-py * 14);
    y.set(px * 14);
    look(e.currentTarget, (px * 2).toFixed(2), (py * 2).toFixed(2));
  };
  const rest = (e) => {
    x.set(0);
    y.set(0);
    look(e.currentTarget, 0, 0);
    if (e.type === 'pointerleave') hot.current = null;
  };

  return (
    <motion.button
      type="button"
      className="card"
      data-focus={focus || undefined}
      style={{ rotateX, rotateY, transformPerspective: 800, '--hue': domain.color, '--deep': domain.glow }}
      whileHover={{ scale: 1.035 }}
      whileTap={{ scale: 0.96 }}
      onPointerEnter={() => { hot.current = domain.id; }}
      onFocus={() => { hot.current = domain.id; }}
      onBlur={() => { hot.current = null; }}
      onPointerMove={tilt}
      onPointerDown={tilt}
      onPointerLeave={rest}
      onPointerUp={rest}
      onPointerCancel={rest}
      onClick={(e) => onOpen(domain, e.currentTarget.getBoundingClientRect())}
    >
      <span className="hollow" aria-hidden="true">
        <i className="wall top" />
        <i className="wall right" />
        <i className="wall bottom" />
        <i className="wall left" />
        <i className="far" />
        <Art domain={domain} />
      </span>
      <span className="card-name">{domain.name}</span>
      <span className="card-value">{domain.value}</span>
      <span className="card-note">{domain.note}</span>
      <span className="bar">
        <motion.span initial={{ width: 0 }} animate={{ width: `${domain.progress * 100}%` }} transition={{ type: 'spring', duration: 1.4 }} />
      </span>
    </motion.button>
  );
}
