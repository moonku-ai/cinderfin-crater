// Cinderfin Crater — game state, cast/bite/fight loop, economy and input.
// Loop: pick zone + bait blend -> charge cast -> read nibbles -> hook the bite
// -> fight tension/darts/snags -> land, sell, upgrade, fill contracts + journal.
import { ZONES, BAITS, SPECIES, UPGRADES, CONTRACTS, WEATHERS } from './data.js';
import { drawScene, phaseBlend, W, H, SURFACE } from './render.js';
import { drawFish } from './fish-art.js';
import { initAudio, sfx } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');
const DAY_SECONDS = 260;

const S = {
  state: 'ready', paused: false, overlay: null,
  coins: 60, day: 1, dayT: 0.04, caughtToday: 0, totalCaught: 0, earnedToday: 0,
  zone: 2, baitBase: 1, baitAccent: 2, blendOn: true,
  power: 0, chargeDir: 1, aimX: 900,
  bobber: null, castT: 0, waitT: 0, nibbleT: 0, biteT: 0, hooked: null,
  fishPos: { x: 900, y: 560, dir: -1 }, tension: 0, strain: 0, progress: 0,
  stamina: 1, dartDir: 0, dartT: 0, snagWarn: 0, combo: 0, ping: 0,
  creel: [], creelCap: 6, journal: {}, contracts: CONTRACTS.map(c => ({ ...c, got: 0, done: false })),
  upg: { rod: 0, reel: 0, line: 0, sonar: 0, creel: 0, lantern: 0 },
  weather: WEATHERS[0], weatherT: 34, phase: phaseBlend(0.04),
  ambient: [], particles: [], rodTip: { x: 348, y: 292 },
  message: 'Hold SPACE (or mouse) to charge your cast — release to throw into the Steam Vents.',
  lastCatch: null, bestDay: Number(localStorage.getItem('cinderfin-best') || 0),
  keys: {}, reelClickT: 0,
};
window.__game = S; // QA / playtest hook

function rng(a, b) { return a + Math.random() * (b - a); }
function pickWeighted(items, weights) {
  let total = weights.reduce((s, w) => s + w, 0), r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
function blendFamilies() {
  const f = [BAITS[S.baitBase].family];
  if (S.blendOn && BAITS[S.baitAccent].family !== f[0]) f.push(BAITS[S.baitAccent].family);
  return f;
}
function blendName() {
  return S.blendOn ? `${BAITS[S.baitBase].name} + ${BAITS[S.baitAccent].name}` : BAITS[S.baitBase].name;
}
function speciesWeights(zoneIdx) {
  const fams = blendFamilies();
  return SPECIES.map(sp => {
    let w = sp.zones[zoneIdx];
    if (w <= 0) return 0;
    if (fams.includes(sp.family)) w *= S.blendOn ? 2.6 : 2.0;
    if (sp.phase === S.phase.id) w *= 2.4;
    else if (sp.phase !== 'any') w *= 0.45;
    if (S.phase.id === 'night' && (sp.glow || sp.family === 'night')) w *= 1 + S.upg.lantern * 0.9;
    if (sp.legendary) w *= 0.16 + S.combo * 0.05;
    return w;
  });
}
function spawnAmbient() {
  S.ambient = [];
  for (let i = 0; i < 11; i++) {
    const zi = Math.floor(rng(0, 4));
    const sp = pickWeighted(SPECIES, SPECIES.map(s => s.zones[zi] + 0.01));
    const z = ZONES[zi];
    S.ambient.push({
      sp, zone: zi, x: rng(z.x0 * W + 40, z.x1 * W - 40),
      y: SURFACE + 70 + z.depth * 150 + rng(-34, 34),
      size: rng(30, 58) * (0.7 + sp.fight * 0.45), dir: Math.random() < 0.5 ? 1 : -1,
      speed: rng(14, 34), seed: rng(0, 9),
    });
  }
}
spawnAmbient();

function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng(0, Math.PI * 2), v = rng(speed * 0.3, speed);
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rng(2, 5), color, life: rng(0.5, 1) });
  }
}
function setMessage(m) { S.message = m; $('message').textContent = m; }

