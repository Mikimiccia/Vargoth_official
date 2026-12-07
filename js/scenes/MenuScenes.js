class TitleScene {
  constructor(game) { this.game = game; this.t = 0; }
  update(dt) { this.t += dt; }
  draw(r) {
    r.clear('#05000f');
    for (let k = 0; k < 80; k++) r.rect((k * 137) % U.W, (k * 71 + this.t * 8 * (1 + k % 3)) % U.H, 2, 2, '#b388ff', .6);
    r.light(480, 270, 320, '#6a3fa0', 0.2);
    AsciiFX.titleBackdrop(r, this.t);
    AsciiFX.art(r, 'soul', 120, 270, { size: 14, color: '#d8b4ff', glow: '#b388ff', alpha: 0.65, t: this.t, wave: 2 });
    AsciiFX.art(r, 'soul', 840, 270, { size: 14, color: '#ffd54f', glow: '#ffd54f', alpha: 0.55, t: this.t + 1.5, wave: 2 });
    AsciiFX.prop(r, 'deadTree', 220, 480, this.t, '#4e3775', { alpha: 0.55 });
    AsciiFX.prop(r, 'deadTree', 740, 480, this.t, '#4e3775', { alpha: 0.55 });
    r.vignette(0.45);
  }
}

// Scelta dopo ogni boss: purificare (anima più pura) o assorbire (più potere, più oscurità)
class ChoiceScene {
  constructor(game, key, returnZone) { this.game = game; this.key = key; this.returnZone = returnZone; this.L = LORE[key]; this.t = 0; }
  update(dt) {
    this.t += dt;
    const i = this.game.input, tap = i.touchMode && i.mouse.clicked;
    if (i.hit('KeyP') || i.hit('Digit1') || (tap && i.mouse.x < 480)) this.pick('pure');
    else if (i.hit('KeyA') || i.hit('Digit2') || tap) this.pick('dark');
    if (i.gpActive && i.hit('ArrowLeft')) this.pick('pure');
    else if (i.gpActive && i.hit('ArrowRight')) this.pick('dark');
  }
  pick(t) {
    const g = this.game, p = g.player, it = this.L[t];
    g.soul.shift(t === 'pure' ? -20 : 10);
    p.addEssence(60 + g.stage * 20 + (t === 'dark' ? 30 : 0));
    p.items.push({ ...it, key: this.key + '_' + t, sub: t === 'pure' ? 'Reliquia Pura' : 'Reliquia Oscura', equip: t === 'dark' });
    const Z = WORLD_ZONES[this.returnZone];
    g.litBonfires.add(this.returnZone);
    g.bonfire = { zone: this.returnZone, x: Z.bonfire.x, y: Z.bonfire.y + 65 };
    p.heal();
    Save.write(g);
    g.setScene(new CutsceneScene(g, [{ text: `Ottieni: ${it.name}. ${it.lore}`, bg: t === 'pure' ? '#10202e' : '#2a0a1a' }], () => g.setScene(new WorldScene(g, this.returnZone, Z.bonfire.x, Z.bonfire.y + 65)), t));
  }
  draw(r) {
    r.clear('#07000f');
    r.ui(480, 270, () => {
    r.text(`${this.L.name} è stata sconfitta`, 480, 95, { size: 28, align: 'center', color: '#ffd54f' });
    r.text(this.game.soul.label, 480, 132, { align: 'center', color: this.game.soul.glow });
    AsciiFX.box(r, 95, 175, 350, 250, '#fff3b0', 0.7);
    AsciiFX.box(r, 515, 175, 350, 250, '#ff5c8a', 0.7);
    AsciiFX.art(r, 'pure', 270, 240, { size: 12, color: '#fff3b0', glow: '#fff3b0', t: this.t, wave: 1.2 });
    AsciiFX.art(r, 'dark', 690, 240, { size: 12, color: '#ff5c8a', glow: '#ff1744', t: this.t, wave: 1.5 });
    r.text(this.game.input.gpActive ? `[← / ${this.game.input.prompt('left')}] PURIFICA` : '[P] PURIFICA', 270, 315, { size: 22, align: 'center', color: '#fff3b0' });
    r.wrap('-20% oscurità. Più vita e rigenerazione, meno danno.', 270, 345, 300, 20, { size: 14, color: '#ccc', align: 'center' });
    r.text(this.game.input.gpActive ? `[→ / ${this.game.input.prompt('right')}] ASSORBI` : '[A] ASSORBI', 690, 315, { size: 22, align: 'center', color: '#ff5c8a' });
    r.wrap('+10% oscurità, +30 essenze. Più danno, meno resistenza.', 690, 345, 300, 20, { size: 14, color: '#ccc', align: 'center' });
    if (this.game.input.touchMode) r.text('Tocca a sinistra: purifica · a destra: assorbi', 480, 470, { align: 'center', color: '#8a7aa8' });
    });
  }
}

