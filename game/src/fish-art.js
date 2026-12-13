// Procedural fish drawing: one painter per body shape, species colours on top.
// Fish face +x when dir=1. `wag` is a phase in radians for tail motion.

export function drawFish(c, sp, x, y, size, dir, wag, alpha = 1) {
  c.save();
  c.translate(x, y); c.scale(dir, 1); c.globalAlpha = alpha;
  const s = size, w = Math.sin(wag) * s * 0.10;
  if (sp.glow) {
    const g = c.createRadialGradient(0, 0, 2, 0, 0, s * 1.5);
    g.addColorStop(0, 'rgba(160,255,240,0.35)'); g.addColorStop(1, 'rgba(160,255,240,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.5, 0, 7); c.fill();
  }
  c.fillStyle = sp.body; c.strokeStyle = 'rgba(10,16,28,0.55)'; c.lineWidth = Math.max(1, s * 0.045);
  const body = (pts) => {
    c.beginPath(); c.moveTo(pts[0][0] * s, pts[0][1] * s);
    for (let i = 1; i + 1 < pts.length; i += 2)
      c.quadraticCurveTo(pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s);
    if (pts.length % 2 === 0) c.lineTo(pts[pts.length - 1][0] * s, pts[pts.length - 1][1] * s);
    c.closePath(); c.fill(); c.stroke();
  };
  const tail = (tx, spread) => {
    c.fillStyle = sp.fin; c.beginPath();
    c.moveTo(tx * s, 0);
    c.quadraticCurveTo((tx - 0.28) * s, (-spread + w / s) * s, (tx - 0.42) * s, (-spread - 0.12 + w / s) * s);
    c.quadraticCurveTo((tx - 0.30) * s, w, (tx - 0.42) * s, (spread + 0.12 + w / s) * s);
    c.quadraticCurveTo((tx - 0.28) * s, (spread + w / s) * s, tx * s, 0);
    c.closePath(); c.fill(); c.stroke(); c.fillStyle = sp.body;
  };
  const finTop = (fx, fy, h) => {
    c.fillStyle = sp.fin; c.beginPath();
    c.moveTo(fx * s, fy * s);
    c.quadraticCurveTo((fx - 0.12) * s, (fy - h) * s, (fx - 0.34) * s, fy * s);
    c.closePath(); c.fill(); c.stroke(); c.fillStyle = sp.body;
  };
  const eye = (ex, ey, r = 0.055) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex * s, ey * s, r * s * 1.7, 0, 7); c.fill();
    c.fillStyle = '#101828'; c.beginPath(); c.arc((ex + 0.02) * s, ey * s, r * s, 0, 7); c.fill();
  };
  const stripes = (n, x0, x1, h) => {
    c.save(); c.globalAlpha = alpha * 0.35; c.fillStyle = sp.fin;
    for (let i = 0; i < n; i++) {
      const sx = (x0 + (x1 - x0) * (i / Math.max(1, n - 1))) * s;
      c.beginPath(); c.ellipse(sx, 0, s * 0.055, h * s, 0.25, 0, 7); c.fill();
    }
    c.restore();
  };

  switch (sp.shape) {
    case 'eel': {
      c.lineCap = 'round';
      for (let i = 5; i >= 0; i--) {
        const t = i / 5, ex = (0.55 - t * 1.5) * s, ey = Math.sin(wag - t * 3.2) * s * 0.16 * t;
        c.strokeStyle = sp.body; c.lineWidth = s * (0.30 - t * 0.17);
        c.beginPath(); c.moveTo(ex + s * 0.3, Math.sin(wag - Math.max(0, t - 0.2) * 3.2) * s * 0.16 * Math.max(0, t - 0.2));
        c.lineTo(ex, ey); c.stroke();
      }
      c.strokeStyle = sp.fin; c.lineWidth = s * 0.07;
      c.beginPath(); c.moveTo(0.4 * s, -0.14 * s);
      c.quadraticCurveTo(-0.3 * s, -0.30 * s + w, -0.95 * s, Math.sin(wag - 3.2) * s * 0.16);
      c.stroke();
      eye(0.52, -0.05, 0.05);
      break;
    }
    case 'ray': {
      const flap = Math.sin(wag) * 0.18;
      body([[0.70,0],[0.02,-0.66-flap],[-0.60,-0.20],[-0.30,0.02],[-0.60,0.42+flap],[0.02,0.56],[0.70,0]]);
      c.strokeStyle = sp.fin; c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-0.5 * s, 0.05 * s);
      c.quadraticCurveTo(-0.9 * s, (0.25 + flap) * s, -1.25 * s, (0.1 + flap * 1.6) * s); c.stroke();
      c.fillStyle = sp.fin;
      [[0.2,-0.2],[0.0,0.12],[-0.25,-0.05],[0.35,0.15]].forEach(([px,py])=>{
        c.beginPath(); c.arc(px*s, py*s, s*0.06, 0, 7); c.fill();
      });
      eye(0.42, -0.08, 0.045);
      break;
    }
    case 'cat': {
      tail(-0.55, 0.30);
      body([[0.66,0.02],[0.35,-0.34],[-0.2,-0.30],[-0.58,-0.08],[-0.58,0.16],[0.0,0.36],[0.66,0.02]]);
      finTop(0.05, -0.30, 0.26);
      c.strokeStyle = sp.fin; c.lineWidth = s * 0.045; c.lineCap = 'round';
      [[0.62,-0.06,1.05,-0.30],[0.64,0.04,1.1,0.02],[0.62,0.14,1.02,0.34]].forEach(([a,b,cc,d])=>{
        c.beginPath(); c.moveTo(a*s,b*s); c.quadraticCurveTo(0.85*s,(b+d)/2*s,cc*s,d*s); c.stroke();
      });
      eye(0.42, -0.10);
      break;
    }
    case 'pike': {
      tail(-0.62, 0.26);
      body([[0.85,0.0],[0.45,-0.16],[-0.25,-0.20],[-0.64,-0.05],[-0.64,0.10],[-0.1,0.20],[0.5,0.14],[0.85,0.0]]);
      finTop(-0.25, -0.19, 0.22);
      c.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) { const tx = (0.55 + i * 0.07) * s;
        c.beginPath(); c.moveTo(tx, 0.045*s); c.lineTo(tx + 0.025*s, 0.11*s); c.lineTo(tx + 0.05*s, 0.045*s); c.fill(); }
      stripes(4, -0.4, 0.3, 0.16);
      eye(0.48, -0.06);
      break;
    }
    case 'round': {
      tail(-0.42, 0.34);
      body([[0.52,0],[0.28,-0.44],[-0.25,-0.42],[-0.46,-0.1],[-0.46,0.18],[-0.15,0.44],[0.34,0.38],[0.52,0]]);
      finTop(0.0, -0.42, 0.24);
      stripes(3, -0.25, 0.25, 0.34);
      if (sp.glow) { c.fillStyle = '#e0fff8';
        c.beginPath(); c.arc(0.30*s, -0.52*s, s*0.09, 0, 7); c.fill();
        c.strokeStyle = sp.fin; c.lineWidth = s*0.04;
        c.beginPath(); c.moveTo(0.25*s,-0.42*s); c.quadraticCurveTo(0.32*s,-0.5*s,0.30*s,-0.52*s); c.stroke(); }
      eye(0.30, -0.12, 0.065);
      break;
    }
    case 'deep': {
      tail(-0.52, 0.36);
      body([[0.60,0],[0.30,-0.40],[-0.28,-0.36],[-0.54,-0.06],[-0.54,0.14],[-0.15,0.40],[0.38,0.32],[0.60,0]]);
      finTop(0.08, -0.38, 0.30);
      stripes(4, -0.35, 0.3, 0.30);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.beginPath(); c.ellipse(0.05*s, 0.16*s, 0.34*s, 0.14*s, 0, 0, 7); c.fill();
      eye(0.38, -0.12, 0.06);
      break;
    }
    default: { // slim
      tail(-0.58, 0.28);
      body([[0.70,0],[0.35,-0.24],[-0.3,-0.22],[-0.60,-0.05],[-0.60,0.10],[-0.1,0.24],[0.45,0.18],[0.70,0]]);
      finTop(0.0, -0.23, 0.20);
      c.strokeStyle = sp.fin; c.lineWidth = s * 0.06;
      c.beginPath(); c.moveTo(0.55*s, 0.02*s); c.quadraticCurveTo(0, 0.10*s, -0.55*s, 0.02*s); c.stroke();
      eye(0.46, -0.07);
    }
  }
  // pectoral fin, always
  c.fillStyle = sp.fin; c.globalAlpha = alpha * 0.85;
  c.beginPath(); c.moveTo(0.18*s, 0.10*s);
  c.quadraticCurveTo(-0.02*s, (0.30 + Math.sin(wag*1.4)*0.06)*s, -0.10*s, 0.12*s);
  c.closePath(); c.fill();
  c.restore();
}
