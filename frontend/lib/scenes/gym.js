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
  const top = room.plinth(1.25);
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

  castShadows(set);

  // A small light that slowly circles the set, so reflections keep moving.
  const glint = new THREE.PointLight('#ffffff', 2.2, 3, 2);
  scene.add(glint);

  const pieces = [plate, dumbbell, bell].map((object) => ({ object, y: object.position.y }));
  const world = (x, y, z) => [x, top + y, z];

  return {
    shots: [
      orbit(world(0, 0.3, 0), 4.8, 0.42, 0.28),
      orbit(world(-0.55, 0.12, -0.42), 2.1, -0.5, 0.95), // bench press: the plate
      orbit(world(0.32, 0.35, 0.12), 2.1, 0.25, 0.18), // shoulder press: the kettlebell
      orbit(world(-0.5, 0.12, 0.48), 1.8, -0.45, 0.35), // triceps: the dumbbell
      orbit(world(0, 0.1, 0), 3.6, 0, 1.15), // volume: everything from above
      orbit(world(0.1, 0.3, 0), 3, 1.35, 0.06), // time: low from the side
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
