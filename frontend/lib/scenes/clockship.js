// The centrepiece of the home page: a clock that has survived too many disasters. Its hull is the broken C of the logo,
// cratered and torn. Behind its shattered glass there is no dial, only space folding through itself, and fainter and
// fainter outlines of the clock trail away behind it, as if its past were still there.
import { CRATERS, NEEDLES, PIECES, SHARDS, THORN, blade, jag, place, random, vines, xy } from '../wreck';
import { prism } from './prism';
import { canvasTexture, castShadows } from './shapes';

const TAU = Math.PI * 2;
const HOUR = TAU / 24;
const DEG = Math.PI / 180;
const at = (hour) => Math.PI / 2 - hour * HOUR; // clock angle (0 at the top) to maths angle
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4;

// The glass, struck hard once and grazed once. Each blow leaves crushed glass in the middle, long cracks that fork on their
// way out, and a broken web of shorter ones joining them.
function drawCracks(g, size) {
  const half = size / 2;
  const line = (points, width, strength) => {
    // a dark edge beside each bright one makes the crack look cut into the glass
    for (const [color, shift, w] of [[`rgba(0,0,0,${strength})`, 2.4, 1.3], [`rgba(228,238,250,${strength})`, 0, 1]]) {
      g.strokeStyle = color;
      for (let i = 1; i < points.length; i++) {
        g.lineWidth = w * width * (1 - (0.8 * i) / points.length);
        g.beginPath();
        g.moveTo(points[i - 1][0] + shift, points[i - 1][1] + shift);
        g.lineTo(points[i][0] + shift, points[i][1] + shift);
        g.stroke();
      }
    }
  };
  const walk = ([x, y], angle, steps, seed, reach) => {
    const points = [[x, y]];
    for (let i = 0; i < steps; i++) {
      angle += (random(seed + i) - 0.5) * 0.55;
      const step = reach * (0.5 + random(seed + i + 50));
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      points.push([x, y]);
    }
    return points;
  };
  const blow = (hour, r, count, scale, seed) => {
    const start = [half + Math.cos(at(hour)) * half * r, half - Math.sin(at(hour)) * half * r];
    const step = size * 0.021 * scale;
    const rays = Array.from({ length: count }, (_, i) => {
      const angle = ((i + random(seed + i) * 0.75) / count) * TAU;
      const long = random(seed + i + 20) > 0.45;
      const points = walk(start, angle, long ? 34 : 13, seed + i * 97, step);
      line(points, long ? 7 * scale : 4.5 * scale, long ? 0.85 : 0.65);
      // forks, and forks of those forks
      for (const [from2, turn] of long ? [[5, 0.6], [11, -0.7], [18, 0.5]] : [[5, -0.6]]) {
        const way = random(seed + i + from2) > 0.5 ? turn : -turn;
        const fork = walk(points[from2], angle + way, 10, seed + i * 31 + from2, step * 0.8);
        line(fork, 3.4 * scale, 0.55);
        line(walk(fork[4], angle + way * 2, 5, seed + i * 17 + from2, step * 0.6), 2, 0.4);
      }
      return points;
    });
    for (const [ring, keep] of [[1, 0.95], [2, 0.85], [3, 0.6], [5, 0.65], [8, 0.45], [12, 0.3]]) {
      rays.forEach((ray, i) => {
        const next = rays[(i + 1) % count];
        const a = ray[ring];
        const b = next[Math.min(ring + (random(seed + i + ring) > 0.6 ? 1 : 0), next.length - 1)];
        if (random(seed + i * 13 + ring) > keep) return;
        // the slab between two cracks has shifted, so it catches the light differently
        g.fillStyle = `rgba(214,228,245,${(0.02 + 0.1 * random(seed + i * 5 + ring)) / (1 + ring * 0.25)})`;
        g.beginPath();
        for (const p of [ray[ring - 1], a, b, next[ring - 1]]) g.lineTo(...p);
        g.fill();
        const bend = [(a[0] + b[0]) / 2 + (random(i + ring * 9) - 0.5) * step, (a[1] + b[1]) / 2 + (random(i + ring * 11) - 0.5) * step];
        line([a, bend, b], 3.2 * scale, 0.6);
      });
    }
    for (let i = 0; i < 90; i++) { // crushed glass
      const a = random(seed + i + 300) * TAU;
      const d = random(seed + i + 400) ** 2 * step * 3.4;
      const s = step * (0.06 + 0.2 * random(seed + i + 500));
      g.fillStyle = `rgba(235,243,252,${0.15 + 0.6 * random(seed + i + 600)})`;
      g.beginPath();
      for (const k of [0, 2.2, 4.1]) g.lineTo(start[0] + Math.cos(a) * d + Math.cos(a * 3 + k) * s, start[1] + Math.sin(a) * d + Math.sin(a * 3 + k) * s * 0.7);
      g.fill();
    }
  };
  blow(11.85, 0.5, 17, 0.95, 0);
  blow(20.6, 0.66, 9, 0.5, 700);
}

