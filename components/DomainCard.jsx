'use client';
import { motion, useMotionValue, useSpring } from 'motion/react';
import Art from './Art';

export default function DomainCard({ domain, onOpen }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 220, damping: 16 });
  const rotateY = useSpring(y, { stiffness: 220, damping: 16 });

  const tilt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    x.set((0.5 - py) * 18);
    y.set((px - 0.5) * 18);
    e.currentTarget.style.setProperty('--gx', `${px * 100}%`);
    e.currentTarget.style.setProperty('--gy', `${py * 100}%`);
  };
  const rest = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      type="button"
      className="card"
      style={{ rotateX, rotateY, transformPerspective: 800, '--hue': domain.color }}
      whileHover={{ scale: 1.035 }}
      whileTap={{ scale: 0.95 }}
      onPointerMove={tilt}
      onPointerDown={tilt}
      onPointerLeave={rest}
      onPointerUp={rest}
      onPointerCancel={rest}
      onClick={(e) => onOpen(domain, e.currentTarget.getBoundingClientRect())}
    >
      <Art domain={domain} />
      <span className="card-name">{domain.name}</span>
      <span className="card-value">{domain.value}</span>
      <span className="card-note">{domain.note}</span>
      <span className="bar">
        <motion.span initial={{ width: 0 }} animate={{ width: `${domain.progress * 100}%` }} transition={{ type: 'spring', duration: 1.4 }} />
      </span>
    </motion.button>
  );
}