function startCharge() {
  if (S.paused || S.overlay) return;
  initAudio();
  if (S.state === 'ready') {
    if (S.creel.length >= S.creelCap) { setMessage('Creel is full — press S to sell at the market stall first.'); sfx.denied(); return; }
    const cost = BAITS[S.baitBase].cost + (S.blendOn ? BAITS[S.baitAccent].cost : 0);
    if (S.coins < cost) { setMessage('Not enough coins for that bait blend — pick Glass Midge (free) or sell fish.'); sfx.denied(); return; }
    S.coins -= cost;
    S.state = 'charging'; S.power = 0; S.chargeDir = 1;
    setMessage('Charging… release to cast. Power sets distance, mouse / zone keys set the water.');
  } else if (S.state === 'bite') {
    hookFish();
  }
}
function releaseCast() {
  if (S.state !== 'charging') return;
  const z = ZONES[S.zone];
  const zx = (z.x0 + (z.x1 - z.x0) * (0.18 + S.power * 0.72)) * W;
  S.bobber = { x: S.rodTip.x, y: S.rodTip.y, tx: zx, ty: SURFACE + 4, t: 0 };
  S.state = 'casting'; S.castT = 0;
  sfx.cast();
  setMessage(`Cast into ${z.name} with ${blendName()}. Watch the bobber — nibbles are not the bite.`);
}
function scheduleBite() {
  const base = rng(2.2, 5.2) / S.weather.bite;
  S.waitT = base; S.nibbleT = rng(0.7, 1.6);
}
function hookFish() {
  const perfectWindow = 0.34 + S.upg.rod * 0.07;
  const frac = 1 - S.biteT / 1.15;
  const perfect = frac <= perfectWindow;
  const sp = pickWeighted(SPECIES, speciesWeights(S.zone));
  const kg = rng(sp.kg[0], sp.kg[1]) * (perfect ? rng(1.05, 1.3) : 1);
  S.hooked = { sp, kg, perfect, size: 44 + Math.min(90, kg * 11) };
  S.fishPos = { x: S.bobber.x, y: SURFACE + 90 + ZONES[S.zone].depth * 110, dir: -1 };
  S.tension = 0.35; S.strain = 0; S.progress = 0.16; S.stamina = 1;
  S.dartDir = 0; S.dartT = rng(1.2, 2.4); S.snagWarn = 0;
  S.state = 'fighting';
  if (perfect) { S.combo = Math.min(6, S.combo + 1); }
  sfx.hook(perfect);
  setMessage(perfect
    ? `PERFECT HOOK ×${(1 + S.combo * 0.2).toFixed(1)} combo! Hold SPACE to reel in the green, ease off in the red.`
    : `Hooked! Hold SPACE to reel — keep tension in the green, counter darts with A / D.`);
  burst(S.fishPos.x, SURFACE + 8, '#ffffff', 22, 170);
}
function landFish() {
  const { sp, kg, perfect } = S.hooked;
  const shiny = Math.random() < 0.06 + S.combo * 0.012;
  const value = Math.round(sp.price * (0.55 + kg / sp.kg[1]) * (1 + S.combo * 0.2) * (shiny ? 3 : 1));
  const rec = { sp, kg, value, shiny, perfect };
  S.creel.push(rec); S.lastCatch = rec;
  S.caughtToday++; S.totalCaught++;
  const j = S.journal[sp.id] || { count: 0, best: 0 };
  j.count++; j.best = Math.max(j.best, kg); S.journal[sp.id] = j;
  S.state = 'caught';
  sfx.catchFish(sp.legendary || sp.glow || shiny);
  burst(S.fishPos.x, SURFACE - 10, shiny ? '#ffd700' : '#a7f3d0', 34, 210);
  checkContracts(rec);
  showCatch(rec);
  setMessage(`${shiny ? '✨ SHINY ' : ''}${sp.name} landed — ${kg.toFixed(2)} kg, worth ${value} coins. SPACE to cast again.`);
}
function loseFish(why) {
  S.combo = 0; S.state = 'ready'; S.hooked = null; S.bobber = null; S.dartDir = 0;
  sfx.snap();
  setMessage(why);
}
function checkContracts(rec) {
  let changed = false;
  S.contracts.forEach(c => {
    if (c.done) return;
    if (c.kind === 'family' && rec.sp.family === c.family) c.got++;
    if (c.kind === 'weight' && rec.kg >= c.kg) c.got = c.need;
    if (c.kind === 'count') c.got = S.caughtToday;
    if (c.kind === 'rare' && (rec.sp.glow || rec.sp.legendary)) c.got = c.need;
    if (c.got >= c.need) {
      c.done = true; S.coins += c.reward; S.earnedToday += c.reward; changed = true;
      sfx.contract();
      setMessage(`Contract complete: ${c.text} — +${c.reward} coins!`);
    }
  });
  if (changed) renderContracts();
}

