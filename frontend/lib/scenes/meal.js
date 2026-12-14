import { canvasTexture, castShadows, font, lathe, orbit, softDot } from './shapes';

const clamp = (v) => Math.min(1, Math.max(0, v));
const settle = (t) => 1 - (1 - t) ** 3;

// The same small piece scattered many times, with its own colour per copy.
function scatter(THREE, geometry, material, count, place) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const { at, turn = [Math.random() * 6, Math.random() * 6, Math.random() * 6], size = 1, colour } = place(i);
    m.compose(p.set(...at), q.setFromEuler(e.set(...turn)), s.setScalar(size));
    mesh.setMatrixAt(i, m);
    if (colour) mesh.setColorAt(i, c.set(colour));
  }
  return mesh;
}

export function build(THREE, scene, { hue, room }) {
  const top = room.plinth(1.05);
  const table = new THREE.Group();
  table.position.y = top;
  scene.add(table);
  const physical = (colour, more) => new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.5, ...more });
  const RoundedBox = THREE.RoundedBoxGeometry;

  // Bowl: dark glazed stoneware with a raw clay foot.
  const bowl = new THREE.Group();
  const R = 0.46;
  const profile = [[0, 0.02], [0.17, 0.02], [0.18, 0], [0.205, 0], [0.215, 0.03], [0.3, 0.08], [0.39, 0.16], [0.44, 0.24], [R, 0.3], [R, 0.31], [0.452, 0.316], [0.44, 0.31], [0.42, 0.25], [0.36, 0.17], [0.26, 0.1], [0.12, 0.07], [0, 0.065]];
  bowl.add(new THREE.Mesh(lathe(THREE, profile, 128), physical('#24232a', { roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 })));
  bowl.add(new THREE.Mesh(lathe(THREE, [[0.17, 0.021], [0.18, 0], [0.205, 0], [0.215, 0.03]], 96), physical('#b59c80', { roughness: 0.9 })));

  // Rice, heaped a little in the middle.
  const fill = (r) => 0.2 + 0.05 * (1 - (r / 0.4) ** 2);
  const disc = (inner, outer, from, to) => {
    const r = inner + Math.sqrt(Math.random()) * (outer - inner);
    const a = from + Math.random() * (to - from);
    return [Math.cos(a) * r, fill(r), Math.sin(a) * r];
  };
  const rice = physical('#f4f1ea', { roughness: 0.55, sheen: 1, sheenColor: '#ffffff' });
  const bed = [];
  for (let r = 0; r <= 0.41; r += 0.0205) bed.push([r, fill(Math.min(r, 0.4)) - 0.006]);
  bowl.add(new THREE.Mesh(lathe(THREE, bed.reverse(), 64), rice));
  bowl.add(
    scatter(THREE, new THREE.CapsuleGeometry(0.0055, 0.014, 3, 6), rice, 3200, () => ({
      at: disc(0, 0.405, 0, Math.PI * 2),
    })),
  );

  // Toppings sit in wedges around the bowl, the way poke is served.
  const wedge = (i) => [(i * Math.PI * 2) / 5 - Math.PI / 2, ((i + 1) * Math.PI * 2) / 5 - Math.PI / 2];
  const lift = (at, h) => [at[0], at[1] + h, at[2]];

  const [s0, s1] = wedge(0);
  bowl.add(
    scatter(THREE, new RoundedBox(0.075, 0.06, 0.075, 3, 0.014), physical('#ff8166', { roughness: 0.38, clearcoat: 0.5, sheen: 0.6, sheenColor: '#ffd0c0' }), 11, (i) => ({
      at: lift(disc(0.1, 0.34, s0 + 0.12, s1 - 0.12), 0.035 + (i % 3) * 0.012),
      turn: [Math.random() * 0.5, Math.random() * 3, Math.random() * 0.5],
      colour: i % 2 ? '#ff8a6e' : '#ff7458',
    })),
  );

  const [a0, a1] = wedge(1);
  const avocado = new THREE.Group();
  const slice = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI);
  for (let i = 0; i < 7; i++) {
    const piece = new THREE.Mesh(slice, physical(i % 2 ? '#b5d063' : '#a9c757', { roughness: 0.45, clearcoat: 0.4 }));
    piece.scale.set(0.13, 0.022, 0.05);
    piece.rotation.set(-Math.PI / 2, 0, (i - 3) * 0.13);
    piece.position.set(0, 0.012 * i, (i - 3) * 0.028);
    avocado.add(piece);
  }
  const mid = (a0 + a1) / 2;
  avocado.position.set(Math.cos(mid) * 0.24, fill(0.24) + 0.03, Math.sin(mid) * 0.24);
  avocado.rotation.set(0.12, -mid, 0);
  bowl.add(avocado);

  const [e0, e1] = wedge(2);
  bowl.add(
    scatter(THREE, new THREE.SphereGeometry(0.024, 16, 12), physical('#78c043', { roughness: 0.35, clearcoat: 0.6 }), 22, (i) => ({
      at: lift(disc(0.12, 0.36, e0 + 0.1, e1 - 0.1), 0.025 + (i % 2) * 0.02),
      turn: [0, Math.random() * 3, 0],
      size: 0.8 + Math.random() * 0.4,
      colour: i % 3 ? '#7cc443' : '#6aae37',
    })),
  );

  const [t0, t1] = wedge(3);
  // Half a cherry tomato, cut face up: the flat face is paler than the skin.
  const half = [[0, 0], [0.04, 0]];
  for (let a = 0.15; a <= Math.PI / 2; a += 0.15) half.push([0.042 * Math.cos(a), -0.042 * Math.sin(a)]);
  half.push([0, -0.042]);
  const tomato = lathe(THREE, half.reverse(), 28); // listed bottom-up so the faces point outwards
  const shades = [];
  for (let i = 0; i < tomato.attributes.position.count; i++) shades.push(...new THREE.Color(tomato.attributes.position.getY(i) > -0.001 ? '#ff8a6a' : '#d92f1e').toArray());
  tomato.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  bowl.add(
    scatter(THREE, tomato, physical('#ffffff', { roughness: 0.25, clearcoat: 1, vertexColors: true }), 6, () => ({
      at: lift(disc(0.12, 0.34, t0 + 0.15, t1 - 0.15), 0.04),
      turn: [(Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5],
    })),
  );

  const [c0, c1] = wedge(4);
  const cucumber = new THREE.CylinderGeometry(0.04, 0.04, 0.014, 28);
  bowl.add(
    scatter(THREE, cucumber, [physical('#2f6b2a', { roughness: 0.4 }), physical('#dcefb8', { roughness: 0.6 }), physical('#dcefb8', { roughness: 0.6 })], 8, (i) => ({
      at: lift(disc(0.12, 0.34, c0 + 0.15, c1 - 0.15), 0.03 + i * 0.004),
      turn: [(Math.random() - 0.5) * 0.7, 0, (Math.random() - 0.5) * 0.7],
    })),
  );

  // A sprinkle of sesame.
  bowl.add(
    scatter(THREE, new THREE.SphereGeometry(0.006, 8, 6).scale(1, 0.5, 1.6), physical('#ffffff', { roughness: 0.6 }), 160, (i) => ({
      at: lift(disc(0, 0.38, 0, Math.PI * 2), 0.008 + Math.random() * 0.06),
      turn: [Math.random(), Math.random() * 3, 0],
      size: 1,
      colour: i % 9 ? '#f3e6c9' : '#2a2626',
    })),
  );
  bowl.position.set(0.05, 0, 0.2);
  table.add(bowl);

  // Carton: a gable top with a screw cap and a simple printed label.
  const carton = new THREE.Group();
  const W = 0.24;
  const H = 0.52;
  const print = canvasTexture(THREE, 512, 1024, (g, w, h) => {
    g.fillStyle = '#f6f1e8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = hue;
    g.beginPath();
    g.moveTo(0, h * 0.62);
    g.bezierCurveTo(w * 0.35, h * 0.55, w * 0.65, h * 0.7, w, h * 0.6);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#2a2230';
    g.font = font('800 92px', '--display');
    g.textAlign = 'center';
    g.fillText('Oat', w / 2, h * 0.3);
    g.font = font('600 46px');
    g.fillText('unsweetened', w / 2, h * 0.37);
    g.fillStyle = '#fff';
    g.font = font('700 54px');
    g.fillText('1 L', w / 2, h * 0.86);
  });
  const paper = physical('#ffffff', { map: print, roughness: 0.55, clearcoat: 0.3 });
  const plain = physical('#f6f1e8', { roughness: 0.55, clearcoat: 0.3 });
  const box = new RoundedBox(W, H, W, 3, 0.012);
  box.translate(0, H / 2, 0);
  carton.add(new THREE.Mesh(box, paper));
  const gable = new THREE.Shape();
  gable.moveTo(-W / 2, 0);
  gable.lineTo(W / 2, 0);
  gable.lineTo(0, 0.1);
  const roof = new THREE.ExtrudeGeometry(gable, { depth: W, bevelEnabled: false });
  roof.translate(0, H, -W / 2);
  carton.add(new THREE.Mesh(roof, plain));
  const fin = new THREE.Mesh(new RoundedBox(0.012, 0.045, W, 2, 0.004), plain);
  fin.position.y = H + 0.115;
  carton.add(fin);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 32), physical(hue, { roughness: 0.35, clearcoat: 0.6 }));
  cap.position.set(0.05, H + 0.05 + 0.012, 0);
  cap.rotation.z = -Math.atan2(0.1, W / 2);
  carton.add(cap);
  carton.position.set(-0.62, 0, -0.3);
  carton.rotation.y = 0.55;
  table.add(carton);

  // Glass of juice with ice and a straw; it fills as the camera arrives.
  const glass = new THREE.Group();
  const G = 0.115;
  const GH = 0.38;
  glass.add(
    new THREE.Mesh(
      lathe(THREE, [[0, 0.002], [G - 0.01, 0.002], [G, 0.012], [G + 0.01, GH], [G + 0.004, GH + 0.002], [G - 0.004, GH], [G - 0.012, 0.03], [0, 0.03]], 96),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.04, thickness: 0.05, ior: 1.5, specularIntensity: 1 }),
    ),
  );
  const juice = new THREE.Mesh(
    new THREE.CylinderGeometry(G - 0.004, G - 0.012, 1, 64),
    // Solid, not see-through: three.js leaves see-through objects out of what the glass refracts.
    new THREE.MeshPhysicalMaterial({ color: '#ff9124', emissive: '#ff6a00', emissiveIntensity: 0.25, roughness: 0.2, clearcoat: 1 }),
  );
  juice.geometry.translate(0, 0.5, 0);
  juice.position.y = 0.03;
  glass.add(juice);
  const ice = [];
  for (let i = 0; i < 3; i++) {
    const cube = new THREE.Mesh(
      new RoundedBox(0.06, 0.06, 0.06, 3, 0.012),
      new THREE.MeshPhysicalMaterial({ color: '#fff6ec', transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1 }),
    );
    cube.rotation.set(i, i * 2, i * 0.5);
    ice.push({ cube, x: Math.cos(i * 2.1) * 0.04, z: Math.sin(i * 2.1) * 0.04 });
    glass.add(cube);
  }
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.5, 16),
    physical('#ffffff', {
      roughness: 0.4,
      map: canvasTexture(THREE, 32, 256, (g, w, h) => {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, w, h);
        g.fillStyle = hue;
        for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 14);
      }),
    }),
  );
  straw.position.set(0.03, 0.32, 0);
  straw.rotation.z = -0.22;
  glass.add(straw);
  glass.position.set(0.66, 0, -0.18);
  table.add(glass);
  castShadows(table);
  glass.traverse((o) => (o.castShadow = false));

  // Steam rising from the bowl: a few soft puffs, slow and faint.
  const puffs = [];
  const puffMap = softDot(THREE);
  for (let i = 0; i < 14; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, color: '#ffffff', transparent: true, depthWrite: false, opacity: 0 }));
    scene.add(sprite);
    puffs.push({ sprite, offset: i / 14, x: (Math.random() - 0.5) * 0.3, z: (Math.random() - 0.5) * 0.2 });
  }

  const pieces = [carton, glass, bowl].map((object) => ({ object, y: object.position.y }));
  const world = (x, y, z) => [x, top + y, z];

  return {
    items: [bowl, carton, glass],
    shots: [
      orbit(world(0, 0.28, 0), 4.2, 0.28, 0.42),
      orbit(world(-0.03, 0.3, 0.05), 1.8, -0.7, 0.85), // protein: salmon and beans
      orbit(world(0.05, 0.28, 0.2), 1.7, 0.2, 1.1), // carbs: the rice
      orbit(world(0.2, 0.3, 0.35), 1.6, 0.6, 0.7), // fat: the avocado
      orbit(world(0.66, 0.22, -0.18), 1.6, 0.55, 0.18), // water: the glass
      orbit(world(-0.62, 0.35, -0.3), 1.9, -0.35, 0.22), // breakfast: the carton
      orbit(world(0.05, 0.25, 0.2), 1.8, 0, 1.35), // lunch: the bowl from above
    ],
    update(dt, time, { reveal }) {
      pieces.forEach(({ object, y }, i) => {
        const k = settle(clamp(reveal * 1.5 - i * 0.16));
        object.position.y = y + (1 - k) * 1.3;
      });
      const level = 0.04 + 0.27 * settle(clamp((reveal - 0.45) / 0.55));
      juice.scale.y = level;
      ice.forEach(({ cube, x, z }, i) => cube.position.set(x, 0.03 + level - 0.02 + Math.sin(time * 1.2 + i) * 0.004, z));
      puffs.forEach((puff) => {
        const k = (time * 0.12 + puff.offset) % 1;
        puff.sprite.position.set(bowl.position.x + puff.x + Math.sin(time * 0.6 + puff.offset * 9) * 0.05 * k, top + bowl.position.y + 0.34 + k * 0.7, bowl.position.z + puff.z);
        puff.sprite.scale.setScalar(0.12 + k * 0.3);
        puff.sprite.material.opacity = Math.sin(k * Math.PI) * 0.07 * reveal;
      });
    },
  };
}
