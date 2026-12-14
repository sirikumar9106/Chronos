'use client';
import { useEffect, useRef } from 'react';
import { useIsPresent } from 'motion/react';

const SUBJECTS = {
  activity: () => import('../lib/scenes/phone'),
  cardio: () => import('../lib/scenes/runner'),
  gym: () => import('../lib/scenes/gym'),
  calories: () => import('../lib/scenes/meal'),
};

// The 3D room behind a detail screen. shot picks the camera view, yaw turns it a little.
export default function Room({ domain, origin, shot, yaw }) {
  const host = useRef(null);
  const live = useRef({});
  live.current.present = useIsPresent();
  live.current.shot = shot;
  live.current.yaw = yaw;

  useEffect(() => {
    let stopped = false;
    let cleanup = () => {};
    // Building the room blocks the page for a moment, so wait until the zoom has filled the screen with the card's tunnel.
    const wait = new Promise((done) => setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150));
    Promise.all([
      wait,
      import('three'),
      import('three/addons/environments/RoomEnvironment.js'),
      import('three/addons/geometries/RoundedBoxGeometry.js'),
      import('../lib/scenes/stage'),
      SUBJECTS[domain.id](),
    ]).then(([, THREE, env, rounded, stage, subject]) => {
      if (stopped) return;
      try {
        cleanup = stage.start({
          THREE: { ...THREE, RoundedBoxGeometry: rounded.RoundedBoxGeometry },
          RoomEnvironment: env.RoomEnvironment,
          build: subject.build,
          host: host.current,
          domain,
          origin,
          live: live.current,
        });
      } catch (error) {
        console.error(error); // no WebGL: the statistics still work without the room
      }
    });
    return () => {
      stopped = true;
      cleanup();
    };
  }, [domain, origin]);

  return <div ref={host} className="room3d" aria-hidden="true" />;
}

export const preloadRooms = () => {
  import('three');
  import('../lib/scenes/stage');
  Object.values(SUBJECTS).forEach((load) => load());
};