function updateFight(dt) {
  const sp = S.hooked.sp, reeling = S.keys[' '] || S.keys['mouse'];
  const power = sp.fight * (0.55 + S.stamina * 0.65);
  // darts: telegraphed sideways runs the player counters with A/D
  S.dartT -= dt;
  if (S.dartDir === 0 && S.dartT <= 0) {
    S.dartDir = Math.random() < 0.5 ? -1 : 1; S.dartT = rng(0.85, 1.25); sfx.dart();
  } else if (S.dartDir !== 0 && S.dartT <= 0) {
    S.dartDir = 0; S.dartT = rng(1.4, 2.8) / (0.6 + sp.fight * 0.5);
  }
  const countered = (S.dartDir < 0 && S.keys['a']) || (S.dartDir > 0 && S.keys['d']);
  const wrongWay = (S.dartDir < 0 && S.keys['d']) || (S.dartDir > 0 && S.keys['a']);
  if (reeling) {
    S.tension += dt * (0.42 + power * 0.30) * (S.dartDir !== 0 && !countered ? 1.45 : 1);
    const green = S.tension > 0.30 && S.tension < 0.78;
    S.progress += dt * (green ? 0.115 : 0.05) * (1 + S.upg.reel * 0.22) * (countered ? 1.5 : 1);
    S.stamina -= dt * (green ? 0.085 : 0.04) * (1 + S.upg.reel * 0.18);
    S.reelClickT -= dt;
    if (S.reelClickT <= 0) { sfx.reel(); S.reelClickT = 0.09; }
  } else {
    S.tension -= dt * 0.55;
    S.progress -= dt * 0.028 * power;
    S.stamina += dt * 0.016;
  }
  if (wrongWay) S.tension += dt * 0.35;
  if (countered) S.tension -= dt * 0.22;
  S.tension = Math.max(0.04, Math.min(1.15, S.tension));
  S.stamina = Math.max(0, Math.min(1, S.stamina));
  S.progress = Math.max(0.02, S.progress);
  // snag hazard near the vent chimneys / shelf rocks
  const nearSnag = (S.zone === 2 || S.zone === 1) && S.fishPos.y > 600;
  S.snagWarn = nearSnag && S.tension > 0.72 ? 1 : Math.max(0, S.snagWarn - dt * 2);
  if (S.snagWarn > 0 && reeling) S.strain += dt * 0.5;
  const ceiling = 0.94 + S.upg.line * 0.05;
  if (S.tension > ceiling) S.strain += dt * 1.5; else S.strain = Math.max(0, S.strain - dt * 0.8);
  // fish position: distance from dock + dart offset + depth by stamina
  const targetX = 360 + (1 - S.progress) * 620 + S.dartDir * 90;
  S.fishPos.x += (targetX - S.fishPos.x) * Math.min(1, dt * 2.4);
  S.fishPos.y += ((SURFACE + 70 + ZONES[S.zone].depth * 120 * (0.4 + S.stamina * 0.6)) - S.fishPos.y) * Math.min(1, dt * 1.8);
  S.fishPos.dir = S.dartDir !== 0 ? S.dartDir : (reeling ? -1 : 1);
  if (S.strain >= 1) { loseFish('SNAP! The line parted under strain. Ease off before the red fills the strain bar.'); return; }
  if (S.progress >= 1 || (S.stamina <= 0 && S.progress > 0.72)) landFish();
  else if (S.progress <= 0.021 && S.stamina > 0.9) loseFish('It shook the hook and vanished into the steam. Reel in the green to tire it.');
}

