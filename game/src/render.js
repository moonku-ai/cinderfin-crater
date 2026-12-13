// Scene painter for Cinderfin Crater: dusk volcano, waterfall, steaming lake,
// underwater zones, ambient fish, the angler, line, bobber and fight effects.
import { ZONES, PHASES } from './data.js';
import { drawFish } from './fish-art.js';

export const W = 1280, H = 720, SURFACE = 438;
export const ROD_TIP = { x: 348, y: 292 };

function lerp(a, b, t) { return a + (b - a) * t; }
function hexRgb(h) { return [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]; }
function mix(h1, h2, t) {
  const a = hexRgb(h1), b = hexRgb(h2);
  return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')})`;
}
export function phaseBlend(dayT) {
  // dayT 0..1 across dawn->day->dusk->night; returns blended sky + phase id
  const seg = Math.min(2.999, dayT * 3), i = Math.floor(seg), f = seg - i;
  const A = PHASES[i], B = PHASES[Math.min(3, i + 1)];
  return {
    id: f < 0.5 ? A.id : B.id, name: f < 0.5 ? A.name : B.name,
    sky: A.sky.map((c, k) => mix(c, B.sky[k], f)),
    sunX: lerp(A.sun, B.sun, f),
  };
}

function volcano(c, ph, t) {
  // far rim silhouette
  c.fillStyle = 'rgba(38,24,54,0.85)';
  c.beginPath(); c.moveTo(0, SURFACE);
  c.lineTo(0, 300); c.lineTo(180, 210); c.lineTo(420, 268); c.lineTo(640, 196);
  c.lineTo(880, 258); c.lineTo(1080, 214); c.lineTo(W, 292); c.lineTo(W, SURFACE);
  c.closePath(); c.fill();
  // main cone right of centre with glowing crater mouth
  const grad = c.createLinearGradient(0, 90, 0, SURFACE);
  grad.addColorStop(0, '#4a2c4d'); grad.addColorStop(0.6, '#33203f'); grad.addColorStop(1, '#241832');
  c.fillStyle = grad;
  c.beginPath(); c.moveTo(560, SURFACE); c.lineTo(760, 128); c.lineTo(830, 104);
  c.lineTo(905, 128); c.lineTo(1120, SURFACE); c.closePath(); c.fill();
  // lava streaks
  c.strokeStyle = 'rgba(255,120,40,0.38)'; c.lineWidth = 2.5; c.lineCap = 'round';
  [[848,134,838,190,824,248],[874,134,892,196,906,258]].forEach(([x1,y1,x2,y2,x3,y3])=>{
    c.beginPath(); c.moveTo(x1,y1); c.quadraticCurveTo(x2,y2,x3,y3); c.stroke();
  });
  const glow = c.createRadialGradient(862, 118, 4, 862, 118, 90);
  glow.addColorStop(0, 'rgba(255,190,70,0.95)'); glow.addColorStop(0.4, 'rgba(255,110,40,0.55)');
  glow.addColorStop(1, 'rgba(255,110,40,0)');
  c.fillStyle = glow; c.beginPath(); c.ellipse(862, 118, 95, 34, 0, 0, 7); c.fill();
  c.fillStyle = '#ffd166'; c.beginPath(); c.ellipse(862, 116, 40, 10, 0, 0, 7); c.fill();
  // smoke plume
  for (let i = 0; i < 9; i++) {
    const p = ((t * 0.03 + i / 9) % 1), sx = 862 + p * 130 + Math.sin(t * 0.4 + i) * 12, sy = 108 - p * 92;
    c.fillStyle = `rgba(210,200,220,${0.20 * (1 - p)})`;
    c.beginPath(); c.arc(sx, sy, 16 + p * 44, 0, 7); c.fill();
  }
  // cliff + waterfall into the inflow zone
  c.fillStyle = '#2e2138';
  c.beginPath(); c.moveTo(402, SURFACE); c.lineTo(452, 206); c.lineTo(560, 206);
  c.lineTo(616, SURFACE); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.10)';
  c.beginPath(); c.moveTo(468, 206); c.lineTo(500, 206); c.lineTo(492, SURFACE); c.lineTo(462, SURFACE); c.closePath(); c.fill();
  const wx = 505;
  const wg = c.createLinearGradient(wx, 210, wx, SURFACE);
  wg.addColorStop(0, 'rgba(190,245,255,0.95)'); wg.addColorStop(1, 'rgba(120,220,235,0.75)');
  c.fillStyle = wg;
  c.beginPath(); c.moveTo(wx - 17, 214); c.lineTo(wx + 17, 214);
  c.quadraticCurveTo(wx + 24, 330, wx + 30, SURFACE); c.lineTo(wx - 30, SURFACE);
  c.quadraticCurveTo(wx - 22, 330, wx - 17, 214); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const off = ((t * 130 + i * 57) % 220);
    c.beginPath(); c.moveTo(wx - 12 + i * 8, 220 + off); c.lineTo(wx - 10 + i * 8, 252 + off); c.stroke();
  }
  // pine silhouettes along the rim
  c.fillStyle = 'rgba(20,26,34,0.9)';
  [[120,262],[168,238],[238,252],[620,232],[1058,248],[1130,272]].forEach(([px,py])=>{
    c.fillRect(px-2, py, 4, 16);
    [0,1,2].forEach(k=>{ c.beginPath(); c.moveTo(px-15+k*3, py+2-k*11);
      c.lineTo(px, py-20-k*11); c.lineTo(px+15-k*3, py+2-k*11); c.closePath(); c.fill(); });
  });
  // sun / moon
  const sx = 140 + ph.sunX * 980, sy = 300 - Math.sin(ph.sunX * Math.PI) * 190;
  if (ph.id === 'night') {
    c.fillStyle = '#f4f1de'; c.beginPath(); c.arc(sx, Math.max(84, sy), 26, 0, 7); c.fill();
    c.fillStyle = ph.sky[0]; c.beginPath(); c.arc(sx + 12, Math.max(84, sy) - 6, 22, 0, 7); c.fill();
    // aurora ribbons
    for (let b = 0; b < 3; b++) {
      c.strokeStyle = `rgba(${90+b*40},255,${190-b*30},${0.20-b*0.05})`; c.lineWidth = 20 - b * 5;
      c.beginPath();
      for (let x = 0; x <= W; x += 40) {
        const y = 66 + b * 30 + Math.sin(x * 0.006 + t * 0.35 + b * 1.7) * 26;
        x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const px = (i * 173) % W, py = (i * 97) % 250;
      c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
      c.fillRect(px, py, 2.2, 2.2);
    }
    c.globalAlpha = 1;
  } else {
    const sg = c.createRadialGradient(sx, sy, 6, sx, sy, 95);
    sg.addColorStop(0, 'rgba(255,230,160,0.95)'); sg.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 95, 0, 7); c.fill();
    c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(sx, sy, 30, 0, 7); c.fill();
  }
}

