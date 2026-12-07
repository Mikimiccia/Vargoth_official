// Mondo interconnesso Dark Fantasy: 8 grandi regioni collegate, falò, scorciatoie,
// forzieri, pietre della lore, luci dinamiche, mappa medievale e boss dietro la nebbia.
const MINION_SIGHT_RANGE = { wolf: 350, woodman: 300, archer: 470, sniper: 500, ring: 370, fan: 390, blink: 380, leap: 330, dash: 320 };

class Minion extends Entity {
  constructor(x, y, cfg, playerLevel = 1) {
    super(x, y, cfg.r || 18);
    const lv = Math.max(1, playerLevel);
    const scale = 1 + (lv - 1) * 0.14;
    const baseHp = cfg.hp || 65;
    const scaledHp = Math.round(baseHp * scale);
    const style = cfg.style || 'dash';
    const sightRange = Number.isFinite(cfg.sightRange) ? cfg.sightRange : (MINION_SIGHT_RANGE[style] || 340) * (0.94 + Math.random() * 0.12);
    Object.assign(this, {
      name: cfg.name, color: cfg.color, hp: scaledHp, maxHp: scaledHp, lv,
      dmgScale: 1 + (lv - 1) * 0.09,
      soulDrop: Math.round((cfg.souls || 18) * (1 + (lv - 1) * 0.15)),
      style, glyph: cfg.glyph || '*', speed: (cfg.speed || 95) * Math.min(1.35, 1 + (lv - 1) * 0.02),
      sprite: cfg.sprite, fa: 0, cd: 0.9 + Math.random() * 0.8, hit: 0, vx: 0, vy: 0, dashT: 0,
      windT: 0, windAct: null, aimAng: 0, burstLeft: 0, burstCd: 0, fanAlt: 0, leapBurst: false,
      recoverT: 0,
      homeX: x, homeY: y, armor: cfg.armor || 0, resistances: cfg.resistances || {},
      sightRange, loseSightRange: cfg.loseSightRange || sightRange * 1.35,
      noticeDelay: cfg.noticeDelay || 0.18 + Math.random() * 0.32,
      noticeT: 0, lostSightT: 0, alertFlash: 0, aggro: false
    });
  }
  takeDamage(d, scene) {
    this.aggro = true; this.lostSightT = 0; this.alertFlash = 0.65;
    const applied = Math.min(this.hp, d);
    this.hp -= d; this.hit = 0.12;
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true;
      const souls = scene.player.addEssence(this.soulDrop);
      if (window.AudioFX) AudioFX.play('pickup');
      if (scene.fx) {
        scene.fx.burst(this.x, this.y, 16, ['#', '*', '+', '~', this.glyph], this.color, 150, 16, 0.55);
        scene.fx.popup(this.x, this.y - 18, `+${souls} Anime`, '#ffd54f', 13);
      }
    }
    return applied;
  }
  canSeePlayer(scene, player, dist) {
    if (dist > this.sightRange) return false;
    if (!scene.blockedAt || dist < 36) return true;
    const dx = player.x - this.x, dy = player.y - this.y;
    const steps = Math.min(14, Math.ceil(dist / 40));
    for (let i = 1; i < steps; i++) {
      if (scene.blockedAt(this.x + dx * i / steps, this.y + dy * i / steps, 0)) return false;
    }
    return true;
  }
  updateAwareness(dt, scene, dist) {
    this.alertFlash = Math.max(0, this.alertFlash - dt);
    const visible = this.canSeePlayer(scene, scene.player, dist);
    if (!this.aggro) {
      if (!visible) { this.noticeT = 0; return false; }
      this.noticeT += dt;
      if (this.noticeT < this.noticeDelay) return false;
      this.aggro = true; this.noticeT = 0; this.lostSightT = 0; this.alertFlash = 0.65;
      if (scene.fx) scene.fx.popup(this.x, this.y - this.r - 22, '!', '#ffd54f', 14);
      return true;
    }
    this.lostSightT = visible && dist <= this.loseSightRange ? 0 : this.lostSightT + dt;
    if (this.lostSightT > (dist > this.loseSightRange ? 0.8 : 1.6)) {
      this.aggro = false; this.noticeT = 0; this.lostSightT = 0;
      this.windT = 0; this.windAct = null; this.dashT = 0; this.recoverT = 0; this.burstLeft = 0;
      this.vx = 0; this.vy = 0;
      if (this.style === 'wolf') this.ws = 'stalk';
      else if (this.style === 'woodman') this.ws = 'walk';
      else if (this.style === 'archer') this.ws = 'move';
      else this.ws = null;
      return false;
    }
    return true;
  }
  moveHome(dt) {
    const d = U.dist(this, { x: this.homeX, y: this.homeY });
    if (d > 22) {
      const a = U.ang(this, { x: this.homeX, y: this.homeY });
      const speed = Math.min(70, this.speed * 0.65);
      this.vx = Math.cos(a) * speed; this.vy = Math.sin(a) * speed; this.fa = a;
    } else {
      this.vx *= Math.pow(0.72, dt * 60); this.vy *= Math.pow(0.72, dt * 60);
      if (Math.hypot(this.vx, this.vy) < 3) this.vx = this.vy = 0;
    }
  }
  drawAwareness(r) {
    if (this.alertFlash > 0) r.text('!', this.x, this.y - this.r - 27, { size: 15, align: 'center', color: '#ffd54f', bold: true, glow: '#ff8a65' });
  }
  update(dt, scene) {
    if (this.dead) return;
    this.hit = Math.max(0, this.hit - dt);
    this.cd -= dt;
    const p = scene.player, a = U.ang(this, p), dist = U.dist(this, p);
    if (!this.updateAwareness(dt, scene, dist)) {
      this.moveHome(dt);
    } else if (this.recoverT > 0) {
      this.recoverT = Math.max(0, this.recoverT - dt);
      this.vx *= Math.pow(0.78, dt * 60);
      this.vy *= Math.pow(0.78, dt * 60);
      this.fa = a;
    } else {
    if (this.burstLeft > 0) {
      this.burstCd -= dt;
      if (this.burstCd <= 0) {
        this.burstLeft--; this.burstCd = 0.12;
        scene.add(new Projectile(this.x, this.y, this.aimAng, 285, Math.round(9 * this.dmgScale), 'boss', this.color, 5));
      }
    }
    if (dist > 460 && this.dashT <= 0 && this.windT <= 0) {
      const ha = U.ang(this, { x: this.homeX, y: this.homeY });
      if (U.dist(this, { x: this.homeX, y: this.homeY }) > 30) { this.vx = Math.cos(ha) * 50; this.vy = Math.sin(ha) * 50; }
      else { this.vx = this.vy = 0; }
    } else if (this.windT > 0) {
      this.windT -= dt;
      this.vx *= 0.85; this.vy *= 0.85;
      if (this.windT <= 0) {
        if (this.windAct === 'dash' || this.windAct === 'leap') {
          const sp = this.windAct === 'leap' ? 330 : 295;
          this.dashT = this.windAct === 'leap' ? 0.34 : 0.36;
          this.leapBurst = this.windAct === 'leap';
          this.vx = Math.cos(this.aimAng) * sp; this.vy = Math.sin(this.aimAng) * sp;
          this.cd = this.windAct === 'leap' ? 2.1 : 2.0;
        } else if (this.windAct === 'ring') {
          const n = this.lv >= 3 ? 8 : 6;
          for (let k = 0; k < n; k++) scene.add(new Projectile(this.x, this.y, k * 2 * Math.PI / n, 175, Math.round(8 * this.dmgScale), 'boss', this.color, 5));
          if (scene.fx) scene.fx.ring(this.x, this.y, this.r + 28, ['*', '+', '·'], this.color, 0.35, 10);
          this.cd = 2.3;
          this.recoverT = 0.8 + Math.random() * 0.5;
        } else if (this.windAct === 'sniper') {
          this.burstLeft = 2; this.burstCd = 0;
          this.cd = 2.2;
          this.recoverT = 0.7 + Math.random() * 0.5;
        }
        this.windAct = null;
      }
    } else if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT <= 0) {
        if (this.leapBurst) {
          this.leapBurst = false;
          for (let s = -1; s <= 1; s++) scene.add(new Projectile(this.x, this.y, a + s * 0.34, 195, Math.round(8 * this.dmgScale), 'boss', this.color, 5));
          if (scene.fx) scene.fx.burst(this.x, this.y, 7, ['*', '^', '+'], this.color, 110, 13, 0.3);
        }
        this.recoverT = 0.65 + Math.random() * 0.45;
      }
    } else if (this.style === 'dash') {
      this.vx = Math.cos(a) * this.speed; this.vy = Math.sin(a) * this.speed;
      if (this.cd <= 0 && dist < 270) {
        this.windT = 0.25; this.windAct = 'dash'; this.aimAng = a;
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '!', '#ff8a65', 14);
      }
    } else if (this.style === 'leap') {
      this.vx = Math.cos(a + 0.9) * this.speed * 0.9; this.vy = Math.sin(a + 0.9) * this.speed * 0.9;
      if (this.cd <= 0 && dist < 290) {
        this.windT = 0.32; this.windAct = 'leap'; this.aimAng = a;
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '!!', '#ffd54f', 14);
      }
    } else if (this.style === 'ring') {
      const sp = dist > 180 ? this.speed * 0.65 : this.speed * 0.2;
      this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp;
      if (this.cd <= 0 && dist < 320) {
        this.windT = 0.42; this.windAct = 'ring';
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '◎', this.color, 14);
      }
    } else if (this.style === 'sniper') {
      const dir = dist < 140 ? -1 : dist > 260 ? 0.55 : 0;
      this.vx = Math.cos(a) * this.speed * dir; this.vy = Math.sin(a) * this.speed * dir;
      if (this.cd <= 0 && dist < 410) {
        this.windT = 0.5; this.windAct = 'sniper'; this.aimAng = a;
      }
    } else if (this.style === 'blink') {
      this.vx = Math.cos(a + 1.2) * this.speed * 0.65; this.vy = Math.sin(a + 1.2) * this.speed * 0.65;
      if (this.cd <= 0) {
        this.cd = 2.1;
        if (dist > 280) {
          if (scene.fx) scene.fx.burst(this.x, this.y, 8, ['~', '.', '*'], this.color, 90, 13, 0.3);
          this.x = U.clamp(p.x + U.rand(-150, 150), scene.bounds.x0 + 80, scene.bounds.x1 - 80);
          this.y = U.clamp(p.y + U.rand(-120, 120), scene.bounds.y0 + 80, scene.bounds.y1 - 80);
        }
        for (let s = -1; s <= 1; s++) scene.add(new Projectile(this.x, this.y, a + s * 0.28, 210, Math.round(9 * this.dmgScale), 'boss', this.color, 6));
        this.recoverT = 0.75 + Math.random() * 0.55;
      }
    } else {
      this.vx = Math.cos(a) * this.speed * 0.55; this.vy = Math.sin(a) * this.speed * 0.55;
      if (this.cd <= 0) {
        this.cd = 1.9; this.fanAlt = 1 - this.fanAlt;
        this.recoverT = 0.55 + Math.random() * 0.65;
        if (this.fanAlt) {
          for (let k = 0; k < 5; k++) scene.add(new Projectile(this.x, this.y, a + (k - 2) * 0.35, 195, Math.round(8 * this.dmgScale), 'boss', this.color, 5));
        } else {
          for (let k = -1; k <= 1; k++) scene.add(new Projectile(this.x, this.y, a + k * 0.16, 235, Math.round(9 * this.dmgScale), 'boss', this.color, 6));
        }
      }
    }
    }
    let nx = U.clamp(this.x + this.vx * dt, scene.bounds.x0 + 16, scene.bounds.x1 - 16);
    let ny = U.clamp(this.y + this.vy * dt, scene.bounds.y0 + 16, scene.bounds.y1 - 16);
    if (scene.walls) {
      for (const w of scene.walls) {
        if (nx > w.x - this.r && nx < w.x + w.w + this.r && ny > w.y - this.r && ny < w.y + w.h + this.r) {
          nx = this.x; ny = this.y; this.vx *= -0.5; this.vy *= -0.5; break;
        }
      }
    }
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(this.r, 11)); nx = q[0]; ny = q[1]; }
    this.x = nx; this.y = ny;
    this.fa = Math.hypot(this.vx, this.vy) > 25 ? Math.atan2(this.vy, this.vx) : this.aggro ? a : this.fa;
    if (this.aggro && dist < this.r + p.r - 4) p.takeDamage(Math.round(10 * this.dmgScale), scene);
  }
  // Lupo di Vetro: sceglie il frame dalla tavola (idle / pedinamento / balzo / viste frontali) in base alla direzione
  wolfPose(t) {
    const s = Math.sin(this.fa), c = Math.cos(this.fa), spd = Math.hypot(this.vx, this.vy);
    let key, sc = 1;
    if (s > .75) { key = 'lupo_turn0'; sc = .68; } else if (s > .3) { key = 'lupo_turn1'; sc = .68; }
    else if (s < -.75) { key = 'lupo_turn4'; sc = .68; } else if (s < -.3) { key = 'lupo_turn3'; sc = .68; }
    else if (this.dashT > 0) key = 'lupo_lunge1';
    else if (spd > 25) key = 'lupo_stalk' + (Math.floor(t * 5) % 2);
    else key = 'lupo_idle' + (Math.floor(t * 2.5 + this.homeX) % 3);
    return { key, flip: c < 0, sc };
  }
  drawWolf(r, t) {
    const P = this.wolfPose(t), img = Assets.img(P.key); if (!img) return false;
    const h = img.height * this.r * 2.7 / 130 * P.sc, fy = this.y + this.r * 0.85;
    r.ellipse(this.x, fy, this.r * 1.1, this.r * 0.35, '#000', 0.5);
    r.spriteFit(img, this.x, fy, h, { flipX: P.flip });
    if (this.hit > 0) r.circle(this.x, fy - h / 2, this.r * 0.9, '#fff', 0.35);
    if (this.hp < this.maxHp) r.bar(this.x - 22, fy - h - 10, 44, 4, this.hp / this.maxHp, '#7fa6d6');
    return true;
  }
  draw(r) {
    if (this.dead) return;
    const t = performance.now() / 1000;
    if (this.sprite === 'lupo' && this.drawWolf(r, t)) return;
    const bob = Math.sin(t * 5 + this.homeX) * 2.5, y = this.y + bob, g = r.g;
    if (this.windT > 0 && this.windAct === 'sniper') {
      r.line(this.x, y, this.x + Math.cos(this.aimAng) * 360, y + Math.sin(this.aimAng) * 360, '#ff5252', 1.4, 0.5 + 0.3 * Math.sin(t * 20));
    }
    r.ellipse(this.x, this.y + this.r * 0.85, this.r * 0.85, this.r * 0.3, '#000', 0.5);
    if (this.windT > 0) r.arc(this.x, y, this.r + 7, 0, Math.PI * 2, '#ff8a65', 0.55);
    // Sagoma spettrale stratificata in base allo stile
    g.save(); g.translate(this.x, y);
    if (this.style === 'dash' || this.style === 'leap') {
      g.fillStyle = this.hit > 0 ? '#fff' : '#130b20'; g.strokeStyle = this.color; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, -this.r - 4); g.lineTo(this.r * 0.9, 2); g.lineTo(this.r * 0.45, this.r * 0.85);
      g.lineTo(0, this.r * 0.5); g.lineTo(-this.r * 0.45, this.r * 0.85); g.lineTo(-this.r * 0.9, 2); g.closePath();
      g.fill(); g.stroke();
    } else {
      r.circle(0, 0, this.r, this.hit > 0 ? '#fff' : this.color, 0.82, 14);
      r.circle(0, 0, this.r * 0.48, '#090512', 0.88);
    }
    g.restore();
    if (AsciiFX.enabled) {
      r.text(this.glyph, this.x, y, { size: 15, align: 'center', baseline: 'middle', color: '#fff', glow: this.color, bold: true });
      const orbN = (this.style === 'ring' || this.style === 'sniper') ? 4 : 3;
      for (let k = 0; k < orbN; k++) {
        const ang = t * (this.style === 'ring' ? -2.8 : 2.5) + k * 2 * Math.PI / orbN;
        r.text('·', this.x + Math.cos(ang) * (this.r + 6), this.y + Math.sin(ang) * (this.r + 6), { size: 13, align: 'center', baseline: 'middle', color: this.color, alpha: 0.78 });
      }
    }
    if (this.hp < this.maxHp) r.bar(this.x - 18, this.y - this.r - 14, 36, 4, this.hp / this.maxHp, this.color);
    r.text(`Lv.${this.lv}`, this.x, this.y - this.r - 20, { size: 9, align: 'center', color: '#ffd54f', alpha: 0.85 });
    this.drawAwareness(r);
  }
}