function update(dt, t) {
  if (S.paused || S.overlay) return;
  S.dayT += dt / DAY_SECONDS;
  if (S.dayT >= 1) { endDay(); return; }
  S.phase = phaseBlend(S.dayT);
  S.weatherT -= dt;
  if (S.weatherT <= 0) {
    S.weather = pickWeighted(WEATHERS, [5, 2, 2.4, 1.1]);
    S.weatherT = rng(26, 44);
    setMessage(`Weather shifts: ${S.weather.name}. ${S.weather.id === 'rain' ? 'Rain wakes the surface fish.' : S.weather.id === 'frenzy' ? 'Everything is feeding — cast now!' : ''}`);
  }
  S.ping = Math.max(0, S.ping - dt * 0.55);
  S.ambient.forEach(a => {
    a.x += a.dir * a.speed * dt * (S.weather.id === 'frenzy' ? 1.7 : 1);
    const z = ZONES[a.zone];
    if (a.x < z.x0 * W + 36) { a.x = z.x0 * W + 36; a.dir = 1; }
    if (a.x > z.x1 * W - 36) { a.x = z.x1 * W - 36; a.dir = -1; }
    a.y += Math.sin(t * 1.6 + a.seed) * dt * 7;
  });
  S.particles = S.particles.filter(p => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt * 1.1;
    return p.life > 0;
  });

  if (S.state === 'charging') {
    S.power += S.chargeDir * dt * 0.85;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
  } else if (S.state === 'casting') {
    S.castT += dt * 1.7;
    const b = S.bobber, k = Math.min(1, S.castT);
    b.x = S.rodTip.x + (b.tx - S.rodTip.x) * k;
    b.y = S.rodTip.y + (b.ty - S.rodTip.y) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) {
      b.y = SURFACE + 4; S.state = 'waiting'; scheduleBite(); sfx.plop();
      burst(b.x, SURFACE + 4, '#dff6ff', 14, 110);
      if (S.upg.sonar > 0) S.ping = 1;
    }
  } else if (S.state === 'waiting') {
    S.waitT -= dt; S.nibbleT -= dt;
    if (S.nibbleT <= 0 && S.waitT > 0.45) {
      S.nibbleT = rng(0.8, 1.9); sfx.nibble();
      burst(S.bobber.x, SURFACE + 2, 'rgba(255,255,255,0.9)', 5, 55);
      setMessage('Nibble… wait for the bobber to dive and the BITE flash.');
    }
    if (S.waitT <= 0) {
      S.state = 'bite'; S.biteT = 1.15; sfx.bite();
      burst(S.bobber.x, SURFACE + 2, '#ffd166', 18, 140);
      setMessage('BITE! Press SPACE now — early in the window is a perfect hook.');
    }
  } else if (S.state === 'bite') {
    S.biteT -= dt;
    if (S.biteT <= 0) { S.combo = 0; S.state = 'ready'; S.bobber = null; setMessage('Too slow — it spat the bait. Cast again.'); }
  } else if (S.state === 'fighting') {
    updateFight(dt);
  }
  refreshHud();
}

function endDay() {
  const sold = sellAll(true);
  const score = S.earnedToday;
  if (score > S.bestDay) { S.bestDay = score; localStorage.setItem('cinderfin-best', String(score)); }
  showOverlay('dayend');
  $('dayend-body').innerHTML =
    `Day ${S.day} at the crater is done.<br>Fish landed: <b>${S.caughtToday}</b> · ` +
    `coins earned: <b>${score}</b>${sold ? ` (creel sold for ${sold})` : ''}<br>` +
    `Journal: <b>${Object.keys(S.journal).length}/20</b> species · best day: <b>${S.bestDay}</b> coins.<br>` +
    `Contracts reset at dawn — the legendary fish only rise at dusk and night.`;
}
function nextDay() {
  S.day++; S.dayT = 0.03; S.caughtToday = 0; S.earnedToday = 0; S.combo = 0;
  S.contracts = CONTRACTS.map(c => ({ ...c, got: 0, done: false }));
  S.state = 'ready'; S.bobber = null; S.hooked = null;
  spawnAmbient(); renderContracts(); hideOverlay();
  setMessage(`Dawn of day ${S.day}. Falls Salmon run early — try the Waterfall Inflow.`);
}
function sellAll(silent = false) {
  if (!S.creel.length) { if (!silent) { setMessage('Creel is empty — land a fish first.'); sfx.denied(); } return 0; }
  const total = S.creel.reduce((s, r) => s + r.value, 0);
  S.coins += total; S.earnedToday += total; S.creel = [];
  sfx.coin();
  if (!silent) setMessage(`Sold the creel for ${total} coins. The stall keeper nods at the crater.`);
  refreshHud();
  return total;
}