function lake(c, S, t) {
  const g = c.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, S.phase.id === 'night' ? '#0b3954' : '#12809a');
  g.addColorStop(0.45, '#0a5a74'); g.addColorStop(1, '#062f47');
  c.fillStyle = g; c.fillRect(0, SURFACE, W, H - SURFACE);
  // zone tint columns + labels on the surface
  ZONES.forEach((z, i) => {
    const x0 = z.x0 * W, x1 = z.x1 * W;
    c.fillStyle = z.tint + '22'; c.fillRect(x0, SURFACE, x1 - x0, H - SURFACE);
    if (i === S.zone) {
      c.strokeStyle = z.tint; c.lineWidth = 3; c.setLineDash([8, 7]);
      c.strokeRect(x0 + 3, SURFACE + 4, x1 - x0 - 6, H - SURFACE - 10); c.setLineDash([]);
    }
    c.fillStyle = 'rgba(6,24,38,0.72)';
    const label = `${z.key} ${z.name}`;
    c.font = '700 17px system-ui, sans-serif';
    const tw = c.measureText(label).width + 18;
    c.beginPath(); c.roundRect((x0 + x1) / 2 - tw / 2, SURFACE + 12, tw, 27, 13); c.fill();
    c.fillStyle = i === S.zone ? '#ffffff' : 'rgba(255,255,255,0.78)';
    c.textAlign = 'center'; c.fillText(label, (x0 + x1) / 2, SURFACE + 31);
  });
  // lake bed: obsidian shelf, vent chimneys, deep trench
  c.fillStyle = '#12303f';
  c.beginPath(); c.moveTo(0, H); c.lineTo(0, 648); c.lineTo(430, 636); c.lineTo(640, 612);
  c.lineTo(800, 652); c.lineTo(1010, 676); c.lineTo(W, 692); c.lineTo(W, H); c.closePath(); c.fill();
  c.fillStyle = '#1b4256';
  [[470,640,90,26],[660,620,120,30],[900,668,140,30]].forEach(([x,y,w,h])=>{
    c.beginPath(); c.ellipse(x, y, w, h, 0, Math.PI, 0); c.fill();
  });
  // vent chimneys with bubble plumes
  [862, 945, 1015].forEach((vx, vi) => {
    c.fillStyle = '#2c2118';
    c.beginPath(); c.moveTo(vx - 26, 690); c.lineTo(vx - 10, 618); c.lineTo(vx + 12, 618);
    c.lineTo(vx + 28, 690); c.closePath(); c.fill();
    c.fillStyle = '#ff8c42'; c.beginPath(); c.ellipse(vx + 1, 618, 13, 5, 0, 0, 7); c.fill();
    for (let i = 0; i < 7; i++) {
      const p = ((t * 0.14 + i / 7 + vi * 0.3) % 1);
      c.strokeStyle = `rgba(255,220,190,${0.55 * (1 - p)})`; c.lineWidth = 1.6;
      c.beginPath(); c.arc(vx + Math.sin(t * 2 + i * 2) * 9, 612 - p * 150, 3 + p * 7, 0, 7); c.stroke();
    }
  });
  // kelp / reeds at the inflow and shelf
  c.strokeStyle = 'rgba(46,160,113,0.8)'; c.lineWidth = 5; c.lineCap = 'round';
  [452, 486, 620, 700, 760].forEach((kx, i) => {
    c.beginPath(); c.moveTo(kx, 652);
    c.quadraticCurveTo(kx + Math.sin(t * 1.2 + i) * 16, 590, kx + Math.sin(t * 1.2 + i + 1) * 24, 528);
    c.stroke();
  });
  // surface shimmer + steam wisps
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 211 + t * 26) % (W + 80)) - 40, y = SURFACE + 6 + (i % 4) * 7;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34 + (i % 3) * 14, y); c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const p = ((t * 0.05 + i / 8) % 1), x = 760 + i * 62 + Math.sin(t + i) * 14;
    c.fillStyle = `rgba(255,255,255,${0.13 * (1 - p)})`;
    c.beginPath(); c.ellipse(x, SURFACE - 8 - p * 46, 34 + p * 30, 10 + p * 8, 0, 0, 7); c.fill();
  }
  // waterfall foam
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 10; i++) {
    const fx = 505 + Math.sin(t * 3 + i * 2.4) * (18 + i * 3);
    c.beginPath(); c.arc(fx, SURFACE + 4 + (i % 3) * 5, 5 + (i % 4) * 2.4, 0, 7); c.fill();
  }
}

