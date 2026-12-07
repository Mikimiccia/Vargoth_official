class Rabbia extends Boss {
  constructor() { super({ key: 'rabbia', name: 'Rabbia', emotion: 'La collera che consuma', color: '#d32f2f', hp: 520, variant: 'horns', armor: 0.12, resistances: { magic: 0.1 } }); }
  get moves() { return this.rage ? ['charge', 'slam', 'nova', 'spiral', 'snipe', 'sweep'] : ['charge', 'slam', 'ring', 'aimed', 'snipe']; }
}
class Paura extends Boss {
  constructor() { super({ key: 'paura', name: 'Paura', emotion: 'Il terrore di muoversi', color: '#7e57c2', hp: 620, variant: 'eye', armor: 0.05, resistances: { magic: 0.18, holy: 0.12 } }); }
  get moves() { return this.rage ? ['teleport', 'pillars', 'orbitBurst', 'rain', 'cross'] : ['teleport', 'aimed', 'rain', 'pillars', 'sweep']; }
}
class Invidia extends Boss {
  constructor() { super({ key: 'invidia', name: 'Invidia', emotion: 'La fame di ciò che non hai', color: '#43a047', hp: 720, variant: 'mask', armor: 0.15, resistances: { magic: 0.08, holy: 0.12 } }); }
  get moves() { return this.rage ? ['homing', 'orbitBurst', 'cross', 'teleport', 'fan', 'snipe'] : ['homing', 'ring', 'teleport', 'fan', 'sweep']; }
}
class Avidita extends Boss {
  constructor() { super({ key: 'avidita', name: 'Avidità', emotion: 'Il vuoto che non si colma', color: '#f9a825', hp: 680, variant: 'horns', armor: 0.1, resistances: { magic: 0.08, holy: 0.05 } }); }
  get moves() { return this.rage ? ['spiral', 'slam', 'orbitBurst', 'snipe', 'pillars', 'charge', 'nova'] : ['fan', 'ring', 'snipe', 'spiral', 'sweep']; }
}
class ReginaRose extends Boss {
  constructor() { super({ key: 'regina_rose', name: 'Regina delle Rose', emotion: 'La corona che non appassisce', color: '#c2185b', hp: 1050, power: 12, r: 42, variant: 'halo', armor: 0.12, resistances: { magic: 0.1 } }); }
  get moves() { return this.rage ? ['spiral', 'sweep', 'orbitBurst', 'teleport', 'nova', 'charge'] : ['ring', 'aimed', 'fan', 'sweep', 'teleport']; }
}
class DruidaCorazzata extends Boss {
  constructor() { super({ key: 'druida_corazzato', name: 'Druida Corazzata', emotion: 'La foresta che rifiuta di cadere', color: '#82964c', hp: 780, power: 11, r: 42, variant: 'mask', armor: 0.2, resistances: { magic: 0.1 } }); }
  get moves() { return this.rage ? ['slam', 'nova', 'fan', 'sweep', 'pillars'] : ['charge', 'slam', 'ring', 'fan', 'pillars']; }
}
// Boss finali: ne appare uno solo, in base alla corruzione (>=75 oscuro, <=25 luminoso, altrimenti equilibrio)
class ReOscuro extends Boss {
  constructor() { super({ key: 're_oscurita', name: 'Vaelgrim, il Senza Volto', emotion: 'La tua corruzione fatta carne', color: '#4a148c', hp: 1200, power: 13, r: 44, variant: 'horns', armor: 0.2, resistances: { magic: 0.18, holy: 0.12 } }); }
  get moves() { return ['charge', 'slam', 'nova', 'pillars', 'snipe', 'spiral', 'homing', 'orbitBurst']; }
}
class AngeloLuce extends Boss {
  constructor() { super({ key: 'angelo_luce', name: 'Serathiel, la Regina Annegata', emotion: 'La prova della purezza', color: '#ffd54f', hp: 1200, power: 13, r: 44, variant: 'halo', armor: 0.08, resistances: { magic: 0.12, holy: 0.2 } }); }
  get moves() { return ['rain', 'cross', 'nova', 'pillars', 'teleport', 'ring', 'sweep', 'orbitBurst']; }
}
class OmbraEquilibrio extends Boss {
  constructor() { super({ key: 'ombra_equilibrio', name: 'Mordrath, il Padre delle Radici', emotion: 'Luce e buio in bilico', color: '#90a4ae', hp: 1000, power: 12, r: 40, variant: 'mask', armor: 0.14, resistances: { magic: 0.14, holy: 0.14 } }); }
  get moves() { return ['charge', 'slam', 'cross', 'snipe', 'pillars', 'nova', 'homing', 'teleport', 'sweep', 'orbitBurst']; }
}
class TutBoss extends Boss {
  // Custode della Soglia: cavaliere oscuro solitario, con una seconda fase.
  constructor() {
    super({ key: 'tut_boss', name: 'Custode della Soglia', emotion: 'La prova del risveglio', color: '#87313a', hp: 600, power: 11, r: 38, variant: 'mask', armor: 0.18, resistances: { magic: 0.1, holy: 0.1 } });
    this.tutorial = true;
    this.contactDmg = 0;
    this.attackType = null; this.attackPhase = null; this.attackAngle = 0;
    this.attackRange = 0; this.attackArc = 0; this.lastMelee = null;
    this.phaseT = 0;
    this.phaseTwo = false; this.phaseTransition = 0; this.phaseFxTimer = 0;
    this.airborne = 0; this.introPose = 1; this.introSwordLift = 1; this.introHeadLift = 1;
  }
  get rage() { return this.phaseTwo; }
  get moves() { return ['horizontal', 'overhead', 'combo', 'thrust', 'heavy', 'spin', 'leapSlam', 'chargeHeavy', 'heavyCombo']; }
  beginSecondPhase(scene) {
    this.phaseTwo = true;
    this._raged = true;
    this.phaseTransition = 2.25;
    this.phaseFxTimer = 0;
    this.vx = this.vy = 0;
    this.airborne = 0;
    this.attackType = this.attackPhase = null;
    this.winding = false;
    scene.shake = Math.max(scene.shake || 0, 10);
    if (scene.fx) {
      scene.fx.ring(this.x, this.y, this.r * 4.2, ['!', '#', '@', '*'], '#17191d', 0.85, 38);
      scene.fx.burst(this.x, this.y, 36, ['#', '*', '!', '+'], '#87313a', 230, 20, 1.05);
      scene.fx.burst(this.x, this.y, 18, ['~', '.', '+'], '#292b30', 100, 14, 0.8);
      scene.fx.popup(this.x, this.y - this.r - 22, 'LA VERA FEROCIA!', '#b84b54', 18);
    }
    if (window.AudioFX) {
      AudioFX.tone(58, 1.65, 'sawtooth', 0.1, 24);
      AudioFX.tone(116, 0.9, 'triangle', 0.06, 42);
    }
  }
  update(dt, scene) {
    this.scene = scene;
    if (this.dead) { this.updateDeath(dt, scene); return; }
    if (!this.phaseTwo && this.hp <= this.maxHp * 0.4) this.beginSecondPhase(scene);
    if (this.phaseTransition > 0) {
      this.hit = Math.max(0, this.hit - dt);
      this.phaseTransition = Math.max(0, this.phaseTransition - dt);
      this.phaseFxTimer -= dt;
      if (this.phaseFxTimer <= 0 && scene.fx) {
        this.phaseFxTimer = 0.12;
        const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * this.r;
        scene.fx.spawn(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, Math.cos(a) * 18, -35 - Math.random() * 35, Math.random() < 0.5 ? '*' : '+', '#79212a', 13, 0.42);
      }
      if (this.phaseTransition === 0) {
        this.co = this.brain();
        this.wait = 0;
      }
      return;
    }
    this.phaseT += dt;
    super.update(dt, scene);
  }
  setAttackPhase(type, phase, angle, range, arc) {
    this.attackType = type; this.attackPhase = phase; this.phaseT = 0;
    this.attackAngle = angle; this.attackRange = range; this.attackArc = arc;
    this.winding = phase === 'windup';
  }
  resolveMelee(angle, range, halfArc, damage) {
    const p = this.scene.player, dist = U.dist(this, p), toward = U.ang(this, p);
    if (dist <= range + p.r && Math.abs(U.angDiff(toward, angle)) <= halfArc) {
      const dealt = Math.round(damage * (this.phaseTwo ? 1.08 : 1));
      p.takeDamage(dealt, this.scene);
      if (this.scene.fx) this.scene.fx.popup(p.x, p.y - p.r - 14, `-${dealt}`, '#ff8a80', 14);
    }
    this.scene.shake = Math.max(this.scene.shake || 0, damage > 20 ? 8 : 4);
    if (this.scene.fx) this.scene.fx.slashArc(this.x, this.y, angle, range, '#ff8a80', damage > 20);
  }
  // La distanza determina la famiglia di mosse; ogni attacco conserva telegrafo e recupero.
  *brain() {
    while (true) {
      const p = this.scene.player, dist = U.dist(this, p), angle = this.aim();
      if (dist > 300) {
        this.attackType = null; this.attackPhase = null; this.winding = false;
        const chaseSpeed = this.phaseTwo ? 190 : 155;
        this.vx = Math.cos(angle) * chaseSpeed; this.vy = Math.sin(angle) * chaseSpeed;
        yield 0.16; continue;
      }
      if (dist > 205) {
        this.vx = this.vy = 0;
        yield* (Math.random() < (this.phaseTwo ? 0.78 : 0.58) ? this.m_leapSlam() : this.m_chargeHeavy());
        yield this.phaseTwo ? 0.3 + Math.random() * 0.14 : 0.58 + Math.random() * 0.16;
        continue;
      }
      if (dist > 138) {
        const approachSpeed = this.phaseTwo ? 175 : 120;
        this.vx = Math.cos(angle) * approachSpeed; this.vy = Math.sin(angle) * approachSpeed;
        yield this.phaseTwo ? 0.12 : 0.18;
        this.vx = this.vy = 0;
        continue;
      }
      this.vx = this.vy = 0;
      const reach = { horizontal: 116, overhead: 120, combo: 110, thrust: 190, heavy: 136, spin: 124, leapSlam: 330, chargeHeavy: 290, heavyCombo: 138 };
      const pool = this.moves.filter(m => dist <= reach[m]);
      let candidates = pool.filter(m => m !== this.lastMelee);
      if (dist < 78) candidates = candidates.filter(m => ['spin', 'combo', 'horizontal', 'heavyCombo', 'overhead'].includes(m));
      else if (dist > 155) candidates = candidates.filter(m => ['thrust', 'leapSlam', 'chargeHeavy', 'heavy', 'overhead'].includes(m));
      if (!candidates.length) candidates = pool;
      const weights = this.phaseTwo
        ? { horizontal: 1, overhead: 1.1, combo: 2.2, thrust: 1.2, heavy: 1.2, spin: 1.8, leapSlam: 2.1, chargeHeavy: 1.6, heavyCombo: 2.2 }
        : { horizontal: 1.5, overhead: 1.2, combo: 1.2, thrust: 1.1, heavy: 1, spin: 0.8, leapSlam: 0.9, chargeHeavy: 0.9, heavyCombo: 0.55 };
      const total = candidates.reduce((sum, m) => sum + weights[m], 0);
      let roll = Math.random() * total, move = candidates[0];
      for (const candidate of candidates) {
        roll -= weights[candidate];
        if (roll <= 0) { move = candidate; break; }
      }
      this.lastMelee = move;
      yield* this['m_' + move]();
      this.vx = this.vy = 0;
      yield this.phaseTwo ? 0.24 + Math.random() * 0.14 : 0.52 + Math.random() * 0.18;
    }
  }
  *m_horizontal() {
    const angle = this.aim(), range = 104, arc = 0.9;
    this.setAttackPhase('horizontal', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'FENDENTE!', '#ff8a80', 15);
    yield this.phaseTwo ? 0.28 : 0.52;
    this.setAttackPhase('horizontal', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 16);
    yield 0.14;
    this.setAttackPhase('horizontal', 'recovery', angle, range, arc);
    yield 0.52;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_overhead() {
    const angle = this.aim(), range = 108, arc = 0.62;
    this.setAttackPhase('overhead', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'DALL’ALTO!', '#ffd54f', 16);
    yield this.phaseTwo ? 0.38 : 0.68;
    this.setAttackPhase('overhead', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 22);
    yield 0.16;
    this.setAttackPhase('overhead', 'recovery', angle, range, arc);
    yield 0.62;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_combo() {
    const count = Math.random() < 0.35 ? 3 : 2;
    let angle = this.aim();
    for (let k = 0; k < count; k++) {
      const range = 98, arc = 0.95;
      this.setAttackPhase('combo', 'windup', angle, range, arc);
      if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, k === 0 ? 'COMBO!' : 'FENDENTE!', '#ff8a80', 14);
      yield k === 0 ? 0.42 : 0.28;
      angle = this.aim();
      this.setAttackPhase('combo', 'strike', angle, range, arc);
      this.resolveMelee(angle, range, arc, 11);
      yield 0.12;
      this.setAttackPhase('combo', 'recovery', angle, range, arc);
      if (k < count - 1) yield 0.14;
    }
    yield 0.58;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_thrust() {
    const range = 94, arc = 0.58;
    let angle = this.aim();
    this.setAttackPhase('thrust', 'windup', angle, 190, 0.42);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'AFFONDO!', '#ffd54f', 15);
    yield this.phaseTwo ? 0.26 : 0.48;
    angle = this.aim();
    this.setAttackPhase('thrust', 'strike', angle, 190, 0.42);
    this.vx = Math.cos(angle) * 300; this.vy = Math.sin(angle) * 300;
    yield 0.22;
    this.vx = this.vy = 0;
    this.resolveMelee(angle, range, arc, 17);
    yield 0.14;
    this.setAttackPhase('thrust', 'recovery', angle, range, arc);
    yield 0.56;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_heavy() {
    const angle = this.aim(), range = 124, arc = 0.58;
    this.setAttackPhase('heavy', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'COLPO PESANTE!', '#ffd54f', 16);
    yield this.phaseTwo ? 0.48 : 0.82;
    this.setAttackPhase('heavy', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 27);
    yield 0.18;
    this.setAttackPhase('heavy', 'recovery', angle, range, arc);
    yield 0.78;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_spin() {
    const angle = this.aim(), range = 112;
    this.setAttackPhase('spin', 'windup', angle, range, Math.PI);
    if (this.scene.fx) {
      this.scene.fx.popup(this.x, this.y - this.r - 12, 'TURBINE OSCURA!', '#b84b54', 15);
      this.scene.fx.ring(this.x, this.y, range, ['*', '#', '+'], '#87313a', 0.55, 22);
    }
    yield this.phaseTwo ? 0.46 : 0.64;
    this.setAttackPhase('spin', 'strike', angle, range, Math.PI);
    this.resolveMelee(angle, range, Math.PI, this.phaseTwo ? 21 : 18);
    yield 0.18;
    this.setAttackPhase('spin', 'recovery', angle, range, Math.PI);
    yield 0.62;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_leapSlam() {
    let angle = this.aim(), distance = U.dist(this, this.scene.player);
    const approach = Math.min(this.phaseTwo ? 0.62 : 0.54, Math.max(0.24, (distance - 92) / (this.phaseTwo ? 410 : 360)));
    this.setAttackPhase('leapSlam', 'windup', angle, 150, 0.8);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'SALTO DEL CAVALIERE!', '#b84b54', 15);
    yield this.phaseTwo ? 0.34 : 0.5;
    angle = this.aim();
    this.setAttackPhase('leapSlam', 'strike', angle, 145, 0.9);
    this.vx = Math.cos(angle) * (this.phaseTwo ? 360 : 320);
    this.vy = Math.sin(angle) * (this.phaseTwo ? 360 : 320);
    this.airborne = 30;
    yield approach;
    this.vx = this.vy = 0;
    this.setAttackPhase('leapSlam', 'windup', angle, 112, Math.PI);
    this.airborne = 44;
    if (this.scene.fx) this.scene.fx.ring(this.x, this.y, 108, ['!', '*', '#'], '#87313a', 0.75, 28);
    yield this.phaseTwo ? 0.28 : 0.42;
    this.airborne = 0;
    this.setAttackPhase('leapSlam', 'strike', angle, 112, Math.PI);
    this.scene.shake = Math.max(this.scene.shake || 0, 12);
    this.resolveMelee(angle, 112, Math.PI, this.phaseTwo ? 28 : 24);
    if (this.scene.fx) {
      this.scene.fx.ring(this.x, this.y, 142, ['#', '*', '@', '+'], '#87313a', 0.58, 30);
      this.scene.fx.burst(this.x, this.y, 24, ['^', '*', '#', '.'], '#a9444c', 185, 18, 0.65);
    }
    if (window.AudioFX) AudioFX.tone(72, 0.42, 'sawtooth', 0.09, 32);
    yield 0.18;
    this.setAttackPhase('leapSlam', 'recovery', angle, 112, Math.PI);
    yield this.phaseTwo ? 0.58 : 0.82;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_chargeHeavy() {
    let angle = this.aim();
    this.setAttackPhase('chargeHeavy', 'windup', angle, 220, 0.45);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'CARICA!', '#b84b54', 16);
    yield this.phaseTwo ? 0.38 : 0.58;
    angle = this.aim();
    this.setAttackPhase('chargeHeavy', 'strike', angle, 180, 0.5);
    this.vx = Math.cos(angle) * (this.phaseTwo ? 390 : 340);
    this.vy = Math.sin(angle) * (this.phaseTwo ? 390 : 340);
    yield 0.34;
    this.vx = this.vy = 0;
    this.setAttackPhase('chargeHeavy', 'windup', angle, 132, 0.62);
    yield this.phaseTwo ? 0.28 : 0.42;
    this.setAttackPhase('chargeHeavy', 'strike', angle, 132, 0.62);
    this.resolveMelee(angle, 132, 0.62, this.phaseTwo ? 28 : 24);
    yield 0.16;
    this.setAttackPhase('chargeHeavy', 'recovery', angle, 132, 0.62);
    yield this.phaseTwo ? 0.58 : 0.84;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_heavyCombo() {
    yield* this.m_heavy();
    const angle = this.aim(), range = 102, arc = 1.0;
    this.setAttackPhase('heavyCombo', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'RISPOSTA!', '#b84b54', 14);
    yield this.phaseTwo ? 0.22 : 0.34;
    this.setAttackPhase('heavyCombo', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 15);
    yield 0.14;
    this.setAttackPhase('heavyCombo', 'recovery', angle, range, arc);
    yield this.phaseTwo ? 0.48 : 0.68;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  draw(r) {
    if (this.dead) return;
    const t = performance.now() / 1000, g = r.g, rage = this.rage;
    const pose = this.introPose == null ? 1 : this.introPose;
    const bob = pose < 1 ? 0 : Math.sin(t * 2.8) * 5, lean = Math.hypot(this.vx, this.vy) > 80 ? Math.cos(Math.atan2(this.vy, this.vx)) * 0.16 : 0;
    const j = this.winding ? (Math.random() - 0.5) * 5 : 0;
    const coreCol = rage ? '#b13b46' : '#74262e', edgeCol = rage ? '#a64b51' : '#555a60';
    const x = this.x + j, y = this.y + bob - this.airborne;

    // Ombra + cerchio runico sotto i piedi
    r.ellipse(this.x, this.y + this.r + 4, this.r * 1.05, this.r * 0.34, '#000', 0.55);
    this.drawAuraAndTrail(r, t);
    if (this.attackPhase === 'windup') {
      g.save(); g.translate(this.x, this.y);
      if (this.attackType === 'spin' || this.attackType === 'leapSlam') {
        g.beginPath(); g.ellipse(0, 0, this.attackRange, this.attackRange * 0.68, 0, 0, Math.PI * 2);
      } else {
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, this.attackRange, this.attackAngle - this.attackArc, this.attackAngle + this.attackArc); g.closePath();
      }
      g.fillStyle = `rgba(132, 35, 44, ${0.08 + 0.08 * (0.5 + 0.5 * Math.sin(t * 18))})`;
      g.strokeStyle = 'rgba(184, 75, 84, 0.72)'; g.lineWidth = 1.5; g.fill(); g.stroke(); g.restore();
    }

    const ang = this.attackPhase ? this.attackAngle : (Math.hypot(this.vx, this.vy) > 20 ? Math.atan2(this.vy, this.vx) : (this.scene?.player ? U.ang(this, this.scene.player) : Math.PI / 2));
    const dir = (ang >= Math.PI * 0.25 && ang <= Math.PI * 0.75) ? 'd'
      : (ang <= -Math.PI * 0.25 && ang >= -Math.PI * 0.75) ? 'u'
      : (Math.abs(ang) < Math.PI * 0.25) ? 'r' : 'l';
    let sprKey = 'tut_boss_w' + dir + (Math.hypot(this.vx, this.vy) > 15 ? (Math.floor(t * 8) % 5) : 0);
    if (this.attackPhase === 'windup') {
      sprKey = 'tut_boss_a' + dir + (this.phaseT < 0.14 ? 0 : 1);
    } else if (this.attackPhase === 'strike') {
      sprKey = 'tut_boss_a' + dir + (this.phaseT < 0.07 ? 2 : 3);
    } else if (this.attackPhase === 'recovery') {
      sprKey = 'tut_boss_a' + dir + 4;
    }
    const spr = Assets.img(sprKey) || Assets.img('tut_boss_wd0');
    if (spr) {
      const h = 132 * (0.85 + 0.15 * pose);
      r.spriteFit(spr, x, this.y + this.r + 6 - this.airborne, h, { alpha: this.hit > 0 ? 0.65 : 1 });
      if (rage) {
        g.save(); g.globalAlpha = 0.45 + 0.2 * Math.sin(t * 9); g.shadowColor = coreCol; g.shadowBlur = 9; g.fillStyle = '#aa343d';
        for (let k = 0; k < 4; k++) {
          const a = t * 1.8 + k * Math.PI / 2, sx = x + Math.cos(a) * (this.r + 9), sy = y - 5 + Math.sin(a) * 15;
          g.fillRect(sx - 1, sy - 2, 3, 4);
        }
        g.restore();
      }
      if (this.winding) r.arc(x, y - 4, this.r + 12, 0, Math.PI * 2, '#a9444c', 0.55);
      if (this.hit > 0) r.circle(x, y - 6, this.r * 0.9, '#ffffff', 0.45);
      return;
    }

    g.save();
    g.translate(x, y);
    g.rotate(lean);
    g.translate(0, 18 * (1 - pose));
    g.scale(1, 0.76 + 0.24 * pose);

    // Mantello strappato e riflessi d'acciaio scuro
    const wingSpan = rage ? 46 : 38, wingFlap = Math.sin(t * 3.4) * 5;
    for (const s of [-1, 1]) {
      g.fillStyle = rage ? 'rgba(82, 19, 27, 0.52)' : 'rgba(24, 25, 29, 0.72)';
      g.strokeStyle = coreCol; g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(s * 10, -8);
      g.quadraticCurveTo(s * (wingSpan + 6), -26 + wingFlap, s * wingSpan, 14 + wingFlap * 0.5);
      g.lineTo(s * 14, 18); g.closePath(); g.fill(); g.stroke();
    }

    // Mantello lungo fluttuante
    const hem = Math.sin(t * 4.2) * 4;
    const gr = g.createLinearGradient(0, -34, 0, 36);
    gr.addColorStop(0, '#303238'); gr.addColorStop(0.55, '#111215'); gr.addColorStop(1, 'rgba(5, 5, 7, 0.24)');
    g.fillStyle = gr; g.strokeStyle = '#46494f'; g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-18, -16); g.lineTo(18, -16);
    g.lineTo(25 + hem, 32); g.lineTo(10, 25); g.lineTo(0, 35); g.lineTo(-10, 25); g.lineTo(-25 - hem, 32);
    g.closePath(); g.fill(); g.stroke();

    // Spallacci corazzati e torso
    g.fillStyle = '#202226'; g.strokeStyle = '#555960';
    g.beginPath(); g.moveTo(-24, -14); g.lineTo(-12, -22); g.lineTo(12, -22); g.lineTo(24, -14); g.lineTo(18, 6); g.lineTo(-18, 6); g.closePath(); g.fill(); g.stroke();

    // Una sottile fessura cremisi distingue il petto senza illuminare l'armatura.
    g.shadowColor = coreCol; g.shadowBlur = rage ? 11 : 5;
    g.fillStyle = coreCol;
    g.beginPath(); g.moveTo(0, -14); g.lineTo(7, -4); g.lineTo(0, 7); g.lineTo(-7, -4); g.closePath(); g.fill();
    g.fillStyle = '#d1a0a0';
    g.beginPath(); g.moveTo(0, -10); g.lineTo(3, -4); g.lineTo(0, 2); g.lineTo(-3, -4); g.closePath(); g.fill();
    g.shadowBlur = 0;

    // Elmo chiuso, con occhi appena visibili nell'ombra.
    g.save(); g.translate(0, 4 * (1 - this.introHeadLift));
    g.fillStyle = '#17191d'; g.strokeStyle = edgeCol; g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-11, -22); g.lineTo(-18, -42); g.lineTo(-6, -32); g.lineTo(0, -37); g.lineTo(6, -32); g.lineTo(18, -42); g.lineTo(11, -22);
    g.lineTo(8, -16); g.lineTo(-8, -16); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = rage ? '#e09a91' : '#aa6260'; g.shadowColor = coreCol; g.shadowBlur = rage ? 8 : 3;
    g.fillRect(-6, -26, 4, 3); g.fillRect(2, -26, 4, 3);
    g.shadowBlur = 0;
    g.restore();

    // La lama passa da appoggiata al suolo a pronta all'attacco durante il risveglio.
    const dir = this.attackType
      ? (Math.cos(this.attackAngle) < 0 ? -1 : 1)
      : (this.scene?.player && this.scene.player.x < this.x ? -1 : 1);
    let swAng = this.introSwordLift < 1
      ? dir * (1.28 - 1.02 * this.introSwordLift)
      : dir * (0.28 + Math.sin(t * 2.2) * 0.08);
    if (this.attackPhase === 'windup') {
      swAng = this.attackType === 'horizontal' || this.attackType === 'combo' || this.attackType === 'heavyCombo' ? -dir * 1.25
        : this.attackType === 'thrust' ? dir * 0.8 : this.attackType === 'spin' ? -dir * 1.4 : dir * 0.05;
    } else if (this.attackPhase === 'strike') {
      swAng = this.attackType === 'horizontal' || this.attackType === 'combo' || this.attackType === 'heavyCombo' ? dir * 1.3
        : this.attackType === 'thrust' ? dir * 0.55 : this.attackType === 'spin' ? dir * 1.55 : dir * 0.3;
    } else if (this.attackPhase === 'recovery') {
      swAng = dir * 0.72;
    } else if (this.winding) {
      swAng = -dir * 0.55;
    }
    g.save();
    g.translate(dir * 26, this.introSwordLift < 1 ? 10 - this.introSwordLift * 14 : this.attackPhase === 'windup' && (this.attackType === 'overhead' || this.attackType === 'heavy' || this.attackType === 'chargeHeavy' || this.attackType === 'leapSlam') ? -30 : this.winding ? -18 : -4);
    g.rotate(swAng);
    g.shadowColor = coreCol; g.shadowBlur = rage ? 9 : 3;
    g.fillStyle = '#777c82';
    g.beginPath(); g.moveTo(0, -34); g.lineTo(4, -22); g.lineTo(3, 14); g.lineTo(-3, 14); g.lineTo(-4, -22); g.closePath(); g.fill();
    g.fillStyle = '#b0b3b7'; g.fillRect(-1, -28, 1, 37);
    g.fillStyle = '#555960'; g.fillRect(-8, 12, 16, 4);
    g.fillStyle = '#292b2f'; g.fillRect(-2, 16, 4, 9);
    g.restore();

    g.restore();

    if (rage) {
      g.save(); g.globalAlpha = 0.45 + 0.2 * Math.sin(t * 9); g.shadowColor = coreCol; g.shadowBlur = 9; g.fillStyle = '#aa343d';
      for (let k = 0; k < 4; k++) {
        const a = t * 1.8 + k * Math.PI / 2, sx = x + Math.cos(a) * (this.r + 9), sy = y - 5 + Math.sin(a) * 15;
        g.fillRect(sx - 1, sy - 2, 3, 4);
      }
      g.restore();
    }

    if (rage) {
      g.save(); g.globalAlpha = 0.08 + 0.06 * (0.5 + 0.5 * Math.sin(t * 7)); g.strokeStyle = '#a8323c'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(this.x, this.y + 3, this.r + 18, (this.r + 18) * 0.66, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    if (this.winding) r.arc(x, y - 4, this.r + 12, 0, Math.PI * 2, '#a9444c', 0.55);
    if (this.hit > 0) r.circle(x, y - 6, this.r * 0.9, '#ffffff', 0.45);
  }
}
const BOSS_CLASSES = { tut_boss: TutBoss, rabbia: Rabbia, paura: Paura, invidia: Invidia, avidita: Avidita, regina_rose: ReginaRose, druida_corazzato: DruidaCorazzata, final_dark: ReOscuro, final_light: AngeloLuce, final_balance: OmbraEquilibrio };