// ---------- DOM / HUD ----------
function refreshHud() {
  $('hud-coins').textContent = S.coins;
  $('hud-caught').textContent = S.caughtToday;
  $('hud-creel').textContent = `${S.creel.length}/${S.creelCap}`;
  $('hud-combo').textContent = S.combo > 0 ? `×${(1 + S.combo * 0.2).toFixed(1)}` : '—';
  $('hud-phase').textContent = `${S.phase.name} · ${S.weather.name}`;
  $('hud-day').textContent = `Day ${S.day}`;
  $('daybar-fill').style.width = `${Math.min(100, S.dayT * 100)}%`;
  $('blend-label').textContent = blendName() + (S.blendOn ? ' (blend: two families)' : '');
  document.querySelectorAll('[data-zone]').forEach(el =>
    el.classList.toggle('active', Number(el.dataset.zone) === S.zone));
  document.querySelectorAll('[data-bait]').forEach(el =>
    el.classList.toggle('active', Number(el.dataset.bait) === S.baitBase));
  document.querySelectorAll('[data-accent]').forEach(el =>
    el.classList.toggle('active', S.blendOn && Number(el.dataset.accent) === S.baitAccent));
  // tension / progress meters
  const fight = S.state === 'fighting';
  $('fight-panel').style.opacity = fight ? '1' : '0.25';
  $('tension-fill').style.width = `${Math.min(100, S.tension * 100)}%`;
  $('tension-fill').style.background = S.tension > 0.82 ? '#ff5964' : S.tension > 0.30 ? '#7bf1a8' : '#ffd166';
  $('strain-fill').style.width = `${S.strain * 100}%`;
  $('progress-fill').style.width = `${S.progress * 100}%`;
  $('stamina-fill').style.width = `${S.stamina * 100}%`;
  $('power-wrap').style.opacity = S.state === 'charging' ? '1' : '0';
  $('power-fill').style.width = `${S.power * 100}%`;
}
function renderContracts() {
  $('contracts').innerHTML = '<h2>Crater contracts</h2>' + S.contracts.map(c =>
    `<div class="contract ${c.done ? 'done' : ''}"><span>${c.done ? '✓' : '○'} ${c.text}</span>` +
    `<b>${Math.min(c.got, c.need)}/${c.need} · ${c.reward}c</b></div>`).join('');
}
function showOverlay(name) {
  S.overlay = name;
  document.querySelectorAll('.overlay').forEach(el => el.classList.toggle('show', el.id === `ov-${name}`));
  if (name === 'shop') renderShop();
  if (name === 'journal') renderJournal();
}
function hideOverlay() {
  S.overlay = null;
  document.querySelectorAll('.overlay').forEach(el => el.classList.remove('show'));
  if (S.state === 'caught') { S.state = 'ready'; S.hooked = null; S.bobber = null; }
}
function renderShop() {
  $('shop-coins').textContent = S.coins;
  $('shop-grid').innerHTML = UPGRADES.map(u => {
    const lvl = S.upg[u.id], cost = lvl >= 3 ? null : Math.round(u.base * (1 + lvl * 1.15));
    return `<div class="card"><h4>${u.name}</h4><p>${u.desc}</p>` +
      `<div class="pips">${'●'.repeat(lvl)}${'○'.repeat(3 - lvl)}</div>` +
      (cost === null ? '<button disabled>MAX</button>'
        : `<button data-buy="${u.id}" ${S.coins < cost ? 'disabled' : ''}>Buy · ${cost} coins</button>`) + '</div>';
  }).join('');
  document.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => buyUpgrade(btn.dataset.buy));
}
function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id), lvl = S.upg[id];
  if (lvl >= 3) return;
  const cost = Math.round(u.base * (1 + lvl * 1.15));
  if (S.coins < cost) { sfx.denied(); return; }
  S.coins -= cost; S.upg[id]++;
  if (id === 'creel') S.creelCap += 4;
  sfx.buy(); renderShop(); refreshHud();
  setMessage(`${u.name} upgraded to level ${S.upg[id]}.`);
}
function renderJournal() {
  const found = Object.keys(S.journal).length;
  $('journal-title').textContent = `Crater journal — ${found}/20 species`;
  $('journal-grid').innerHTML = SPECIES.map(sp => {
    const j = S.journal[sp.id];
    return `<div class="jcell ${j ? '' : 'unknown'}"><canvas width="120" height="64" data-jfish="${sp.id}"></canvas>` +
      `<b>${j ? sp.name : '???'}</b><span>${j ? `×${j.count} · best ${j.best.toFixed(2)} kg` : `${sp.family} · loves ${sp.phase}`}</span></div>`;
  }).join('');
  document.querySelectorAll('[data-jfish]').forEach(cv => {
    const sp = SPECIES.find(s => s.id === cv.dataset.jfish);
    drawFish(cv.getContext('2d'), sp, 60, 32, 40, 1, 1.2, S.journal[sp.id] ? 1 : 0.22);
  });
  $('creel-list').innerHTML = S.creel.length
    ? S.creel.map(r => `<div>${r.shiny ? '✨ ' : ''}${r.sp.name} — ${r.kg.toFixed(2)} kg · ${r.value}c</div>`).join('')
    : '<div>Creel is empty.</div>';
}
function showCatch(rec) {
  const cv = $('catch-fish'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  drawFish(c, rec.sp, cv.width / 2, cv.height / 2, 105, 1, 1.1, 1);
  $('catch-title').textContent = `${rec.shiny ? '✨ SHINY ' : ''}${rec.sp.name}`;
  $('catch-body').innerHTML =
    `${rec.kg.toFixed(2)} kg · ${rec.sp.family} family · worth <b>${rec.value} coins</b>` +
    `${rec.perfect ? '<br>Perfect hook — combo bonus applied.' : ''}` +
    `${rec.sp.legendary ? '<br><b>LEGENDARY.</b> The crater remembers this one.' : ''}` +
    `<br>Creel ${S.creel.length}/${S.creelCap} · caught today ${S.caughtToday}`;
  showOverlay('catch');
}

// ---------- input ----------
function pressAction(down) {
  if (down) {
    if (S.overlay) { if (S.overlay === 'catch') hideOverlay(); return; }
    if (S.state === 'ready') startCharge();
    else if (S.state === 'bite') hookFish();
  } else if (S.state === 'charging') releaseCast();
}
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.repeat) return;
  S.keys[k === ' ' ? ' ' : k] = true;
  initAudio();
  if (k === ' ') { e.preventDefault(); pressAction(true); }
  else if (k >= '1' && k <= '4') { S.zone = Number(k) - 1; setMessage(`Zone: ${ZONES[S.zone].name} — ${ZONES[S.zone].blurb}.`); refreshHud(); }
  else if (k === 'q') { S.baitBase = (S.baitBase + BAITS.length - 1) % BAITS.length; refreshHud(); }
  else if (k === 'e') { S.baitBase = (S.baitBase + 1) % BAITS.length; refreshHud(); }
  else if (k === 'b') { S.blendOn = !S.blendOn; setMessage(S.blendOn ? `Blend on: ${blendName()} attracts two families.` : `Single bait: ${blendName()}.`); refreshHud(); }
  else if (k === 's') sellAll();
  else if (k === 'm') { S.overlay === 'shop' ? hideOverlay() : showOverlay('shop'); }
  else if (k === 'j') { S.overlay === 'journal' ? hideOverlay() : showOverlay('journal'); }
  else if (k === 'h') { S.overlay === 'help' ? hideOverlay() : showOverlay('help'); }
  else if (k === 'p' || k === 'escape') {
    if (S.overlay) hideOverlay();
    else { S.paused = !S.paused; $('paused').classList.toggle('show', S.paused); }
  }
  else if (k === 'r' && S.state !== 'fighting') {
    S.state = 'ready'; S.bobber = null; S.hooked = null; S.combo = 0;
    setMessage('Line reeled in. Pick a zone and cast again.');
  }
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  S.keys[k === ' ' ? ' ' : k] = false;
  if (k === ' ') pressAction(false);
});
canvas.addEventListener('pointerdown', e => { S.keys['mouse'] = true; initAudio(); pressAction(true); });
window.addEventListener('pointerup', () => { S.keys['mouse'] = false; pressAction(false); });
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  S.aimX = (e.clientX - r.left) / r.width * W;
  const zi = ZONES.findIndex(z => S.aimX >= z.x0 * W && S.aimX <= z.x1 * W);
  if (zi >= 0 && S.state === 'ready') { S.zone = zi; refreshHud(); }
});
document.querySelectorAll('[data-zone]').forEach(el => el.onclick = () => { S.zone = Number(el.dataset.zone); refreshHud(); });
document.querySelectorAll('[data-bait]').forEach(el => el.onclick = () => { S.baitBase = Number(el.dataset.bait); refreshHud(); });
document.querySelectorAll('[data-accent]').forEach(el => el.onclick = () => {
  S.baitAccent = Number(el.dataset.accent); S.blendOn = true; refreshHud();
});
$('btn-sell').onclick = () => sellAll();
$('btn-shop').onclick = () => showOverlay('shop');
$('btn-journal').onclick = () => showOverlay('journal');
$('btn-help').onclick = () => showOverlay('help');
$('btn-pause').onclick = () => { S.paused = !S.paused; $('paused').classList.toggle('show', S.paused); };
document.querySelectorAll('[data-close]').forEach(el => el.onclick = hideOverlay);
$('btn-nextday').onclick = nextDay;
$('btn-keep').onclick = hideOverlay;
$('btn-sellnow').onclick = () => { hideOverlay(); sellAll(); };

