'use strict';
const byId = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const random = (lo, hi) => lo + Math.random() * (hi - lo);
const sky = byId('sky').getContext('2d');
const fx = byId('magic').getContext('2d');
let width,
  height,
  stars,
  meteor,
  particles = [],
  drawing = false;
const colors = ['#ffe198', '#ffb6ad', '#cdb9ff', '#a9edff', '#fff7de'];
function sizeSky() {
  width = window.innerWidth;
  height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const ctx of [sky, fx]) {
    ctx.canvas.width = Math.round(width * dpr);
    ctx.canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  stars = Array.from({ length: Math.min(145, Math.floor(width * 0.16)) }, (_, i) => ({
    x: random(0, width),
    y: random(0, height * 0.77),
    s: random(0.5, 1.5),
    phase: random(0, 7),
    speed: random(0.0007, 0.002),
    bright: i % 10 === 0,
  }));
  paintSky(0);
}
function glint(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y - s);
  c.quadraticCurveTo(x + s * 0.08, y - s * 0.08, x + s * 0.8, y);
  c.quadraticCurveTo(x + s * 0.08, y + s * 0.08, x, y + s);
  c.quadraticCurveTo(x - s * 0.08, y + s * 0.08, x - s * 0.8, y);
  c.quadraticCurveTo(x - s * 0.08, y - s * 0.08, x, y - s);
  c.fill();
}
function shoot() {
  if (reduced.matches) return;
  meteor = { t: performance.now(), x: width * random(0.64, 0.99), y: height * random(0.04, 0.2) };
}
function paintSky(t) {
  sky.clearRect(0, 0, width, height);
  for (const star of stars) {
    const a = 0.54 + 0.43 * Math.sin(t * star.speed + star.phase);
    sky.globalAlpha = a;
    if (star.bright) {
      sky.fillStyle = '#ffdc98';
      glint(sky, star.x, star.y, star.s * (3 + a * 2));
    } else {
      sky.fillStyle = '#f5f2ff';
      sky.fillRect(star.x, star.y, star.s, star.s);
    }
  }
  if (meteor) {
    const f = Math.min(1, Math.max(0, (t - meteor.t) / 1200));
    const len = Math.min(440, width * 0.55);
    const x = meteor.x - f * len,
      y = meteor.y + f * len * 0.49;
    const grad = sky.createLinearGradient(x, y, x + len * 0.37, y - len * 0.18);
    grad.addColorStop(0, '#ffedbf');
    grad.addColorStop(1, '#fff1a300');
    sky.globalAlpha = Math.sin(Math.PI * f);
    sky.strokeStyle = grad;
    sky.lineWidth = 1.6;
    sky.beginPath();
    sky.moveTo(x, y);
    sky.lineTo(x + len * 0.37, y - len * 0.18);
    sky.stroke();
    sky.fillStyle = '#fff1c2';
    glint(sky, x, y, 6);
    if (f === 1) meteor = null;
  }
  sky.globalAlpha = 1;
}
window.addEventListener('resize', sizeSky);
sizeSky();
setInterval(() => {
  if (!document.hidden && !reduced.matches) paintSky(performance.now());
}, 60);
setInterval(() => {
  if (!document.hidden) shoot();
}, 9300);
function spray(x, y, kind = 'spark', n = 9) {
  if (reduced.matches) return;
  const firework = kind === 'firework';
  for (let i = 0; i < n; i++) {
    const a = random(0, Math.PI * 2),
      v = firework ? random(70, Math.min(290, width * 0.42)) : random(30, 106);
    const confetti = kind === 'confetti';
    particles.push({
      x,
      y,
      origin: performance.now(),
      kind,
      vx: confetti ? random(-270, 270) : v * Math.cos(a),
      vy: confetti ? random(-630, -160) : v * Math.sin(a) - (firework ? 75 : 38),
      gravity: confetti ? 720 : firework ? 128 : 58,
      lifetime: confetti ? random(1, 2.4) : firework ? random(0.8, 1.7) : random(0.42, 0.86),
      size: firework ? random(1.4, 3) : random(3.2, 8),
      color: colors[i % colors.length],
      rotation: a,
    });
  }
  particles = particles.slice(-680);
  if (!drawing) {
    drawing = true;
    requestAnimationFrame(drawBits);
  }
}
function drawBits(t) {
  fx.clearRect(0, 0, width, height);
  particles = particles.filter((p) => {
    const age = Math.max(0, (t - p.origin) / 1000);
    const amount = 1 - age / p.lifetime;
    if (amount <= 0) return false;
    const x = p.x + age * p.vx,
      y = p.y + age * p.vy + 0.5 * p.gravity * age * age;
    fx.fillStyle = p.color;
    fx.globalAlpha = Math.min(1, amount * 2);
    if (p.kind === 'spark') glint(fx, x, y, p.size * amount);
    else if (p.kind === 'firework') {
      fx.strokeStyle = p.color;
      fx.lineWidth = p.size * amount;
      fx.beginPath();
      fx.moveTo(x, y);
      fx.lineTo(x - p.vx * 0.075 * amount, y - (p.vy + age * p.gravity) * 0.075 * amount);
      fx.stroke();
      if (Math.sin(t * 0.025 + p.rotation) > 0) glint(fx, x, y, p.size * 1.5);
    } else {
      fx.save();
      fx.translate(x, y);
      fx.rotate(age * 6 + p.rotation);
      fx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.7 * Math.cos(age * 8));
      fx.restore();
    }
    return true;
  });
  fx.globalAlpha = 1;
  drawing = !!particles.length;
  if (drawing) requestAnimationFrame(drawBits);
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.isPrimary && e.button === 0) spray(e.clientX, e.clientY);
  },
  { passive: true },
);
function animate(el, frames, duration = 440) {
  if (reduced.matches || !el.animate) return;
  el.animate(frames, { duration, easing: 'ease-out' });
}

