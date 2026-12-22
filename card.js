'use strict';
// GitHub Pages reads the split files directly. An optional build can supply
// a server clock or a self-contained offline copy through the delivery tag.
const delivery = JSON.parse(byId('delivery')?.textContent ?? '{}');
const hosted = Number.isFinite(delivery.now);
const midnight = Date.parse(document.querySelector('time').dateTime);
const previewSwitch = byId('preview');
const timerDigits = [...document.querySelectorAll('.timer b')];
let partyData,
  unlocked = false,
  inTransition = false;
let bearIndex = 0,
  speechTimer,
  balloonTimer,
  popTimer,
  balloonIndex = 0,
  popIndex = 0;
let fireworkTimers = [];
const opened = new Set();
const specialGift = byId('special-gift');
const letter = byId('letter');
const letterScroll = byId('letter-scroll');
const readingProgress = letter.querySelector('.letter-rule span');
const bearLines = [
  'Hii Yukti 👋',
  'Wanna know what’s inside?',
  'Honestly, same 😂',
  'He told me to wait till your birthday.',
  'Should I ask him again?',
  'Yeah… he said no 😭',
];
byId('bear').onclick = function () {
  const speech = byId('speech');
  clearTimeout(speechTimer);
  this.querySelector('.tap').hidden = true;
  speech.textContent = bearLines[bearIndex++ % bearLines.length];
  animate(this, [
    { transform: 'none' },
    { transform: 'translateY(-9%) rotate(-6deg)' },
    { transform: 'rotate(4deg)' },
    { transform: 'none' },
  ]);
  animate(
    speech,
    [
      { opacity: 0, scale: '.8' },
      { opacity: 1, scale: '1' },
    ],
    260,
  );
  const r = this.getBoundingClientRect();
  spray(r.left + 0.49 * r.width, r.top + 0.56 * r.height, 'spark', 26);
  shoot();
  if (musicOn) bell(74 + (bearIndex % 5), audio.currentTime, 0.4);
  speechTimer = setTimeout(() => {
    speech.textContent = '';
    this.querySelector('.tap').hidden = false;
  }, 3400);
};
function setView(id, focusId) {
  for (const part of ['wish', 'gifts', 'finish']) byId(part).hidden = part !== id;
  document.body.dataset.view = id;
  window.scrollTo(0, 0);
  if (focusId) byId(focusId).focus({ preventScroll: true });
}
function unlock(data) {
  if (unlocked) return;
  unlocked = true;
  partyData = data;
  clearTimeout(nextTick);
  clearTimeout(speechTimer);
  byId('countdown').hidden = true;
  byId('salute').textContent = data.greeting;
  byId('name').textContent = data.name;
  document.title = data.greeting + ' ' + data.name;
  byId('party').hidden = false;
  byId('cake-art').src = data.cake;
  byId('parcels').style.setProperty('--gifts', 'url("' + data.gifts + '")');
  byId('farewell').textContent = data.farewell;
  animate(
    byId('title'),
    [
      { opacity: 0, scale: '.95' },
      { opacity: 1, scale: '1' },
    ],
    660,
  );
  changeSong();
  startParty();
}
function startParty() {
  inTransition = false;
  clearFireworks();
  opened.clear();
  byId('cake').classList.remove('out');
  byId('blow').disabled = false;
  byId('cake').disabled = false;
  byId('gift-hint').hidden = false;
  byId('note').hidden = true;
  specialGift.hidden = true;
  byId('letter-again').hidden = true;
  byId('letter-again').textContent = 'Read the letter';
  byId('open-letter').textContent = 'Tap to open';
  byId('letter-text').textContent = '';
  byId('finale').hidden = true;
  byId('greeting').textContent = 'Four little wishes. Pick a gift!';
  byId('parcels').replaceChildren();
  partyData.notes.forEach(([title, text], i) => {
    const button = document.createElement('button');
    button.className = 'parcel';
    button.setAttribute('aria-label', 'Open gift ' + (i + 1));
    button.setAttribute('aria-pressed', 'false');
    button.style.setProperty('--where', (i % 2) * 100 + '% ' + Math.floor(i / 2) * 100 + '%');
    button.style.setProperty('--delay', -i * 0.65 + 's');
    button.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#check"/></svg>';
    button.onclick = () => readGift(button, i, title, text);
    byId('parcels').append(button);
  });
  setView('wish', 'title');
  startBalloons();
  spray(width * 0.5, height * 0.57, 'confetti', 100);
}
function blow() {
  if (inTransition) return;
  inTransition = true;
  byId('cake').disabled = true;
  byId('blow').disabled = true;
  byId('cake').classList.add('out');
  if (musicOn) [72, 76, 79, 84].forEach((n, i) => bell(n, audio.currentTime + 0.1 * i, 0.5, 0.12));
  setTimeout(
    () => {
      spray(width * 0.5, height * 0.48, 'confetti', 130);
      setView('gifts', 'greeting');
      animate(
        byId('parcels'),
        [
          { opacity: 0, transform: 'translateY(25px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        600,
      );
      inTransition = false;
    },
    reduced.matches ? 50 : 690,
  );
}
byId('cake').onclick = blow;
byId('blow').onclick = blow;
function readGift(button, i, title, message) {
  const note = byId('note');
  const first = !opened.has(i);
  opened.add(i);
  for (const b of byId('parcels').children) b.setAttribute('aria-pressed', String(b === button));
  button.classList.add('read');
  button.setAttribute('aria-label', 'Reread gift ' + (i + 1) + ', ' + title);
  byId('gift-hint').hidden = true;
  note.hidden = false;
  note.querySelector('h2').textContent = title;
  note.querySelector('p').textContent = message;
  animate(note, [
    { opacity: 0.4, transform: 'translateY(11px) rotate(-2deg)' },
    { opacity: 1, transform: 'none' },
  ]);
  if (first) {
    const r = button.getBoundingClientRect();
    spray(r.left + r.width * 0.5, r.top + r.height * 0.42, 'spark', 32);
    if (musicOn) bell([72, 76, 79, 84][i], audio.currentTime, 0.7);
  }
  const remaining = partyData.notes.length - opened.size;
  byId('greeting').textContent = remaining
    ? remaining === 1
      ? 'One gift left!'
      : remaining + ' gifts left!'
    : 'All four wishes are yours!';
  if (!remaining) {
    byId('finale').hidden = false;
    if (partyData.specialNote && specialGift.hidden) {
      specialGift.hidden = false;
      byId('letter-again').hidden = false;
      animate(specialGift, [
        { opacity: 0, transform: 'translateY(14px) scale(.94)' },
        { opacity: 1, transform: 'none' },
      ], 600);
    }
  }
  const last = remaining ? note : specialGift.hidden ? byId('finale') : specialGift;
  if (last.getBoundingClientRect().bottom > height - 12)
    last.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
}

// The letter is deliberately separate from the four short notes on the sprite sheet.
function showLetter() {
  if (!partyData?.specialNote || opened.size !== partyData.notes.length || letter.open) return;
  byId('letter-text').textContent = partyData.specialNote;
  byId('open-letter').textContent = 'Read again';
  byId('letter-again').textContent = 'Reread the letter';
  letter.showModal();
  letterScroll.scrollTop = 0;
  letterScroll.focus({ preventScroll: true });
  updateProgress();
}
function updateProgress() {
  if (!letter.open) return;
  const total = letterScroll.scrollHeight - letterScroll.clientHeight;
  const progress = total <= 0 ? 1 : Math.max(0, Math.min(1, letterScroll.scrollTop / total));
  readingProgress.style.transform = 'scaleX(' + progress + ')';
}
specialGift.onclick = showLetter;
byId('letter-again').onclick = showLetter;
byId('close-letter').onclick = () => letter.close();
letterScroll.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
letter.addEventListener('click', (event) => {
  if (event.target !== letter) return;
  const bounds = letter.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom) letter.close();
});

function balloon() {
  if (document.hidden || letter.open || reduced.matches || byId('balloons').childElementCount >= 6) return;
  const i = balloonIndex++;
  const el = document.createElement('button');
  el.className = 'balloon';
  el.setAttribute('aria-label', 'Pop a balloon');
  el.style.setProperty('--time', random(12, 17) + 's');
  el.style.setProperty('--hue', ['#ff929e', '#a893fc', '#79cff4', '#ffbf63', '#f59dde'][i % 5]);
  el.style.setProperty('--drift', (i % 2 ? -1 : 1) * Math.min(38, width * 0.023) + 'px');
  el.style[i % 2 ? 'right' : 'left'] =
    width < 650 ? '1px' : random(1, Math.min(17, width / 95)) + '%';
  el.innerHTML =
    '<svg viewBox="0 0 24 80" aria-hidden="true"><path d="M12 0C-9 21 32 40 12 79"/></svg>';
  el.onanimationend = () => el.remove();
  el.onclick = () => {
    const r = el.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    spray(x, y, 'confetti', 30);
    const note = byId('pop');
    clearTimeout(popTimer);
    note.textContent = partyData.pops[popIndex++ % partyData.pops.length];
    note.style.left =
      Math.max(note.offsetWidth / 2 + 8, Math.min(width - note.offsetWidth / 2 - 8, x)) + 'px';
    note.style.top = Math.max(86, y) + 'px';
    note.getAnimations().forEach((a) => {
      a.currentTime = 0;
    });
    popTimer = setTimeout(() => {
      note.textContent = '';
    }, 2250);
    if (musicOn) bell(86, audio.currentTime, 0.16, 0.12);
    el.remove();
  };
  byId('balloons').append(el);
}
function stopBalloons() {
  clearInterval(balloonTimer);
  byId('balloons').replaceChildren();
  byId('pop').textContent = '';
}
function startBalloons() {
  stopBalloons();
  if (reduced.matches) return;
  balloon();
  balloonTimer = setInterval(balloon, 3200);
}
reduced.addEventListener('change', () => {
  if (unlocked && byId('finish').hidden) startBalloons();
});
function clearFireworks() {
  fireworkTimers.forEach(clearTimeout);
  fireworkTimers = [];
}
function fireworks() {
  clearFireworks();
  if (reduced.matches) {
    fx.clearRect(0, 0, width, height);
    for (let i = 0; i < 64; i++) {
      fx.fillStyle = colors[i % colors.length];
      glint(fx, random(0, width), random(0, height * 0.86), random(3, 8));
    }
    fireworkTimers.push(setTimeout(() => fx.clearRect(0, 0, width, height), 2700));
    return;
  }
  for (let i = 0; i < 12; i++)
    fireworkTimers.push(
      setTimeout(() => {
        const x = (i % 2 ? random(0.05, 0.28) : random(0.72, 0.95)) * width;
        spray(x, height * random(0.13, 0.62), 'firework', 90);
        if (musicOn && i % 3 === 0) bell([72, 76, 79, 84][i / 3], audio.currentTime, 0.5, 0.12);
      }, i * 440),
    );
}
function celebrate() {
  if (letter.open) letter.close();
  stopBalloons();
  setView('finish', 'farewell');
  fireworks();
}
byId('finale').onclick = celebrate;
byId('letter-finale').onclick = celebrate;
byId('encore').onclick = fireworks;
byId('restart').onclick = () => {
  fx.clearRect(0, 0, width, height);
  startParty();
};

// On static hosting, wait until the countdown finishes before requesting
// the notes. Public files are still readable directly in the repository.
let nextTick,
  checking = false,
  timebase = delivery.now,
  sample = performance.now();
function drawTimer(left) {
  const s = Math.max(0, Math.ceil(left / 1000));
  const digits = [
    Math.floor(s / 86400),
    Math.floor(s / 3600) % 24,
    Math.floor(s / 60) % 60,
    s % 60,
  ];
  timerDigits.forEach((el, i) => {
    const value = String(digits[i]).padStart(2, '0');
    if (el.textContent !== value) el.textContent = value;
  });
}
function syncSoon() {
  if (unlocked || checking) return;
  clearTimeout(nextTick);
  if (!hosted) {
    tick();
    return;
  }
  synchronize();
}
async function synchronize() {
  if (checking || unlocked) return;
  checking = true;
  const controller = new AbortController();
  const abort = setTimeout(() => controller.abort(), 12500);
  const started = performance.now();
  try {
    const response = await fetch(hosted ? './midnight' : './wishes.json', {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('Waiting for time check');
    const info = await response.json();
    if (!hosted) {
      if (!Array.isArray(info.notes) || info.notes.length !== 4)
        throw new Error('Expected four gift notes');
      byId('connection').hidden = true;
      unlock({ ...info, cake: './art/cake.webp', gifts: './art/gifts.webp' });
      return;
    }
    if (!Number.isFinite(info.now)) throw new Error('Invalid clock');
    timebase = info.now;
    sample = (started + performance.now()) / 2;
    byId('connection').hidden = true;
    if (info.contents) unlock(info.contents);
    else if (!unlocked)
      nextTick = setTimeout(tick, Math.max(20, Math.min(midnight - timebase, 300)));
  } catch {
    byId('connection').hidden = false;
    nextTick = setTimeout(syncSoon, 4000);
  } finally {
    checking = false;
    clearTimeout(abort);
  }
}
function tick() {
  if (unlocked || checking) return;
  clearTimeout(nextTick);
  const elapsed = performance.now() - sample;
  const remaining = midnight - (hosted ? timebase + elapsed : Date.now());
  drawTimer(remaining);
  if (!hosted) {
    if (previewSwitch ? location.hash !== '#countdown' : remaining <= 0) {
      if (delivery.contents) unlock(delivery.contents);
      else synchronize();
      return;
    }
  } else if (remaining <= 0 || elapsed > 300000 || (remaining < 10000 && elapsed > 15000)) {
    synchronize();
    return;
  }
  nextTick = setTimeout(
    tick,
    remaining <= 0 ? 1000 : Math.max(30, Math.min(1000, (remaining % 1000) + 12)),
  );
}
if (previewSwitch) {
  const waiting = location.hash === '#countdown';
  previewSwitch.textContent = waiting ? 'See birthday' : 'See countdown';
  previewSwitch.onclick = () => {
    location.hash = waiting ? 'birthday' : 'countdown';
  };
  addEventListener('hashchange', () => location.reload());
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncSoon();
});
addEventListener('pageshow', (e) => {
  if (e.persisted) syncSoon();
});
addEventListener('online', syncSoon);
tick();
if (hosted && !checking) syncSoon();
