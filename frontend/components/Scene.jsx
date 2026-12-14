'use client';
import { useEffect, useRef } from 'react';
import { useIsPresent } from 'motion/react';

const smooth = (v) => v * v * (3 - 2 * v);
const clamp = (v) => Math.min(1, Math.max(0, v));
// Overshoots a little, for things that drop into place.
const bounce = (v) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2;

function kit(THREE, root) {
  const paint = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, ...extra });
  const glass = () => paint('#cfe9ff', { transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const group = (parent = root) => {
    const g = new THREE.Group();
    parent.add(g);
    return g;
  };
  const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  return { paint, glass, add, group, lathe };
}

// Each builder returns update(progress 0..1, seconds).
const SCENES = {
  // A bowl, a carton and a glass that drop onto the table one by one while the glass fills.
  calories(THREE, root) {
    const { paint, glass, add, group, lathe } = kit(THREE, root);

    const bowl = group();
    add(bowl, lathe([[0, 0], [0.5, 0.02], [0.85, 0.28], [1.02, 0.66], [0.94, 0.68], [0.78, 0.34], [0.45, 0.14], [0, 0.12]]), paint('#f4f1ff', { side: THREE.DoubleSide }));
    const colors = ['#8fd14f', '#4f9d2f', '#ff5d5d', '#ffc14d', '#b9ee4f'];
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 90) * 0.78;
      add(bowl, new THREE.IcosahedronGeometry(0.11 + (i % 3) * 0.02, 0), paint(colors[i % 5], { flatShading: true }), Math.cos(a) * r, 0.5 + (1 - r) * 0.22 + (i % 4) * 0.02, Math.sin(a) * r).rotation.set(i, i * 2, 0);
    }

    const carton = group();
    add(carton, new THREE.BoxGeometry(0.7, 1.3, 0.7), paint('#ffffff'), 0, 0.65, 0);
    add(carton, new THREE.CylinderGeometry(0.4, 0.4, 0.7, 3), paint('#e8e6ff'), 0, 1.5, 0).rotation.set(0, 0, Math.PI / 2);
    add(carton, new THREE.BoxGeometry(0.72, 0.55, 0.72), paint('#3f7bff'), 0, 0.55, 0);
    add(carton, new THREE.SphereGeometry(0.15, 24, 16), paint('#ffffff'), 0, 0.55, 0.34);

    const cup = group();
    add(cup, new THREE.CylinderGeometry(0.4, 0.32, 1.15, 40, 1, true), glass(), 0, 0.58, 0);
    const juice = add(cup, new THREE.CylinderGeometry(0.36, 0.3, 1, 40), paint('#ff9d2e', { emissive: '#7a3b00' }));

    const places = [[bowl, -0.05, 0.7], [carton, -1.25, -0.5], [cup, 1.3, -0.1]];
    return (p) => {
      places.forEach(([item, x, z], i) => {
        const t = clamp((p - i * 0.18) / 0.55);
        item.position.set(x, -0.9 + (1 - bounce(t)) * 3.2, z);
        item.scale.setScalar(0.3 + 0.7 * smooth(t));
      });
      const fill = 0.05 + 0.75 * smooth(clamp((p - 0.55) / 0.45));
      juice.scale.y = fill;
      juice.position.y = 0.03 + fill / 2;
    };
  },

  // Plates slide onto a bar from both sides, then the bar does reps.
  gym(THREE, root) {
    const { paint, add, group } = kit(THREE, root);
    const bar = group();
    const steel = paint('#dfe0f5', { metalness: 0.8, roughness: 0.25 });
    add(bar, new THREE.CylinderGeometry(0.07, 0.07, 3.6, 24), steel).rotation.z = Math.PI / 2;
    const plates = [];
    for (const side of [-1, 1]) {
      [[0.82, '#b9ee4f', 1.02], [0.64, '#6db81f', 1.3], [0.46, '#3f7d10', 1.54]].forEach(([radius, color, at], i) => {
        const plate = add(bar, new THREE.CylinderGeometry(radius, radius, 0.22, 48), paint(color));
        plate.rotation.z = Math.PI / 2;
        plates.push({ plate, at: side * at, side, i });
      });
      add(bar, new THREE.TorusGeometry(0.11, 0.05, 12, 32), steel, side * 1.72).rotation.y = Math.PI / 2;
    }
    return (p, time) => {
      for (const { plate, at, side, i } of plates) {
        const t = smooth(clamp((p - i * 0.15) / 0.6));
        plate.position.x = at + side * (1 - t) * 3;
        plate.rotation.x = (1 - t) * 6;
      }
      bar.position.y = -0.1 + Math.max(0, Math.sin(time * 2.2)) * 0.45 * p;
      bar.rotation.z = Math.sin(time * 1.1) * 0.04;
    };
  },

  // An hourglass that turns over as it arrives, then pours: time spent on screens.
  activity(THREE, root) {
    const { paint, glass, add, group, lathe } = kit(THREE, root);
    const hourglass = group();
    add(hourglass, lathe([[0.82, -1.25], [0.78, -0.7], [0.45, -0.3], [0.08, 0], [0.45, 0.3], [0.78, 0.7], [0.82, 1.25]]), glass());
    for (const y of [-1.33, 1.33]) add(hourglass, new THREE.CylinderGeometry(0.98, 0.98, 0.16, 48), paint('#8f74ff', { metalness: 0.6 }), 0, y);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      add(hourglass, new THREE.CylinderGeometry(0.045, 0.045, 2.6, 12), paint('#c9bcff', { metalness: 0.7 }), Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9);
    }
    const sand = paint('#3ce0d0', { emissive: '#0b5a55' });
    const top = add(hourglass, new THREE.ConeGeometry(0.55, 0.65, 40), sand);
    top.rotation.x = Math.PI;
    const bottom = add(hourglass, new THREE.ConeGeometry(0.65, 0.6, 40), sand);
    const grains = Array.from({ length: 24 }, () => add(hourglass, new THREE.SphereGeometry(0.025, 8, 8), sand));
    return (p, time) => {
      hourglass.rotation.z = (1 - smooth(p)) * Math.PI;
      hourglass.scale.setScalar(0.2 + 0.8 * smooth(p));
      const poured = (time * 0.06) % 1;
      top.scale.setScalar(1 - poured * 0.7);
      top.position.y = 0.12 + 0.325 * (1 - poured * 0.7);
      bottom.scale.setScalar(0.35 + poured * 0.65);
      bottom.position.y = -1.24 + 0.3 * (0.35 + poured * 0.65);
      grains.forEach((grain, i) => grain.position.set(Math.sin(i * 7) * 0.025, -((time * 1.4 + i / 24) % 1) * 1.05, 0));
    };
  },
};