class GameOverScene {
  constructor(game, zoneId) { this.game = game; this.zoneId = zoneId; this.t = 0; }
  update(dt) {
    this.t += dt;
    const i = this.game.input, g = this.game, tap = i.touchMode && i.mouse.clicked;
    if (i.hit('KeyR') || i.hit('Enter') || (tap && i.mouse.x < 480)) {
      g.player.heal();
      const bf = g.bonfire || { zone: 'santuario', x: 805, y: 1159 };
      Save.write(g);
      g.setScene(new WorldScene(g, bf.zone, bf.x, bf.y));
    } else if (i.hit('KeyH') || i.hit('Escape') || tap) {
      g.player.heal();
      const Z = WORLD_ZONES[this.zoneId] || WORLD_ZONES.santuario;
      Save.write(g);
      g.setScene(new WorldScene(g, Z.id, Z.bonfire.x, Z.bonfire.y + 65));
    }
  }
  draw(r) {
    r.clear('#140004');
    r.ui(480, 270, () => {
    AsciiFX.art(r, 'skull', 480, 145, { size: 15, color: '#ff5c5c', glow: '#ff1744', t: this.t, wave: 1.4 });
    r.text('SEI CADUTO', 480, 260, { size: 38, align: 'center', color: '#ff5c5c', glow: '#ff1744' });
    const bs = this.game.bloodstain;
    if (bs && bs.amount > 0) {
      const zn = (WORLD_ZONES[bs.zone] || {}).name || bs.zone;
      r.text(`Essenze cadute (${bs.amount}) in: ${zn} — torna al punto di morte per recuperarle!`, 480, 290, { size: 13, align: 'center', color: '#ffd54f' });
    }
    r.text(this.game.input.touchMode ? 'Tocca a sinistra: ultimo Falò · a destra: riprova zona' : this.game.input.gpActive
      ? `[${this.game.input.prompt('confirm')}] Risorgi all'ultimo Falò   ·   [${this.game.input.prompt('cancel')}] Riprova questa zona`
      : '[R / Invio] Risorgi all\'ultimo Falò   ·   [H / Esc] Riprova questa zona', 480, 326, { align: 'center' });
    });
  }
}

class EndScene {
  constructor(game) { this.game = game; this.t = 0; }
  update(dt) { this.t += dt; if (this.game.input.hit('Enter') || (this.game.input.touchMode && this.game.input.mouse.clicked)) location.reload(); }
  draw(r) {
    r.clear('#000');
    r.ui(480, 270, () => {
    const s = this.game.soul;
    AsciiFX.art(r, 'final_' + s.ending, 480, 130, { size: 15, color: s.glow, glow: s.glow, t: this.t, wave: 1.5 });
    r.text('FINE DELLA DEMO', 480, 240, { size: 36, align: 'center', color: '#d8b4ff' });
    r.text(s.label, 480, 290, { align: 'center', color: s.glow }); r.text(this.game.input.gpActive ? `[${this.game.input.prompt('confirm')}] Torna al Titolo` : '[Invio] Torna al Titolo', 480, 350, { align: 'center', color: '#8a7aa8' });
    });
  }
}
