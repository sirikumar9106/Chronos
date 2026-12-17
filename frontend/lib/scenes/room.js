import { random } from '../wreck';
import { canvasTexture, lathe, roundedRect, softDot } from './shapes';

// The sky of the home page as a picture: drifting gas in its teal, rose, slate and amber, with the room's own colour strongest.
function nebula(THREE, deep) {
  const night = '#04070a';
  const colors = [deep, '#184c4d', night, deep, '#43222d', night, '#1d2a49', '#184c4d', night, '#4a3220'];
  let seed = 0;
  const any = () => random(++seed); // the same sky every time
  return canvasTexture(THREE, 1024, 512, (g) => {
    g.fillStyle = '#04070a';
    g.fillRect(0, 0, 1024, 512);
    // each cloud is a trail of soft puffs that wanders off in its own direction
    for (let c = 0; c < 40; c++) {
      let [x, y, way] = [any() * 1024, any() * 512, any() * 6.3];
      for (let i = 0; i < 26; i++) {
        const r = 40 + any() * 100;
        const puff = g.createRadialGradient(x, y, 0, x, y, r);
        puff.addColorStop(0, `${colors[c % colors.length]}30`);
        puff.addColorStop(1, `${colors[c % colors.length]}00`);
        g.fillStyle = puff;
        g.fillRect(x - r, y - r, r * 2, r * 2);
        way += (any() - 0.5) * 0.9;
        x += Math.cos(way) * 24;
        y += Math.sin(way) * 12;
      }
    }
    // shrinking and enlarging smooths away the fine grid that browsers leave in faint gradients
    g.imageSmoothingQuality = 'high';
    g.drawImage(g.canvas, 0, 0, 128, 64);
    g.drawImage(g.canvas, 0.5, 0.5, 127, 63, 0, 0, 1024, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,244,226,${0.15 + 0.7 * any() ** 3})`;
      g.fillRect(any() * 1024, any() * 512, 1.3, 1.3);
    }
  });
}

// A dark showroom: the front wall has the card's window in it, the subject sits under a spotlight.
export function buildRoom(THREE, scene, { hue, deep, aspect, front, eye }) {
  const accent = new THREE.Color(hue);
  const tint = new THREE.Color(deep);
  const base = new THREE.Color('#05080b');
  const shade = (amount) => base.clone().lerp(tint, amount);
  const haze = shade(0.05);
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 9, 24);

  const half = 9;
  const back = -9;
  const top = 5.6;
  const depth = front - back;
  const mid = (front + back) / 2;
  const windowH = 2.3;
  const windowW = windowH * aspect;

  const sky = nebula(THREE, deep);
  const wallMat = new THREE.MeshStandardMaterial({ color: shade(0.07), roughness: 0.94, envMapIntensity: 0.1, emissive: '#ffffff', emissiveMap: sky, emissiveIntensity: 0.75, dithering: true });
  const floorMat = new THREE.MeshStandardMaterial({ color: shade(0.05), roughness: 0.5, metalness: 0.2, envMapIntensity: 0.03, emissive: '#ffffff', emissiveMap: sky, emissiveIntensity: 0.35, dithering: true });
  const plane = (w, h, mat, x, y, z, rx = 0, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  plane(half * 2, depth, floorMat, 0, 0, mid, -Math.PI / 2);
  plane(half * 2, depth, wallMat, 0, top, mid, Math.PI / 2);
  plane(half * 2, top, wallMat, 0, top / 2, back);
  plane(depth, top, wallMat, -half, top / 2, mid, 0, Math.PI / 2);
  plane(depth, top, wallMat, half, top / 2, mid, 0, -Math.PI / 2);

  // Front wall with the window, and a glowing frame like the card's border.
  const wall = new THREE.Shape();
  wall.moveTo(-half, 0);
  wall.lineTo(half, 0);
  wall.lineTo(half, top);
  wall.lineTo(-half, top);
  wall.holes.push(roundedRect(THREE, windowW, windowH, 0.3, 0, eye));
  const frontWall = new THREE.Mesh(
    new THREE.ShapeGeometry(wall, 24),
    new THREE.MeshStandardMaterial({ color: shade(0.1), roughness: 0.85, side: THREE.DoubleSide }),
  );
  frontWall.position.z = front;
  scene.add(frontWall);

  const ring = roundedRect(THREE, windowW + 0.14, windowH + 0.14, 0.37, 0, eye);
  ring.holes.push(roundedRect(THREE, windowW, windowH, 0.3, 0, eye));
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(ring, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 32 }),
    new THREE.MeshStandardMaterial({ color: shade(0.3), emissive: accent, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.4 }),
  );
  frame.position.z = front - 0.21;
  scene.add(frame);

  // Cove lights along the floor and up the back corners.
  const glow = new THREE.MeshBasicMaterial({ color: accent });
  const strip = (w, h, d, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  strip(half * 2, 0.022, 0.022, 0, 0.011, back + 0.011);
  strip(half * 2, 0.022, 0.022, 0, top - 0.011, back + 0.011);
  strip(0.022, 0.022, depth, -half + 0.011, 0.011, mid);
  strip(0.022, 0.022, depth, half - 0.011, 0.011, mid);
  strip(0.022, top, 0.022, -half + 0.011, top / 2, back + 0.011);
  strip(0.022, top, 0.022, half - 0.011, top / 2, back + 0.011);
  for (const x of [-half + 0.9, half - 0.9]) {
    const wash = new THREE.PointLight(accent, 4, 8, 2);
    wash.position.set(x, 0.5, back + 0.8);
    scene.add(wash);
  }

  // A soft glow on the back wall, so the subject reads as a silhouette against it.
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 5.6),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(THREE, 256, 160, (g) => {
        const grd = g.createRadialGradient(128, 90, 0, 128, 90, 128);
        grd.addColorStop(0, `rgba(${accent.r * 255},${accent.g * 255},${accent.b * 255},0.22)`);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 160);
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  backdrop.position.set(0, 2.2, -5.5);
  scene.add(backdrop);

  // Lighting: a warm key spot from above, a coloured rim from behind, a cool fill.
  scene.add(new THREE.HemisphereLight('#d6d0ff', base, 0.22));
  const key = new THREE.SpotLight('#fff2e4', 70, 0, 0.42, 0.85, 2);
  key.position.set(1.3, 5.3, 2.2);
  key.target.position.set(0, 0.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.SpotLight(accent, 70, 0, 0.55, 0.9, 2);
  rim.position.set(-2.6, 3.4, -3.4);
  rim.target.position.set(0, 1, 0);
  scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#c4ccff', 0.35);
  fill.position.set(-3, 2.5, 6);
  scene.add(fill);

  // A faint beam under the key light.
  const beamLength = key.position.distanceTo(key.target.position) * 1.1;
  const beamGeo = new THREE.CylinderGeometry(0.04, Math.tan(0.42) * beamLength, beamLength, 64, 1, true);
  beamGeo.translate(0, -beamLength / 2, 0);
  const beam = new THREE.Mesh(
    beamGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color('#fff2e4') }, uStrength: { value: 0.085 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = uv.y;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV; varying float vY;
        void main() {
          float facing = pow(abs(dot(normalize(vN), normalize(vV))), 2.5);
          gl_FragColor = vec4(uColor * facing * uStrength * (0.2 + 0.8 * vY), 1.0);
        }`,
    }),
  );
  beam.position.copy(key.position);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), key.target.position.clone().sub(key.position).normalize());
  scene.add(beam);

  // Dust drifting through the light.
  const dustCount = 240;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 5;
    dust[i * 3 + 1] = 0.2 + Math.random() * 4.4;
    dust[i * 3 + 2] = -2 + Math.random() * 5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  scene.add(
    new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: '#ffe8d2', size: 0.028, map: softDot(THREE), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
    ),
  );

  // A low pedestal with a lit edge. Returns the height of its top.
  const plinth = (radius, height = 0.4) => {
    const mesh = new THREE.Mesh(
      lathe(THREE, [[0, 0], [radius, 0], [radius, height - 0.035], [radius - 0.035, height], [0, height]], 160),
      new THREE.MeshPhysicalMaterial({ color: shade(0.08), roughness: 0.55, metalness: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.25 }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.01, 0.007, 8, 200), glow);
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.012;
    scene.add(edge);
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.03, 0.004, 8, 200),
      new THREE.MeshBasicMaterial({ color: accent.clone().multiplyScalar(0.55) }),
    );
    lip.rotation.x = Math.PI / 2;
    lip.position.y = height + 0.001;
    scene.add(lip);
    return height;
  };

  return {
    windowH,
    plinth,
    update(time, dt) {
      for (let i = 0; i < dustCount; i++) {
        dust[i * 3] += Math.sin(time * 0.3 + i) * dt * 0.02;
        dust[i * 3 + 1] += dt * (0.03 + (i % 5) * 0.008);
        if (dust[i * 3 + 1] > 4.6) dust[i * 3 + 1] = 0.2;
      }
      dustGeo.attributes.position.needsUpdate = true;
    },
  };
}
