'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Bubbles from '../components/Bubbles';
import Detail from '../components/Detail';
import Dial from '../components/Dial';
import DomainCard from '../components/DomainCard';
import Galaxy from '../components/Galaxy';
import Logo, { OPENING } from '../components/Logo';
import { preloadRooms } from '../components/Room';
import { DOMAINS } from '../lib/data';
import { drop, setMuted, wake } from '../lib/sound';
import { zoomScale } from '../lib/zoom';

const EASE = [0.65, 0, 0.35, 1];

export default function Home() {
  const [open, setOpen] = useState(null);
  const [zoom, setZoom] = useState({ x: 0, y: 0, scale: 1, origin: '50% 50%' }); // kept after closing, to zoom back out
  const home = useRef(null);
  const [sound, setSound] = useState(true);
  const [booting, setBooting] = useState(true); // the logo is on screen alone
  const [take, setTake] = useState(0);
  const opener = useRef(null);
  const replay = () => {
    setTake((n) => n + 1);
    setBooting(true);
  };

  useEffect(() => {
    if (localStorage.getItem('chronos-sound') === 'off') {
      setSound(false);
      setMuted(true);
    }
    // Fetch the 3D code while the home screen is idle, so a room opens without waiting.
    const timer = setTimeout(preloadRooms, 6000);
    return () => clearTimeout(timer);
  }, []);

  // The clock fades in by itself once it has been built, so the opening never waits for it. A tap or key skips it,
  // but if the browser had muted it until then, that first tap plays it again with its sound.
  useEffect(() => {
    if (!booting) return;
    const done = () => setBooting(false);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const touch = () => (wake() ? replay() : done());
    const end = setTimeout(done, OPENING * 1000);
    addEventListener('pointerup', touch);
    addEventListener('keydown', touch);
    return () => {
      clearTimeout(end);
      removeEventListener('pointerup', touch);
      removeEventListener('keydown', touch);
    };
  }, [booting, take]);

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
      <Galaxy paused={!!open} />
      <div className="viewport">
      <motion.main
        ref={home}
        className="home"
        data-zoom={open ? 'in' : undefined}
        data-booting={booting || undefined}
        inert={!!open || booting}
        style={{ transformOrigin: zoom.origin }}
        initial={false}
        animate={
          open
            ? { x: zoom.x, y: zoom.y, scale: zoom.scale, opacity: 0, transition: { duration: 0.95, ease: EASE, opacity: { duration: 0.3, delay: 0.65 } } }
            : { x: 0, y: 0, scale: 1, opacity: 1, transition: { duration: 1, ease: EASE, delay: 0.6, opacity: { duration: 0.25, delay: 0.6 } } }
        }
      >
        <header className="top">
          {booting ? <span /> : <button className="logo-again" aria-label="Chronos, play the opening again" onClick={replay}><Logo /></button>}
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
          <Dial paused={!!open} booting={booting} take={take} />
          <div className="cards">
            {DOMAINS.map((domain) => <DomainCard key={domain.id} domain={domain} onOpen={show} focus={open?.domain.id === domain.id} />)}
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