function dockAndAngler(c, S, t) {
  // basalt dock
  c.fillStyle = '#3a2e3f';
  c.beginPath(); c.moveTo(0, SURFACE + 26); c.lineTo(318, SURFACE + 10); c.lineTo(348, SURFACE + 58);
  c.lineTo(300, H); c.lineTo(0, H); c.closePath(); c.fill();
  c.fillStyle = '#57435e';
  for (let i = 0; i < 5; i++) c.fillRect(8 + i * 62, SURFACE + 18 - i * 2, 54, 12);
  // lantern post + creel basket + sign
  c.strokeStyle = '#241832'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(66, SURFACE + 14); c.lineTo(66, 322); c.stroke();
  const lg = c.createRadialGradient(66, 310, 3, 66, 310, 62);
  lg.addColorStop(0, 'rgba(255,200,90,0.95)'); lg.addColorStop(1, 'rgba(255,160,60,0)');
  c.fillStyle = lg; c.beginPath(); c.arc(66, 310, 62, 0, 7); c.fill();
  c.fillStyle = '#ffd166'; c.beginPath(); c.roundRect(54, 296, 24, 30, 6); c.fill();
  c.strokeStyle = '#241832'; c.lineWidth = 3; c.strokeRect(54, 296, 24, 30);
  c.fillStyle = '#8a5a33'; c.beginPath(); c.roundRect(128, SURFACE - 26, 58, 40, 8); c.fill();
  c.strokeStyle = '#5f3c1e'; c.lineWidth = 3;
  [0,1,2].forEach(i=>{ c.beginPath(); c.moveTo(130, SURFACE - 14 + i * 12); c.lineTo(184, SURFACE - 14 + i * 12); c.stroke(); });
  c.fillStyle = '#fff'; c.font = '800 19px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText(`${S.creel.length}/${S.creelCap}`, 157, SURFACE - 34);
  // angler: hooded figure, rod bends with tension / charge
  const ax = 248, ay = SURFACE + 8;
  const lean = S.state === 'fighting' ? -8 - S.tension * 10 : S.state === 'charging' ? 6 : Math.sin(t * 1.4) * 2;
  c.save(); c.translate(ax, ay); c.rotate(lean * Math.PI / 540);
  c.fillStyle = '#264653'; // legs / coat
  c.beginPath(); c.moveTo(-16, 0); c.lineTo(-10, -62); c.lineTo(14, -62); c.lineTo(20, 0); c.closePath(); c.fill();
  c.fillStyle = '#e76f51'; // jacket
  c.beginPath(); c.roundRect(-19, -112, 42, 56, 14); c.fill();
  c.fillStyle = '#f4a261'; c.fillRect(-19, -76, 42, 9); // belt stripe
  c.fillStyle = '#f2c29b'; c.beginPath(); c.arc(4, -126, 17, 0, 7); c.fill(); // head
  c.fillStyle = '#9d0208'; // hood / cap
  c.beginPath(); c.arc(1, -130, 19, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  c.fillRect(12, -136, 22, 7);
  c.strokeStyle = '#e76f51'; c.lineWidth = 13; c.lineCap = 'round'; // arms to rod grip
  c.beginPath(); c.moveTo(10, -96); c.lineTo(46, -104); c.stroke();
  c.beginPath(); c.moveTo(6, -84); c.lineTo(38, -92); c.stroke();
  c.restore();
  // rod: grip at (292,340) to tip, bend by load
  const load = S.state === 'fighting' ? 0.35 + S.tension * 0.75
    : S.state === 'charging' ? S.power * 0.55 : 0.12 + Math.sin(t * 1.4) * 0.03;
  const tipX = ROD_TIP.x - load * 26, tipY = ROD_TIP.y + load * 44;
  S.rodTip = { x: tipX, y: tipY };
  c.strokeStyle = '#5f3c1e'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(284, 352);
  c.quadraticCurveTo(330, 322 - load * 6, tipX, tipY); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(284, 352); c.quadraticCurveTo(330, 322 - load * 6, tipX, tipY); c.stroke();
  c.fillStyle = '#ffd166'; c.beginPath(); c.arc(292, 344, 9, 0, 7); c.fill(); // reel
  c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.beginPath(); c.arc(292, 344, 9, 0, 7); c.stroke();
}

function lineAndFish(c, S, t) {
  const tip = S.rodTip || ROD_TIP;
  // ambient fish silhouettes / sonar reveals
  S.ambient.forEach(a => {
    const reveal = S.upg.sonar > 0;
    if (reveal) drawFish(c, a.sp, a.x, a.y, a.size, a.dir, t * 6 + a.seed, 0.92);
    else {
      c.save(); c.translate(a.x, a.y); c.scale(a.dir, 1);
      c.fillStyle = 'rgba(8,34,52,0.55)';
      c.beginPath(); c.ellipse(0, 0, a.size * 0.72, a.size * 0.30, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-a.size * 0.62, 0); c.lineTo(-a.size * 1.05, -a.size * 0.3);
      c.lineTo(-a.size * 1.05, a.size * 0.3); c.closePath(); c.fill();
      c.restore();
    }
    if (S.upg.sonar >= 2 && S.ambient.indexOf(a) < 3) {
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText(a.sp.name, a.x, a.y - a.size * 0.55);
    }
  });
  // sonar ping rings
  if (S.ping > 0) {
    c.strokeStyle = `rgba(140,255,230,${S.ping * 0.7})`; c.lineWidth = 3;
    [0, 0.33, 0.66].forEach(off => {
      const r = ((1 - S.ping) + off) % 1 * 340;
      c.beginPath(); c.arc(tip.x + 60, SURFACE + 40, r, 0.15, Math.PI - 0.15); c.stroke();
    });
  }
  const target = S.state === 'fighting' || S.state === 'caught' ? S.fishPos
    : S.bobber ? { x: S.bobber.x, y: S.bobber.y } : null;
  if (target && ['casting','waiting','bite','fighting','caught'].includes(S.state)) {
    const sag = S.state === 'fighting' ? 6 + (1 - S.tension) * 40 : 46;
    c.strokeStyle = S.tension > 0.82 && S.state === 'fighting' ? '#ff5964' : 'rgba(255,255,255,0.92)';
    c.lineWidth = S.state === 'fighting' ? 2.6 : 2;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
    c.stroke();
  }
  if (S.bobber && ['casting','waiting','bite'].includes(S.state)) {
    const b = S.bobber, dip = S.state === 'bite' ? 13 : Math.sin(t * 3.2) * 3;
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2;
    [14, 26, 40].forEach((r, i) => {
      c.globalAlpha = 0.5 - i * 0.13;
      c.beginPath(); c.ellipse(b.x, SURFACE + 6, r + Math.sin(t * 2.4 + i) * 3, r * 0.28, 0, 0, 7); c.stroke();
    });
    c.globalAlpha = 1;
    c.fillStyle = '#ef476f'; c.beginPath(); c.arc(b.x, SURFACE + dip, 11, Math.PI, 0); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, SURFACE + dip, 11, 0, Math.PI); c.fill();
    c.strokeStyle = '#402b1a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(b.x, SURFACE + dip - 11); c.lineTo(b.x, SURFACE + dip - 26); c.stroke();
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(b.x, SURFACE + dip - 28, 5, 0, 7); c.fill();
    if (S.state === 'bite') {
      c.fillStyle = '#ffd166'; c.strokeStyle = '#7f1d1d'; c.lineWidth = 5;
      c.font = '900 54px system-ui, sans-serif'; c.textAlign = 'center';
      const bounce = Math.abs(Math.sin(t * 9)) * 10;
      c.strokeText('BITE!', b.x, SURFACE - 62 - bounce);
      c.fillText('BITE!', b.x, SURFACE - 62 - bounce);
    }
  }
  if ((S.state === 'fighting' || S.state === 'caught') && S.hooked) {
    const f = S.fishPos;
    drawFish(c, S.hooked.sp, f.x, f.y, S.hooked.size, f.dir, t * (7 + S.hooked.sp.fight * 5), 1);
    // splash + strain bubbles
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 8; i++) {
      const px = f.x + Math.sin(t * 11 + i * 2.1) * S.hooked.size * 0.7;
      const py = Math.min(f.y, SURFACE + 8) - Math.abs(Math.sin(t * 9 + i)) * 22;
      c.beginPath(); c.arc(px, py, 3 + (i % 3) * 2, 0, 7); c.fill();
    }
    if (S.dartDir !== 0) {
      c.fillStyle = '#ffd166'; c.font = '900 40px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText(S.dartDir < 0 ? '◀◀ DART — press A' : 'DART ▶▶ — press D', f.x, Math.max(120, f.y - S.hooked.size - 34));
    }
    if (S.snagWarn > 0) {
      c.fillStyle = '#ff5964'; c.font = '900 30px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText('⚠ SNAG — ease off!', f.x, Math.max(150, f.y - S.hooked.size - 6));
    }
  }
  // particles (splash, sparkle, coin)
  S.particles.forEach(p => {
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  });
  c.globalAlpha = 1;
}

