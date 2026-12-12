'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Aurora from '../components/Aurora';
import Bubbles from '../components/Bubbles';
import Detail from '../components/Detail';
import Dial from '../components/Dial';
import DomainCard from '../components/DomainCard';
import Logo from '../components/Logo';
import { DOMAINS } from '../lib/data';
import { drop, setMuted } from '../lib/sound';

export default function Home() {
  const [open, setOpen] = useState(null);
  const [sound, setSound] = useState(true);
  const opener = useRef(null);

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
    history.pushState({ detail: true }, '');
    setOpen({ domain, origin });
  };
  const back = () => {
    drop(0.7);
    history.back();
  };

  return (
    <MotionConfig reducedMotion="user">
      <Aurora />
      <motion.main
        className="home"
        inert={!!open}
        initial={false}
        animate={open ? { scale: 0.9, filter: 'blur(10px)' } : { scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
        transition={{ type: 'spring', duration: 0.7, bounce: 0 }}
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
              if (!sound) drop();
            }}
          >
            Sound {sound ? 'on' : 'off'}
          </button>
        </header>
        <div className="layout">
          <Dial onPick={show} />
          <div className="cards">
            {DOMAINS.map((domain) => <DomainCard key={domain.id} domain={domain} onOpen={show} />)}
          </div>
          <Bubbles />
        </div>
        <p className="sample">Showing sample data</p>
      </motion.main>
      <AnimatePresence>
        {open && <Detail key={open.domain.id} {...open} onBack={back} />}
      </AnimatePresence>
    </MotionConfig>
  );
}
