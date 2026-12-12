'use client';
import { MotionConfig } from 'motion/react';
import Aurora from '../components/Aurora';
import Dial from '../components/Dial';
import DomainCard from '../components/DomainCard';
import Logo from '../components/Logo';
import { DOMAINS } from '../lib/data';

export default function Home() {
  const open = () => {}; // detail screens are not built yet

  return (
    <MotionConfig reducedMotion="user">
      <Aurora />
      <main className="home">
        <header className="top">
          <Logo />
        </header>
        <div className="layout">
          <Dial onPick={open} />
          <div className="cards">
            {DOMAINS.map((domain) => <DomainCard key={domain.id} domain={domain} onOpen={open} />)}
          </div>
        </div>
        <p className="sample">Showing sample data</p>
      </main>
    </MotionConfig>
  );
}