function weatherFx(c, S, t) {
  if (S.weather.id === 'rain') {
    c.strokeStyle = 'rgba(190,230,255,0.55)'; c.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + t * 260) % (W + 60) - 30, y = (i * 83 + t * 520) % H;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y + 22); c.stroke();
    }
  } else if (S.weather.id === 'ash') {
    c.fillStyle = 'rgba(230,225,235,0.8)';
    for (let i = 0; i < 80; i++) {
      const x = (i * 167 + Math.sin(t + i) * 22 + t * 18) % W, y = (i * 71 + t * 46) % H;
      c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill();
    }
  } else if (S.weather.id === 'frenzy') {
    c.fillStyle = 'rgba(255,209,102,0.9)'; c.font = '900 26px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('🐟 FEEDING FRENZY — bites come fast!', W / 2 + 130, 96);
  }
}

export function drawScene(c, S, t) {
  const ph = S.phase;
  const sky = c.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, ph.sky[0]); sky.addColorStop(0.62, ph.sky[1]); sky.addColorStop(1, ph.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, W, SURFACE);
  volcano(c, ph, t);
  lake(c, S, t);
  lineAndFish(c, S, t);
  dockAndAngler(c, S, t);
  weatherFx(c, S, t);
  // vignette
  const v = c.createRadialGradient(W/2, H/2, H*0.42, W/2, H/2, H*0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,6,24,0.34)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}