// ---------- main loop (fixed-step sim, rAF render) ----------
let last = performance.now(), acc = 0, simT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  acc += dt;
  const step = 1 / 60;
  while (acc >= step) { simT += step; update(step, simT); acc -= step; }
  drawScene(ctx, S, simT);
}
renderContracts(); refreshHud(); setMessage(S.message);
requestAnimationFrame(frame);

// QA helpers: drive the real loop deterministically for playtests/screenshots.
window.__qa = {
  castAndHook() {
    S.coins = Math.max(S.coins, 200);
    startCharge(); S.power = 0.72; releaseCast();
    let guard = 0;
    while (S.state === 'casting' && guard++ < 300) update(1 / 60, simT += 1 / 60);
    S.waitT = 0.01; update(1 / 60, simT += 1 / 60);
    if (S.state === 'bite') hookFish();
    return S.state;
  },
  fightToCatch() {
    let guard = 0;
    while (S.state === 'fighting' && guard++ < 60 * 90) {
      S.keys[' '] = S.tension < 0.62;
      S.keys['a'] = S.dartDir < 0; S.keys['d'] = S.dartDir > 0;
      update(1 / 60, simT += 1 / 60);
    }
    S.keys[' '] = false;
    return { state: S.state, caught: S.caughtToday, creel: S.creel.length };
  },
  seedShowcase() {
    // A mid-fight dusk scene with a full HUD, for the cover screenshot.
    S.dayT = 0.72; S.phase = phaseBlend(0.72); S.zone = 2; S.coins = 342;
    S.caughtToday = 7; S.combo = 3; S.upg.sonar = 2; S.upg.lantern = 1;
    S.creel = SPECIES.slice(0, 4).map(sp => ({ sp, kg: 1.4, value: sp.price, shiny: false }));
    S.contracts[0].got = 2; S.contracts[2].got = 7;
    const sp = SPECIES.find(s => s.id === 'ember-ray');
    S.hooked = { sp, kg: 5.8, perfect: true, size: 108 };
    S.state = 'fighting'; S.tension = 0.58; S.strain = 0.18; S.progress = 0.54; S.stamina = 0.46;
    S.dartDir = 1; S.dartT = 30; S.fishPos = { x: 742, y: 538, dir: 1 }; S.ping = 0.8;
    S.bobber = { x: 742, y: SURFACE + 4 };
    renderContracts(); refreshHud();
    setMessage('Ember Ray on the line! Hold SPACE in the green — counter the dart with D.');
    drawScene(ctx, S, simT);
    return S.state;
  },
};
