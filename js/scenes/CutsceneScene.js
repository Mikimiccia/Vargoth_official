// Prologo e frammenti di lore: immagini del mondo, dissolvenze e testo progressivo.
class CutsceneScene {
  constructor(game, slides, done, art = null) {
    this.game = game; this.s = slides; this.i = 0; this.done = done; this.art = art;
    this.t = 0; this.v = null; this.transitionFrom = null; this.ending = false; this.endT = 0;
    this.enter();
  }

  enter() {
    this.t = 0; this.clearVideo();
    const s = this.s[this.i];
    if (window.AudioFX) AudioFX.setMusic('lore');
    if (s.video) {
      const v = document.createElement('video'); v.src = s.video; v.autoplay = true; v.className = 'cutvideo';
      v.onended = () => this.next();
      v.onerror = () => { v.remove(); if (this.v === v) this.v = null; };
      const w = document.getElementById('wrap'); w.insertBefore(v, w.firstChild); this.v = v;
    }
  }

  clearVideo() { if (this.v) { this.v.remove(); this.v = null; } }

  next() {
    if (this.ending) return;
    this.clearVideo();
    if (this.i >= this.s.length - 1) {
      this.ending = true; this.endT = 0;
      return;
    }
    this.transitionFrom = this.s[this.i];
    this.i++;
    this.enter();
  }

  update(dt) {
    if (this.ending) {
      this.endT += dt;
      if (this.endT >= 1.35) { this.clearVideo(); this.done(); }
      return;
    }
    this.t += dt;
    const i = this.game.input;
    if (i.hit('Space') || i.hit('Enter') || i.mouse.clicked) {
      const n = (this.s[this.i].text || '').length;
      if (this.t * 40 < n) this.t = n / 40;
      else this.next();
    }
  }

  drawImage(r, slide, alpha, zoom = 0) {
    const image = slide && slide.image && Assets.img(slide.image);
    if (!image) return false;
    const scale = Math.max(U.W / image.width, U.H / image.height) * (1 + zoom);
    const width = U.W / scale, height = U.H / scale;
    const x = (image.width - width) / 2, y = (image.height - height) / 2;
    const g = r.g;
    g.save(); g.globalAlpha = alpha;
    g.drawImage(image, x, y, width, height, 0, 0, U.W, U.H);
    g.restore();
    return true;
  }

  drawText(r, slide, alpha) {
    const g = r.g, title = slide.title || '';
    const text = (slide.text || '').slice(0, Math.floor(this.t * 40));
    r.ui(480, 370, () => {
    g.save(); g.globalAlpha = alpha;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 13px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    g.letterSpacing = '0.28em';
    g.fillStyle = '#c9b894'; g.fillText(title.toUpperCase(), U.W / 2, 336);
    g.letterSpacing = 'normal';
    g.fillStyle = 'rgba(207,185,143,.62)'; g.fillRect(390, 356, 180, 1);
    g.font = '19px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    g.fillStyle = '#e8e0d1'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 12;

    const words = text.split(/\s+/), lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (g.measureText(candidate).width > 760 && line) { lines.push(line); line = word; }
      else line = candidate;
    }
    if (line) lines.push(line);
    const firstY = 388 - Math.max(0, lines.length - 1) * 13;
    lines.forEach((value, index) => g.fillText(value, U.W / 2, firstY + index * 27));
    g.restore();
    });
  }

  draw(r) {
    const s = this.s[this.i];
    if (!s) return;
    const g = r.g;
    if (this.v) {
      g.clearRect(0, 0, U.W, U.H);
      r.rect(0, 0, U.W, U.H, '#030207', 0.18);
      this.drawText(r, s, U.clamp(this.t / 0.9, 0, 1));
    } else {
      r.clear(s.bg || '#07060a');
      if (this.transitionFrom) {
        const crossfade = U.clamp(this.t / 0.85, 0, 1);
        this.drawImage(r, this.transitionFrom, 1 - crossfade);
        if (crossfade >= 1) this.transitionFrom = null;
        this.drawImage(r, s, crossfade, Math.min(this.t, 1) * 0.012);
      } else if (!this.drawImage(r, s, 1, Math.min(this.t, 1) * 0.012)) {
        for (let k = 0; k < 45; k++) {
          const px = (k * 173 + this.t * (10 + (k % 4) * 5)) % U.W;
          const py = (k * 97 - this.t * (6 + (k % 3) * 4) + 5400) % U.H;
          r.rect(px, py, 2, 2, k % 3 === 0 ? '#b7a88f' : '#79727d', 0.35);
        }
        r.light(480, 140, 260, '#5d4b52', 0.12 + 0.03 * Math.sin(this.t * 2));
      }

      const veil = g.createLinearGradient(0, 0, 0, U.H);
      veil.addColorStop(0, 'rgba(0,0,0,.68)'); veil.addColorStop(.38, 'rgba(0,0,0,.08)');
      veil.addColorStop(.62, 'rgba(0,0,0,.14)'); veil.addColorStop(1, 'rgba(0,0,0,.82)');
      g.fillStyle = veil; g.fillRect(0, 0, U.W, U.H);
      for (let k = 0; k < 48; k++) {
        const px = (k * 173 + this.t * (5 + (k % 4) * 3)) % U.W;
        const py = (k * 97 - this.t * (7 + (k % 3) * 3) + 5400) % U.H;
        r.circle(px, py, k % 5 === 0 ? 1.5 : 1, '#c2b9ae', 0.22);
      }
      r.rect(0, 0, U.W, 38, '#000', 0.72);
      r.rect(0, U.H - 38, U.W, 38, '#000', 0.82);

      const showArt = !s.image && AsciiFX.enabled && this.art;
      if (showArt) {
        AsciiFX.art(r, this.art, 480, 128, { size: 15, color: '#c4b8a5', glow: '#9b7f70', t: this.t, wave: 1.2 });
        AsciiFX.box(r, 60, 225, 840, 200, '#99816d', 0.45);
      } else if (!s.image && !this.v) {
        AsciiFX.box(r, 60, 185, 840, 220, '#99816d', 0.35);
      }
      this.drawText(r, s, U.clamp(this.t / 0.9, 0, 1));
    }

    r.ui(U.W, U.H, () => {
      r.text(this.game.input.touchMode ? 'Tocca per continuare' : this.game.input.gpActive
        ? `[${this.game.input.prompt('confirm')}] Continua`
        : 'Spazio / Invio / Click per continuare', 940, 520, { size: 11, align: 'right', color: '#b2a898' });
    });
    r.rect(0, 0, U.W, U.H, '#000', U.clamp(1 - this.t / 0.8, 0, 1));
    if (this.ending) r.rect(0, 0, U.W, U.H, '#000', U.clamp(this.endT / 1.35, 0, 1));
  }
}
