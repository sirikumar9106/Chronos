'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Aurora from '../components/Aurora';
import Bubbles from '../components/Bubbles';
import Detail from '../components/Detail';
import Dial from '../components/Dial';
import DomainCard from '../components/DomainCard';
import Logo from '../components/Logo';
import { preloadRooms } from '../components/Room';
import { DOMAINS } from '../lib/data';
import { drop, setMuted } from '../lib/sound';
import { zoomScale } from '../lib/zoom';

const EASE = [0.65, 0, 0.35, 1];

export default function Home() {
  const [open, setOpen] = useState(null);
  const [zoom, setZoom] = useState({ x: 0, y: 0, scale: 1, origin: '50% 50%' }); // kept after closing, to zoom back out
  const home = useRef(null);
  const hot = useRef(null); // id of the tracker under the pointer: its hours flare up in the crown
  const [sound, setSound] = useState(true);
  const opener = useRef(null);

  useEffect(() => {
    if (localStorage.getItem('chronos-sound') === 'off') {
      setSound(false);
      setMuted(true);
    }
    // Fetch the 3D code while the home screen is idle, so a room opens without waiting.
    const timer = setTimeout(preloadRooms, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Opening adds a history entry, so the phone's back gesture plays the closing animation.
  useEffect(() => {
    const sync = () => setOpen(null);
    const key = (e) => e.key === 'Escape' && history.state?.detail && history.back();
    addEventListener('popstate', sync);
    addEventListener('keydown', key);
    return () => {
      removeEventListener('popstate', sync);
      removeEventListener('keydown', key);
    };
  }, []);

  // Runs after the home screen stops being inert, so the card can take focus again.
  useEffect(() => {
    if (!open) opener.current?.focus({ preventScroll: true });
  }, [open]);

  const show = (domain, origin) => {
    drop();
    opener.current = document.activeElement;
    const box = home.current.getBoundingClientRect();
    const cx = origin.left + origin.width / 2;
    const cy = origin.top + origin.height / 2;
    setZoom({
      x: innerWidth / 2 - cx,
      y: innerHeight / 2 - cy,
      scale: Math.min(7, zoomScale(origin.width, origin.height, innerWidth, innerHeight) * 1.7),
      origin: `${cx - box.left}px ${cy - box.top}px`,
    });
    history.pushState({ detail: true }, '');
    setOpen({ domain, origin });
  };
  const back = () => {
    drop(0.7);
    history.back();
  };

  return (
    <MotionConfig reducedMotion="user">
      <Aurora paused={!!open} />
      <div className="viewport">
      <motion.main
        ref={home}
        className="home"
        data-zoom={open ? 'in' : undefined}
        inert={!!open}
        style={{ transformOrigin: zoom.origin }}
        initial={false}
        animate={
          open
            ? { x: zoom.x, y: zoom.y, scale: zoom.scale, opacity: 0, transition: { duration: 0.95, ease: EASE, opacity: { duration: 0.3, delay: 0.65 } } }
            : { x: 0, y: 0, scale: 1, opacity: 1, transition: { duration: 1, ease: EASE, delay: 0.6, opacity: { duration: 0.25, delay: 0.6 } } }
        }
      >
        <header className="top">
          <Logo />
          <button
            type="button"
            className="pill"
            aria-pressed={sound}
            onClick={() => {
              setMuted(sound);
              setSound(!sound);
              localStorage.setItem('chronos-sound', sound ? 'off' : 'on');
              if (!sound) drop();
            }}
          >
            Sound {sound ? 'on' : 'off'}
          </button>
        </header>
        <div className="layout">
          <Dial onPick={show} hot={hot} paused={!!open} />
          <div className="cards">
            {DOMAINS.map((domain) => <DomainCard key={domain.id} domain={domain} onOpen={show} focus={open?.domain.id === domain.id} hot={hot} />)}
          </div>
          <Bubbles />
        </div>
        <p className="sample">Showing sample data</p>
      </motion.main>
      </div>
      <AnimatePresence>
        {open && <Detail key={open.domain.id} {...open} onBack={back} />}
      </AnimatePresence>
    </MotionConfig>
  );
}
