import { buildRoom } from './room';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t) => t * t * (3 - 2 * t);
const FRONT = 9; // z of the wall with the window
const EYE = 1.5; // height of the window centre
const ENTER = 1.8; // seconds to fly from the window to the subject
const EXIT = 0.78; // seconds to fly back out
const DELAY = 400; // ms: the first frames compile shaders and stall, so the camera waits them out

// Runs one room: renderer, camera flight and the subject. Returns a cleanup function.
export function start({ THREE, RoomEnvironment, build, host, domain, origin, live }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mounted = performance.now();
  const V = THREE.Vector3;
  const UP = new V(0, 1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const room = buildRoom(THREE, scene, {
    hue: domain.color,
    deep: domain.glow,
    aspect: clamp(origin.width / origin.height, 0.55, 1.8),
    front: FRONT,
    eye: EYE,
  });
  const subject = build(THREE, scene, { hue: domain.color, deep: domain.glow, room, still });

  // Reflections per material: scene.environment would override each material's own strength.
  scene.traverse((o) => {
    for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !m.envMap) {
      m.envMap = envMap;
      m.envMapIntensity *= 0.45; // the studio map is bright; this keeps the room moody
    }
  });

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
  const pos = new V();
  const tgt = new V();
  const want = new V();
  const wantT = new V();
  const far = new V(0, EYE, FRONT - 12);
  const outside = new V();
  let entry = null;
  let exit = null;
  let lift = 0;

  const shotPose = (index, outP, outT) => {
    const shot = subject.shots[index] ?? subject.shots[0];
    outT.set(...shot.t);
    outP.set(...shot.p).sub(outT);
    // Tall screens see less sideways, so step back.
    if (camera.aspect < 1) outP.multiplyScalar(clamp(0.8 / camera.aspect, 1, 1.85));
    outP.applyAxisAngle(UP, live.yaw);
    outP.add(outT);
  };

  let w = 0;
  let h = 0;
  const resize = () => {
    if (host.clientWidth === w && host.clientHeight === h) return;
    w = host.clientWidth;
    h = host.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 42 : 34;
    camera.updateProjectionMatrix();
    // Start where the window looks as big as the card did when the home screen zoomed into it.
    outside.set(0, EYE, FRONT + Math.min(room.windowH, (room.windowH * clamp(origin.width / origin.height, 0.55, 1.8)) / camera.aspect) / 1.15 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
    // Start close enough that the window is wider and taller than the screen: no frame pops in.
  };

  const pointer = { x: 0, y: 0, over: false, down: false, mouse: false };
  // Dragging turns the camera around the subject; a click on an item shows it off, a click elsewhere goes back.
  const drag = { yaw: 0, pitch: 0, x: 0, y: 0, moved: 0 };
  const items = subject.items ?? [];
  const ray = new THREE.Raycaster();
  const sphere = new THREE.Spherical();
  let settled = false;
  let showcase = null;
  let shown = live.shot;
  const picked = () => {
    ray.setFromCamera(pointer, camera);
    let o = ray.intersectObjects(items, true)[0]?.object;
    while (o && !items.includes(o)) o = o.parent;
    return o;
  };
  const move = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointer.over = e.target === renderer.domElement;
    pointer.mouse = e.pointerType === 'mouse';
    if (pointer.down && settled) {
      drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      drag.yaw -= (e.clientX - drag.x) * 0.006;
      drag.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.6, 0.6);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
    if (pointer.over) renderer.domElement.style.cursor = pointer.down ? 'grabbing' : settled && items.length && picked() ? 'pointer' : 'grab';
  };
  const down = (e) => {
    move(e);
    pointer.down = pointer.over;
    Object.assign(drag, { x: e.clientX, y: e.clientY, moved: 0 });
  };
  const up = () => {
    if (pointer.down && settled && drag.moved < 6) {
      const item = picked();
      if (item) {
        const box = new THREE.Box3().setFromObject(item);
        const centre = box.getCenter(new V());
        showcase = { centre, dist: box.getSize(new V()).length() * 1.7 + 0.5, az: Math.atan2(pos.x - centre.x, pos.z - centre.z), start: performance.now() };
        drag.yaw = drag.pitch = 0;
      } else if (showcase) showcase = null;
    }
    pointer.down = false;
    if (!pointer.mouse) pointer.over = false;
  };
  const leave = () => (pointer.over = false);
  const cancel = () => (pointer.down = pointer.over = false); // the page scrolled instead: not a click
  addEventListener('pointermove', move);
  addEventListener('pointerdown', down);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);
  document.documentElement.addEventListener('pointerleave', leave);

  let last = performance.now();
  let lag = 0;
  let frame;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    // Built for fast graphics cards; one that keeps missing frames drops to one pixel per screen pixel.
    lag = lag * 0.97 + (dt > 0.022 ? 0.03 : 0);
    if (lag > 0.5 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1);
      w = 0;
    }
    last = now;
    const time = now / 1000;
    resize();

    if (!entry) {
      const hp = new V();
      const ht = new V();
      shotPose(0, hp, ht);
      entry = {
        start: Math.max(now, mounted + DELAY),
        target: ht,
        curve: new THREE.CatmullRomCurve3(
          [outside.clone(), new V(0, EYE, FRONT + 0.25), new V(hp.x * 0.3, THREE.MathUtils.lerp(EYE, hp.y, 0.4), THREE.MathUtils.lerp(FRONT, hp.z, 0.5)), hp],
          false,
          'centripetal',
        ),
      };
      pos.copy(outside);
      tgt.copy(far);
    }

    let reveal;
    if (!live.present) {
      // Leaving: fly back out through the window along a fresh path from wherever the camera is.
      if (!exit) {
        const points = [pos.clone()];
        if (pos.z < 1.5) {
          const hp = new V();
          shotPose(0, hp, new V());
          points.push(hp);
        }
        points.push(new V(0, THREE.MathUtils.lerp(points.at(-1).y, EYE, 0.6), THREE.MathUtils.lerp(points.at(-1).z, FRONT, 0.6)), new V(0, EYE, FRONT + 0.25), outside.clone());
        exit = { start: now, from: tgt.clone(), curve: new THREE.CatmullRomCurve3(points, false, 'centripetal') };
      }
      const k = still ? 1 : clamp((now - exit.start) / 1000 / EXIT);
      const e = ease(k);
      exit.curve.getPointAt(e, pos);
      tgt.copy(exit.from).lerp(far, smooth(clamp(k / 0.75)));
      reveal = 1 - k;
      lift = 1 - e;
    } else {
      const k = still ? 1 : clamp((now - entry.start) / 1000 / ENTER);
      if (k < 1) {
        const e = ease(k);
        entry.curve.getPointAt(e, pos);
        tgt.copy(far).lerp(entry.target, smooth(clamp((e - 0.1) / 0.9)));
        lift = e;
      } else {
        // Inside: glide to the shot for whatever the person is looking at, turned by any drag.
        settled = true;
        if (live.shot !== shown) {
          shown = live.shot;
          showcase = null;
          drag.yaw = drag.pitch = 0;
        }
        if (showcase) {
          // Like an advert: a slow turn around the item, rising and dipping.
          const s = (now - showcase.start) / 1000;
          const az = showcase.az + s * 0.32 + drag.yaw;
          const el = clamp(0.32 + 0.22 * Math.sin(s * 0.45) + drag.pitch, -0.05, 1.2);
          wantT.copy(showcase.centre);
          want.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(showcase.dist * (1 + 0.1 * Math.sin(s * 0.3))).add(wantT);
        } else {
          shotPose(live.shot, want, wantT);
          sphere.setFromVector3(want.sub(wantT));
          sphere.theta += drag.yaw;
          sphere.phi = clamp(sphere.phi - drag.pitch, 0.15, 1.75);
          want.setFromSpherical(sphere).add(wantT);
        }
        if (pointer.mouse && !pointer.down && camera.aspect >= 1) {
          const side = new V().subVectors(wantT, want).cross(UP).normalize();
          want.addScaledVector(side, pointer.x * 0.22).addScaledVector(UP, pointer.y * 0.12);
        }
        const a = 1 - Math.exp(-dt * 2.6);
        pos.lerp(want, a);
        tgt.lerp(wantT, a);
        lift = 1;
      }
      reveal = k;
    }

    // On narrow screens the panels sit below, so lift the picture into the top half once inside.
    camera.setViewOffset(w, h, 0, camera.aspect < 1 ? h * 0.17 * lift : 0, w, h);
    camera.position.copy(pos);
    camera.lookAt(tgt);
    camera.updateMatrixWorld();
    room.update(time, dt);
    subject.update(dt, time, { reveal, pointer, camera, height: h * renderer.getPixelRatio() });
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove', move);
    removeEventListener('pointerdown', down);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    document.documentElement.removeEventListener('pointerleave', leave);
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) {
        if (!m) continue;
        for (const value of Object.values(m)) if (value?.isTexture) value.dispose();
        for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose();
        m.dispose();
      }
    });
    envMap.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
