'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RESCUE } from '../lib/data';
import { drop } from '../lib/sound';

export default function Bubbles() {
  const [popped, setPopped] = useState([]);

  return (
    <section className="rescue">
      <h2>Still time for these</h2>
      <p>Pop one when you&apos;ve done it.</p>
      <div className="bubbles">
        <AnimatePresence mode="popLayout">
          {RESCUE.filter((b) => !popped.includes(b.label)).map((b, i) => (
            <motion.button
              layout
              type="button"
              key={b.label}
              className="bubble"
              style={{ width: b.size, height: b.size, '--hue': b.color }}
              initial={{ scale: 0 }}
              animate={{ scale: 1, y: [0, -9, 0] }}
              exit={{ scale: 1.7, opacity: 0, filter: 'blur(8px)', transition: { duration: 0.28 } }}
              transition={{
                scale: { type: 'spring', delay: i * 0.07 },
                y: { duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' },
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => {
                drop(1.3 - b.size / 400);
                setPopped((list) => [...list, b.label]);
              }}
            >
              {b.label}
            </motion.button>
          ))}
        </AnimatePresence>
        {popped.length === RESCUE.length && (
          <button type="button" className="pill" onClick={() => setPopped([])}>Bring them back</button>
        )}
      </div>
    </section>
  );
}