// A soft music box, completely opt-in. No external music or microphone access.
let audio,
  bus,
  loopTimer,
  musicOn = false;
const lullaby = [
  [64, 1],
  [67, 0.5],
  [71, 0.5],
  [74, 1.5],
  [71, 0.5],
  [69, 1],
  [67, 1],
  [62, 2],
  [60, 1],
  [64, 0.5],
  [67, 0.5],
  [71, 1.5],
  [69, 0.5],
  [67, 1],
  [64, 1],
  [62, 2],
];
const birthdayTune = [
  [67, 0.75],
  [67, 0.25],
  [69, 1],
  [67, 1],
  [72, 1],
  [71, 2],
  [67, 0.75],
  [67, 0.25],
  [69, 1],
  [67, 1],
  [74, 1],
  [72, 2],
  [67, 0.75],
  [67, 0.25],
  [79, 1],
  [76, 1],
  [72, 1],
  [71, 1],
  [69, 2],
  [77, 0.75],
  [77, 0.25],
  [76, 1],
  [72, 1],
  [74, 1],
  [72, 3],
];
function bell(note, time, length, level = 0.16) {
  if (!musicOn) return;
  const frequency = 440 * 2 ** ((note - 69) / 12);
  for (const multiple of [1, 2.003, 3.99]) {
    const voice = audio.createOscillator(),
      env = audio.createGain();
    voice.frequency.value = frequency * multiple;
    const end = time + (length + 0.85) / Math.sqrt(multiple);
    env.gain.setValueAtTime(0.00001, time);
    env.gain.exponentialRampToValueAtTime(level / multiple ** 2, time + 0.016);
    env.gain.exponentialRampToValueAtTime(0.00001, end);
    voice.connect(env).connect(bus);
    voice.start(time);
    voice.stop(end + 0.05);
  }
}
function play() {
  if (!musicOn) return;
  const waiting = !byId('countdown').hidden;
  const beat = waiting ? 0.74 : 0.59;
  let t = audio.currentTime + 0.1;
  for (const [note, duration] of waiting ? lullaby : birthdayTune) {
    bell(note, t, beat * duration);
    t += beat * duration;
  }
  loopTimer = setTimeout(play, (t - audio.currentTime + 3.2) * 1000);
}
function fade() {
  clearTimeout(loopTimer);
  if (!bus) return;
  const old = bus;
  old.gain.setTargetAtTime(0, audio.currentTime, 0.048);
  setTimeout(() => old.disconnect(), 310);
}
function changeSong() {
  fade();
  if (!musicOn) return;
  bus = audio.createGain();
  bus.gain.value = 0.45;
  bus.connect(audio.destination);
  play();
}
byId('sound').onclick = async function () {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    musicOn = !musicOn;
    changeSong();
    this.querySelector('span').textContent = musicOn ? 'Music on' : 'Music off';
    this.setAttribute('aria-pressed', String(musicOn));
  } catch {
    this.querySelector('span').textContent = 'Audio unavailable';
  }
};
document.addEventListener('visibilitychange', () => {
  if (audio && musicOn) {
    if (document.hidden) {
      fade();
      audio.suspend().catch(() => {});
    } else
      audio
        .resume()
        .then(changeSong)
        .catch(() => {});
  }
});