export function start({ THREE, RoomEnvironment, mergeGeometries, host, live }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 30);
  camera.position.z = 9.2;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#ffe9cf', 3);
  key.position.set(-3, 4, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 12 });
  const teal = new THREE.DirectionalLight('#6fc3c9', 3.2);
  teal.position.set(4, -1, -2);
  const rose = new THREE.DirectionalLight('#e0937f', 1.3);
  rose.position.set(-4, -2.5, -1.5);
  scene.add(key, teal, rose);

  const metal = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
  const iron = metal('#ffffff', 0.85, 0.42);
  Object.assign(iron, { vertexColors: true, flatShading: true }); // flat facets read as beaten metal
  const black = metal('#181b25', 0.8, 0.3);
  const steel = metal('#e9edf2', 0.9, 0.24);
  Object.assign(steel, { flatShading: true, emissive: new THREE.Color('#cfd8e4'), emissiveIntensity: 0.22 });
  const bark = metal('#6e4835', 0.1, 0.75);
  Object.assign(bark, { emissive: new THREE.Color('#4a2a1c'), emissiveIntensity: 0.35 });
  const barb = metal('#c9a07c', 0.15, 0.45);
  Object.assign(barb, { emissive: new THREE.Color('#8a5a3c'), emissiveIntensity: 0.3 });

  const clock = new THREE.Group();
  scene.add(clock);
  const mesh = (geometry, material, parent = clock) => {
    const m = new THREE.Mesh(geometry, material);
    parent.add(m);
    return m;
  };

  // A solid length of battered metal. The grid's columns run along the piece and its rows go once around the cross-section;
  // the first and last columns are pinched flat to close the torn ends.
  const bare = new THREE.Color('#737a87');
  const rust = new THREE.Color('#7a4a35');
  const soot = new THREE.Color('#17151a');
  const tone = new THREE.Color();
  const PLATE = [8.3, 5.1, 11.7]; // length of the plates on each deck, in degrees
  const surface = (p, degrees, r, u, top) => {
    // a raised spine, a deck on either side of it and a bevel at each rim, all a little dented
    const off = Math.abs(2 * u - 1);
    let z = top * (off < 0.3 ? 1 : off < 0.8 ? 0.66 : 0.66 - (off - 0.8) * 2.6) + (jag(11, degrees + u * 9, 4.3) * 0.016 + jag(12, degrees * 0.7 - u * 13, 2.3) * 0.007) * (p.rough ?? 1);
    let burnt = 0;
    if (!p.rough) {
      for (const [angle, across, size, depth] of CRATERS) {
        const d = Math.hypot((degrees - angle) * DEG * r, (u - across) * 0.22) / size;
        if (d < 1) z -= depth * (1 - d * d);
        else if (d < 1.35) z += depth * 0.35 * (1.35 - d); // metal thrown up around the hole
        burnt = Math.max(burnt, 1.5 - d * 0.75);
      }
    }
    // The hull is laid in plates, offset from deck to deck: each aged differently, with a dark groove around it.
    const deck = u < 0.35 ? 0 : u < 0.65 ? 1 : 2;
    const along = degrees / PLATE[deck] + deck * 0.37;
    const gap = !p.rough && Math.min(along % 1, 1 - (along % 1)) * PLATE[deck] < 0.3;
    if (gap) z -= 0.014;
    return [z, burnt, gap ? 0.15 : 0.6 + 0.65 * random(Math.floor(along) + deck * 100)];
  };
  const plate = (p, top, bottom) => {
    const ACROSS = 20;
    const along = Math.max(4, Math.round((p.to - p.from) * 2.5));
    const g = new THREE.PlaneGeometry(1, 1, along + 2, ACROSS * 2 + 2);
    const color = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0, n = 0; j <= ACROSS * 2 + 2; j++) {
      const upper = j <= ACROSS || j === ACROSS * 2 + 2;
      const u = (j <= ACROSS ? j : ACROSS * 2 + 1 - Math.min(j, ACROSS * 2 + 1)) / ACROSS;
      for (let i = 0; i <= along + 2; i++, n++) {
        const s = Math.min(along, Math.max(0, i - 1)) / along;
        const [degrees, r] = place(p, s, u);
        const [x, y] = xy([degrees, r]);
        const [z, burnt, shade] = surface(p, degrees, r, u, top);
        g.attributes.position.setXYZ(n, x, -y, i === 0 || i === along + 2 ? (top + bottom) / 2 : upper ? z : bottom);
        const torn = Math.max(0, 1 - (Math.min(s, 1 - s) * (p.to - p.from)) / 5);
        tone.copy(bare).lerp(rust, Math.min(1, Math.max(0, jag(21, degrees + u * 20, 6) * 1.6 - 0.25))).lerp(soot, Math.min(0.85, Math.max(burnt, torn * 0.8, upper ? 0 : 0.5)));
        tone.multiplyScalar(shade).toArray(color, n * 3);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    return g;
  };
  // Outer hull: three torn lengths, with shards still drifting out of the gap.
  const hull = new THREE.Group();
  clock.add(hull);
  PIECES.forEach((p, i) => {
    const m = mesh(plate(p, 0.1, -0.13), iron, hull);
    m.position.z = [0, 0.045, -0.02][i]; // knocked out of line in depth too
  });
  // The few windows that still have power.
  const dummy = new THREE.Object3D();
  const stick = (geometry, material, spots) => {
    const m = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach(([p, s, u, lift], i) => {
      const [degrees, r] = place(p, s, u);
      const [x, y] = xy([degrees, r]);
      dummy.position.set(x, -y, surface(p, degrees, r, u, 0.1)[0] + [0, 0.045, -0.02][PIECES.indexOf(p)] + lift);
      dummy.rotation.z = -degrees * DEG;
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    hull.add(m);
  };
  stick(new THREE.BoxGeometry(0.009, 0.013, 0.012), new THREE.MeshBasicMaterial({ color: '#ffb066' }), PIECES.flatMap((p, k) => Array.from({ length: 60 }, (_, i) => [p, 0.05 + i * 0.015, i % 3 ? 0.26 : 0.74, 0.003]).filter((_, i) => random(i + k * 70) > 0.62)));
  castShadows(hull);

  // The breaks still smoulder.
  const embers = [134.5, 225].map((degrees) => {
    const light = new THREE.PointLight('#ff5a24', 0, 0.9, 1.6);
    const [x, y] = xy([degrees, 1.32]);
    light.position.set(x, -y, -0.02);
    hull.add(light);
    return light;
  });

  const slivers = SHARDS.map((p, i) => {
    const a = (-(p.from + p.to) / 2) * DEG;
    const middle = [Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0];
    const m = mesh(plate(p, 0.08, -0.1).translate(-middle[0], -middle[1], 0), iron);
    return { m: castShadows(m), a, middle, loose: 0.3 + (i % 3) * 0.35, i }; // further into the gap, further gone
  });

  // Needles with thorny vines around them. The hour hand goes round once a day, the minute hand once an hour.
  const hook = new THREE.ConeGeometry(0.42, 1.1, 8, 6).rotateZ(-Math.PI / 2).translate(0.45, 0, 0);
  const bend = hook.attributes.position;
  for (let i = 0; i < bend.count; i++) bend.setXYZ(i, bend.getX(i), bend.getY(i) - 0.42 * Math.max(0, bend.getX(i)) ** 2, bend.getZ(i) * 0.6);
  hook.computeVertexNormals();
  const hand = (shape, z, needle = steel, stem = bark, thorn = barb) => {
    const g = new THREE.Group();
    g.position.z = z;
    mesh(new THREE.LatheGeometry(blade(shape).map(([x, y]) => new THREE.Vector2(x, y)), 4), needle, g);
    for (const { at: along, thick, thorns } of vines(shape)) {
      const STEPS = 260;
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: STEPS + 1 }, (_, i) => new THREE.Vector3(...along(i / STEPS))));
      const tube = new THREE.TubeGeometry(curve, STEPS, 1, 7);
      const { position, normal } = tube.attributes;
      for (let i = 0; i < position.count; i++) { // thinner towards the tip
        const off = thick(Math.floor(i / 8) / STEPS) - 1;
        position.setXYZ(i, position.getX(i) + normal.getX(i) * off, position.getY(i) + normal.getY(i) * off, position.getZ(i) + normal.getZ(i) * off);
      }
      mesh(tube, stem, g);
      for (const { t, size } of thorns) {
        const m = mesh(hook, thorn, g);
        const [x, y, depth] = along(t);
        m.position.set(x, y, depth);
        m.rotation.y = x < 0 ? Math.PI : 0;
        m.scale.setScalar(size);
      }
    }
    clock.add(g);
    return castShadows(g);
  };
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const hourHand = hand(NEEDLES.hour, 0);
  const minuteHand = hand(NEEDLES.minute, 0.07);
  const secondHand = hand(NEEDLES.second, 0.13, glow('#ff6238'), glow('#8f2f18'), glow('#d9502c'));
  mesh(new THREE.CylinderGeometry(0.034, 0.05, 0.2, 9).rotateX(Math.PI / 2), steel).position.z = 0.06;

  // The glass fills the hull, but where the hull is broken away its edge is only jagged remains.
  const brink = (degrees) => {
    const open = Math.min(1, Math.max(0, (44 - Math.abs(degrees)) / 8));
    return 1.2 - open * (0.06 + 0.3 * (jag(31, degrees, 5.5) + 0.5)) + jag(32, degrees, 3) * 0.03;
  };
  const pane = (z, bulge) => {
    const g = new THREE.RingGeometry(0, 1, 240, 20);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      const r = brink(Math.atan2(y, x) / DEG);
      position.setXYZ(i, x * r, y * r, z + bulge * (1 - x * x - y * y));
      uv.setXY(i, (x * r) / 2.44 + 0.5, (y * r) / 2.44 + 0.5);
    }
    g.computeVertexNormals();
    return g;
  };
  const depths = prism(THREE);
  mesh(pane(-0.1, 0), depths.material);
  const rim = Array.from({ length: 361 }, (_, i) => new THREE.Vector3(Math.cos(i * DEG) * brink(i > 180 ? i - 360 : i), Math.sin(i * DEG) * brink(i > 180 ? i - 360 : i), 0.08));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, false, 'catmullrom', 0.05), 720, 0.005, 5), new THREE.MeshBasicMaterial({ color: '#a9c6cf', transparent: true, opacity: 0.6 }));

  // Domed glass: almost invisible except for its rim, one soft window of light and the cracks.
  const dome = pane(0.08, 0.2);
  mesh(dome, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN, vV;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vN, vV;
      void main() {
        vec3 n = normalize(vN), v = normalize(vV);
        vec3 r = reflect(-v, n);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 2.6);
        float x = r.x * 0.86 - r.y * 0.5, y = r.x * 0.5 + r.y * 0.86;
        float pane = smoothstep(0.17, 0.1, abs(x + 0.32)) * smoothstep(-0.35, 0.55, y);
        gl_FragColor = vec4(vec3(0.6, 0.78, 0.85) * rim * 0.9 + vec3(1.0, 0.95, 0.88) * pane * 0.085, 1.0);
      }`,
  })).renderOrder = 2;
  const cracks = mesh(dome, new THREE.MeshBasicMaterial({ map: canvasTexture(THREE, 2048, 2048, drawCracks), transparent: true, depthWrite: false, toneMapped: false }));
  cracks.renderOrder = 3;

  // Echoes: the same broken outline, again and again, sliding away into the past.
  const trace = mergeGeometries(PIECES.map((p) => {
    const points = Array.from({ length: 91 }, (_, i) => xy(place(p, i / 90, 0.5))).map(([x, y]) => new THREE.Vector3(x, -y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1), 180, 0.004, 5);
  }));
  const ECHOES = 7;
  const echoes = Array.from({ length: ECHOES }, () => {
    const m = mesh(trace, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    m.renderOrder = -1;
    return m;
  });
  const near = new THREE.Color('#f0d9b8');
  const far = new THREE.Color('#4f8f97');

  const DUST = 70;
  const dust = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), black, DUST);
  dust.frustumCulled = false;
  clock.add(dust);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0 };
  const move = (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  };
  if (!still) addEventListener('pointermove', move, { passive: true });

  let frame;
  let last = 0;
  let time = 0;
  let w = 0;
  let h = 0;
  const lean = { x: 0, y: 0 };
  const tick = (ms) => {
    frame = requestAnimationFrame(tick);
    // The first frame is drawn straight away, hidden under the opening logo, so the graphics card is ready for the reveal.
    if (last && (live.paused || live.booting || (still && ms - last < 1000))) return;
    const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0;
    last = ms;
    time = still ? 60 : time + dt;
    if (host.clientWidth !== w || host.clientHeight !== h) {
      w = host.clientWidth;
      h = host.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const k = 1 - Math.exp(-dt * 4);
    lean.x += (pointer.x - lean.x) * k;
    lean.y += (pointer.y - lean.y) * k;
    const intro = ease(time / 2.6);
    clock.rotation.set(-0.13 + lean.y * 0.14 + Math.sin(time * 0.21) * 0.012, 0.2 + lean.x * 0.24 + Math.sin(time * 0.17) * 0.018, 0);
    clock.scale.setScalar(0.82 + 0.18 * intro);
    hull.rotation.z = (1 - intro) * -1.9;
    depths.turn(time);

    const now = new Date();
    const seconds = now.getSeconds() + (still ? 0 : now.getMilliseconds() / 1000);
    const minutes = now.getMinutes() + seconds / 60;
    const hours = now.getHours() + minutes / 60;
    hourHand.rotation.z = -hours * HOUR;
    minuteHand.rotation.z = (-minutes / 60) * TAU;
    secondHand.rotation.z = (-seconds / 60) * TAU;
    embers.forEach((light, i) => {
      light.intensity = intro * (1.5 + 0.5 * Math.sin(time * 2.3 + i * 2) + 0.35 * Math.sin(time * 7.1 + i));
    });
    for (const s of slivers) {
      const away = s.loose * (0.07 + 0.015 * Math.sin(time * 0.35 + s.i * 2)) + (1 - intro) * 0.5;
      s.m.position.set(s.middle[0] + Math.cos(s.a) * away, s.middle[1] + Math.sin(s.a) * away, s.middle[2] + (random(s.i) - 0.5) * 0.3 * s.loose);
      const turn = s.loose * (0.5 + 0.12 * Math.sin(time * 0.28 + s.i));
      s.m.rotation.set(turn * (random(s.i + 9) - 0.5) * 2, turn * (random(s.i + 19) - 0.5) * 2, turn * 0.4);
    }
    for (let i = 0; i < DUST; i++) {
      // grains leave the break and thin out to the right
      const life = (random(i) + time * 0.018 * (0.5 + random(i + 100))) % 1;
      const a = (random(i + 200) - 0.5) * 1.35;
      const r = 1.32 + life * 0.95;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, (random(i + 300) - 0.5) * 0.35);
      dummy.rotation.set(time * 0.3 + i, time * 0.2 + i * 2, 0);
      dummy.scale.setScalar((0.004 + random(i + 400) ** 3 * 0.015) * Math.sin(life * Math.PI) * intro);
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;

    echoes.forEach((m, i) => {
      const age = (i + time * 0.16) % ECHOES;
      const t = age / ECHOES;
      m.position.z = -0.12 - age * 0.42;
      m.scale.setScalar(1 + age * 0.15);
      m.rotation.z = age * 0.1;
      m.material.color.copy(near).lerp(far, t);
      m.material.opacity = 0.75 * Math.min(1, age * 1.5) * (1 - t) ** 1.6 * intro;
    });
    renderer.render(scene, camera);
    host.dataset.ready = '';
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove', move);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    scene.environment.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
