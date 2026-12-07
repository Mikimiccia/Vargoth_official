// Classe base dei boss. Le mosse sono generatori: "yield n" = aspetta n secondi.
// Per creare un boss nuovo: estendi Boss, scegli i colori/sprite e restituisci l'elenco di mosse in `moves`.
class Boss extends Entity {
  constructor(o) {
    super(800, 290, o.r || 34);
    Object.assign(this, { key: o.key, name: o.name, emotion: o.emotion, color: o.color, maxHp: o.hp, power: o.power || 10,
      armor: o.armor || 0, resistances: o.resistances || {},
      contactDmg: 14, variant: o.variant, hit: 0, winding: false, fade: false, wait: 1.0, hazards: [], telegraph: null,
      _raged: false, trail: [], orbitOrbs: [], deathStarted: false, deathElapsed: 0, deathDuration: 2.2, deathParticleTimer: 0 });
    this.hp = this.maxHp; this.img = Assets.bossSprite(o.key, o.color, o.variant); this.co = this.brain();
  }
  get rage() { return this.hp < this.maxHp * .5; }
  get moves() { return ['ring', 'aimed']; }
  takeDamage(d, scene, type = 'physical') {
    if (this.dead) return 0;
    const reduction = Math.max(type === 'physical' ? this.armor : 0, this.resistances[type] || 0);
    const amount = Math.max(1, Math.round(d * (1 - reduction)));
    const applied = Math.min(this.hp, amount);
    this.hp -= amount; this.hit = .1;
    if (this.hp <= 0) { this.hp = 0; this.beginDeath(scene); }
    return applied;
  }
  beginDeath(scene) {
    if (this.deathStarted) return;
    this.dead = true;
    this.deathStarted = true;
    this.deathElapsed = 0;
    this.vx = this.vy = 0;
    this.winding = false;
    this.telegraph = null;
    this.hazards = [];
    this.orbitOrbs = [];
    this.trail = [];
    this.scene = scene || this.scene;
    if (scene) {
      scene.shake = Math.max(scene.shake || 0, 7);
      if (scene.projectiles) for (const q of scene.projectiles) if (q.owner === 'boss') q.dead = true;
      if (scene.fx) {
        scene.fx.ring(this.x, this.y, this.r * 3.2, ['#', '*', '+', '!'], this.color, 1.1, 38);
        scene.fx.ring(this.x, this.y, this.r * 2.1, ['✦', '.', ':'], '#d8c6ff', 1.4, 28);
        scene.fx.burst(this.x, this.y, 52, ['#', '*', '@', '+', '~', '!'], this.color, 220, 18, 1.4, 48);
        scene.fx.burst(this.x, this.y, 24, ['✦', '*', '+', '·'], '#d8c6ff', 150, 16, 1.1, 28);
        scene.fx.popup(this.x, this.y - this.r - 22, 'ANIMA SPEZZATA', '#d8c6ff', 17);
      }
    }
  }
  updateDeath(dt, scene) {
    if (!this.deathStarted) this.beginDeath(scene);
    this.scene = scene || this.scene;
    this.deathElapsed = Math.min(this.deathDuration, this.deathElapsed + dt);
    this.deathParticleTimer -= dt;
    if (scene && scene.fx && this.deathElapsed < this.deathDuration && this.deathParticleTimer <= 0) {
      this.deathParticleTimer = 0.075;
      const a = Math.random() * Math.PI * 2, d = Math.random() * this.r;
      const speed = 28 + this.deathElapsed * 34;
      scene.fx.spawn(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, Math.cos(a) * speed, Math.sin(a) * speed - 16,
        Math.random() < 0.5 ? '*' : '+', Math.random() < 0.45 ? '#d8c6ff' : this.color, 14, 0.5);
    }
  }
  update(dt, scene) {
    if (this.dead) { this.updateDeath(dt, scene); return; }
    this.scene = scene; this.hit -= dt; this.wait -= dt;
    if (this.rage && !this._raged) {
      this._raged = true;
      scene.shake = Math.max(scene.shake, 10);
      if (scene.fx) {
        scene.fx.ring(this.x, this.y, this.r * 3.4, ['✦', '*', '#', '!'], this.color, 0.65, 28);
        scene.fx.burst(this.x, this.y, 26, ['*', '+', '◇', '#'], this.color, 210, 17, 0.75);
        scene.fx.popup(this.x, this.y - this.r - 18, this.tutorial ? 'RISVEGLIO DEL CUSTODE!' : 'FASE II!', this.color, 17);
      }
    }
    if (this.wait <= 0) this.wait = this.co.next().value || 0;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const B = scene.arenaBounds || scene.bounds;
    const nx = U.clamp(this.x, B.x0 + 25, B.x1 - 25), ny = U.clamp(this.y, B.y0 + 25, B.y1 - 25);
    if (nx !== this.x || ny !== this.y) this.vx = this.vy = 0;
    this.x = nx; this.y = ny;
    if (Math.hypot(this.vx, this.vy) > 120) {
      this.trail.push({ x: this.x, y: this.y, a: 0.45 });
      if (this.trail.length > 7) this.trail.shift();
    }
    for (const tr of this.trail) tr.a -= dt * 1.9;
    this.trail = this.trail.filter(tr => tr.a > 0.02);
    for (const ob of this.orbitOrbs) ob.ang += ob.sp * dt;
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t <= 0) {
        for (let k = 0; k < 6; k++) this.shoot(k * Math.PI / 3, 150, 0, h.x, h.y, 6);
        if (U.dist(h, scene.player) < h.r + scene.player.r) scene.player.takeDamage(this.power * 1.2, scene);
        if (scene.fx) { scene.fx.burst(h.x, h.y, 12, ['^', '*', '#', '!'], this.color, 130, 16, 0.5); scene.fx.ring(h.x, h.y, h.r * 1.4, ['*', '+', '~'], this.color, 0.35, 12); }
      }
    }
    this.hazards = this.hazards.filter(h => h.t > 0);
    if (scene.fx) {
      if (this.winding && Math.random() < 0.35) scene.fx.spawn(this.x + (Math.random() - .5) * this.r * 2, this.y + (Math.random() - .5) * this.r * 2, 0, -35, '!', '#ff5252', 15, 0.3);
      if (Math.hypot(this.vx, this.vy) > 100 && Math.random() < 0.65) scene.fx.spawn(this.x, this.y, 0, 0, ['~', '#', '>'][Math.floor(Math.random() * 3)], this.color, 15, 0.25);
    }
  }
  shoot(ang, sp = 180, homing = 0, x = this.x, y = this.y, r = 7) { this.scene.add(new Projectile(x, y, ang, sp, this.power, 'boss', this.color, r, homing)); }
  aim() { return U.ang(this, this.scene.player); }
  *brain() { while (true) { const m = this.moves; yield* this['m_' + m[(Math.random() * m.length) | 0]](); yield this.rage ? .5 : 1; } }
  // ---- libreria di mosse ----
  *m_ring() { for (let k = 0; k < 3; k++) { const n = this.rage ? 18 : 12; for (let i = 0; i < n; i++) this.shoot(k * .3 + i * 2 * Math.PI / n, 150 + k * 20); yield .6; } }
  *m_aimed() { for (let k = 0; k < 4; k++) { const a = this.aim(); for (let s = -1; s <= 1; s++) this.shoot(a + s * .22, 260); yield this.rage ? .25 : .4; } }
  *m_spiral() { for (let i = 0; i < 28; i++) { this.shoot(i * .55, 190); if (this.rage) this.shoot(i * .55 + Math.PI, 190); yield .07; } }
  *m_charge() { this.winding = true; if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 8, '!!', '#ff5252', 18); yield .6; this.winding = false; const a = this.aim(); this.vx = Math.cos(a) * 430; this.vy = Math.sin(a) * 430; yield .55; this.vx = this.vy = 0; yield .3; }
  *m_teleport() {
    const B = this.scene.arenaBounds || this.scene.bounds;
    this.fade = true; if (this.scene?.fx) this.scene.fx.burst(this.x, this.y, 12, ['*', '~', ':', '.'], this.color, 120, 15, 0.4); yield .35;
    this.x = U.rand(B.x0 + 90, B.x1 - 90); this.y = U.rand(B.y0 + 70, B.y1 - 70);
    this.fade = false; if (this.scene?.fx) this.scene.fx.burst(this.x, this.y, 12, ['*', '~', '+', '.'], this.color, 120, 15, 0.4); yield .25; yield* this.m_aimed();
  }
  *m_homing() { for (let i = 0; i < 3; i++) { this.shoot(this.aim() + (i - 1) * .8, 120, 1.6, this.x, this.y, 9); yield .35; } yield 1.2; }
  *m_rain() {
    const B = this.scene.arenaBounds || this.scene.bounds;
    for (let i = 0; i < 14; i++) { this.shoot(Math.PI / 2, U.rand(170, 260), 0, U.rand(B.x0 + 30, B.x1 - 30), B.y0 + 10); yield .14; }
  }
  *m_cross() {
    for (let k = 0; k < 4; k++) {
      const off = k * (Math.PI / 4);
      for (let arm = 0; arm < 4; arm++) for (let d = 0; d < 3; d++) this.shoot(off + arm * Math.PI / 2, 160 + d * 45);
      if (this.scene?.fx) this.scene.fx.ring(this.x, this.y, this.r + 24, ['+', 'x', '*'], this.color, 0.3, 8);
      yield this.rage ? .32 : .45;
    }
  }
  *m_nova() {
    this.winding = true;
    if (this.scene?.fx) { this.scene.fx.ring(this.x, this.y, 85, ['<', '>', '*'], this.color, 0.5, 16); this.scene.fx.popup(this.x, this.y - this.r - 12, 'NOVA!', this.color, 16); }
    yield .55; this.winding = false;
    for (let w = 0; w < 2; w++) {
      const n = this.rage ? 20 : 14;
      for (let i = 0; i < n; i++) this.shoot(w * 0.2 + i * 2 * Math.PI / n, 175 + w * 40);
      if (this.scene?.fx) this.scene.fx.ring(this.x, this.y, 120, ['#', '*', '@', '~'], this.color, 0.45, 22);
      yield .3;
    }
  }
  *m_pillars() {
    const p = this.scene.player, B = this.scene.arenaBounds || this.scene.bounds, count = this.rage ? 5 : 3;
    for (let k = 0; k < count; k++) {
      const tx = k === 0 ? p.x : U.clamp(p.x + U.rand(-180, 180), B.x0 + 50, B.x1 - 50);
      const ty = k === 0 ? p.y : U.clamp(p.y + U.rand(-140, 140), B.y0 + 50, B.y1 - 50);
      this.hazards.push({ x: tx, y: ty, r: 36, t: 0.9, max: 0.9 });
    }
    yield .95;
  }
  *m_snipe() {
    const a = this.aim();
    this.telegraph = { x0: this.x, y0: this.y, x1: this.x + Math.cos(a) * 520, y1: this.y + Math.sin(a) * 520 };
    yield .5; this.telegraph = null;
    for (let k = 0; k < 5; k++) { this.shoot(a + (k - 2) * 0.04, 380, 0, this.x, this.y, 6); yield .06; }
    yield .35;
  }
  *m_fan() {
    for (let k = 0; k < 3; k++) {
      const a = this.aim();
      for (let s = -2; s <= 2; s++) this.shoot(a + s * 0.17, 230 + k * 20);
      yield this.rage ? .22 : .32;
    }
  }
  *m_sweep() {
    this.winding = true;
    if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 10, 'ARCO!', this.color, 14);
    yield .32; this.winding = false;
    const base = this.aim(), N = 11;
    for (let i = 0; i < N; i++) {
      const off = (i / (N - 1) - 0.5) * 1.65;
      this.shoot(base + off, 215, 0, this.x, this.y, 6);
      yield .045;
    }
    if (this.rage) {
      yield .18;
      const b2 = this.aim();
      for (let i = N - 1; i >= 0; i--) {
        const off = (i / (N - 1) - 0.5) * 1.65;
        this.shoot(b2 + off, 235, 0, this.x, this.y, 6);
        yield .04;
      }
    }
    yield .3;
  }
  *m_slam() {
    this.winding = true;
    if (this.scene?.fx) {
      this.scene.fx.popup(this.x, this.y - this.r - 12, 'SCHIANTO!', '#ff8a65', 15);
      this.scene.fx.ring(this.x, this.y, this.r + 36, ['!', '*', '#'], '#ff8a65', 0.45, 14);
    }
    yield .52; this.winding = false;
    const a = this.aim(), sp = Math.min(360, U.dist(this, this.scene.player) * 1.4);
    this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp;
    yield .38; this.vx = this.vy = 0;
    this.scene.shake = Math.max(this.scene.shake, 11);
    const n = this.rage ? 14 : 10;
    for (let i = 0; i < n; i++) this.shoot(i * 2 * Math.PI / n, 185, 0, this.x, this.y, 7);
    if (this.scene?.fx) {
      this.scene.fx.ring(this.x, this.y, 150, ['#', '*', '@', '~'], this.color, 0.5, 24);
      this.scene.fx.burst(this.x, this.y, 18, ['^', '*', '#'], this.color, 180, 16, 0.5);
    }
    if (U.dist(this, this.scene.player) < 105) this.scene.player.takeDamage(this.power * 1.25, this.scene);
    yield .45;
  }
  *m_orbitBurst() {
    const n = this.rage ? 7 : 5, rad = this.r + 24;
    this.orbitOrbs = [];
    for (let i = 0; i < n; i++) this.orbitOrbs.push({ ang: i * 2 * Math.PI / n, rad, sp: 3.8 });
    this.winding = true;
    if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'LAME!', this.color, 15);
    yield .65; this.winding = false;
    while (this.orbitOrbs.length) {
      const ob = this.orbitOrbs.shift();
      const ox = this.x + Math.cos(ob.ang) * ob.rad, oy = this.y + Math.sin(ob.ang) * ob.rad * 0.75;
      const a = U.ang({ x: ox, y: oy }, this.scene.player);
      this.shoot(a, 270, 0, ox, oy, 7);
      if (this.scene?.fx) this.scene.fx.burst(ox, oy, 4, ['*', '✦'], this.color, 70, 12, 0.25);
      yield .1;
    }
    yield .35;
  }
  drawAuraAndTrail(r, t) {
    for (const tr of this.trail) r.circle(tr.x, tr.y, this.r * 0.85, this.color, tr.a * 0.35, 10);
    for (const ob of this.orbitOrbs) {
      const ox = this.x + Math.cos(ob.ang) * ob.rad, oy = this.y + Math.sin(ob.ang) * ob.rad * 0.75;
      r.circle(ox, oy, 7, this.color, 0.9, 14);
      r.circle(ox, oy, 3, '#fff', 0.9);
    }
    if (this.rage) r.arc(this.x, this.y + 4, this.r + 14 + Math.sin(t * 8) * 3, 0, Math.PI * 2, this.color, 0.38);
  }
  draw(r) {
    if (this.dead) {
      const progress = U.clamp(this.deathElapsed / this.deathDuration, 0, 1);
      if (progress >= 1) return;
      const alpha = Math.pow(1 - progress, 1.25), lift = progress * this.r * 0.8;
      const pulse = 0.75 + Math.sin(performance.now() / 1000 * 8) * 0.12;
      r.ellipse(this.x, this.y + this.r * 0.8, this.r * 0.9 * (1 - progress * 0.35), this.r * 0.3, '#000', alpha * 0.45);
      r.circle(this.x, this.y - this.r * 0.35 - lift, this.r * (0.65 + progress * 0.4), this.color, alpha * 0.16, 22);
      r.arc(this.x, this.y - lift, this.r * (0.8 + progress * 0.4), 0, Math.PI * 2, '#d8c6ff', pulse * alpha * 0.7);
      const flipX = this.scene?.player ? this.scene.player.x < this.x : this.vx < -10;
      const real = this.key + '_q34';
      const img = Assets.img(real) || Assets.img(this.key + '_front') || this.img;
      const size = this.r * (1 - progress * 0.28);
      if (img !== this.img) r.spriteFit(img, this.x, this.y + this.r - lift, size * 3.6, { alpha: alpha * 0.82, rot: progress * 0.12, flipX });
      else r.sprite(this.img, this.x, this.y - lift, size * 2.9, { alpha: alpha * 0.82, rot: progress * 0.12, flipX });
      if (progress > 0.25) AsciiFX.art(r, 'soul', this.x, this.y - this.r - lift - 12, {
        size: 3 + progress * 7, color: '#d8c6ff', alpha: Math.min(0.9, progress), glow: '#c6a9ff',
        t: performance.now() / 1000, wave: 1.2
      });
      return;
    }
    const t = performance.now() / 1000;
    const bob = Math.sin(t * 2.6) * 4;
    const lean = Math.hypot(this.vx, this.vy) > 80 ? Math.cos(Math.atan2(this.vy, this.vx)) * 0.14 : 0;
    const flipX = this.scene?.player ? this.scene.player.x < this.x : this.vx < -10;
    r.ellipse(this.x, this.y + this.r, this.r * .9, this.r * .3, '#000', .5);
    this.drawAuraAndTrail(r, t);
    const j = this.winding ? (Math.random() - .5) * 6 : 0;
    const real = this.key + '_q34';
    const img = Assets.img(real) || Assets.img(this.key + '_front') || this.img;
    if (img !== this.img) r.spriteFit(img, this.x + j, this.y + this.r + bob, this.r * 3.6, { alpha: this.fade ? .3 : (this.hit > 0 ? .65 : 1), rot: lean, flipX });
    else r.sprite(this.img, this.x + j, this.y + bob, this.r * 2.9, { alpha: this.fade ? .3 : 1, rot: lean, flipX });
    if (this.winding) r.circle(this.x, this.y - this.r * 0.4, this.r + 10, '#f00', .25);
    if (this.hit > 0) r.circle(this.x, this.y - this.r * 0.4, this.r, '#fff', .45);
  }
}
