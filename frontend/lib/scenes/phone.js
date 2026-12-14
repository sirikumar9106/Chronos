import { nextApp } from '../apps';
import { castShadows, fitUV, font, orbit, roundedRect, shadowBlob } from './shapes';

const W = 540; // screen canvas, same shape as the 3D screen
const H = 1170;
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const span = (t, a, b) => clamp((t - a) / (b - a));
const rand = (i, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// One cycle, in seconds: wake, lock screen, unlock, open an app, scroll, then flip with the screen off.
const WAKE = 0.5;
const UNLOCK = 2.1;
const OPEN = 3.1;
const SCROLL = 3.65;
const FLIP = 9.2;
const END = 10.4;

const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const bar = (g, x, y, w, h = 14, alpha = 0.8) => {
  g.globalAlpha *= alpha;
  rr(g, x, y, w, h, h / 2);
  g.fill();
  g.globalAlpha /= alpha;
};

// Pictures in the feeds are silhouettes: hills, a person, or a skyline against a sky.
const SKIES = [['#ff9a8b', '#ff6a88'], ['#7f7fd5', '#86a8e7'], ['#f6d365', '#fda085'], ['#43cea2', '#185a9d'], ['#fc5c7d', '#6a82fb'], ['#2c5364', '#0f2027']];
function picture(g, x, y, w, h, seed) {
  const [a, b] = SKIES[Math.floor(rand(seed, 1) * SKIES.length)];
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, a);
  sky.addColorStop(1, b);
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.arc(x + w * (0.25 + rand(seed, 2) * 0.5), y + h * 0.38, w * 0.1, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(12,8,30,0.78)';
  const kind = Math.floor(rand(seed, 3) * 3);
  if (kind === 0) {
    for (const [lift, alpha] of [[0.55, 0.5], [0.7, 1]]) {
      g.globalAlpha = alpha;
      g.beginPath();
      g.moveTo(x, y + h);
      for (let i = 0; i <= 6; i++) g.lineTo(x + (w * i) / 6, y + h * (lift + 0.18 * rand(seed + i, lift * 10)));
      g.lineTo(x + w, y + h);
      g.fill();
    }
    g.globalAlpha = 1;
  } else if (kind === 1) {
    const cx = x + w * 0.5;
    g.beginPath();
    g.arc(cx, y + h * 0.5, w * 0.13, 0, Math.PI * 2);
    g.ellipse(cx, y + h * 1.02, w * 0.33, h * 0.36, 0, 0, Math.PI * 2);
    g.fill();
  } else {
    for (let i = 0; i < 9; i++) {
      const bw = w / 9;
      const bh = h * (0.25 + rand(seed + i, 4) * 0.45);
      g.fillRect(x + i * bw, y + h - bh, bw - 3, bh);
    }
  }
  g.restore();
}

// Generic stand-ins for the habit apps: none of them copies a real logo.
const APPS = {
  photos: {
    name: 'Pics',
    colours: ['#ff4f8b', '#ffb347'],
    glyph(g, s) {
      rr(g, -s * 0.28, -s * 0.22, s * 0.56, s * 0.44, s * 0.08);
      g.stroke();
      g.beginPath();
      g.moveTo(-s * 0.2, s * 0.14);
      g.lineTo(-s * 0.04, -s * 0.04);
      g.lineTo(s * 0.06, s * 0.06);
      g.lineTo(s * 0.12, 0);
      g.lineTo(s * 0.22, s * 0.14);
      g.stroke();
    },
    paint(g, t) {
      g.fillStyle = '#0b0b0f';
      g.fillRect(0, 0, W, H);
      const POST = 790;
      const offset = feed(t) - 130;
      for (let i = Math.max(0, Math.floor(offset / POST)); i * POST - offset < H; i++) {
        const y = i * POST - offset + 130;
        g.fillStyle = `hsl(${rand(i, 5) * 360} 70% 60%)`;
        g.beginPath();
        g.arc(52, y + 40, 24, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        bar(g, 90, y + 26, 130 + rand(i, 6) * 80, 14);
        g.fillStyle = '#8a8a96';
        bar(g, 90, y + 48, 90, 10);
        picture(g, 0, y + 84, W, 560, i);
        g.strokeStyle = '#fff';
        g.lineWidth = 4;
        const liked = rand(i, 7) > 0.5;
        heart(g, 50, y + 690, 22, liked);
        g.beginPath();
        g.arc(110, y + 690, 18, 0.6, Math.PI * 2.3);
        g.stroke();
        g.beginPath();
        g.moveTo(152, y + 676);
        g.lineTo(186, y + 690);
        g.lineTo(152, y + 704);
        g.closePath();
        g.stroke();
        g.fillStyle = '#e8e8ee';
        bar(g, 28, y + 726, 360 + rand(i, 8) * 120, 13);
        bar(g, 28, y + 750, 200, 13, 0.5);
      }
      header(g, '#0b0b0f', 'Pics');
    },
  },
  videos: {
    name: 'Clips',
    colours: ['#ff4d4d', '#b3002d'],
    glyph(g, s) {
      g.beginPath();
      g.moveTo(-s * 0.12, -s * 0.18);
      g.lineTo(s * 0.2, 0);
      g.lineTo(-s * 0.12, s * 0.18);
      g.closePath();
      g.fill();
    },
    paint(g, t) {
      // Full-screen clips that swipe up one at a time.
      const PAGE = 1.6;
      const page = Math.floor(t / PAGE);
      const offset = (page + ease(span(t % PAGE, 1.15, 1.6))) * H;
      for (let i = Math.floor(offset / H); i * H - offset < H; i++) {
        const y = i * H - offset;
        picture(g, 0, y, W, H, i + 40);
        const shade = g.createLinearGradient(0, y + H * 0.55, 0, y + H);
        shade.addColorStop(0, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(0,0,0,0.65)');
        g.fillStyle = shade;
        g.fillRect(0, y, W, H);
        g.fillStyle = '#fff';
        g.strokeStyle = '#fff';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(W - 56, y + 560, 30, 0, Math.PI * 2);
        g.fill();
        heart(g, W - 56, y + 660, 26, true);
        bar(g, W - 76, y + 700, 40, 10, 0.8);
        g.beginPath();
        g.arc(W - 56, y + 770, 24, 0.6, Math.PI * 2.3);
        g.stroke();
        bar(g, W - 76, y + 810, 40, 10, 0.8);
        bar(g, 30, y + H - 210, 170, 18);
        bar(g, 30, y + H - 176, 360, 13, 0.8);
        bar(g, 30, y + H - 152, 260, 13, 0.6);
        g.globalAlpha = 0.35;
        g.fillRect(0, y + H - 60, W, 5);
        g.globalAlpha = 1;
        g.fillStyle = '#ff4d4d';
        g.fillRect(0, y + H - 60, W * ((t % PAGE) / PAGE), 5);
      }
    },
  },
  posts: {
    name: 'Posts',
    colours: ['#3ab8ff', '#1b4fff'],
    glyph(g, s) {
      rr(g, -s * 0.26, -s * 0.2, s * 0.52, s * 0.34, s * 0.12);
      g.fill();
      g.beginPath();
      g.moveTo(-s * 0.12, s * 0.12);
      g.lineTo(-s * 0.18, s * 0.26);
      g.lineTo(0, s * 0.12);
      g.fill();
    },
    paint(g, t) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      const offset = feed(t) - 140;
      let y = 140 - offset;
      for (let i = 0; y < H; i++) {
        const lines = 2 + Math.floor(rand(i, 9) * 3);
        const image = rand(i, 10) > 0.55;
        const height = 110 + lines * 26 + (image ? 290 : 0) + 60;
        if (y + height > 0) {
          g.fillStyle = `hsl(${rand(i, 11) * 360} 65% 62%)`;
          g.beginPath();
          g.arc(52, y + 46, 26, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fff';
          bar(g, 94, y + 30, 120 + rand(i, 12) * 60, 15);
          g.fillStyle = '#6e7480';
          bar(g, 94 + 140 + rand(i, 12) * 60, y + 32, 110, 12);
          g.fillStyle = '#e7e9ee';
          for (let l = 0; l < lines; l++) bar(g, 94, y + 70 + l * 26, l === lines - 1 ? 180 + rand(i, l) * 140 : 400, 13);
          let next = y + 80 + lines * 26;
          if (image) {
            g.save();
            rr(g, 94, next, 418, 270, 22);
            g.clip();
            picture(g, 94, next, 418, 270, i + 80);
            g.restore();
            next += 290;
          }
          g.fillStyle = '#6e7480';
          for (let k = 0; k < 4; k++) bar(g, 94 + k * 108, next + 6, 46, 10);
          g.fillStyle = '#1f2228';
          g.fillRect(0, y + height - 2, W, 2);
        }
        y += height;
      }
      header(g, '#000', 'Posts');
    },
  },
  forum: {
    name: 'Board',
    colours: ['#ff7a2a', '#ff3d00'],
    glyph(g, s) {
      g.beginPath();
      g.moveTo(0, -s * 0.24);
      g.lineTo(s * 0.2, 0);
      g.lineTo(s * 0.08, 0);
      g.lineTo(s * 0.08, s * 0.22);
      g.lineTo(-s * 0.08, s * 0.22);
      g.lineTo(-s * 0.08, 0);
      g.lineTo(-s * 0.2, 0);
      g.closePath();
      g.fill();
    },
    paint(g, t) {
      g.fillStyle = '#0e0f11';
      g.fillRect(0, 0, W, H);
      const offset = feed(t) - 140;
      let y = 140 - offset;
      for (let i = 0; y < H; i++) {
        const big = rand(i, 13) > 0.6;
        const height = big ? 520 : 230;
        if (y + height > 0) {
          g.fillStyle = '#1a1b1f';
          rr(g, 14, y + 8, W - 28, height - 16, 22);
          g.fill();
          g.fillStyle = `hsl(${rand(i, 14) * 360} 70% 58%)`;
          g.beginPath();
          g.arc(52, y + 46, 16, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#8b8f99';
          bar(g, 78, y + 40, 150, 12);
          g.fillStyle = '#f1f2f5';
          bar(g, 36, y + 80, big ? 440 : 300, 18);
          bar(g, 36, y + 110, big ? 300 : 240, 18);
          if (big) picture(g, 36, y + 146, W - 72, 270, i + 120);
          else picture(g, W - 160, y + 72, 120, 100, i + 120);
          const foot = y + height - 58;
          g.fillStyle = '#ff5a1f';
          g.beginPath();
          g.moveTo(52, foot - 12);
          g.lineTo(64, foot + 4);
          g.lineTo(40, foot + 4);
          g.fill();
          g.fillStyle = '#c9ccd3';
          bar(g, 76, foot - 6, 46, 12);
          g.fillStyle = '#6e7480';
          bar(g, 150, foot - 6, 80, 12);
          bar(g, 260, foot - 6, 60, 12);
        }
        y += height;
      }
      header(g, '#0e0f11', 'Board');
    },
  },
  game: {
    name: 'Neon Run',
    colours: ['#8a3cff', '#ff3cac'],
    glyph(g, s) {
      g.beginPath();
      g.arc(-s * 0.04, -s * 0.06, s * 0.12, 0, Math.PI * 2);
      g.fill();
      rr(g, -s * 0.26, s * 0.14, s * 0.52, s * 0.06, s * 0.03);
      g.fill();
    },
    paint(g, t) {
      const horizon = 620;
      const sky = g.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#120634');
      sky.addColorStop(1, '#ff3cac');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, horizon);
      // A striped sun behind the hills.
      const sun = g.createLinearGradient(0, horizon - 300, 0, horizon);
      sun.addColorStop(0, '#ffe66d');
      sun.addColorStop(1, '#ff6b9d');
      g.fillStyle = sun;
      g.beginPath();
      g.arc(W / 2, horizon - 60, 170, Math.PI, 0);
      g.fill();
      g.fillStyle = '#4b1a7a';
      for (let i = 0; i < 6; i++) g.fillRect(0, horizon - 150 + i * 22, W, 4 + i * 1.5);
      g.fillStyle = '#1a0838';
      g.beginPath();
      g.moveTo(0, horizon);
      for (let i = 0; i <= 10; i++) g.lineTo((W * i) / 10, horizon - 30 - rand(i, 15) * 70);
      g.lineTo(W, horizon);
      g.fill();
      g.fillStyle = '#0c0322';
      g.fillRect(0, horizon, W, H - horizon);
      // Floor grid rushing towards the player.
      g.strokeStyle = '#21d4fd';
      g.lineWidth = 2;
      g.globalAlpha = 0.8;
      for (let i = -8; i <= 8; i++) {
        g.beginPath();
        g.moveTo(W / 2 + i * 20, horizon);
        g.lineTo(W / 2 + i * 160, H);
        g.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const k = ((i + (t * 1.6) % 1) / 12) ** 2.2;
        const y = horizon + k * (H - horizon);
        g.globalAlpha = 0.25 + k * 0.7;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      // The runner: a glowing ball hopping over blocks.
      const ground = 900;
      const speed = 260;
      const gap = 430;
      const travel = t * speed;
      g.shadowColor = '#21d4fd';
      g.shadowBlur = 24;
      g.strokeStyle = '#21d4fd';
      g.lineWidth = 5;
      for (let i = Math.floor(travel / gap); i < travel / gap + 3; i++) {
        const x = i * gap + 520 - travel;
        rr(g, x, ground - 70, 54, 70, 8);
        g.stroke();
      }
      const ballX = 140;
      const next = Math.ceil((travel + ballX - 520 - 27) / gap) * gap + 520 + 27 - travel;
      const jump = clamp(1 - Math.abs(next - ballX) / 150);
      const y = ground - 36 - Math.sin(jump * Math.PI * 0.5) * 150;
      g.fillStyle = '#fff';
      g.shadowColor = '#ff3cac';
      g.beginPath();
      g.arc(ballX, y, 32, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = '#fff';
      g.font = font('800 64px', '--display');
      g.textAlign = 'center';
      g.fillText(String(Math.floor(t * 37)).padStart(4, '0'), W / 2, 170);
      g.textAlign = 'left';
    },
  },
};

function feed(t) {
  // Flicks every 1.15 s, each coasting to a stop, like a thumb working down a feed.
  const n = Math.floor(t / 1.15);
  let y = 0;
  for (let i = 0; i < n; i++) y += 620 + rand(i, 20) * 480;
  return y + (620 + rand(n, 20) * 480) * (1 - (1 - clamp((t % 1.15) / 0.95)) ** 4);
}

function heart(g, x, y, s, filled) {
  g.beginPath();
  g.moveTo(x, y + s * 0.7);
  g.bezierCurveTo(x - s * 1.3, y - s * 0.2, x - s * 0.5, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.3, y - s * 0.2, x, y + s * 0.7);
  if (filled) {
    g.save();
    g.fillStyle = '#ff3b5c';
    g.fill();
    g.restore();
  } else g.stroke();
}

function header(g, background, title) {
  g.fillStyle = background;
  g.fillRect(0, 0, W, 130);
  g.fillStyle = '#fff';
  g.font = font('800 38px', '--display');
  g.fillText(title, 28, 112);
  g.fillStyle = '#1f2228';
  g.fillRect(0, 128, W, 2);
}

function icon(g, app, x, y, s) {
  const grd = g.createLinearGradient(x, y, x + s, y + s);
  grd.addColorStop(0, app.colours[0]);
  grd.addColorStop(1, app.colours[1]);
  g.fillStyle = grd;
  rr(g, x, y, s, s, s * 0.24);
  g.fill();
  g.save();
  g.translate(x + s / 2, y + s / 2);
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineWidth = s * 0.06;
  g.lineJoin = g.lineCap = 'round';
  app.glyph(g, s);
  g.restore();
}

// The other icons on the home screen: plain tiles with simple shapes.
const FILLER = [
  ['Clock', '#2b2b33', '#111116'], ['Notes', '#ffd75e', '#f5b400'], ['Maps', '#5ee08a', '#1fa35a'], ['Mail', '#4aa8ff', '#1d6dff'],
  ['Music', '#ff5f7e', '#e0194b'], ['Files', '#6fb6ff', '#3b82f6'], ['Camera', '#9aa0aa', '#5a606a'], ['Weather', '#59c3ff', '#2b6fff'],
  ['Health', '#ffffff', '#f2f2f5'], ['Wallet', '#2b2b33', '#0b0b0f'], ['Books', '#ff9f43', '#ff6b00'], ['Calendar', '#ffffff', '#f2f2f5'],
  ['Photos', '#f7f7f7', '#e9e9ee'], ['Podcasts', '#b86bff', '#7d2bd9'], ['Settings', '#9aa0aa', '#5a606a'],
].map(([name, a, b], i) => ({
  name,
  colours: [a, b],
  glyph(g, s) {
    g.globalAlpha = 0.85;
    g.fillStyle = g.strokeStyle = a === '#ffffff' || a === '#f7f7f7' ? '#ff3b5c' : '#ffffff';
    if (i % 3 === 0) {
      g.beginPath();
      g.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      g.stroke();
    } else if (i % 3 === 1) {
      rr(g, -s * 0.18, -s * 0.18, s * 0.36, s * 0.36, s * 0.06);
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(-s * 0.2, s * 0.14);
      g.lineTo(0, -s * 0.18);
      g.lineTo(s * 0.2, s * 0.14);
      g.stroke();
    }
    g.globalAlpha = 1;
  },
}));

export function build(THREE, scene, { hue, deep, room, still }) {
  const top = room.plinth(0.95);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  // Wallpaper, drawn once.
  const wall = document.createElement('canvas');
  wall.width = W;
  wall.height = H;
  {
    const w = wall.getContext('2d');
    const grd = w.createLinearGradient(0, 0, W * 0.4, H);
    grd.addColorStop(0, '#120c36');
    grd.addColorStop(0.55, deep);
    grd.addColorStop(1, hue);
    w.fillStyle = grd;
    w.fillRect(0, 0, W, H);
    for (const [x, y, r, c] of [[0.2, 0.3, 0.5, hue], [0.85, 0.7, 0.6, '#ff7ab6'], [0.5, 1, 0.5, '#6fd3ff']]) {
      const blob = w.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * W);
      blob.addColorStop(0, c);
      blob.addColorStop(1, 'rgba(0,0,0,0)');
      w.globalAlpha = 0.45;
      w.fillStyle = blob;
      w.fillRect(0, 0, W, H);
    }
  }

  // Home screen layout: the five habit apps sit among ordinary ones.
  const S = 96;
  const cell = (c, r) => [44 + c * (S + 22.7), 170 + r * 150];
  const slots = [];
  const habit = { photos: [1, 0], videos: [2, 1], posts: [0, 2], forum: [3, 2], game: [1, 3] };
  let f = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const id = Object.keys(habit).find((k) => habit[k][0] === c && habit[k][1] === r);
      slots.push({ id, app: id ? APPS[id] : FILLER[f++ % FILLER.length], at: cell(c, r) });
    }
  }
  const dock = FILLER.slice(0, 4).map((app, i) => ({ app, at: [44 + i * (S + 22.7), H - 170] }));

  const clock = () => {
    const now = new Date();
    return { time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`, date: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) };
  };

  const status = () => {
    g.fillStyle = '#fff';
    g.font = font('700 26px');
    g.textAlign = 'left';
    g.fillText(clock().time, 56, 52);
    for (let i = 0; i < 4; i++) g.fillRect(W - 150 + i * 9, 50 - 8 - i * 4, 6, 8 + i * 4);
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 2;
    rr(g, W - 100, 30, 44, 22, 7);
    g.stroke();
    rr(g, W - 97, 33, 30, 16, 4);
    g.fill();
  };

  const home = () => {
    g.drawImage(wall, 0, 0);
    g.font = font('600 19px');
    g.textAlign = 'center';
    for (const { app, at } of slots) {
      icon(g, app, at[0], at[1], S);
      g.fillStyle = '#fff';
      g.fillText(app.name, at[0] + S / 2, at[1] + S + 28);
    }
    g.fillStyle = 'rgba(255,255,255,0.18)';
    rr(g, 22, H - 196, W - 44, 148, 50);
    g.fill();
    for (const { app, at } of dock) icon(g, app, at[0], at[1], S);
    g.textAlign = 'left';
    status();
  };

  const lock = (t) => {
    g.drawImage(wall, 0, 0);
    g.fillStyle = 'rgba(5,3,20,0.35)';
    g.fillRect(0, 0, W, H);
    const { time, date } = clock();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    rr(g, W / 2 - 13, 112, 26, 20, 4);
    g.fill();
    g.beginPath();
    g.arc(W / 2, 112, 9, Math.PI, 0);
    g.stroke();
    g.font = font('600 28px');
    g.fillText(date, W / 2, 196);
    g.font = font('700 118px', '--display');
    g.fillText(time, W / 2, 330);
    g.textAlign = 'left';
    ['posts', 'photos'].forEach((id, i) => {
      const k = out(span(t, 1.05 + i * 0.18, 1.5 + i * 0.18));
      const y = 560 + i * 140 + (1 - k) * 60;
      g.globalAlpha = k;
      g.fillStyle = 'rgba(255,255,255,0.2)';
      rr(g, 26, y, W - 52, 120, 34);
      g.fill();
      icon(g, APPS[id], 48, y + 28, 64);
      g.fillStyle = '#fff';
      bar(g, 132, y + 36, 150, 15);
      bar(g, 132, y + 66, 300, 12, 0.7);
      g.globalAlpha = 1;
    });
    for (const x of [96, W - 96]) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.arc(x, H - 130, 42, 0, Math.PI * 2);
      g.fill();
    }
  };

  // Cycle state.
  const recent = [];
  let app = nextApp(recent);
  recent.push(app);
  let t = still ? 2.95 : 0; // without motion, rest on the home screen
  let paintClock = 0;

  const draw = () => {
    g.globalAlpha = 1;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    if (t >= WAKE && t < FLIP + 0.12) {
      const slot = slots.find((s) => s.id === app);
      if (t < OPEN) {
        // Lock screen sliding up to show the home screen.
        const k = ease(span(t, UNLOCK, UNLOCK + 0.6));
        if (k > 0) {
          g.save();
          g.globalAlpha = k;
          g.translate(W / 2, H / 2);
          g.scale(1.08 - 0.08 * k, 1.08 - 0.08 * k);
          g.translate(-W / 2, -H / 2);
          home();
          g.restore();
          // The finger presses the app's icon.
          const press = Math.sin(Math.PI * span(t, OPEN - 0.3, OPEN));
          if (press > 0) {
            g.fillStyle = `rgba(255,255,255,${press * 0.25})`;
            rr(g, slot.at[0], slot.at[1], S, S, S * 0.24);
            g.fill();
          }
        }
        if (k < 1) {
          g.save();
          g.translate(0, -k * H);
          lock(t);
          g.restore();
          g.fillStyle = '#fff';
          bar(g, W / 2 - 90, H - 26 - k * H, 180, 9);
        }
      } else {
        // The app grows out of its icon, then the scrolling starts.
        const k = out(span(t, OPEN, SCROLL));
        if (k < 1) home();
        const [ix, iy] = slot.at;
        const x = ix * (1 - k);
        const y = iy * (1 - k);
        const w = S + (W - S) * k;
        const h = S + (H - S) * k;
        g.save();
        rr(g, x, y, w, h, 24 + 30 * k);
        g.clip();
        APPS[app].paint(g, Math.max(0, t - SCROLL));
        status();
        if (k < 1) {
          g.globalAlpha = 1 - span(k, 0.2, 0.9);
          icon(g, APPS[app], x, y, Math.max(w, h));
          g.globalAlpha = 1;
        }
        g.restore();
        g.fillStyle = '#fff';
        bar(g, W / 2 - 90, H - 26, 180, 9);
      }
      // Waking up and switching off.
      const dark = 1 - span(t, WAKE, WAKE + 0.35) + span(t, FLIP - 0.02, FLIP + 0.12);
      if (dark > 0) {
        g.fillStyle = `rgba(0,0,0,${Math.min(1, dark)})`;
        g.fillRect(0, 0, W, H);
      }
    }
    // The camera cut-out stays on top of everything.
    g.fillStyle = '#000';
    rr(g, W / 2 - 74, 20, 148, 42, 21);
    g.fill();
    texture.needsUpdate = true;
  };

  // The handset.
  const PW = 0.72;
  const PH = 1.5;
  const PD = 0.085;
  const phone = new THREE.Group();
  const frame = new THREE.MeshPhysicalMaterial({ color: '#4a4658', metalness: 1, roughness: 0.3, clearcoat: 0.4 });
  const back = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(deep).lerp(new THREE.Color('#1a1726'), 0.6), roughness: 0.42, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.35 });
  const depth = PD - 0.032;
  const body = new THREE.ExtrudeGeometry(roundedRect(THREE, PW - 0.032, PH - 0.032, 0.1), { depth, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 6, curveSegments: 32 });
  body.translate(0, 0, -depth / 2);
  phone.add(new THREE.Mesh(body, [back, frame]));
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#050508', roughness: 0.05, clearcoat: 1 });
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(THREE, PW - 0.008, PH - 0.008, 0.112), 32), glassMat);
  bezel.position.z = PD / 2 + 0.0006;
  phone.add(bezel);
  const screen = new THREE.Mesh(fitUV(new THREE.ShapeGeometry(roundedRect(THREE, PW - 0.05, PH - 0.05, 0.092), 32)), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.z = PD / 2 + 0.0012;
  phone.add(screen);
  const sheen = new THREE.Mesh(screen.geometry, new THREE.MeshPhysicalMaterial({ color: '#000', transparent: true, opacity: 0.12, roughness: 0.04, clearcoat: 1 }));
  sheen.position.z = PD / 2 + 0.0018;
  phone.add(sheen);
  for (const [x, y, h] of [[PW / 2 + 0.004, 0.3, 0.2], [-PW / 2 - 0.004, 0.38, 0.12], [-PW / 2 - 0.004, 0.22, 0.12], [-PW / 2 - 0.004, 0.52, 0.06]]) {
    const button = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.014, h, 0.03, 2, 0.006), frame);
    button.position.set(x, y, 0);
    phone.add(button);
  }
  // Camera block on the back.
  const block = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(THREE, 0.3, 0.3, 0.075), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 }),
    back,
  );
  block.rotation.y = Math.PI;
  block.position.set(PW / 2 - 0.2, PH / 2 - 0.2, -PD / 2);
  phone.add(block);
  const lens = new THREE.MeshPhysicalMaterial({ color: '#08080c', roughness: 0.02, metalness: 0.2, clearcoat: 1, iridescence: 0.6 });
  for (const [x, y] of [[-0.07, 0.07], [-0.07, -0.07], [0.07, 0]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.024, 40), frame);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(PW / 2 - 0.2 - x, PH / 2 - 0.2 + y, -PD / 2 - 0.02);
    phone.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.044, 40), lens);
    glass.rotation.y = Math.PI;
    glass.position.set(ring.position.x, ring.position.y, -PD / 2 - 0.0325);
    phone.add(glass);
  }
  castShadows(phone);
  screen.castShadow = sheen.castShadow = false;

  const spin = new THREE.Group();
  spin.add(phone);
  const hold = new THREE.Group();
  hold.add(spin);
  const base = 0.18;
  const lift = top + 0.25 + PH / 2;
  hold.position.y = lift;
  scene.add(hold);
  const blob = shadowBlob(THREE, 1.1, 0.5, 0.7);
  blob.position.y = top + 0.002;
  scene.add(blob);

  const c = [0, lift, 0];
  draw();

  return {
    shots: [
      orbit(c, 3.7, 0.32, 0.08),
      orbit([0, lift + 0.1, 0], 2.1, 0.12, 0.02), // phone: the screen
      orbit(c, 4.6, -0.75, 0.2), // laptop: wide from the other side
      orbit([0, lift - 0.3, 0], 3, 0.5, -0.12), // longest sitting: low
      orbit([0, lift + 0.4, 0], 2.4, Math.PI - 0.55, 0.12), // pickups: the camera on the back
      orbit(c, 3.3, 0.2, 0.75), // first look: from above
      orbit([0, lift + 0.62, 0.04], 1.3, 0.25, 0.08), // focus time: the top of the screen
    ],
    update(dt, time, { reveal }) {
      const k = out(reveal);
      // The phone turns in as the camera arrives, and turns away as it leaves.
      hold.position.y = lift - (1 - k) * 0.5 + Math.sin(time * 1.1) * 0.025;
      hold.rotation.set(-0.05 + Math.sin(time * 0.7) * 0.02, base - (1 - k) * 1.4, Math.sin(time * 0.9) * 0.015);
      blob.scale.setScalar(0.92 - Math.sin(time * 1.1) * 0.05);
      if (still) return;
      if (reveal > 0.97) t += dt;
      if (t >= END) {
        t = 0;
        app = nextApp(recent);
        recent.push(app);
      }
      spin.rotation.y = Math.PI * 2 * ease(span(t, FLIP, END));
      paintClock += dt;
      if (paintClock >= 1 / 30) {
        paintClock = 0;
        draw();
      }
    },
  };
}
