// Base per le scene giocabili: camera, particelle, HUD comune, fiaschette e scorciatoie tastiera.
class ArenaScene {
  constructor(game) {
    this.game = game; this.player = game.player; this.projectiles = []; this.enemies = []; this.boss = null;
    this.shake = 0; this.t = 0; this.cam = { x: 0, y: 0 };
    this.bounds = { x0: 40, y0: 70, x1: 920, y1: 490 };
    this.fx = new AsciiFX.Particles();
  }
  add(p) { this.projectiles.push(p); }
  updateBase(dt) {
    this.t += dt; this.player.update(dt, this);
    this.projectiles.forEach(p => p.update(dt, this));
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - 40 * dt);
  }
  floor(r, a, b) {
    const x0 = Math.floor(this.cam.x / 60) * 60, y0 = Math.floor(this.cam.y / 60) * 60;
    for (let y = y0; y < this.cam.y + U.H + 60; y += 60)
      for (let x = x0; x < this.cam.x + U.W + 60; x += 60)
        r.rect(x, y, 60, 60, (((x + y) / 60) & 1) ? a : b);
  }
  draw(r) {
    r.cam = this.cam;
    if (!r.noWorld) {
      const sx = (Math.random() - .5) * this.shake, sy = (Math.random() - .5) * this.shake;
      r.beginWorld(sx, sy);
      this.drawWorld(r);
      r.endWorld();
      r.vignette(0.38);
    }
    this.fx.draw(r);
    this.drawHud(r); this.drawOverlay(r);
  }
  drawWorld(r) {}
  drawOverlay(r) {}
  drawHud(r) {
    const p = this.player, s = this.game.soul;
    if (!this.particlesOn || this.particlesOn()) AsciiFX.soulEdges(r, this.t, s);
    const input = this.game.input;
    const flasks = p.estusOwned ? `   Fiaschette [${input.gpActive ? input.prompt('flask') : 'F'}]: ${p.flasks}/${p.maxFlasks}` : '';
    const weapon = ITEMS[p.weaponKey], load = `${p.equippedLoad.toFixed(1)}/${p.maxLoad.toFixed(1)}`;
    r.bar(20, 14, 220, 14, p.hp / p.maxHp, '#e53935'); r.text(`HP ${Math.ceil(p.hp)}/${p.maxHp}`, 26, 25, { size: 11 });
    r.bar(20, 33, 220, 8, p.energy / p.maxEnergy, '#42a5f5');
    r.text(`MANA ${Math.ceil(p.energy)}/${p.maxEnergy}`, 26, 51, { size: 9, color: '#90caf9' });
    r.bar(20, 57, 220, 8, p.stamina / p.maxStamina, '#66bb6a');
    r.text(`STAMINA ${Math.ceil(p.stamina)}/${p.maxStamina}`, 26, 70, { size: 9, color: '#9be09f' });
    r.text(`Lv.${p.level} · ${s.label}`, 20, 83, { size: 11, color: s.glow });
    r.text(`Anime/Essenze: ${p.essence}${flasks}`, 20, 99, { size: 11, color: '#ffd54f' });
    r.text(input.gpActive
      ? `[${input.prompt('nova')}] Onda: ${p.novaCd > 0 ? p.novaCd.toFixed(1) + 's' : (p.energy >= 40 ? 'PRONTA' : '40 EN')}   [${input.prompt('map')}] Mappa   [${input.prompt('inventory')}] Diario`
      : `[Q] Onda: ${p.novaCd > 0 ? p.novaCd.toFixed(1) + 's' : (p.energy >= 40 ? 'PRONTA' : '40 EN')}   [N] Mappa   [I] Diario`, 20, 115, { size: 10, color: p.novaCd <= 0 && p.energy >= 40 ? '#80d8ff' : '#aaa' });
    r.text(`[M] Mix ASCII: ${AsciiFX.enabled ? 'ON' : 'OFF'}`, 940, 24, { size: 11, align: 'right', color: AsciiFX.enabled ? '#d8b4ff' : '#777', bold: AsciiFX.enabled });
    r.text(`${weapon ? weapon.name : 'Senz’arma'} +${p.weaponLevel} · Carico ${load}`, 940, 42, { size: 9, align: 'right', color: '#d8c8ff' });
  }
}