class WorldScene extends ArenaScene {
  constructor(game, zoneId = 'santuario', sx, sy, options = {}) {
    super(game);
    this.zoneId = zoneId;
    this.Z = WORLD_ZONES[zoneId];
    if (window.Preload) Preload.tryBg(zoneId);   // zone senza fondale precaricato: si prova ora (una volta sola)
    this.trialSoul = null;
    this.syncTrialUnlock();
    this.biomeKey = this.Z.biome;
    if (this.Z.bossKey === 'final') this.biomeKey = 'final_' + game.soul.ending;
    this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
    this.player.x = sx ?? this.Z.bonfire.x;
    this.player.y = sy ?? (this.Z.bonfire.y + 65);
    this.cam.x = U.clamp(this.player.x - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
    this.cam.y = U.clamp(this.player.y - U.H / 2, 0, Math.max(0, this.Z.h - U.H));

    game.currentZone = zoneId;
    game.visited.add(zoneId);
    this.accent = (AsciiFX.BIOMES[this.biomeKey] || AsciiFX.BIOMES.hub).glyphColor;

    this.props = this.Z.props || [];
    this.art = !!this.Z.art;
    this.obstacles = [...this.props.filter(p => p.solid), ...(this.Z.blocks || [])];
    this.dbg = false;
    this.awaken = null; // animazione di risveglio del Monumento (solo la prima volta)
    if (this.art) { this.amb = new AsciiFX.Ambient(this); this.fx.layers.push(this.amb); }
    // Alberi che rifioriscono quando il Monumento viene risvegliato.
    this.canopies = window.Canopy ? [].concat(this.Z.canopy ? [this.Z.canopy] : [], this.Z.canopies || []).map(c => new Canopy(this, c)) : [];
    // Acqua, nebbia e prati reagiscono allo stato persistente del Monumento (EnvFX.js).
    this.waterFx = window.EnvFX && this.Z.water ? EnvFX.makeWater(this.Z.water) : [];
    this.fogFx = window.EnvFX && this.Z.fog ? EnvFX.makeFog(this, this.Z.fog) : null;
    this.meadow = window.EnvFX && this.Z.grass ? EnvFX.makeMeadow(this, this.Z.grass) : null;
    this.walls = [...(this.Z.walls || [])];
    this.chests = this.Z.chests || [];
    this.exits = this.Z.exits || [];
    this.portal = this.Z.portal || null;
    this.shrine = this.Z.shrine || null;
    this.bonfire = this.Z.bonfire && !this.Z.bonfire.hidden ? this.Z.bonfire : null;
    this.boss = null;
    this.arenaBounds = null;
    this.fightStarted = false;
    this.bossIntro = null;
    this.fightEnd = 0;
    this.fightReward = 0;
    this.trialResultTier = 0;
    this.deathFxDone = false;
    this.trialActive = false;
    this.trialTier = 0;
    this.trialOffer = false;
    this.trialSel = 0;
    this.wake = options.awakening ? { elapsed: 0, duration: 4.1, musicStarted: false, overlay: null } : null;

    this.bonfireMenu = false; this.shrineMenu = false; this.shrineTab = 'stats'; this.shrineSel = 0; this.monumentAnimT = 0;
    this.inv = false; this.invSel = 0; this.invTab = 'items';
    this.mapOpen = false; this.mapSel = zoneId;
    // Titolo dell'area (stile Dark Souls): solo quando si entra in un'area diversa da quella precedente
    this.area = areaOf(zoneId); this.areaT = game.lastArea !== this.area.id ? 0 : -1; game.lastArea = this.area.id;
    this.bannerT = 0; this.toast = ''; this.toastT = 0; this.lorePanel = null;

    // Salvataggi vecchi: se il punto di arrivo cade dentro un muro/ostacolo, riparti dal falò
    if (this.art && this.blockedAt(this.player.x, this.player.y)) {
      this.player.x = this.Z.bonfire.x; this.player.y = this.Z.bonfire.y + 65;
      this.cam.x = U.clamp(this.player.x - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
      this.cam.y = U.clamp(this.player.y - U.H / 2, 0, Math.max(0, this.Z.h - U.H));
    }
    if (this.Z.checkpoint) { // zone illustrate senza falò visibili: l'ingresso della zona è il punto di ripartenza
      game.bonfire = { zone: zoneId, x: this.Z.bonfire.x, y: this.Z.bonfire.y + 65 };
    }
    this.spawnEnemies();
    if (window.AudioFX && !this.wake) AudioFX.setMusic(this.zoneMusic());
    Save.write(game);
    if (this.wake) {
      const overlay = this.wake.overlay = document.createElement('div');
      overlay.id = 'awakening';
      overlay.setAttribute('aria-hidden', 'true');
      document.getElementById('wrap').appendChild(overlay);
    }
  }

  draw(r) {
    super.draw(r);
    if (!this.wake) return;
    const { elapsed, duration, overlay } = this.wake;
    const hold = 1.25, reveal = U.clamp((elapsed - hold) / (duration - hold), 0, 1);
    const eased = reveal * reveal * (3 - 2 * reveal);
    const aperture = eased * 78;
    overlay.style.background = reveal <= 0
      ? '#000'
      : `radial-gradient(ellipse ${aperture}% ${Math.max(3, aperture * 0.72)}% at 50% 50%, transparent 58%, rgba(0,0,0,${0.18 * (1 - eased)}) 82%, rgba(0,0,0,${0.94 * (1 - eased)}) 100%)`;
    overlay.style.backdropFilter = `blur(${(1 - eased) * 5}px)`;
    overlay.style.webkitBackdropFilter = overlay.style.backdropFilter;
    overlay.style.opacity = String(1 - eased);
  }

  finishWake() {
    if (!this.wake) return;
    this.wake.overlay.remove();
    this.wake = null;
  }

  // Grande titolo dell'area in alto: sfuma dentro, resta, sfuma fuori; le lettere si allargano piano piano
  drawAreaTitle(r) {
    const T = this.areaT, IN0 = 0.5, IN1 = 2.2, OUT0 = 5.2, OUT1 = 7.2;
    if (T < 0 || T > OUT1) return;
    const a = T < IN0 ? 0 : T < IN1 ? (T - IN0) / (IN1 - IN0) : T < OUT0 ? 1 : 1 - (T - OUT0) / (OUT1 - OUT0);
    if (a <= 0) return;
    const g = r.g, name = this.area.name.toUpperCase(), cy = 142, k = Math.min(1, T / OUT1);
    const font = s => `400 ${s}px "Trajan Pro","Cinzel","Palatino Linotype","Book Antiqua",Georgia,serif`;
    let size = 46; const spEm = 0.12 + 0.10 * k;
    const width = s => { g.font = font(s); let w = 0; for (const ch of name) w += g.measureText(ch).width + s * spEm; return w - s * spEm; };
    while (size > 22 && width(size) > 840) size -= 2;
    const w = width(size);
    g.save();
    const band = g.createLinearGradient(0, cy - 62, 0, cy + 62);
    band.addColorStop(0, 'rgba(0,0,0,0)'); band.addColorStop(0.5, `rgba(0,0,0,${0.55 * a})`); band.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = band; g.fillRect(0, cy - 62, 960, 124);
    g.font = font(size); g.textBaseline = 'middle'; g.textAlign = 'left';
    g.globalAlpha = a; g.fillStyle = '#efe6d2'; g.shadowColor = 'rgba(255,214,150,0.65)'; g.shadowBlur = 16;
    let x = 480 - w / 2;
    for (const ch of name) { g.fillText(ch, x, cy); x += g.measureText(ch).width + size * spEm; }
    g.shadowBlur = 0;
    const ln = g.createLinearGradient(480 - 230, 0, 480 + 230, 0);
    ln.addColorStop(0, 'rgba(191,174,142,0)'); ln.addColorStop(0.5, 'rgba(230,214,180,0.85)'); ln.addColorStop(1, 'rgba(191,174,142,0)');
    g.fillStyle = ln; g.fillRect(480 - 230, cy + size * 0.62, 460, 1.5);
    g.restore();
  }

  // Musica di sottofondo della zona (fuori dal combattimento col boss)
  zoneMusic() {
    if (this.zoneId === 'santuario') return 'hub';
    if (this.zoneId === 'tut_1' || this.zoneId === 'tut_2' || this.zoneId === 'tut_3' || /^foresta_[123]$/.test(this.zoneId)) return 'tutorial'; // il Bosco Spoglio continua la musica del Sentiero
    return 'explore';
  }

  mapZoneIds() {
    const inGlassPalace = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(this.zoneId) >= 0;
    return inGlassPalace
      ? ['santuario', ...PALAZZO_ZONE_IDS]
      : Object.keys(WORLD_ZONES).filter(id => !PALAZZO_ZONE_IDS || PALAZZO_ZONE_IDS.indexOf(id) < 0);
  }

  mapPosition(id) {
    const inGlassPalace = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(this.zoneId) >= 0;
    const [x, y] = inGlassPalace && PALAZZO_MAP_POSITIONS[id]
      ? PALAZZO_MAP_POSITIONS[id]
      : [WORLD_ZONES[id].mapX, WORLD_ZONES[id].mapY];
    return AsciiFX.mapPoint(x, y);
  }

  collide(x, y, r) { return this.Z.col && (!this.fightStarted || this.Z.col.fight) ? Collide.resolve(this.Z.col, x, y, r) : [x, y]; }

  blockedAt(x, y, pad = 14) {
    if (this.Z.col) { const q = Collide.resolve(this.Z.col, x, y, 11); return Math.hypot(q[0] - x, q[1] - y) > 2; }
    for (const w of this.walls) if (x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad) return true;
    for (const o of this.obstacles) if (Math.hypot(x - o.x, y - o.y) < o.r + pad) return true;
    return false;
  }

  spawnEnemies() {
    this.enemies = (this.Z.enemies || []).map(e => new Minion(e.x, e.y, e, this.player ? this.player.level : 1));
  }

  get bossDefId() {
    if (!this.Z.bossKey) return null;
    return this.Z.bossKey === 'final' ? 'final' : this.Z.bossKey;
  }

  get bossAliveHere() {
    return this.Z.bossKey && !this.game.defeated.has(this.bossDefId);
  }

  get trialAvailable() {
    return this.zoneId === 'tut_3' && !!this.trialSoul &&
      this.game.defeated.has('tut_boss') && !!this.game.tutBossTrialUnlocked &&
      !this.boss && !this.trialActive;
  }

  syncTrialUnlock() {
    const g = this.game;
    const unlocked = g.defeated.has('tut_boss') && g.crystalAwake && !g.tutBossTrialUnlocked;
    if (unlocked) {
      g.tutBossTrialUnlocked = true;
    }
    if (this.Z.trialSoul && g.defeated.has('tut_boss') && g.tutBossTrialUnlocked) {
      if (!this.trialSoul) this.trialSoul = { id: 'tut_boss_trial_soul', x: this.Z.trialSoul.x, y: this.Z.trialSoul.y };
    } else {
      this.trialSoul = null;
    }
    return unlocked;
  }

  get bonfireLit() {
    if (!this.bonfire) return false;
    if (this.bonfire.requiresBoss && !this.game.defeated.has(this.bonfire.requiresBoss)) return false;
    return this.game.litBonfires.has(this.zoneId) || !this.bonfire.requiresBoss;
  }

  exitUnlocked(ex) {
    const g = this.game;
    if (this.trialActive) return false;
    const bossCount = ['rabbia', 'paura', 'invidia', 'avidita'].filter(k => g.defeated.has(k)).length;
    if (ex.reqBosses && bossCount < ex.reqBosses) return false;
    if (ex.reqBossKey && !g.defeated.has(ex.reqBossKey)) return false;
    if (ex.shortcutId && !g.shortcuts.has(ex.shortcutId) && ex.side === 'locked') return false;
    return true;
  }

  notify(msg, dur = 3.2) { this.toast = msg; this.toastT = dur; }

  startBossFight(challengeLevel = 0) {
    const challenge = challengeLevel > 0;
    if (this.fightStarted || (challenge ? !this.trialAvailable : !this.bossAliveHere)) return;
    this.trialOffer = false;
    this.fightStarted = true;
    const actualKey = this.Z.bossKey === 'final' ? 'final_' + this.game.soul.ending : this.Z.bossKey;
    this.boss = new BOSS_CLASSES[actualKey]();
    this.trialActive = challenge;
    this.trialTier = challenge ? Math.max(1, Math.floor(challengeLevel)) : 0;
    this.fightEnd = 0; this.fightReward = 0; this.trialResultTier = 0; this.deathFxDone = false;
    if (challenge) {
      const tier = this.trialTier;
      const hpScale = Math.min(3, 1.18 + (tier - 1) * 0.18);
      this.boss.maxHp = Math.round(this.boss.maxHp * hpScale);
      this.boss.hp = this.boss.maxHp;
      this.boss.power *= Math.min(2, 1 + tier * 0.1);
      this.boss.challengeLevel = tier;
      const start = this.Z.trialStart;
      this.player.x = start.x; this.player.y = start.y;
    }
    this.boss.x = this.Z.bossSpawn.x; this.boss.y = this.Z.bossSpawn.y;
    this.boss.scene = this;
    this.arenaBounds = this.Z.arenaBounds;
    this.bounds = { ...this.arenaBounds };
    this.player.x = U.clamp(this.player.x, this.bounds.x0 + 24, this.bounds.x1 - 24);
    this.player.y = U.clamp(this.player.y, this.bounds.y0 + 24, this.bounds.y1 - 24);
    this.enemies = []; // libera l'arena
    if (this.Z.bossEntrance || challenge) {
      const startY = this.boss.tutorial || challenge ? this.Z.bossSpawn.y : Math.max(this.arenaBounds.y0 + 26, this.Z.bossSpawn.y - 85);
      this.boss.y = startY;
      if (this.boss.tutorial) {
        this.boss.introPose = 0;
        this.boss.introSwordLift = 0;
        this.boss.introHeadLift = 0;
      }
      const focusX = (this.player.x + this.Z.bossSpawn.x) / 2, focusY = (this.player.y + this.Z.bossSpawn.y) / 2;
      this.bossIntro = {
        elapsed: 0, duration: this.boss.tutorial ? (challenge ? 2.8 : 7.4) : 3.3, fromY: startY, toY: this.Z.bossSpawn.y,
        fromCam: { x: this.cam.x, y: this.cam.y },
        toCam: {
          x: U.clamp(focusX - U.W / 2, 0, Math.max(0, this.Z.w - U.W)),
          y: U.clamp(focusY - U.H / 2, 0, Math.max(0, this.Z.h - U.H))
        },
        sounds: { rumble: false, wake: false },
        boss: this.boss,
        trial: challenge
      };
      this.bossIntroT = this.bossIntro.duration;
    } else {
      this.bossIntroT = 1.8;
    }
    if (window.AudioFX) AudioFX.setMusic(this.Z.bossKey === 'tut_boss' ? 'tutboss' : 'boss', { keepBg: true });
  }

  update(dt) {
    const i = this.game.input, p = this.player, g = this.game;
    if (this.wake) {
      this.wake.elapsed = Math.min(this.wake.elapsed + dt, this.wake.duration);
      if (!this.wake.musicStarted && this.wake.elapsed >= 1.55) {
        this.wake.musicStarted = true;
        if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
      }
      if (this.wake.elapsed >= this.wake.duration) this.finishWake();
      return;
    }
    if (this.bossIntro) {
      const intro = this.bossIntro;
      intro.elapsed = Math.min(intro.duration, intro.elapsed + dt);
      if (intro.boss && intro.boss.tutorial) {
        const t = intro.elapsed;
        if (intro.trial) {
          intro.boss.introHeadLift = U.clamp(t / 0.4, 0, 1);
          intro.boss.introPose = U.clamp((t - 0.3) / 0.75, 0, 1);
          intro.boss.introSwordLift = U.clamp((t - 0.75) / 0.8, 0, 1);
        } else {
          intro.boss.introHeadLift = U.clamp((t - 1.7) / 0.95, 0, 1);
          intro.boss.introPose = U.clamp((t - 2.6) / 2.05, 0, 1);
          intro.boss.introSwordLift = U.clamp((t - 3.25) / 1.55, 0, 1);
        }
        if (t >= (intro.trial ? 0.25 : 0.72) && !intro.sounds.rumble) {
          intro.sounds.rumble = true;
          if (window.AudioFX) AudioFX.tone(52, 1.8, 'sawtooth', 0.08, 24);
        }
        if (t >= (intro.trial ? 1.05 : 2.55) && !intro.sounds.wake) {
          intro.sounds.wake = true;
          if (window.AudioFX) {
            AudioFX.tone(78, 0.9, 'triangle', 0.09, 190);
            AudioFX.tone(41, 1.2, 'sawtooth', 0.07, 32);
          }
          if (this.fx) {
            this.fx.ring(this.boss.x, this.boss.y, this.boss.r * 2.4, ['#', '*', '+', '!'], '#87313a', 0.55, 25);
            this.fx.burst(this.boss.x, this.boss.y, 18, ['*', '+', '.'], '#555960', 90, 12, 0.7);
          }
        }
      } else {
        const progress = U.clamp(intro.elapsed / 2.1, 0, 1), eased = 1 - Math.pow(1 - progress, 3);
        this.boss.y = intro.fromY + (intro.toY - intro.fromY) * eased;
      }
      const cameraProgress = U.clamp(intro.elapsed / 1.2, 0, 1), cameraEase = 1 - Math.pow(1 - cameraProgress, 3);
      this.cam.x = intro.fromCam.x + (intro.toCam.x - intro.fromCam.x) * cameraEase;
      this.cam.y = intro.fromCam.y + (intro.toCam.y - intro.fromCam.y) * cameraEase;
      this.boss.attackAngle = U.ang(this.boss, p);
      this.bossIntroT = Math.max(0, intro.duration - intro.elapsed);
      if (intro.elapsed >= intro.duration) { this.bossIntro = null; this.bossIntroT = 0; }
      return;
    }
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (this.areaT >= 0) this.areaT += dt;
    this.toastT = Math.max(0, this.toastT - dt);
    this.monumentAnimT = Math.max(0, this.monumentAnimT - dt);
    for (const c of this.canopies) c.update(dt);
    if (this.meadow) this.meadow.update(dt);

    if (i.hit('F2')) this.dbg = !this.dbg;
    if (this.awaken) { this.tickAwaken(dt, i); return; }
    if (this.demoEnd === 1 && !this.shrineMenu && (i.hit('Enter') || (i.touchMode && i.mouse.clicked))) this.demoEnd = 2; // chiude il riquadro di fine demo
    if (this.trialOffer) {
      if (i.hit('Escape')) { this.trialOffer = false; return; }
      if (i.hit('ArrowLeft') || i.hit('ArrowRight') || i.hit('KeyA') || i.hit('KeyD')) this.trialSel = 1 - this.trialSel;
      if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 318 && m.y <= 372 && m.x >= 245 && m.x <= 715) {
          if (m.x < 480) this.startBossFight(this.game.tutBossTrialWins + 1);
          else this.trialOffer = false;
        } else this.trialOffer = false;
        return;
      }
      if (i.hit('Enter') || i.hit('Space') || i.hit('KeyE')) {
        if (this.trialSel === 0) this.startBossFight(this.game.tutBossTrialWins + 1);
        else this.trialOffer = false;
      }
      return;
    }

    // Mappa medievale [N] / [Tab]
    if (i.hit('KeyN') || i.hit('Tab')) {
      this.mapOpen = !this.mapOpen; this.inv = false; this.bonfireMenu = false; this.shrineMenu = false; this.lorePanel = null;
      this.mapSel = this.zoneId;
      return;
    }
    if (this.mapOpen) {
      if (i.hit('Escape') || (i.mouse.clicked && i.mouse.y > 495)) { this.mapOpen = false; return; }
      const ids = this.mapZoneIds();
      if (i.hit('ArrowRight') || i.hit('ArrowDown')) this.mapSel = ids[(ids.indexOf(this.mapSel) + 1) % ids.length];
      if (i.hit('ArrowLeft') || i.hit('ArrowUp')) this.mapSel = ids[(ids.indexOf(this.mapSel) - 1 + ids.length) % ids.length];
      if (i.mouse.clicked) {
        let hitNode = false;
        for (const id of ids) {
          const [mapX, mapY] = this.mapPosition(id);
          if (Math.hypot(i.mouse.x - mapX, i.mouse.y - mapY) < 24) { this.mapSel = id; hitNode = true; break; }
        }
        if (!hitNode) this.mapOpen = false;
      }
      return;
    }

    // Pannello Lore
    if (this.lorePanel) {
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape') || i.hit('Space') || i.hit('Enter') || i.mouse.clicked) this.lorePanel = null;
      return;
    }

    // Menu del Monumento del Vincolo (unico punto di potenziamento)
    if (this.shrineMenu) {
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.shrineMenu = false; return; }
      if (i.hit('ArrowLeft') || i.hit('ArrowRight')) { this.shrineTab = this.shrineTab === 'stats' ? 'weapons' : 'stats'; this.shrineSel = 0; }
      const weapons = p.items.filter(it => it.weapon && WEAPONS[it.weapon]);
      const choices = this.shrineTab === 'stats' ? UPGRADES : weapons;
      if (!choices.length) this.shrineSel = 0;
      else {
        this.shrineSel = Math.max(0, Math.min(choices.length - 1, Number(this.shrineSel) || 0));
        if (i.hit('ArrowUp') || i.hit('KeyW')) this.shrineSel = (this.shrineSel - 1 + choices.length) % choices.length;
        if (i.hit('ArrowDown') || i.hit('KeyS')) this.shrineSel = (this.shrineSel + 1) % choices.length;
        if (this.shrineTab === 'stats' && (i.hit('Enter') || i.hit('Space') || i.hit('KeyE'))) this.buy(choices[this.shrineSel]);
        if (this.shrineTab === 'weapons') {
          if (i.hit('Enter') || i.hit('KeyE')) this.buyWeapon(choices[this.shrineSel].weapon);
          if (i.hit('Space')) this.buyWeapon(choices[this.shrineSel].weapon, true);
        }
      }
      if (this.shrineTab === 'stats') UPGRADES.forEach((u, k) => { if (i.hit('Digit' + (k + 1))) { this.shrineSel = k; this.buy(u); } });
      else weapons.forEach((it, k) => { if (i.hit('Digit' + (k + 1))) { this.shrineSel = k; this.buyWeapon(it.weapon); } });
      if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 108 && m.y <= 140 && m.x >= 115 && m.x <= 480) { this.shrineTab = 'stats'; this.shrineSel = 0; }
        else if (m.y >= 108 && m.y <= 140 && m.x > 480 && m.x <= 850) { this.shrineTab = 'weapons'; this.shrineSel = 0; }
        else if (this.shrineTab === 'stats' && m.y >= 148 && m.y <= 402 && m.x >= 105 && m.x <= 855) {
          const row = Math.floor((m.y - 148) / 51), k = row + (m.x >= 490 ? 5 : 0);
          if (UPGRADES[k]) { this.shrineSel = k; this.buy(UPGRADES[k]); }
        } else if (this.shrineTab === 'weapons' && m.y >= 152 && m.y <= 360 && m.x >= 105 && m.x <= 855) {
          const k = Math.floor((m.y - 152) / 104);
          if (weapons[k]) {
            this.shrineSel = k;
            if (m.x < 480) this.buyWeapon(weapons[k].weapon);
            else this.buyWeapon(weapons[k].weapon, true);
          }
        } else this.shrineMenu = false;
      }
      return;
    }

    // Menu Falò (Solo Riposo, Cura e Viaggio rapido tra Falò)
    if (this.bonfireMenu) {
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.bonfireMenu = false; return; }
      const lits = Array.from(g.litBonfires);
      if (typeof this.bonfireSel !== 'number') this.bonfireSel = 0;
      if (i.hit('ArrowUp') || i.hit('KeyW')) this.bonfireSel = (this.bonfireSel - 1 + lits.length) % Math.max(1, lits.length);
      if (i.hit('ArrowDown') || i.hit('KeyS')) this.bonfireSel = (this.bonfireSel + 1) % Math.max(1, lits.length);
      if (i.hit('Enter') && lits[this.bonfireSel]) this.travelTo(lits[this.bonfireSel]);
      lits.forEach((zid, k) => { if (i.hit('Digit' + (k + 1))) this.travelTo(zid); });
      if (i.mouse.clicked) {
        const m = i.mouse, k = Math.floor((m.y - 140) / 31);
        if (m.x > 220 && m.x < 740 && m.y > 140 && m.y < 395 && lits[k]) this.travelTo(lits[k]);
        else this.bonfireMenu = false;
      }
      return;
    }

    // Inventario & Diario [I]
    if (i.hit('KeyI') || (this.inv && i.hit('Escape'))) { this.inv = !this.inv; return; }
    if (this.inv) {
      if (i.hit('ArrowLeft') || i.hit('ArrowRight') || i.hit('KeyT')) this.invTab = this.invTab === 'items' ? 'lore' : 'items';
      if (this.invTab === 'items') {
        const n = p.items.length;
        if (n > 0) {
          if (i.hit('ArrowUp') || i.hit('KeyW')) this.invSel = (this.invSel - 1 + n) % n;
          if (i.hit('ArrowDown') || i.hit('KeyS')) this.invSel = (this.invSel + 1) % n;
          if (i.hit('KeyE') || i.hit('Enter') || i.hit('Space')) this.toggleEquip(p.items[this.invSel]);
          if (i.mouse.clicked) {
            const m = i.mouse;
            if (m.y >= 82 && m.y <= 112) {
              if (m.x < 340) this.invTab = 'items';
              else if (m.x < 560) this.invTab = 'lore';
              else this.inv = false;
            } else if (m.x >= 120 && m.x <= 420 && m.y >= 126 && m.y <= 426) {
              const idx = Math.floor((m.y - 126) / 36);
              if (p.items[idx]) { this.invSel = idx; }
            } else if (m.x >= 450 && m.x <= 830 && m.y >= 365 && m.y <= 410) {
              this.toggleEquip(p.items[this.invSel]);
            } else if (m.x < 100 || m.x > 860 || m.y < 70 || m.y > 470) {
              this.inv = false;
            }
          }
        }
      } else if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 82 && m.y <= 112 && m.x < 340) this.invTab = 'items';
        else if (m.x < 100 || m.x > 860 || m.y < 70 || m.y > 470) this.inv = false;
      }
      return;
    }

    // Aggiornamento base mondo
    const previousPlayer = { x: p.x, y: p.y };
    this.updateBase(dt);
    // Camera fluida centrata sul giocatore
    const target = p.lockedTarget || (this.boss && this.boss.dead && this.fightEnd < this.boss.deathDuration ? this.boss : null);
    const focusX = target ? (p.x + target.x) / 2 : p.x;
    const focusY = target ? (p.y + target.y) / 2 : p.y;
    const tx = U.clamp(focusX - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
    const ty = U.clamp(focusY - U.H / 2, 0, Math.max(0, this.Z.h - U.H));
    const cameraFollow = target ? 6 : 8;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * cameraFollow);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * cameraFollow);

    // Zona sicura (Santuario e Atrio iniziale) rigenera lentamente
    if (this.zoneId === 'santuario' || this.zoneId === 'tut_1') p.hp = Math.min(p.maxHp, p.hp + 20 * dt);
    p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);

    const entrance = this.Z.bossEntrance;
    if (this.bossAliveHere && entrance && previousPlayer.y > entrance.y && p.y <= entrance.y) {
      const crossX = previousPlayer.x + (p.x - previousPlayer.x) * (previousPlayer.y - entrance.y) / (previousPlayer.y - p.y);
      if (crossX >= entrance.x0 && crossX <= entrance.x1) {
        this.startBossFight();
        return;
      }
    }

    // Nemici comuni
    for (const e of this.enemies) e.update(dt, this);
    for (const q of this.projectiles) {
      if (q.dead) continue;
      if (this.boss && this.boss.dead && q.owner === 'boss') { q.dead = true; continue; }
      if (q.owner === 'player') {
        if (this.boss && !this.boss.dead && U.dist(q, this.boss) < this.boss.r + q.r) {
          const dealt = this.boss.takeDamage(q.dmg, this, q.damageType); q.dead = true;
          this.fx.burst(q.x, q.y, 7, ['*', '+', 'x', '.'], g.soul.glow, 110, 14, 0.35);
          this.fx.popup(this.boss.x, this.boss.y - this.boss.r, `-${Math.round(dealt || q.dmg)}`, '#fff', 14);
        } else {
          for (const e of this.enemies) {
            if (!e.dead && U.dist(q, e) < e.r + q.r) {
              const dealt = e.takeDamage(q.dmg, this, q.damageType); q.dead = true;
              this.fx.burst(q.x, q.y, 6, ['*', '+', '.'], g.soul.glow, 100, 14, 0.3);
              this.fx.popup(e.x, e.y - e.r, `-${Math.round(dealt || q.dmg)}`, '#fff', 13);
              break;
            }
          }
        }
      } else if (U.dist(q, p) < p.r + q.r && p.iframes <= 0 && p.dash <= 0) {
        p.takeDamage(q.dmg, this); q.dead = true;
      }
    }

    // Boss attivo
    if (this.boss) {
      const b = this.boss;
      if (this.bossIntroT > 0) this.bossIntroT -= dt;
      else if (!b.dead) {
        b.update(dt, this);
        if (!b.dead && b.contactDmg > 0 && U.dist(b, p) < b.r + p.r - 6) p.takeDamage(b.contactDmg, this);
      } else {
        b.updateDeath(dt, this);
        if (!this.deathFxDone) {
          this.deathFxDone = true;
          g.defeated.add(this.bossDefId);
          for (const e of this.enemies) e.dead = true; // i rinforzi evocati svaniscono col Custode
          if (!this.trialActive) g.stage = ['rabbia', 'paura', 'invidia', 'avidita'].filter(k => g.defeated.has(k)).length;
          this.syncTrialUnlock();
          if (b.tutorial) {
            if (this.trialActive) {
              this.trialResultTier = this.trialTier;
              g.tutBossTrialWins = Math.max(Number(g.tutBossTrialWins) || 0, this.trialResultTier);
              if (this.trialResultTier <= 5 && this.trialResultTier > (Number(g.tutBossTrialRewardTier) || 0)) {
                this.fightReward = p.addEssence(80 + this.trialResultTier * 20);
                g.tutBossTrialRewardTier = this.trialResultTier;
              }
            } else {
              this.fightReward = p.addEssence(80);
              p.heal();
            }
            Save.write(g);
          }
        }
        this.fightEnd += dt; this.projectiles.forEach(q => q.dead = true);
        if (this.fightEnd >= b.deathDuration) {
          if (this.trialActive) {
            const clearedTier = this.trialResultTier || this.trialTier;
            const reward = this.fightReward;
            this.boss = null; this.fightStarted = false; this.trialActive = false; this.trialTier = 0;
            this.arenaBounds = null;
            this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
            if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
            Save.write(g);
            this.notify(reward
              ? `Prova ${clearedTier} superata! +${reward} essenze — ricompensa unica, prossima prova ${clearedTier + 1}.`
              : `Prova ${clearedTier} superata! La prossima risonanza sarà di livello ${clearedTier + 1}.`, 5);
            return;
          }
          if (b.tutorial) {
            const reward = this.fightReward;
            this.boss = null;
            this.fightStarted = false;
            this.arenaBounds = null;
            this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
            if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
            Save.write(g);
            this.notify(g.tutBossTrialUnlocked
              ? `Prova superata! +${reward} Anime — L’eco del Custode ti attende nell’arena.`
              : `Prova superata! +${reward} Anime — Al Santuario risveglia il Monumento del Vincolo per richiamare l’eco nell’arena.`, 5);
            return;
          }
          if (this.Z.bossKey === 'final') {
            const fk = 'final_' + g.soul.ending;
            Save.write(g);
            g.setScene(new CutsceneScene(g, LORE[fk].ending, () => g.setScene(new EndScene(g)), fk));
          } else {
            g.setScene(new ChoiceScene(g, this.Z.bossKey, this.zoneId));
          }
          return;
        }
      }
    } else if (this.bossAliveHere && this.Z.bossTrigger && U.dist(p, this.Z.bossTrigger) < 75) {
      // Entra nell'area del boss
      this.startBossFight();
    }

    // Recupero essenze cadute (macchia di morte)
    if (g.bloodstain && g.bloodstain.zone === this.zoneId && U.dist(p, g.bloodstain) < 42) {
      const amt = g.bloodstain.amount;
      p.addEssence(amt, false);
      g.bloodstain = null;
      Save.write(g);
      if (window.AudioFX) AudioFX.play('pickup');
      this.fx.burst(p.x, p.y, 24, ['*', '✦', '+', '$'], '#ffd54f', 160, 17, 0.7);
      this.fx.popup(p.x, p.y - 24, `+${amt} Essenze recuperate!`, '#ffd54f', 15);
      this.notify(`Hai recuperato ${amt} Essenze dal punto di morte!`);
    }

    // Interazioni [E] (quando non si è dentro un boss fight)
    if (!this.boss && i.hit('KeyE')) this.interact();

    if (p.hp <= 0) {
      if (p.essence > 0) {
        g.bloodstain = { zone: this.zoneId, x: Math.round(p.x), y: Math.round(p.y), amount: p.essence };
        p.essence = 0;
      } else {
        g.bloodstain = null;
      }
      Save.write(g);
      g.setScene(new GameOverScene(g, this.zoneId));
    }
  }

  particlesOn() { return !this.art || this.game.crystalAwake || !!(this.awaken && this.awaken.ign); } // il flag conserva il nome dei salvataggi esistenti

  monumentLit() { // Il vecchio flag di salvataggio resta compatibile, la luce del sigillo cresce gradualmente.
    const aw = this.awaken;
    if (this.game.crystalAwake) return 1;
    if (!aw) return 0;
    const progress = U.clamp((aw.t - 1.0) / 3.2, 0, 1);
    return progress * progress * (3 - 2 * progress);
  }

  monumentLayout() {
    const img = this.shrine && Assets.img('monumento_vincolo');
    if (!img) return null;
    const h = 270, w = img.width * h / img.height, baseY = this.shrine.y + 26;
    const x = this.shrine.x - w / 2, y = baseY - h;
    return { img, x, y, w, h, baseY, discX: x + w * 0.518, discY: y + h * 0.0713, discR: h * 0.0685 };
  }

  drawMonument(r, t) {
    const m = this.monumentLayout();
    if (!m) return;
    const lit = this.monumentLit(), g = r.g, gold = '#ffd36e';
    r.ellipse(this.shrine.x, m.baseY - 10, m.w * 0.46, 22, '#050408', 0.38);
    if (lit > 0) AsciiFX.ritualCircle(r, this.shrine.x, m.baseY - 16, 82, -t * 0.22, '#b99548', ['·', '+', '*']);
    g.save();
    g.drawImage(m.img, m.x, m.y, m.w, m.h);
    g.restore();

    if (lit <= 0) return;
    const activation = this.monumentAnimT > 0 ? 1 + 0.14 * Math.sin((2 - this.monumentAnimT) * 9) : 1;
    const pulse = (0.88 + Math.sin(t * 2.1) * 0.12) * activation;
    const halo = g.createRadialGradient(m.discX, m.discY, 1, m.discX, m.discY, m.discR * 2.8);
    halo.addColorStop(0, `rgba(255,211,110,${0.27 * lit * pulse})`);
    halo.addColorStop(0.55, `rgba(255,184,64,${0.13 * lit * pulse})`);
    halo.addColorStop(1, 'rgba(255,184,64,0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = halo;
    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 2.8, 0, Math.PI * 2);
    g.fill();

    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 0.93, 0, Math.PI * 2);
    g.clip();
    g.globalAlpha = lit * pulse;
    g.strokeStyle = gold;
    g.fillStyle = '#fff0bd';
    g.lineWidth = 1.25;
    g.shadowColor = gold;
    g.shadowBlur = 8 * lit;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      g.beginPath();
      g.moveTo(m.discX + Math.cos(a) * m.discR * 0.28, m.discY + Math.sin(a) * m.discR * 0.28);
      g.lineTo(m.discX + Math.cos(a) * m.discR * 0.88, m.discY + Math.sin(a) * m.discR * 0.88);
      g.stroke();
    }
    for (const radius of [0.42, 0.72, 0.9]) {
      g.beginPath();
      g.arc(m.discX, m.discY, m.discR * radius, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 0.13, 0, Math.PI * 2);
    g.fill();
    g.restore();

    for (const hx of [m.x + m.w * 0.51, m.x + m.w * 0.55]) {
      r.light(hx, m.y + m.h * 0.14, 17, gold, 0.12 * lit);
    }
    for (let k = 0; k < 6; k++) {
      const phase = (t * 0.34 + k / 6) % 1, angle = t * 0.58 + k * Math.PI / 3;
      const orbit = m.discR * (1.18 + 0.18 * Math.sin(t + k));
      const alpha = lit * (0.22 + 0.55 * Math.sin(phase * Math.PI));
      r.circle(m.discX + Math.cos(angle) * orbit, m.discY + Math.sin(angle) * orbit * 0.68 - phase * 25,
        1 + (1 - phase) * 0.55, gold, alpha, 5);
    }
    for (let k = 0; k < 3; k++) {
      const phase = (t * 0.16 + k / 3) % 1;
      const x = this.shrine.x + Math.sin(t * 0.38 + k * 2.1) * m.w * 0.29;
      r.circle(x, m.baseY - 12 - phase * 35, 0.9 + phase * 0.45, '#d7bd80', lit * (0.13 + 0.26 * Math.sin(phase * Math.PI)), 3);
    }
  }

  startAwakening() {
    this.awaken = { t: 0, flash: 0, acc: 0, acc2: 0, ign: false, ring2: false };
    this.notify('Il Monumento del Vincolo tace... qualcosa si agita al suo interno.', 2.4);
    if (window.AudioFX) AudioFX.tone(70, 2.4, 'sine', 0.09, 160);
  }

  tickAwaken(dt, i) {
    const a = this.awaken, g = this.game, sh = this.shrine, col = '#ffd36e', R = Math.random, A = (a.t += dt);
    this.t += dt; this.fx.update(dt); this.shake = Math.max(0, this.shake - 30 * dt); a.flash = Math.max(0, a.flash - dt * 1.3);
    // 1) L'energia dormiente converge verso il sigillo.
    if (A < 2.6) {
      a.acc += dt * (A < 1.4 ? 14 : 40);
      while (a.acc >= 1) {
        a.acc--;
        const ang = R() * 6.283, rad = 150 + R() * 150, sp = 120 + R() * 90;
        this.fx.spawn(sh.x + Math.cos(ang) * rad, sh.y - 8 + Math.sin(ang) * rad * 0.7, -Math.cos(ang) * sp, -Math.sin(ang) * sp * 0.7,
          ['.', ':', '+', '·', '*'][Math.floor(R() * 5)], col, 19, rad / sp * 0.95, 0);
      }
      if (A > 1.4) { this.shake = Math.max(this.shake, 2 + (A - 1.4) * 4); if (!a.s2) { a.s2 = 1; if (window.AudioFX) AudioFX.tone(180, 1.3, 'triangle', 0.07, 520); } }
    }
    // 2) ignizione: lampo, onde d'urto di caratteri ASCII, esplosione di glifi
    if (!a.ign && A >= 2.6) {
      a.ign = true; a.flash = 1; this.shake = 26;
      this.fx.ring(sh.x, sh.y, 760, ['*', '+', '#', '@'], col, 1.6, 64);
      this.fx.ring(sh.x, sh.y, 520, ['·', '.', ':'], '#ffffff', 1.2, 48);
      this.fx.ring(sh.x, sh.y, 980, ['/', '\\', '|', '-'], col, 2.0, 80);
      this.fx.burst(sh.x, sh.y - 12, 150, ['✦', '*', '+', '◇', '#', '@'], col, 340, 17, 1.5, 30);
      if (this.amb) this.amb.surge = 3;
      if (window.AudioFX) [261.63, 392, 523.25, 783.99].forEach((f, k) => setTimeout(() => AudioFX.tone(f, 1.8, k % 2 ? 'triangle' : 'sine', 0.08), k * 40));
    }
    if (a.ign && !a.ring2 && A >= 2.95) { a.ring2 = true; this.shake = Math.max(this.shake, 12); this.fx.ring(sh.x, sh.y, 700, ['◇', '✦', '*'], '#ffffff', 1.5, 56); }
    if (A >= 2.6 && A < 4.4) { // scia di glifi sul fronte dell'onda
      const Rw = (A - 2.6) * 520; a.acc2 += dt * 90;
      while (a.acc2 >= 1) { a.acc2--; const ang = R() * 6.283;
        this.fx.spawn(sh.x + Math.cos(ang) * Rw, sh.y + Math.sin(ang) * Rw * 0.8, Math.cos(ang) * 40, Math.sin(ang) * 30 - 20, ['#', '*', '+', '=', '~', '/'][Math.floor(R() * 6)], col, 15, 0.7, 0); }
    }
    if (A > 3.6 && (i.hit('Escape') || i.hit('Space'))) a.t = 6;
    if (a.t >= 6) this.finishAwakening();
  }

  finishAwakening() {
    const g = this.game;
    g.crystalAwake = true; this.awaken = null;
    const trialUnlocked = this.syncTrialUnlock();
    Save.write(g);
    this.monumentAnimT = 2.0; this.shrineMenu = true;
    if (window.GAME_DEMO) this.demoEnd = 1;
    if (window.AudioFX) AudioFX.play('crystal');
    this.notify(trialUnlocked
      ? 'Il Monumento ricorda il Custode. La sua anima ti attende nell’arena.'
      : 'Il Monumento del Vincolo è di nuovo desto.');
  }

  drawAwakenOverlay(r) {
    const a = this.awaken, A = a.t, col = '#ffd36e';
    const dark = A < 2.6 ? Math.min(0.38, A * 0.22) : Math.max(0, 0.38 - (A - 2.6) * 0.45);
    if (dark > 0) r.rect(0, 0, U.W, U.H, '#02000a', dark);
    const bar = 38 * Math.min(1, A / 0.6) * (A > 5.4 ? Math.max(0, (6 - A) / 0.6) : 1);
    r.rect(0, 0, U.W, bar, '#000'); r.rect(0, U.H - bar, U.W, bar, '#000');
    if (a.flash > 0) r.rect(0, 0, U.W, U.H, '#ffffff', Math.min(0.92, a.flash));
    if (A > 3.2 && A < 6) { // titolo ASCII con effetto macchina da scrivere
      const fade = Math.min(1, (A - 3.2) * 2) * Math.min(1, (6 - A) * 2.2);
      const title = '·:*:·  IL MONUMENTO SI RISVEGLIA  ·:*:·', n = Math.min(title.length, Math.floor((A - 3.2) * 30));
      const line = '=-'.repeat(20);
      const Y = U.H - 118;
      r.text(line, U.W / 2, Y - 52, { size: 14, align: 'center', color: col, alpha: fade * 0.7, glow: col });
      r.text(title.slice(0, n), U.W / 2 - title.length * 7.2, Y - 26, { size: 24, align: 'left', color: '#ffffff', alpha: fade, glow: col, blur: 16, bold: true });
      r.text('~ il Santuario torna a respirare ~', U.W / 2, Y, { size: 14, align: 'center', color: col, alpha: fade * (A > 4 ? 1 : 0) });
      r.text(line, U.W / 2, Y + 18, { size: 14, align: 'center', color: col, alpha: fade * 0.7, glow: col });
    }
  }

  interact() {
    const p = this.player, g = this.game;
    if (this.trialAvailable && U.dist(p, this.trialSoul) < 105) {
      this.trialOffer = true; this.trialSel = 0;
      return;
    }
    if (this.bonfire && U.dist(p, this.bonfire) < 85) {
      if (this.bonfire.requiresBoss && !g.defeated.has(this.bonfire.requiresBoss)) {
        this.notify('Il falò è spento finché il Signore di questa terra vive.');
        return;
      }
      g.litBonfires.add(this.zoneId);
      g.bonfire = { zone: this.zoneId, x: this.bonfire.x, y: this.bonfire.y + 65 };
      p.heal(); this.spawnEnemies();
      Save.write(g);
      this.fx.burst(this.bonfire.x, this.bonfire.y - 10, 18, ['*', '^', '+', '°'], '#ffb74d', 130, 16, 0.6);
      this.notify(`${this.bonfire.name}: energie e fiaschette ricaricate! (Usa il Monumento del Vincolo per potenziarti)`);
      this.bonfireMenu = true;
      return;
    }
    if (this.shrine && U.dist(p, this.shrine) < 110) {
      if (!g.crystalAwake) { this.startAwakening(); return; }
      const trialUnlocked = this.syncTrialUnlock();
      if (trialUnlocked) {
        this.notify('Il Monumento ricorda il Custode. La sua anima ti attende nell’arena.');
        Save.write(g);
      }
      this.monumentAnimT = 2.0;
      if (window.AudioFX) AudioFX.play('crystal');
      this.fx.burst(this.shrine.x, this.shrine.y - 2, 22, ['✦', '*', '+', '◇'], '#ffd36e', 150, 17, 0.75);
      this.shrineMenu = true; return;
    }
    for (const c of this.chests) {
      if (!g.relics.has(c.id) && U.dist(p, c) < 70) {
        g.relics.add(c.id); const reward = p.addEssence(c.essence);
        this.fx.burst(c.x, c.y, 16, ['*', '+', '$', '°'], '#ffd54f', 120, 16, 0.6);
        this.notify(`Apri "${c.label}": +${reward} Essenze!`);
        if (c.item && ITEMS[c.item]) {
          const it = ITEMS[c.item]; if (!p.items.some(x => x.key === it.key)) p.items.push({ ...it });
          this.lorePanel = { title: it.name, sub: it.sub, text: it.lore, icon: it.icon };
        }
        Save.write(g);
        return;
      }
    }
    for (const pr of this.props) {
      if (pr.lootKey && !g.relics.has(pr.id) && U.dist(p, pr) < 75) {
        const it = ITEMS[pr.lootKey];
        if (!it) { this.notify(`Contenuto non disponibile: ${pr.lootKey}`); return; }
        g.relics.add(pr.id);
        if (!p.items.some(x => x.key === it.key)) p.items.push({ ...it });
        if (pr.lootKey === 'estus_flask') {
          p.estusOwned = true; p.flasks = p.maxFlasks; p.syncEstusControl();
        }
        if (window.AudioFX) AudioFX.play('pickup');
        this.fx.burst(pr.x, pr.y, 14, ['*', '+', '°'], '#ffd54f', 120, 15, 0.55);
        this.lorePanel = { title: it.name, sub: it.sub, text: it.lore, icon: it.icon };
        Save.write(g);
        this.notify(`Raccolto: ${it.name}`);
        return;
      }
      if (pr.loreKey && U.dist(p, pr) < 75) {
        const entry = LORE.codex[pr.loreKey];
        if (entry) {
          if (!g.loreFound.has(pr.loreKey)) { g.loreFound.add(pr.loreKey); p.addEssence(20); Save.write(g); }
          this.lorePanel = entry;
          return;
        }
      }
    }
    if (this.bossAliveHere && this.Z.bossTrigger && U.dist(p, this.Z.bossTrigger) < 150) {
      this.startBossFight(); return;
    }
    if (this.portal && U.dist(p, this.portal) < this.portal.r) {
      if (!this.exitUnlocked(this.portal)) {
        this.notify('Il portale è sigillato.');
        return;
      }
      g.setScene(new WorldScene(g, this.portal.to, this.portal.sx, this.portal.sy));
      return;
    }
    for (const ex of this.exits) {
      if (U.dist(p, ex) < ex.r + 18) {
        if (ex.shortcutId && !g.shortcuts.has(ex.shortcutId)) {
          if (ex.side === 'locked') { this.notify('Non si apre da questo lato.'); return; }
          g.shortcuts.add(ex.shortcutId); Save.write(g);
          this.fx.burst(ex.x, ex.y, 20, ['*', '+', '#'], '#ffd54f', 140, 16, 0.6);
          this.notify('Scorciatoia sbloccata permanentemente!');
        }
        if (!this.exitUnlocked(ex)) {
          this.notify(ex.reqBosses ? 'Sigillato: sconfiggi i 4 Signori (Rabbia, Paura, Invidia, Avidità).' : 'Passaggio sigillato finché il Signore di questa zona vive.');
          return;
        }
        g.setScene(new WorldScene(g, ex.to, ex.sx, ex.sy));
        return;
      }
    }
  }

  toggleEquip(it) {
    if (!it || !it.key || !it.equip) {
      this.notify('Questo oggetto non può essere equipaggiato.');
      return;
    }
    const p = this.player;
    if (!Array.isArray(p.equipped)) p.equipped = [];
    const idx = p.equipped.indexOf(it.key);
    if (it.slot === 'weapon') {
      if (p.weaponKey === it.weapon) {
        this.notify(`${it.name} è già in uso.`);
        return;
      }
      p.equipped = p.equipped.filter(key => !ITEMS[key] || ITEMS[key].slot !== 'weapon');
      p.equipped.push(it.key);
      p.weaponKey = WEAPONS[it.weapon] ? it.weapon : 'lamento';
      this.notify(`Arma impugnata: ${it.name}`);
    } else if (it.slot === 'armor') {
      if (idx >= 0) {
        p.equipped.splice(idx, 1);
        this.notify(`Rimosso: ${it.name}`);
      } else {
        p.equipped = p.equipped.filter(key => !ITEMS[key] || ITEMS[key].slot !== 'armor');
        p.equipped.push(it.key);
        this.notify(`Armatura indossata: ${it.name}`);
      }
    } else if (idx >= 0) {
      p.equipped.splice(idx, 1);
      this.notify(`Rimosso: ${it.name}`);
    } else {
      p.equipped.push(it.key);
      this.notify(`Equipaggiato: ${it.name}`);
    }
    p.hp = Math.min(p.hp, p.maxHp);
    Save.write(this.game);
  }

  buy(u) {
    const p = this.player;
    if (!u || !p.up || !Object.prototype.hasOwnProperty.call(p.up, u.id)) return;
    const lv = Math.max(0, Number(p.up[u.id]) || 0), cost = upgradeCost(p.level);
    if (lv >= u.max) { this.notify(`${u.name} ha raggiunto il limite.`); return; }
    if (p.essence < cost) { this.notify(`Servono ${cost} essenze per migliorare ${u.name}.`); return; }
    const oldHp = p.maxHp, oldEnergy = p.maxEnergy, oldStamina = p.maxStamina;
    p.essence -= cost; p.up[u.id] = lv + 1;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp - oldHp);
    p.energy = Math.min(p.maxEnergy, p.energy + p.maxEnergy - oldEnergy);
    p.stamina = Math.min(p.maxStamina, p.stamina + p.maxStamina - oldStamina);
    this.notify(`${u.name} sale a ${p.statValue(u.id)}. ${cost} essenze spese.`);
    this.monumentAnimT = 1.4;
    if (window.AudioFX) AudioFX.play('crystal');
    if (this.shrine && this.fx) this.fx.burst(this.shrine.x, this.shrine.y - 2, 16, ['✦', '*', '+'], '#ffd36e', 140, 16, 0.6);
    Save.write(this.game);
  }

  buyWeapon(key, improve = false) {
    const p = this.player, weapon = WEAPONS[key], item = p.items.find(it => it.weapon === key);
    if (!weapon || !item) { this.notify('Quest’arma non appartiene al pellegrino.'); return; }
    if (!improve) {
      if (p.weaponKey === key) { this.notify(`${item.name} è già in uso.`); return; }
      p.equipped = (p.equipped || []).filter(eq => !ITEMS[eq] || ITEMS[eq].slot !== 'weapon');
      p.equipped.push(item.key);
      p.weaponKey = key;
      this.notify(`Arma impugnata: ${item.name}`);
      Save.write(this.game);
      return;
    }
    if (p.weaponKey !== key) { this.notify('Impugna quest’arma prima di migliorarla.'); return; }
    const level = Math.max(0, Number(p.weaponLevels[key]) || 0);
    if (level >= WEAPON_MAX_LEVEL) { this.notify(`${item.name} ha raggiunto il livello massimo.`); return; }
    const cost = weaponUpgradeCost(level);
    if (p.essence < cost) { this.notify(`Servono ${cost} essenze per migliorare ${item.name}.`); return; }
    p.essence -= cost;
    p.weaponLevels[key] = level + 1;
    this.notify(`${item.name} +${level + 1}: ${cost} essenze spese.`);
    this.monumentAnimT = 1.4;
    if (window.AudioFX) AudioFX.play('crystal');
    if (this.shrine && this.fx) this.fx.burst(this.shrine.x, this.shrine.y - 2, 16, ['✦', '*', '+'], '#ffd36e', 140, 16, 0.6);
    Save.write(this.game);
  }

  travelTo(zid) {
    if (zid === this.zoneId) { this.bonfireMenu = false; return; }
    const Z = WORLD_ZONES[zid];
    this.game.setScene(new WorldScene(this.game, zid, Z.bonfire.x, Z.bonfire.y + 65));
  }

  drawWorld(r) {
    const B = AsciiFX.BIOMES[this.biomeKey] || AsciiFX.BIOMES.hub;
    const t = this.t, g = this.game;
    const bgImg = Assets.img('bg_' + this.zoneId);
    const artOn = this.art && bgImg;
    if (artOn) {
      // L'illustrazione copre tutto il mondo (non lo schermo): si ritaglia solo la parte inquadrata
      const kx = bgImg.width / this.Z.w, ky = bgImg.height / this.Z.h;
      r.g.drawImage(bgImg, this.cam.x * kx, this.cam.y * ky, U.W * kx, U.H * ky, this.cam.x, this.cam.y, U.W, U.H);
    } else if (bgImg) { r.g.drawImage(bgImg, this.cam.x, this.cam.y, U.W, U.H); }
    else { this.floor(r, B.floorA, B.floorB); }
    if (!artOn) AsciiFX.denseFloor(r, t, this.biomeKey, this.bounds, this.cam);
    if (artOn && this.waterFx.length) EnvFX.drawWater(this, r); // l'acqua dell'illustrazione ondeggia (sotto a tutto il resto)

    // Muri, fiumi di lava e acquitrini
    for (const w of this.walls) {
      if (w.hidden) continue;
      if (w.x + w.w < this.cam.x - 40 || w.x > this.cam.x + U.W + 40 || w.y + w.h < this.cam.y - 40 || w.y > this.cam.y + U.H + 40) continue;
      if (w.lava) {
        r.rect(w.x, w.y, w.w, w.h, '#420a04');
        r.rect(w.x + 4, w.y + 6, w.w - 8, w.h - 12, '#b71c1c', 0.65 + 0.15 * Math.sin(t * 4));
      } else if (w.water) {
        r.rect(w.x, w.y, w.w, w.h, '#091522');
        r.rect(w.x + 4, w.y + 6, w.w - 8, w.h - 12, '#162d3d', 0.7);
      } else {
        r.rect(w.x, w.y, w.w, w.h, B.wall);
        r.rect(w.x, w.y + w.h - 6, w.w, 6, U.mix(B.glyphColor, '#000000', 0.55));
      }
    }

    // Uscite e portali interconnessi
    for (const ex of this.exits) {
      if (this.art) continue; // hub illustrato: le uscite sono gli archi dell'immagine, niente portali disegnati col codice
      const open = this.exitUnlocked(ex);
      r.circle(ex.x, ex.y, 34, open ? '#140826' : '#180a0a', 0.85, open ? 20 : 6);
      if (open) {
        for (let k = 0; k < 2; k++) r.arc(ex.x, ex.y, 14 + k * 10, t * (k + 1.5), t * (k + 1.5) + 3.2, B.accent, 0.8);
        AsciiFX.ritualCircle(r, ex.x, ex.y, 40, t, B.accent, ['*', '~', '+']);
      } else {
        r.text('[X]', ex.x, ex.y, { size: 16, align: 'center', baseline: 'middle', color: '#ff5252', bold: true });
      }
    }

    // Soglia del Boss (Nebbia)
    if (this.bossAliveHere && !this.fightStarted) {
      if (this.Z.bossEntrance) {
        const e = this.Z.bossEntrance, pulse = 0.55 + 0.25 * Math.sin(t * 3);
        r.line(e.x0, e.y, e.x1, e.y, this.accent, 2, pulse);
        r.arc((e.x0 + e.x1) / 2, e.y, 11 + 3 * Math.sin(t * 3), 0, Math.PI * 2, this.accent, pulse);
      } else if (this.Z.bossTrigger) {
        const bt = this.Z.bossTrigger;
        AsciiFX.ritualCircle(r, bt.x, bt.y, 58, -t * 1.4, this.accent, ['~', '!', '*', '#']);
        r.arc(bt.x, bt.y, 44, 0, Math.PI * 2, this.accent, 0.45 + 0.2 * Math.sin(t * 3));
      }
    }

    // Il Monumento viene disegnato in base alla profondità del personaggio.
    const monument = this.monumentLayout();
    if (monument && this.player.y > monument.baseY) this.drawMonument(r, t);

    // Falò
    if (this.bonfire) {
      const bf = this.bonfire;
      if (this.bonfireLit) {
        AsciiFX.ritualCircle(r, bf.x, bf.y + 6, 36, t * 0.8, '#ffb74d', ['*', '^', '+']);
        AsciiFX.prop(r, 'bonfire', bf.x, bf.y, t, '#ff9800');
      } else {
        AsciiFX.prop(r, 'tomb', bf.x, bf.y, t, '#666');
      }
    }

    if (this.meadow) this.meadow.draw(r, t);
    for (const c of this.canopies) c.drawGround(r);

    // Forzieri
    for (const c of this.chests) {
      const opened = g.relics.has(c.id);
      AsciiFX.prop(r, opened ? 'chestOpen' : 'chest', c.x, c.y, t, opened ? '#777' : '#ffd54f');
      if (c.item && !opened && ITEMS[c.item]) { const ic = Assets.img(ITEMS[c.item].icon); if (ic) r.spriteBox(ic, c.x, c.y - 58 + Math.sin(t * 2.4) * 4, 40, 40); }
    }

    // Prop naturali (visibili in camera)
    const visProps = this.props.filter(pr => pr.x > this.cam.x - 80 && pr.x < this.cam.x + U.W + 80 && pr.y > this.cam.y - 80 && pr.y < this.cam.y + U.H + 120);
    visProps.sort((a, b) => a.y - b.y);
    for (const pr of visProps) {
      const collected = pr.lootKey && g.relics.has(pr.id);
      if (!pr.asciiHidden) {
        AsciiFX.prop(r, pr.t, pr.x, pr.y, t, pr.loreKey ? '#9c6ade' : collected ? '#666' : pr.lootKey ? '#ffd54f' : B.glyphColor);
      }
    }

    if (this.trialAvailable) {
      const spirit = this.trialSoul, pulse = 0.75 + Math.sin(t * 3.2) * 0.15;
      AsciiFX.ritualCircle(r, spirit.x, spirit.y + 10, 36 + Math.sin(t * 2.4) * 4, -t, '#c6a9ff', ['*', '·', '+', '~']);
      AsciiFX.art(r, 'soul', spirit.x, spirit.y - 25 + Math.sin(t * 2.5) * 4, { size: 8, color: '#d8c6ff', alpha: pulse, glow: '#9c6bff', t, wave: 1.4 });
      r.text('ANIMA DELLA PROVA', spirit.x, spirit.y - 77, { size: 11, align: 'center', color: '#d8c6ff', glow: '#9c6bff', alpha: pulse });
      r.light(spirit.x, spirit.y, 100 + Math.sin(t * 3) * 12, '#9c6bff', 0.23);
    }

    // Macchia delle essenze perse nel punto di morte
    if (g.bloodstain && g.bloodstain.zone === this.zoneId) {
      const bs = g.bloodstain;
      AsciiFX.ritualCircle(r, bs.x, bs.y, 26 + Math.sin(t * 4) * 3, -t * 2, '#ffd54f', ['✦', '*', '+']);
      r.circle(bs.x, bs.y, 12, '#7b1fa2', 0.75, 16);
      r.text('✦', bs.x, bs.y, { size: 16, align: 'center', baseline: 'middle', color: '#ffd54f', bold: true });
      r.light(bs.x, bs.y, 90, '#ffd54f', 0.25);
    }

    // Nemici, Boss, Giocatore, Proiettili
    for (const e of this.enemies) e.draw(r);
    if (this.boss) {
      if (!this.boss.dead) AsciiFX.ritualCircle(r, this.boss.x, this.boss.y + 8, this.boss.r + 18, t, this.boss.color, ['*', '~', '#', '+']);
      this.boss.draw(r);
    }
    this.player.draw(r);
    if (monument && this.player.y <= monument.baseY) this.drawMonument(r, t);
    // Profondità di campo: se il giocatore è dietro un oggetto alto, la sagoma dell'oggetto lo copre
    if (artOn && this.Z.col) {
      const p = this.player, G = r.g, kx = bgImg.width / this.Z.w, ky = bgImg.height / this.Z.h;
      for (const o of this.Z.col.occ) {
        if (p.y >= o.b) continue;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const q of o.poly) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
        if (p.x < x0 - 40 || p.x > x1 + 40 || p.y < y0 - 10 || p.y - 90 > y1) continue;
        G.save(); G.globalAlpha = o.a == null ? 1 : o.a; G.beginPath(); o.poly.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.clip();
        G.drawImage(bgImg, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, x0, y0, x1 - x0, y1 - y0); G.restore();
      }
    }
    if (this.fogFx) EnvFX.drawFog(this, r, t); // nebbia bassa: vela appena personaggi e nemici, resta sotto le chiome
    for (const c of this.canopies) c.draw(r, t);
    for (const pr of visProps) {
      if (!pr.asciiHidden || !pr.lootKey || g.relics.has(pr.id)) continue;
      const x = pr.x + 22, y = pr.y - 28 + Math.sin(t * 3) * 2;
      r.circle(x, y, 15, '#ffd54f', 0.12 + Math.sin(t * 4) * 0.04);
      r.text('⚗', x, y, { size: 18, align: 'center', baseline: 'middle', color: '#ffe082', glow: '#ffb300' });
    }
    this.projectiles.forEach(p => p.draw(r));

    // LUCI AMBIENTALI DINAMICHE (torce, falò, altare, anima del giocatore, boss, cristalli)
    r.light(this.player.x, this.player.y - 6, this.player.hasEq('lanterna') ? 260 : 150, g.soul.glow, this.player.hasEq('lanterna') ? 0.30 : 0.22);
    if (this.bonfire && this.bonfireLit) r.light(this.bonfire.x, this.bonfire.y - 8, 190 + Math.sin(t * 8) * 14, '#ff9800', 0.34);
    const awk = this.awaken, lit0 = this.monumentLit(), flare = awk && awk.ign ? Math.max(0, 1 - (awk.t - 2.6) / 1.6) : 0;
    const monumentLight = this.monumentLayout();
    if (monumentLight) {
      const lightColor = lit0 > 0 ? '#ffd36e' : '#87909d';
      const lightRadius = lit0 > 0 ? monumentLight.discR * (3.4 + lit0 * 2 + flare * 5) : 34;
      r.light(monumentLight.discX, monumentLight.discY, lightRadius, lightColor, lit0 > 0 ? 0.08 + 0.22 * lit0 + 0.4 * flare : 0.035);
    }
    if (this.boss && !this.boss.dead) {
      const radius = this.boss.tutorial ? 130 : 210;
      const strength = this.boss.tutorial ? (this.boss.phaseTwo ? 0.16 : 0.08) : 0.28;
      r.light(this.boss.x, this.boss.y, radius, this.boss.color, strength);
    }
    for (const L of (this.Z.lights || [])) {
      if (L.x > this.cam.x - 200 && L.x < this.cam.x + U.W + 200 && L.y > this.cam.y - 200 && L.y < this.cam.y + U.H + 200)
        { const sh = this.shrine, Rw = awk && awk.ign && sh ? (awk.t - 2.6) * 520 : -1e4;
          const bst = sh ? Math.exp(-(((Math.hypot(L.x - sh.x, (L.y - sh.y) / 0.8) - Rw) / 130) ** 2)) : 0;
          r.light(L.x, L.y, (L.r + Math.sin(t * 9 + L.x) * 12) * (1 + bst * 0.9), L.c, 0.30 + 0.3 * bst); }
    }
    if (awk && awk.ign && this.shrine) { // anello di luce dell'onda d'urto
      const sh = this.shrine, Rw = (awk.t - 2.6) * 520;
      if (Rw < 1150) {
        const G = r.g; G.save(); G.globalCompositeOperation = 'lighter'; G.translate(sh.x, sh.y); G.scale(1, 0.8);
        const gr = G.createRadialGradient(0, 0, Math.max(1, Rw - 120), 0, 0, Rw + 30);
        gr.addColorStop(0, 'transparent'); gr.addColorStop(0.78, g.soul.glow); gr.addColorStop(0.92, '#ffffff'); gr.addColorStop(1, 'transparent');
        G.globalAlpha = 0.45 * (1 - Rw / 1150); G.fillStyle = gr; G.beginPath(); G.arc(0, 0, Rw + 30, 0, 7); G.fill(); G.restore();
      }
    }
    if (this.dbg) {
      const G = r.g; G.save(); G.lineWidth = 2;
      G.strokeStyle = '#ff1744'; for (const w of this.walls) G.strokeRect(w.x, w.y, w.w, w.h);
      const C = this.Z.col;
      if (C) {
        const path = (pts, close) => { G.beginPath(); pts.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); if (close) G.closePath(); G.stroke(); };
        G.strokeStyle = '#ff1744'; path(C.outer, true);
        G.strokeStyle = '#00e5ff'; C.ell.forEach(e => path(e, true)); (C.polys || []).forEach(e => path(e, true));
        G.strokeStyle = '#ffd600'; C.caps.forEach(s => { G.beginPath(); G.arc(s[0], s[1], s[4], 0, 7); G.arc(s[2], s[3], s[4], 0, 7); G.stroke(); G.beginPath(); G.moveTo(s[0], s[1]); G.lineTo(s[2], s[3]); G.stroke(); });
        G.strokeStyle = '#e040fb'; C.occ.forEach(o => path(o.poly, true));
      }
      G.strokeStyle = '#00e5ff'; for (const o of this.obstacles) { G.beginPath(); G.arc(o.x, o.y, o.r, 0, 7); G.stroke(); }
      G.strokeStyle = '#76ff03'; for (const ex of this.exits) { G.beginPath(); G.arc(ex.x, ex.y, ex.r, 0, 7); G.stroke(); }
      G.restore();
    }
    for (const pr of visProps) {
      if (pr.t === 'brazier') r.light(pr.x, pr.y - 12, 145 + Math.sin(t * 9 + pr.x) * 12, '#ff7043', 0.28);
      else if (pr.t === 'loreStone') r.light(pr.x, pr.y - 10, 105, '#b388ff', 0.2);
      else if (pr.t === 'crystal') r.light(pr.x, pr.y - 10, 95, B.accent, 0.14);
    }
  }

  drawDemoEnd(r) {
    r.rect(0, 0, 960, 540, '#000', 0.72);
    r.text('VHARGOTH', 480, 170, { size: 44, align: 'center', color: '#d8c8ff', glow: '#9c6bff', bold: true });
    r.text(`Fine della demo · v${GAME.version}`, 480, 222, { size: 20, align: 'center', color: '#ffd54f' });
    r.text('Il Monumento del Vincolo si è risvegliato: il viaggio è appena cominciato.', 480, 276, { size: 15, align: 'center', color: '#e8e0ff' });
    r.text('Grazie per aver giocato!', 480, 306, { size: 15, align: 'center', color: '#e8e0ff' });
    r.text(this.game.input.touchMode ? 'Tocca per continuare a esplorare il Santuario' : '[Invio] continua a esplorare il Santuario', 480, 372, { size: 13, align: 'center', color: '#80d8ff', bold: true });
  }

  drawBossIntro(r) {
    const intro = this.bossIntro, t = intro.elapsed;
    const black = t < 0.82 ? U.clamp(t / 0.82, 0, 1) : 1 - U.clamp((t - 0.82) / 0.92, 0, 1);
    r.rect(0, 0, U.W, U.H, '#000', black);
    const bars = U.clamp((t - 0.6) / 0.8, 0, 1);
    if (bars > 0) {
      r.rect(0, 0, U.W, 42, '#000', 0.82 * bars);
      r.rect(0, U.H - 42, U.W, 42, '#000', 0.82 * bars);
    }
    const titleAlpha = Math.min(U.clamp((t - 4.65) / 0.6, 0, 1), U.clamp((6.65 - t) / 0.65, 0, 1));
    if (titleAlpha <= 0) return;
    r.rect(150, 195, 660, 100, '#050406', 0.62 * titleAlpha);
    r.line(230, 205, 730, 205, '#6d3439', 1.5, 0.85 * titleAlpha);
    r.text('CUSTODE DELLA SOGLIA', 480, 238, { size: 24, align: 'center', color: '#d8d5d4', glow: '#56282d', alpha: titleAlpha, bold: true });
    r.text('Il ferro si ridesta. La soglia non verrà oltrepassata.', 480, 267, { size: 13, align: 'center', color: '#b2a7a5', alpha: titleAlpha });
    r.line(280, 283, 680, 283, '#6d3439', 1, 0.65 * titleAlpha);
  }

  drawOverlay(r) {
    if (window.GAME_DEMO && this.demoEnd === 1 && !this.shrineMenu) this.drawDemoEnd(r);
    if (this.awaken) this.drawAwakenOverlay(r);
    if (this.particlesOn() && !this.amb) AsciiFX.weather(r, this.t, this.biomeKey); // le zone illustrate hanno il loro profilo atmosferico (AsciiFX.ATMOS)
    const p = this.player, g = this.game;

    // Telegrafi Boss
    if (this.boss && !this.boss.dead) {
      const b = this.boss;
      for (const h of b.hazards) AsciiFX.groundWarning(r, h.x, h.y, h.r, 1 - h.t / h.max, b.color);
      if (b.telegraph) AsciiFX.telegraphLine(r, b.telegraph.x0, b.telegraph.y0, b.telegraph.x1, b.telegraph.y1, '#ff5252', this.t);
      r.bar(280, 18, 400, 14, b.hp / b.maxHp, b.color); r.text(b.name, 480, 14, { align: 'center', size: 12 });
      if (b.tutorial) {
        const attack = g.input.gpActive ? `[${g.input.prompt('attack')}]` : '[Spazio/Click]';
        const dodge = g.input.gpActive ? `[${g.input.prompt('dash')}]` : '[Shift]';
        const hints = [
          `CUSTODE: "Osserva la preparazione e schiva con ${dodge}!"`,
          `CUSTODE: "Evita il fendente, poi colpisci con ${attack} durante il recupero!"`,
          'CUSTODE: "Non avere fretta: la lama lascia sempre un’apertura."'
        ];
        r.rect(190, 42, 580, 26, '#080510', 0.8);
        r.text(hints[Math.floor(this.t / 4.5) % hints.length], 480, 59, { size: 12, align: 'center', color: '#80d8ff', bold: true });
      }
      if (this.bossIntroT > 0 && !b.tutorial) {
        const ak = this.Z.bossKey === 'final' ? 'final_' + g.soul.ending : this.Z.bossKey;
        AsciiFX.art(r, ak, 480, 150, { size: 15, color: b.color, alpha: 0.9, glow: b.color, t: this.t, wave: 2 });
        r.text(b.name, 480, 250, { size: 40, align: 'center', color: b.color }); r.text(b.emotion, 480, 285, { size: 16, align: 'center' });
      }
      if (b.dead) {
        AsciiFX.art(r, 'soul', 480, 180, { size: 13, color: '#ffd54f', alpha: 0.85, glow: '#ffd54f', t: this.t });
        r.text(b.tutorial ? 'PROVA SUPERATA!' : 'SIGNORE SCONFITTO', 480, 270, { size: 34, align: 'center', color: '#ffd54f' });
      }
    } else {
      r.text(`${this.Z.name.toUpperCase()} — ${this.Z.sub}`, 480, 22, { size: 13, align: 'center', color: this.accent, glow: this.accent, bold: true });
      if (this.Z.tutorialHint) {
        r.rect(120, 482, 720, 26, '#080510', 0.82);
        AsciiFX.box(r, 120, 482, 720, 26, '#80d8ff', 0.7);
        r.text(this.Z.tutorialHint, 480, 499, { size: 11, align: 'center', color: '#80d8ff', bold: true });
      }
    }

    this.drawAreaTitle(r);

    // Prompt contestuali [E]
    if (!this.boss) {
      if (this.bonfire && U.dist(p, this.bonfire) < 85) {
        const s = r.toScreen(this.bonfire.x, this.bonfire.y - 45);
        r.text(this.bonfire.requiresBoss && !g.defeated.has(this.bonfire.requiresBoss) ? 'Falò spento (sconfiggi il Boss)' : `[${g.input.prompt('interact')}] ${this.bonfire.name}`, s.x, s.y, { align: 'center', color: '#ffb74d' });
      }
      if (this.shrine && !this.awaken && U.dist(p, this.shrine) < 110) {
        const s = r.toScreen(this.shrine.x, this.shrine.y - 54);
        r.text(g.crystalAwake ? `[${g.input.prompt('interact')}] Monumento del Vincolo` : `[${g.input.prompt('interact')}] Risveglia il Monumento del Vincolo`, s.x, s.y, { align: 'center', color: g.crystalAwake ? '#ffd36e' : '#c8c0b1' });
      }
      if (this.trialAvailable && U.dist(p, this.trialSoul) < 130) {
        const s = r.toScreen(this.trialSoul.x, this.trialSoul.y - 64);
        r.text(`[${g.input.prompt('interact')}] Ascolta l’Anima della Prova`, s.x, s.y, { align: 'center', color: '#d8c6ff', bold: true });
      }
      for (const c of this.chests) {
        if (!g.relics.has(c.id) && U.dist(p, c) < 70) {
          const s = r.toScreen(c.x, c.y - 34);
          r.text(`[${g.input.prompt('interact')}] Apri ${c.label}`, s.x, s.y, { align: 'center', color: '#ffd54f' });
        }
      }
      for (const pr of this.props) {
        if (pr.lootKey && !g.relics.has(pr.id) && U.dist(p, pr) < 75) {
          const s = r.toScreen(pr.x, pr.y - 46);
          r.text(`[${g.input.prompt('interact')}] Raccogli`, s.x, s.y, { align: 'center', color: '#ffd54f' });
        }
        if (pr.loreKey && U.dist(p, pr) < 75) {
          const s = r.toScreen(pr.x, pr.y - 46);
          r.text(`[${g.input.prompt('interact')}] Esamina iscrizione`, s.x, s.y, { align: 'center', color: '#d8b4ff' });
        }
      }
      if (this.bossAliveHere && this.Z.bossEntrance) {
        const e = this.Z.bossEntrance, center = { x: (e.x0 + e.x1) / 2, y: e.y };
        if (U.dist(p, center) < 190) {
          const s = r.toScreen(center.x, center.y - 28);
          r.text(`Attraversa la soglia per richiamare ${LORE[this.Z.bossKey].name}`, s.x, s.y, { align: 'center', color: '#b3e5fc', bold: true });
        }
      } else if (this.bossAliveHere && this.Z.bossTrigger && U.dist(p, this.Z.bossTrigger) < 150) {
        const s = r.toScreen(this.Z.bossTrigger.x, this.Z.bossTrigger.y - 60);
        const bn = this.Z.bossKey === 'final' ? 'Giudizio Finale' : LORE[this.Z.bossKey].name;
        r.text(`[${g.input.prompt('interact')}] Attraversa la Nebbia: ${bn}`, s.x, s.y, { align: 'center', color: '#ff8a80', bold: true });
      }
      if (this.portal) {
        const s = r.toScreen(this.portal.x, this.portal.y - 48);
        if (s.x >= -120 && s.x <= U.W + 120 && s.y >= -60 && s.y <= U.H + 60) {
          const near = U.dist(p, this.portal) < this.portal.r;
          r.text(near ? `[${g.input.prompt('interact')}] ${this.portal.label}` : this.portal.label, s.x, s.y,
            { size: near ? 13 : 11, align: 'center', color: near ? '#ffd54f' : '#d8c8ff', bold: near, glow: near ? '#000' : false });
        }
      }
      for (const ex of this.exits) {
        const s = r.toScreen(ex.x, ex.y - 44);
        if (s.x < -120 || s.x > U.W + 120 || s.y < -60 || s.y > U.H + 60) continue;
        const near = U.dist(p, ex) < ex.r + 18;
        const destName = (WORLD_ZONES[ex.to] || {}).name || ex.label;
        const unlocked = this.exitUnlocked(ex);
        const lockedShortcut = ex.shortcutId && !g.shortcuts.has(ex.shortcutId);
        let lbl;
        if (near) {
          lbl = lockedShortcut
            ? (ex.side === 'locked' ? `Chiuso da questo lato (${destName})` : `[${g.input.prompt('interact')}] Apri scorciatoia → ${destName}`)
            : (unlocked ? `[${g.input.prompt('interact')}] Entra: ${destName}` : `Sigillato: ${ex.label}`);
        } else {
          lbl = unlocked && !lockedShortcut ? `→ ${destName}` : `🔒 ${destName}`;
        }
        r.text(lbl, s.x, s.y, { size: near ? 13 : 11, align: 'center', color: near ? (unlocked ? '#ffd54f' : '#ff8a80') : (unlocked && !lockedShortcut ? '#d8c8ff' : '#a88a8a'), bold: near, glow: near ? '#000' : false });
      }
      if (g.bloodstain && g.bloodstain.zone === this.zoneId) {
        const s = r.toScreen(g.bloodstain.x, g.bloodstain.y - 30);
        if (s.x > -80 && s.x < U.W + 80 && s.y > -40 && s.y < U.H + 40) {
          r.text(`✦ Essenze cadute (${g.bloodstain.amount})`, s.x, s.y, { size: 11, align: 'center', color: '#ffd54f', bold: true });
        }
      }
    }

    if (this.toastT > 0) {
      r.rect(200, 445, 560, 34, '#000', 0.85);
      AsciiFX.box(r, 200, 445, 560, 34, '#ffd54f', 0.75);
      r.text(this.toast, 480, 466, { size: 12, align: 'center', color: '#fff3b0' });
    }

    r.text(g.input.touchMode ? 'Stick muovi · Spada · Sfera · Onda · Cura · E' : g.input.gpActive
      ? `Levetta muovi · ${g.input.prompt('attack')} attacco · ${g.input.prompt('sphere')} sfera · ${g.input.prompt('nova')} onda · ${g.input.prompt('flask')} cura · ${g.input.prompt('dash')} schiva · ${g.input.prompt('target')} aggancia · ${g.input.prompt('interact')} interagisci`
      : 'WASD muovi · Spazio/Click spada · Click dx sfera · Q onda · F fiaschetta · Shift schiva · R/rotella centrale aggancia · N mappa · M ASCII', 480, 528, { size: 10, align: 'center', color: '#8a7aa8' });

    // Modali UI
    if (this.lorePanel) {
      r.ui(480, 270, () => {
      r.rect(140, 145, 680, 240, '#090612', 0.94);
      AsciiFX.box(r, 140, 145, 680, 240, '#ffd54f', 0.85, this.lorePanel.title);
      const lic = this.lorePanel.icon && Assets.img(this.lorePanel.icon);
      if (this.lorePanel.sub) r.text(this.lorePanel.sub, 175, 192, { size: 12, color: '#ffd54f' });
      r.wrap(this.lorePanel.text, 175, this.lorePanel.sub ? 228 : 205, lic ? 440 : 610, 24, { size: 15, color: '#e8dcff' });
      if (lic) r.spriteBox(lic, 725, 265, 170, 150);
      r.text(`[${g.input.prompt('close')} / ${g.input.prompt('confirm')}] Chiudi`, 480, 365, { size: 11, align: 'center', color: '#8a7aa8' });
      });
    }

    if (this.shrineMenu) {
      r.ui(480, 270, () => {
      r.rect(130, 75, 700, 400, '#080510', 0.95);
      AsciiFX.box(r, 130, 75, 700, 400, g.soul.glow, 0.9, `MONUMENTO DEL VINCOLO — LIVELLO ${p.level}`);
      const tabY = 126, accent = g.soul.glow;
      r.rect(140, tabY - 16, 335, 30, this.shrineTab === 'stats' ? '#30203c' : '#110d19', 0.95);
      r.rect(485, tabY - 16, 335, 30, this.shrineTab === 'weapons' ? '#30203c' : '#110d19', 0.95);
      r.text('ATTRIBUTI', 307, tabY + 3, { size: 14, align: 'center', color: this.shrineTab === 'stats' ? accent : '#827a88', bold: true });
      r.text('ARMI', 652, tabY + 3, { size: 14, align: 'center', color: this.shrineTab === 'weapons' ? accent : '#827a88', bold: true });
      if (this.shrineTab === 'stats') {
        UPGRADES.forEach((u, k) => {
          const col = k < 5 ? 0 : 1, row = k < 5 ? k : k - 5, x = col === 0 ? 150 : 495, y = 158 + row * 51;
          const lv = Math.max(0, Number(p.up[u.id]) || 0), value = p.statValue(u.id), max = lv >= u.max, cost = upgradeCost(p.level);
          if (this.shrineSel === k) r.rect(x - 5, y - 10, 325, 45, '#251a30', 0.9);
          r.text(`${k + 1}. ${u.name}  ${value}${max ? ' · MAX' : ''}`, x, y + 3, { size: 13, color: max ? '#888' : '#fff' });
          r.text(max ? u.desc : `${upgradePreview(p, u.id)} · ${cost} essenze`, x, y + 22, { size: 10, color: !max && p.essence >= cost ? '#ffd54f' : '#918b96' });
        });
      } else {
        const weapons = p.items.filter(it => it.weapon && WEAPONS[it.weapon]);
        weapons.forEach((it, k) => {
          const y = 164 + k * 104, level = Math.max(0, Number(p.weaponLevels[it.weapon]) || 0), max = level >= WEAPON_MAX_LEVEL;
          const active = p.weaponKey === it.weapon, cost = weaponUpgradeCost(level);
          if (this.shrineSel === k) r.rect(145, y - 12, 670, 88, '#251a30', 0.9);
          r.text(`${k + 1}. ${it.name}  +${level}${active ? ' · IMPUGNATA' : ''}`, 160, y + 4, { size: 15, color: active ? accent : '#fff' });
          r.text(`${WEAPONS[it.weapon].description} · Peso ${WEAPONS[it.weapon].weight}`, 160, y + 25, { size: 11, color: '#b8afbf' });
          const action = max ? 'LIVELLO MASSIMO' : active ? `Migliora: ${cost} essenze` : 'Impugnala prima di migliorarla';
          r.text(`Danno base ${WEAPONS[it.weapon].baseDamage} · Portata ${WEAPONS[it.weapon].reach} · ${action}`, 160, y + 46, { size: 11, color: !max && active && p.essence >= cost ? '#ffd54f' : '#918b96' });
        });
        if (!weapons.length) r.text('Nessuna arma disponibile.', 480, 205, { size: 13, align: 'center', color: '#918b96' });
      }
      const hints = this.shrineTab === 'stats'
        ? '[↑/↓] Seleziona · [Invio] Potenzia · [←/→] Cambia scheda'
        : '[↑/↓] Seleziona · [Invio] Impugna · [Spazio] Migliora · Click a sinistra: impugna, a destra: migliora';
      if (g.tutBossTrialUnlocked) r.text('L’eco del Custode ti attende nell’arena iniziale.', 480, 432, { size: 10, align: 'center', color: '#c6a9ff' });
      r.text(`Essenze ${p.essence} · ${hints} · [${g.input.prompt('close')}] Chiudi`, 480, 452, { size: 10, align: 'center', color: accent });
      });
    }

    if (this.bonfireMenu) {
      r.ui(480, 270, () => {
      r.rect(200, 88, 560, 346, '#080510', 0.92);
      AsciiFX.box(r, 200, 88, 560, 346, '#ffb74d', 0.85, 'FALÒ — RIPOSO E VIAGGIO RAPIDO');
      r.text('Energie e fiaschette ripristinate. Usa il Monumento del Vincolo per salire di livello.', 480, 122, { size: 11, align: 'center', color: '#ffcc80' });
      const lits = Array.from(g.litBonfires);
      lits.forEach((zid, k) => {
        const Z = WORLD_ZONES[zid], y = 152 + k * 31;
        if (Z && Z.bonfire) r.text(`${k + 1}. ${Z.bonfire.name} (${Z.name})${zid === this.zoneId ? ' [QUI]' : ''}`, 235, y, { size: 13, color: zid === this.zoneId ? '#ffd54f' : '#e8dcff' });
      });
      r.text(`Essenze: ${p.essence}   ·   [1-9 / D-pad] Viaggia   ·   [${g.input.prompt('close')}] Alzati`, 480, 412, { size: 11, align: 'center', color: '#ffb74d' });
      });
    }

    if (this.inv) {
      r.ui(480, 270, () => {
      r.rect(90, 66, 780, 410, '#080510', 0.95);
      AsciiFX.box(r, 90, 66, 780, 410, '#9c6ade', 0.85, 'DIARIO & INVENTARIO');
      // Tab header
      r.rect(115, 84, 210, 26, this.invTab === 'items' ? '#3a225d' : '#160d26', 0.95);
      r.text(`OGGETTI (${p.items.length})`, 220, 101, { size: 12, align: 'center', color: this.invTab === 'items' ? '#ffd54f' : '#9c8ab8', bold: true });
      r.rect(335, 84, 210, 26, this.invTab === 'lore' ? '#3a225d' : '#160d26', 0.95);
      r.text(`CRONACHE (${g.loreFound.size}/13)`, 440, 101, { size: 12, align: 'center', color: this.invTab === 'lore' ? '#ffd54f' : '#9c8ab8', bold: true });

      if (this.invTab === 'items') {
        const items = p.items;
        if (this.invSel >= items.length) this.invSel = Math.max(0, items.length - 1);
        items.slice(0, 8).forEach((it, k) => {
          const y = 126 + k * 36, sel = k === this.invSel, eq = it.key && p.hasEq(it.key);
          r.rect(115, y, 305, 32, sel ? '#2a1847' : '#120a20', 0.9);
          if (sel) AsciiFX.box(r, 115, y, 305, 32, '#ffd54f', 0.7);
          r.text((eq ? '★ ' : '· ') + it.name, 126, y + 20, { size: 12, color: sel ? '#ffd54f' : (eq ? '#80e27e' : '#e8dcff'), bold: sel || eq });
        });
        const cur = items[this.invSel];
        if (cur) {
          r.rect(440, 126, 405, 290, '#10081c', 0.9);
          AsciiFX.box(r, 440, 126, 405, 290, '#7e57c2', 0.6);
          const ic = cur.icon && Assets.img(cur.icon);
          if (ic) r.spriteBox(ic, 785, 175, 76, 76);
          r.text(cur.name, 460, 155, { size: 16, color: '#ffd54f', bold: true });
          r.text(cur.sub || 'Reliquia', 460, 175, { size: 11, color: '#b39ddb' });
          r.wrap(Items.effectOf(cur), 460, 202, 300, 16, { size: 11, color: '#80d8ff' });
          r.wrap(cur.lore || '', 460, 250, 365, 17, { size: 12, color: '#ddd' });
          if (cur.equip) {
            const eq = p.hasEq(cur.key);
            const active = cur.slot === 'weapon' && p.weaponKey === cur.weapon;
            r.rect(460, 365, 210, 34, active ? '#30203c' : eq ? '#4a1c1c' : '#1e4620', 0.95);
            r.text(active ? 'IN USO' : cur.slot === 'weapon' ? `[${g.input.prompt('equip')}] Impugna` : eq ? `[${g.input.prompt('equip')}] Rimuovi` : `[${g.input.prompt('equip')}] Equipaggia`, 565, 386, { size: 13, align: 'center', color: '#fff', bold: true });
          }
        }
      } else {
        const keys = Array.from(g.loreFound);
        if (keys.length === 0) {
          r.text('Nessuna cronaca scoperta. Esamina le stele viola nel mondo!', 480, 250, { size: 14, align: 'center', color: '#9c8ab8' });
        } else {
          keys.slice(-6).forEach((lk, k) => {
            const entry = LORE.codex[lk], y = 128 + k * 52;
            if (entry) {
              r.text(`• ${entry.title}`, 120, y, { size: 13, color: '#ffd54f', bold: true });
              r.wrap(entry.text, 132, y + 16, 710, 15, { size: 11, color: '#ccc' });
            }
          });
        }
      }
      r.text('Anima: ' + g.soul.label + '   ·   [' + g.input.prompt('up') + '/' + g.input.prompt('down') + '] Seleziona   [' + g.input.prompt('equip') + '] Equipaggia   [' + g.input.prompt('left') + '/' + g.input.prompt('right') + '] Scheda   [' + g.input.prompt('inventory') + '/' + g.input.prompt('close') + '] Chiudi', 480, 456, { align: 'center', size: 11, color: '#8a7aa8' });
      });
    }

    if (this.mapOpen) {
      r.ui(480, 270, () => AsciiFX.medievalMap(r, g, this.zoneId, this.mapSel, this.t));
    }
    if (this.trialOffer) {
      r.ui(480, 270, () => {
      const tier = (Number(g.tutBossTrialWins) || 0) + 1;
      r.rect(0, 0, U.W, U.H, '#030208', 0.78);
      r.rect(165, 122, 630, 300, '#0c0914', 0.97);
      AsciiFX.box(r, 165, 122, 630, 300, '#a98add', 0.9, 'ANIMA DELLA PROVA');
      AsciiFX.art(r, 'soul', 480, 202, { size: 7, color: '#d8c6ff', alpha: 0.9, glow: '#9c6bff', t: this.t });
      r.text(`RISONANZA ${tier}`, 480, 247, { size: 17, align: 'center', color: '#e4d8ff', bold: true });
      r.wrap('«La sua lama non ricorda la sconfitta. Ogni ritorno le insegna soltanto a colpire più a fondo.»', 225, 273, 510, 18, { size: 13, color: '#c9bed8' });
      r.rect(245, 318, 230, 54, this.trialSel === 0 ? '#3d2856' : '#17111f', 0.96);
      r.rect(485, 318, 230, 54, this.trialSel === 1 ? '#3d2856' : '#17111f', 0.96);
      AsciiFX.box(r, 245, 318, 230, 54, this.trialSel === 0 ? '#d8c6ff' : '#665879', 0.8);
      AsciiFX.box(r, 485, 318, 230, 54, this.trialSel === 1 ? '#d8c6ff' : '#665879', 0.8);
      r.text('AFFRONTA LA PROVA', 360, 351, { size: 13, align: 'center', color: '#fff', bold: this.trialSel === 0 });
      r.text('RINUNCIA', 600, 351, { size: 13, align: 'center', color: '#fff', bold: this.trialSel === 1 });
      r.text('Ricompense in essenze: una sola volta per ciascuno dei primi cinque livelli.', 480, 394, { size: 10, align: 'center', color: '#a99db5' });
      r.text('←/→ Seleziona · Invio/E Conferma · Esc Chiudi', 480, 408, { size: 10, align: 'center', color: '#8a7aa8' });
      });
    }
    if (this.bossIntro) this.drawBossIntro(r);
  }
}
