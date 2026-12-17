'use client';
import { useEffect, useRef, useState } from 'react';
import { dayLeft } from '../lib/day';
import Logo, { OPENING } from './Logo';

// The broken clock and the time left today.
// While the app is `booting`, the opening logo stands where the clock will appear.
export default function Dial({ paused, booting, take }) {
  const host = useRef(null);
  const live = useRef({});
  Object.assign(live.current, { paused, booting });
  const [now, setNow] = useState(null); // set after mount: the build has no real clock

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let stopped = false;
    let cleanup = () => {};
    Promise.all([
      import('three'),
      import('three/addons/environments/RoomEnvironment.js'),
      import('three/addons/utils/BufferGeometryUtils.js'),
      import('../lib/scenes/clockship'),
      new Promise((done) => setTimeout(done, (OPENING + 0.6) * 1000)), // building blocks the page, so let the logo land first
    ]).then(([THREE, { RoomEnvironment }, { mergeGeometries }, { start }]) => {
      if (stopped) return;
      try {
        cleanup = start({ THREE, RoomEnvironment, mergeGeometries, host: host.current, live: live.current });
      } catch (error) {
        console.error(error); // no WebGL: the time left is still shown as text
      }
    });
    return () => {
      stopped = true;
      cleanup();
    };
  }, []);

  const left = now && dayLeft(now);

  return (
    <div className="dial">
      {booting && <Logo big key={take} />}
      <div ref={host} className="ship" aria-hidden="true" />
      <p className="left">
        <strong>{left ? `${left.hours}h ${String(left.minutes).padStart(2, '0')}m` : '\u00a0'}</strong>
        <span>left today</span>
      </p>
    </div>
  );
}
