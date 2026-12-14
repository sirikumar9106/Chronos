import { canvasTexture, castShadows, font, lathe, orbit } from './shapes';

const clamp = (v) => Math.min(1, Math.max(0, v));
const settle = (t) => 1 - (1 - t) ** 3;

// Printed numbers for the plate and the kettlebell, drawn once.
function label(THREE, text, ring, colour) {
  return canvasTexture(THREE, 512, 512, (g, w) => {
    g.translate(w / 2, w / 2);
    g.fillStyle = colour;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!ring) {
      g.font = font('800 200px', '--display');
      g.fillText(text, 0, 10);
      return;
    }
    g.font = font('700 46px', '--display');
    for (const turn of [0, Math.PI]) {
      g.save();
      g.rotate(turn);
      g.fillText(text, 0, -150);
      g.restore();
    }
  });
}

export function build(THREE, scene, { hue, room }) {
  const top = room.plinth(1.45);
  const accent = new THREE.Color(hue);
  const set = new THREE.Group();
  set.position.y = top;
  scene.add(set);

  // Matte black cast iron; the colour comes from the printing and the light.
  const coat = new THREE.MeshPhysicalMaterial({ color: '#1d1e24', roughness: 0.48, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const trim = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.35, roughness: 0.4 });
  const rubber = new THREE.MeshPhysicalMaterial({ color: '#17171b', roughness: 0.78, sheen: 0.4, sheenColor: '#3a3a44', sheenRoughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: '#d9dce4', metalness: 1, roughness: 0.22 });

  // Kettlebell: a cast body with a flat base and a round handle.
  const bell = new THREE.Group();
  const body = [[0, 0]];
  for (let a = -0.95; a <= Math.PI / 2 + 0.001; a += 0.06) body.push([0.3 * Math.cos(a), 0.3 * Math.sin(a) + 0.3 * Math.sin(0.95)]);
  const bodyMesh = new THREE.Mesh(lathe(THREE, body), coat);
  bell.add(bodyMesh);
  const handle = new THREE.CatmullRomCurve3(
    [[-0.17, 0.42], [-0.215, 0.56], [-0.16, 0.68], [0, 0.715], [0.16, 0.68], [0.215, 0.56], [0.17, 0.42]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  );
  bell.add(new THREE.Mesh(new THREE.TubeGeometry(handle, 96, 0.036, 24), coat));
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 48),
    new THREE.MeshStandardMaterial({ map: label(THREE, '24', false, hue), transparent: true, roughness: 0.6 }),
  );
  face.position.set(0, 0.25, 0.3);
  bell.add(face);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.006, 8, 96), trim);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.475;
  bell.add(collar);
  bell.position.set(0.32, 0, 0.12);
  bell.rotation.y = -0.45;
  set.add(bell);

  // Hex dumbbell lying on a flat face.
  const dumbbell = new THREE.Group();
  for (const side of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.15, 6), rubber);
    head.rotation.set(Math.PI / 2, 0, 0);
    head.position.z = side * 0.21;
    dumbbell.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 32), steel);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = side * 0.29;
    dumbbell.add(cap);
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 32), steel);
  grip.rotation.x = Math.PI / 2;
  dumbbell.add(grip);
  dumbbell.rotation.y = 1.05;
  dumbbell.position.set(-0.5, 0.108, 0.48);
  set.add(dumbbell);

  // Bumper plate lying flat, with a steel hub and printed weight.
  const plate = new THREE.Group();
  plate.add(
    new THREE.Mesh(
      lathe(THREE, [[0.13, 0], [0.44, 0], [0.462, 0.012], [0.47, 0.035], [0.47, 0.075], [0.462, 0.098], [0.44, 0.11], [0.13, 0.11], [0.13, 0]], 128),
      rubber,
    ),
    new THREE.Mesh(lathe(THREE, [[0.05, 0.002], [0.14, 0.002], [0.14, 0.114], [0.05, 0.114], [0.05, 0.002]], 96), steel),
  );
  const print = new THREE.Mesh(
    new THREE.RingGeometry(0.15, 0.43, 96),
    new THREE.MeshStandardMaterial({ map: label(THREE, '20 KG', true, hue), transparent: true, roughness: 0.6 }),
  );
  print.rotation.x = -Math.PI / 2;
  print.position.y = 0.1105;
  plate.add(print);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.006, 8, 128), trim);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.055;
  plate.add(band);
  plate.position.set(-0.55, 0, -0.42);
  set.add(plate);

  // A pair of trainers: knit upper, white foam midsole, rubber outsole, laces and a side stripe.
  const shoe = () => {
    const pair = new THREE.Group();
    const extrude = (points, depth, bevel, material) => {
      const shape = new THREE.Shape();
      shape.moveTo(...points[0]);
      for (const p of points.slice(1)) p.length === 4 ? shape.quadraticCurveTo(...p) : shape.lineTo(...p);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 24 });
      geometry.translate(-0.3, 0, -depth / 2);
      const mesh = new THREE.Mesh(geometry, material);
      pair.add(mesh);
      return mesh;
    };
    const knit = new THREE.MeshPhysicalMaterial({ color: '#1c1d24', roughness: 0.85, sheen: 1, sheenColor: '#5a5c6a', sheenRoughness: 0.6 });
    const foam = new THREE.MeshPhysicalMaterial({ color: '#f1f0ec', roughness: 0.6, clearcoat: 0.2 });
    extrude([[0.04, 0.012], [0.55, 0.012], [0.63, 0.012, 0.6, 0.05], [0.03, 0.03], [0, 0.025, 0.02, 0.012]], 0.19, 0.012, rubber);
    extrude([[0.03, 0.028], [0.57, 0.04], [0.62, 0.05, 0.59, 0.085], [0.04, 0.085], [-0.01, 0.07, 0.03, 0.028]], 0.19, 0.015, foam);
    extrude(
      [[0.03, 0.08], [0.56, 0.08], [0.62, 0.1, 0.56, 0.14], [0.44, 0.18, 0.32, 0.23], [0.2, 0.275], [0.13, 0.25, 0.07, 0.28], [0.01, 0.28, 0.01, 0.19], [0.03, 0.08]],
      0.14,
      0.028,
      knit,
    );
    // Collar opening and heel tab.
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 32), new THREE.MeshStandardMaterial({ color: '#0b0b0e', roughness: 0.9 }));
    collar.scale.set(0.075, 1, 0.055);
    collar.position.set(-0.17, 0.285, 0);
    collar.rotation.z = 0.12;
    pair.add(collar);
    const tab = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.02, 0.07, 0.05, 2, 0.008), trim);
    tab.position.set(-0.3, 0.27, 0);
    pair.add(tab);
    // Laces across the tongue.
    const lace = new THREE.MeshStandardMaterial({ color: '#f4f4f6', roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.12, 4, 8), lace);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0.04 - i * 0.045, 0.235 + i * 0.022, 0);
      pair.add(bar);
    }
    // A sweeping stripe on both sides.
    for (const z of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([[-0.2, 0.11], [0, 0.1], [0.14, 0.14], [0.22, 0.2]].map(([x, y]) => new THREE.Vector3(x, y, z * 0.098)));
      pair.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.009, 8), trim));
    }
    return pair;
  };
  const shoes = new THREE.Group();
  const left = shoe();
  left.position.set(0, 0, 0.13);
  left.rotation.y = 0.12;
  const right = shoe();
  right.position.set(0.06, 0, -0.14);
  right.rotation.y = -0.08;
  shoes.add(left, right);
  shoes.position.set(0.7, 0, -0.66);
  shoes.rotation.y = 0.55;
  set.add(shoes);

  castShadows(set);

  // A small light that slowly circles the set, so reflections keep moving.
  const glint = new THREE.PointLight('#ffffff', 2.2, 3, 2);
  scene.add(glint);

  const pieces = [plate, shoes, dumbbell, bell].map((object) => ({ object, y: object.position.y }));
  const world = (x, y, z) => [x, top + y, z];

  return {
    items: [bell, dumbbell, plate, shoes],
    shots: [
      orbit(world(0, 0.3, -0.1), 5.2, 0.42, 0.28),
      orbit(world(-0.55, 0.12, -0.42), 2.1, -0.5, 0.95), // bench press: the plate
      orbit(world(0.32, 0.35, 0.12), 2.1, 0.25, 0.18), // shoulder press: the kettlebell
      orbit(world(-0.5, 0.12, 0.48), 1.8, -0.45, 0.35), // triceps: the dumbbell
      orbit(world(0, 0.1, 0), 3.6, 0, 1.15), // volume: everything from above
      orbit(world(0.7, 0.15, -0.66), 1.9, 0.9, 0.2), // time: the trainers
      orbit(world(0.32, 0.6, 0.12), 1.5, -0.2, 0.4), // best lift: the handle
    ],
    update(dt, time, { reveal }) {
      pieces.forEach(({ object, y }, i) => {
        const k = settle(clamp(reveal * 1.5 - i * 0.14));
        object.position.y = y + (1 - k) * 1.4;
        object.rotation.x = (1 - k) * 0.3 * (i % 2 ? 1 : -1);
      });
      glint.position.set(Math.cos(time * 0.4) * 1.5, top + 1.1, Math.sin(time * 0.4) * 1.5);
    },
  };
}
