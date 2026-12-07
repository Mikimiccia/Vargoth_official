class Game {
  constructor(canvas) {
    this.r = new Renderer2D(canvas); this.input = new Input(canvas); this.soul = new Soul(); this.paused = false;
    this.player = null; this.stage = 0; this.resetWorldState();
    this.scene = new TitleScene(this); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
  }
  resetWorldState() {
    this.visited = new Set(['tut_1']);
    this.litBonfires = new Set(['tut_1']);
    this.defeated = new Set();
    this.shortcuts = new Set();
    this.relics = new Set();
    this.loreFound = new Set();
    this.crystalAwake = false;
    this.tutBossTrialUnlocked = false;
    this.tutBossTrialWins = 0;
    this.tutBossTrialRewardTier = 0;
    this.bonfire = { zone: 'tut_1', x: TUT_START.x, y: TUT_START.y };
    this.bloodstain = null;
    this.currentZone = 'tut_1';
    this.lastArea = null; // ultima area di cui è stato mostrato il titolo
  }
  start(cfg) {
    this.soul = new Soul(); this.player = new Player(cfg, this.soul); this.stage = 0;
    this.resetWorldState();
    this.slotId = Save.newId(); // ogni nuova partita è un personaggio (slot) a sé
    Save.write(this);
    this.setScene(new CutsceneScene(this, LORE.intro, () => this.setScene(new WorldScene(this, 'tut_1', TUT_START.x, TUT_START.y, { awakening: true })), 'soul'));
  }
  continueGame(id) {
    const d = Save.load(id);
    if (!d) return false;
    this.slotId = d.id || id || Save.lastId(); Save.setLast(this.slotId);
    this.soul = new Soul(); this.soul.corruption = d.soul ?? 80;
    this.player = new Player(d.cfg || { name: 'Eroe', body: '#3a6ea5', hair: '#8b4513' }, this.soul);
    this.player.essence = Math.max(0, Number(d.essence) || 0);
    const oldUp = d.up || {};
    const stat = value => Math.max(0, Math.min(89, Math.floor(Number(value) || 0)));
    Object.assign(this.player.up, {
      vigore: stat(oldUp.vigore ?? oldUp.vita),
      mente: stat(oldUp.mente ?? oldUp.anima),
      tempra: stat(oldUp.tempra),
      vitalita: stat(oldUp.vitalita),
      forza: stat(oldUp.forza),
      destrezza: stat(oldUp.destrezza ?? oldUp.velocita),
      intelligenza: stat(oldUp.intelligenza),
      fede: stat(oldUp.fede),
      fortuna: stat(oldUp.fortuna)
    });
    for (const key of Object.keys(WEAPONS)) {
      this.player.weaponLevels[key] = Math.max(0, Math.min(WEAPON_MAX_LEVEL, Math.floor(Number(d.weaponLevels && d.weaponLevels[key]) || 0)));
    }
    this.player.weaponKey = WEAPONS[d.weaponKey] ? d.weaponKey : 'lamento';
    this.player.items = Array.isArray(d.items) ? d.items.filter(it => it && typeof it.key === 'string') : [];
    this.player.equipped = Array.isArray(d.equipped) ? d.equipped.filter(key => typeof key === 'string') : [];
    Items.grantStart(this.player);
    const activeWeapon = this.player.items.find(it => it.weapon === this.player.weaponKey);
    const armor = this.player.items.filter(it => it.slot === 'armor' && this.player.equipped.includes(it.key)).pop();
    this.player.equipped = this.player.equipped.filter(key => !ITEMS[key] || (ITEMS[key].slot !== 'weapon' && ITEMS[key].slot !== 'armor'));
    if (activeWeapon) this.player.equipped.push(activeWeapon.key);
    if (armor) this.player.equipped.push(armor.key);
    this.player.estusOwned = d.estusOwned === true || (d.estusOwned == null && Number(d.flasks) > 0);
    this.player.heal();
    if (typeof d.flasks === 'number') this.player.flasks = this.player.estusOwned ? U.clamp(d.flasks, 0, this.player.maxFlasks) : 0;
    this.stage = d.stage || 0;
    this.visited = new Set(d.visited || ['santuario']);
    this.litBonfires = new Set(d.bonfires || ['santuario']);
    this.defeated = new Set(d.defeated || []);
    this.shortcuts = new Set(d.shortcuts || []);
    this.relics = new Set(d.relics || []);
    this.loreFound = new Set(d.loreFound || []);
    this.crystalAwake = !!d.crystalAwake;
    this.tutBossTrialUnlocked = !!d.tutBossTrialUnlocked ||
      (this.crystalAwake && this.defeated.has('tut_boss'));
    this.tutBossTrialWins = Math.max(0, Math.floor(Number(d.tutBossTrialWins) || 0));
    this.tutBossTrialRewardTier = Math.max(0, Math.floor(Number(d.tutBossTrialRewardTier) || 0));
    this.bonfire = d.bonfire || { zone: 'santuario', x: 805, y: 1159 };
    this.bloodstain = d.bloodstain || null;
    this.currentZone = this.bonfire.zone;
    this.lastArea = null; // riprendendo una partita il titolo dell'area compare di nuovo
    this.setScene(new WorldScene(this, this.bonfire.zone, this.bonfire.x, this.bonfire.y));
    return true;
  }
  setScene(s) { this.scene = s; }
  handleGlobal() {
    const i = this.input, m = i.mouse;
    if (i.hit('Options') && window.Settings) { window.Settings.toggle(); i.consume('Options'); }
    if (i.hit('KeyO') && window.Settings && i.device !== 'keyboard') window.Settings.toggle();
    const hitBadge = m.clicked && m.x > 790 && m.y < 36;
    if (i.hit('KeyM') || hitBadge) {
      AsciiFX.enabled = !AsciiFX.enabled;
      if (!AsciiFX.enabled && this.scene && this.scene.fx) { this.scene.fx.list = []; this.scene.fx.rings = []; }
      if (hitBadge) m.clicked = false;
    }
  }
  loop(t) {
    const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    this.input.gameplayBlocked = this.paused;
    this.input.pollGamepad();
    this.handleGlobal();
    this.input.gameplayBlocked = this.paused;
    const uiHandled = this.controllerUIHandler ? this.controllerUIHandler(this.input) : false;
    if (!this.paused && !uiHandled) this.scene.update(dt);
    if (!window.Settings || window.Settings.renderDue(t)) this.scene.draw(this.r);
    this.input.endFrame();
    requestAnimationFrame(n => this.loop(n));
  }
}
