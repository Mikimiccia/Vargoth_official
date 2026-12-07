window.addEventListener('load', () => {
  Assets.init();
  const ver = document.getElementById('ver'); if (ver && window.GAME) ver.textContent = `${GAME.name} · ${GAME.stage} v${GAME.version}`;
  if (window.GAME) document.title = `${GAME.name} — ${GAME.stage} v${GAME.version}`;
  const $ = id => document.getElementById(id), game = window.Game3D ? new Game3D($('game'), $('gl')) : new Game($('game'));
  new Touch(game.input);
  // Barra di caricamento (Preload.js scarica in parallelo tutto fino al Santuario del Legame)
  const bootEl = $('boot'), gateEl = $('loadGate');
  const paintBoot = P => {
    const pct = Math.round(P.progress * 100);
    document.querySelectorAll('#boot .bar i, #loadGate .bar i').forEach(i => { i.style.width = pct + '%'; });
    bootEl.querySelector('span').textContent = P.ready ? 'Risorse pronte' : `Caricamento risorse ${pct}%`;
    gateEl.querySelector('.pct').textContent = pct + '%';
    bootEl.classList.toggle('done', P.ready);
  };
  if (window.Preload) Preload.onProgress(paintBoot);
  // Se si preme «Inizia/Continua» prima che le risorse siano pronte, si aspetta (con uscita dopo 8 s)
  const gate = fn => {
    if (!window.Preload || Preload.ready) { fn(); return; }
    let done = false, t = null;
    const run = () => { if (done) return; done = true; clearTimeout(t); gateEl.hidden = true; fn(); };
    gateEl.hidden = false; $('loadSkip').hidden = true; t = setTimeout(() => { $('loadSkip').hidden = false; }, 8000);
    $('loadSkip').onclick = run; Preload.whenReady(run);
  };
  // Schermata iniziale: titolo a comparsa + musica The Frameless Gate (parte al primo tasto/click: i browser bloccano l'audio automatico)
  // Il browser non fa partire l'audio senza un gesto: «Premi un tasto» → parte subito The Frameless Gate e, insieme, si forma il titolo.
  const title = $('title'); title.classList.add('ds2', 'gate'); TitleBG.start($('titleBg'));
  const begin = () => {
    if (!title.classList.contains('gate')) return;
    title.classList.remove('gate');
    if (window.AudioFX) { AudioFX.unlock(); AudioFX.setMusic('title'); }
    TitleBG.begin(); TitleFX.play(title);
  };
  window.ControllerUI.setRootResolver(() => {
    if (window.Settings && Settings.isOpen()) return $('vhSet');
    if (!$('loader').hidden) return $('loader');
    if (!$('creator').hidden) return $('creator');
    if (!$('title').hidden && !title.classList.contains('gate')) return $('title');
    return null;
  });
  game.controllerUIHandler = input => {
    if (title.classList.contains('gate') && input.gpActive && input.hit('Enter')) {
      input.consume('Enter');
      begin();
      return true;
    }
    return window.ControllerUI.update(input);
  };
  window.addEventListener('keydown', begin, { once: true }); title.addEventListener('pointerdown', begin, { once: true });
  if (matchMedia('(pointer:coarse)').matches) { document.body.classList.add('touch'); game.input.touchMode = true; }

  const cfg = () => ({ name: $('name').value.trim() || 'Eroe', body: $('body').value, hair: $('hair').value, skin: $('skin').value });
  const prev = () => {
    const g = $('prev').getContext('2d'), skin = $('skin').value;
    const im = Assets.img(skin === 'edran' ? 'edran_front' : 'vegliante_front');
    g.clearRect(0, 0, 96, 96);
    if ((skin === 'vegliante' || skin === 'edran') && im) { g.imageSmoothingEnabled = true; const h = 92, w = im.width * h / im.height; g.drawImage(im, 48 - w / 2, 2, w, h); return; }
    g.imageSmoothingEnabled = false; g.drawImage(Assets.playerSprite(cfg(), 0), 0, 0, 96, 96);
  };
  Assets.onLoad = k => { if (k === 'vegliante_front' || k === 'edran_front') prev(); };
  ['body', 'hair', 'skin'].forEach(id => $(id).addEventListener('input', prev)); prev();

  const enterTouchFullscreen = () => {
    if (document.body.classList.contains('touch')) {
      try { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen).call(d).then(() => screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
    }
  };
  const startGame = (customCfg) => gate(() => { // nuova partita = nuovo personaggio = nuovo slot di salvataggio
    $('title').hidden = true; $('creator').hidden = true;
    game.start(customCfg);
    enterTouchFullscreen();
  });
  const resumeGame = id => gate(() => {
    $('loader').hidden = true; $('title').hidden = true; $('creator').hidden = true;
    if (game.continueGame(id)) enterTouchFullscreen();
  });

  // Menu: «Continua» compare solo dopo la prima partita creata e riprende l'ultimo personaggio giocato;
  // «Carica Partita» elenca tutti i personaggi salvati.
  const zoneName = d => (WORLD_ZONES[(d.bonfire && d.bonfire.zone) || d.zone] || WORLD_ZONES.santuario).name;
  const levelOf = d => 1 + Object.values(d.up || {}).reduce((a, v) => a + (v || 0), 0);
  const setBtn = (btn, label, sub) => { btn.textContent = label; const e = document.createElement('em'); e.textContent = sub; btn.appendChild(e); };
  const refreshMenu = () => {
    const all = Save.all(), last = Save.load(Save.lastId());
    $('btnCont').hidden = !last;
    if (last) setBtn($('btnCont'), 'Continua', `${last.cfg.name} · ${zoneName(last)}`);
    $('btnLoad').disabled = !all.length;
    setBtn($('btnLoad'), 'Carica Partita', all.length ? (all.length === 1 ? '1 personaggio' : `${all.length} personaggi`) : 'nessuna partita salvata');
  };
  // Uscita dalla partita richiesta dal pannello Impostazioni: salva prima di mostrare il menu.
  window.addEventListener('vhargoth:exit-to-title', event => {
    const saved = !!(game.player && Save.write(game));
    if (!saved) {
      if (event.detail) event.detail.complete = false;
      return;
    }
    game.paused = true;
    $('loader').hidden = true;
    $('creator').hidden = true;
    $('title').hidden = false;
    $('title').classList.add('ds2-done', 'ds2-menu');
    refreshMenu();
    if (window.AudioFX) AudioFX.setMusic('title');
    if (event.detail) event.detail.complete = true;
  });
  const closeLoader = () => { $('loader').hidden = true; $('title').hidden = false; $('title').classList.add('ds2-done', 'ds2-menu'); refreshMenu(); };
  const openLoader = () => {
    const list = $('slots'); list.textContent = '';
    for (const d of Save.all()) {
      const row = document.createElement('div'); row.className = 'slot'; row.tabIndex = 0;
      const sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = (d.cfg && d.cfg.body) || '#3a6ea5';
      const info = document.createElement('div'); info.className = 'si';
      const nm = document.createElement('b'); nm.textContent = (d.cfg && d.cfg.name) || 'Eroe';
      const det = document.createElement('em');
      det.textContent = `Lv. ${levelOf(d)} · ${zoneName(d)} · Anima ${Math.round(d.soul == null ? 80 : d.soul)}% oscura · ${new Date(d.savedAt || 0).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`;
      info.append(nm, det);
      const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Elimina'; let timer = null;
      del.onclick = e => { // doppio tocco per confermare
        e.stopPropagation();
        if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = 'Sicuro?'; timer = setTimeout(() => { del.classList.remove('sure'); del.textContent = 'Elimina'; }, 3000); return; }
        clearTimeout(timer); Save.remove(d.id); refreshMenu(); if (Save.has()) openLoader(); else closeLoader();
      };
      row.onclick = () => resumeGame(d.id);
      row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); resumeGame(d.id); } };
      row.append(sw, info, del); list.appendChild(row);
    }
    $('title').hidden = true; $('loader').hidden = false;
  };
  refreshMenu();

  $('btnCont').onclick = () => { const id = Save.lastId(); if (id) resumeGame(id); };
  $('btnLoad').onclick = () => { if (Save.has()) openLoader(); };
  $('backLoad').onclick = closeLoader;
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('loader').hidden) closeLoader(); });
  $('btnCreate').onclick = () => { $('title').hidden = true; $('creator').hidden = false; prev(); };
  $('backTitle').onclick = () => { $('creator').hidden = true; $('title').hidden = false; $('title').classList.add('ds2-done', 'ds2-menu'); refreshMenu(); };
  $('go').onclick = () => startGame(cfg());
  if (window.AudioFX && AudioFX.canAutoplay()) begin(); // se il browser lo permette, niente schermata d'attesa

  // PWA: service worker + pulsante "Installa app"
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  let inst = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; $('install').hidden = false; });
  $('install').onclick = () => { if (inst) { inst.prompt(); inst = null; $('install').hidden = true; } };
  window.game = game;
});