export default function Scene({ id, label }) {
  const ref = useRef(null);
  const present = useRef(true);
  present.current = useIsPresent();

  useEffect(() => {
    const host = ref.current;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false;
    let cleanup = () => {};

    // Loaded on first use, so the home screen stays light.
    import('three').then((THREE) => {
      if (stopped) return;
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // no WebGL: the statistics around the scene still work
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
      camera.position.set(0, 1.3, 6.4);
      camera.lookAt(0, 0, 0);
      scene.add(new THREE.HemisphereLight('#ffffff', '#2a1a70', 2.2));
      const sun = new THREE.DirectionalLight('#ffffff', 2.2);
      sun.position.set(3, 5, 4);
      scene.add(sun);
      const root = new THREE.Group();
      scene.add(root);
      const update = SCENES[id](THREE, root);

      let pointer = 0;
      const move = (e) => (pointer = e.clientX / innerWidth - 0.5);
      addEventListener('pointermove', move);

      let progress = still ? 1 : 0;
      let last = performance.now();
      let frame;
      const draw = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        progress = still ? 1 : clamp(progress + (present.current ? dt / 1.6 : -dt / 0.6));
        const size = host.clientWidth;
        if (renderer.domElement.clientWidth !== size) renderer.setSize(size, size);
        const time = still ? 0 : now / 1000;
        update(progress, time);
        root.rotation.y = Math.sin(time * 0.5) * 0.35 + pointer * 0.9;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);

      cleanup = () => {
        cancelAnimationFrame(frame);
        removeEventListener('pointermove', move);
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    });

    return () => {
      stopped = true;
      cleanup();
    };
  }, [id]);

  return <div ref={ref} className="scene" role="img" aria-label={label} />;
}
