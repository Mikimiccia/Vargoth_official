// Sfondo astratto e calmo della schermata iniziale: il Nucleo dell'Anima spezzato, i sette Frammenti Primordiali che gli orbitano attorno
// (Lamento, Brama, Ira, Dogma, Avidità, Terrore, Vuoto), fasci di luce, nebbia lenta e polvere ASCII. Parte con TitleBG.begin().
const TitleBG = {
  FRAG: [['Lamento', '#6f8fb8'], ['Brama', '#e07aa8'], ['Ira', '#d1443c'], ['Dogma', '#e6c76a'], ['Avidità', '#c98b3a'], ['Terrore', '#8c6ad6'], ['Vuoto', '#cfd3dc']],
  t0: null,
  begin() { TitleBG.t0 = performance.now(); },
  start(cv) {
    if (cv._bg) return; cv._bg = 1;
    const g = cv.getContext('2d'), R = Math.random, FR = TitleBG.FRAG, tilt = -0.14;
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motes = Array.from({ length: 70 }, () => ({ x: R(), y: R(), v: 0.004 + R() * 0.012, ph: R() * 6.28, ch: ['.', '·', '+', '*', ':'][Math.floor(R() * 5)], c: R() < 0.6 ? '#d9c27a' : '#b9a2ff', s: 11 + R() * 6 }));
    const trail = FR.map(() => []);
    let W = 0, H = 0, dpr = 1, last = performance.now();
    const fit = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      W = cv.width; H = cv.height; return true;
    };
    const frame = now => {
      requestAnimationFrame(frame);
      if (!cv.offsetParent) { last = now; return; }
      if (!fit()) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (window.Settings && !window.Settings.renderDue(now, 'title')) return;
      g.globalCompositeOperation = 'source-over';
      if (TitleBG.t0 == null) { g.fillStyle = '#010004'; g.fillRect(0, 0, W, H); return; }
      const T = (now - TitleBG.t0) / 1000, tt = still ? 8 : now / 1000, cx = W * 0.5, cy = H * 0.47, u = Math.min(W / 1.7, H);
      let gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
      gr.addColorStop(0, '#1b0d30'); gr.addColorStop(0.55, '#0a0414'); gr.addColorStop(1, '#010004'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { // fasci di luce dall'alto
        const x = W * (0.14 + i * 0.18) + Math.sin(tt * 0.07 + i * 1.7) * W * 0.03, wt = W * 0.02, wb = W * (0.10 + 0.03 * Math.sin(tt * 0.11 + i)), sk = (i - 2) * W * 0.06;
        const a = 0.07 * (0.55 + 0.45 * Math.sin(tt * 0.23 + i * 2.1)), lg = g.createLinearGradient(0, 0, 0, H * 0.95);
        lg.addColorStop(0, `rgba(205,185,255,${a})`); lg.addColorStop(1, 'rgba(205,185,255,0)'); g.fillStyle = lg;
        g.beginPath(); g.moveTo(x - wt, 0); g.lineTo(x + wt, 0); g.lineTo(x + sk + wb, H); g.lineTo(x + sk - wb, H); g.closePath(); g.fill();
      }
      for (let i = 0; i < 7; i++) { // nebbia lenta
        const x = ((i * 0.19 + tt * (0.006 + 0.004 * (i % 3))) % 1.5 - 0.25) * W, y = H * (0.55 + 0.1 * Math.sin(i * 2.3 + tt * 0.05)), r = W * (0.28 + 0.07 * (i % 3));
        const col = i % 2 ? '110,80,170' : '70,90,160', fg = g.createRadialGradient(x, y, 0, x, y, r);
        fg.addColorStop(0, `rgba(${col},.11)`); fg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = fg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      const r0 = u * 0.17 * (1 + 0.07 * Math.sin(tt * 0.6)); // il Nucleo respira
      const ng = g.createRadialGradient(cx, cy, 0, cx, cy, r0 * 2.4);
      ng.addColorStop(0, 'rgba(255,238,215,.30)'); ng.addColorStop(0.25, 'rgba(170,120,255,.20)'); ng.addColorStop(1, 'rgba(120,70,200,0)');
      g.fillStyle = ng; g.fillRect(cx - r0 * 2.4, cy - r0 * 2.4, r0 * 4.8, r0 * 4.8);
      g.globalCompositeOperation = 'source-over'; g.lineWidth = 1.2 * dpr;
      for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(225,210,255,${0.16 - k * 0.04})`; g.beginPath(); g.ellipse(cx, cy, r0 * (0.55 + k * 0.28), r0 * (0.55 + k * 0.28) * 0.9, tt * 0.05 * (k % 2 ? -1 : 1), 0, 6.283); g.stroke(); }
      const rx = Math.min(W * 0.36, u * 0.95), ry = rx * 0.36; // orbita dei Frammenti
      g.setLineDash([2 * dpr, 10 * dpr]); g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, tilt, 0, 6.283); g.stroke(); g.setLineDash([]);
      FR.forEach(([, col], i) => {
        const ang = tt * (0.05 + 0.006 * i) + i * 6.283 / 7, k = 0.88 + 0.06 * (i % 3), ox = Math.cos(ang) * rx * k, oy = Math.sin(ang) * ry * k;
        const x = cx + ox * Math.cos(tilt) - oy * Math.sin(tilt), y = cy + ox * Math.sin(tilt) + oy * Math.cos(tilt), depth = Math.sin(ang), s = u * 0.016 * (0.85 + 0.35 * depth);
        g.strokeStyle = 'rgba(210,190,255,.05)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); // filo d'anima
        const tr = trail[i]; tr.push([x, y]); if (tr.length > 26) tr.shift();
        tr.forEach((p, j) => { g.globalAlpha = (j / tr.length) * 0.22; g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], s * 0.28 * (j / tr.length), 0, 6.283); g.fill(); });
        g.globalAlpha = 0.9; g.save(); g.translate(x, y); g.rotate(tt * 0.4 + i); g.shadowColor = col; g.shadowBlur = 22 * dpr; g.fillStyle = col;
        g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s * 0.8, 0); g.lineTo(0, s * 1.5); g.lineTo(-s * 0.8, 0); g.closePath(); g.fill();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1 * dpr; g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(0, s * 1.5); g.stroke(); g.restore(); g.globalAlpha = 1;
      });
      g.textAlign = 'center'; g.textBaseline = 'middle'; // polvere ASCII
      for (const m of motes) {
        if (!still) { m.y -= m.v * dt; m.x += Math.sin(tt * 0.3 + m.ph) * 0.0003; if (m.y < -0.05) { m.y = 1.05; m.x = R(); } }
        g.globalAlpha = 0.18 + 0.25 * (0.5 + 0.5 * Math.sin(tt * 1.3 + m.ph)); g.fillStyle = m.c; g.font = `${m.s * dpr}px monospace`; g.fillText(m.ch, m.x * W, m.y * H);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; // riflesso di luce che attraversa lentamente la scena
      const sx = ((tt / 16) % 1.6 - 0.3) * W, sg = g.createLinearGradient(sx - W * 0.12, 0, sx + W * 0.12, H * 0.4);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(235,225,255,.035)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      const vg = g.createRadialGradient(cx, cy, Math.min(W, H) * 0.25, cx, cy, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      const fadeIn = 1 - Math.min(1, T / 2.8); if (fadeIn > 0) { g.fillStyle = `rgba(0,0,0,${fadeIn})`; g.fillRect(0, 0, W, H); }
    };
    requestAnimationFrame(frame);
  }
};
