// Elenco centrale degli asset e delle loro priorità (letto da Preload.js e da Assets.js).
// "critical" = tutto ciò che serve dalla schermata iniziale fino al Santuario del Legame (hub): parte subito, in parallelo.
// Il resto (boss e zone successive) si scarica dopo, a priorità bassa.
(function () {
  const sprites = [];
  const add = (...k) => sprites.push(...k);
  // Il Vegliante e le camminate direzionali (tavole "movimento"): prima dei nemici perché è sempre sullo schermo
  add('vegliante_idle', 'vegliante_attack', 'vegliante_dodge', 'vegliante_jump', 'vegliante_interact', 'vegliante_hit', 'vegliante_death');
  for (const v of ['front', 'q34', 'back']) add('vegliante_' + v, 'vegliante_' + v + '_hd');
  for (let i = 0; i < 4; i++) add('vegliante_walk' + i);
  for (let i = 0; i < 5; i++) add('vegliante_run' + i);
  for (let i = 0; i < 6; i++) add('vegliante_sr' + i);
  for (let i = 0; i < 3; i++) add('vegliante_wf' + i, 'vegliante_wb' + i);
  for (let i = 0; i < 4; i++) add('vegliante_fd' + i);
  for (let i = 0; i < 5; i++) add('vegliante_bd' + i);
  add('vegliante_fdidle', 'vegliante_bdidle');
  for (const p of ['front', 'q34', 'back']) add('edran_' + p);
  for (let i = 0; i < 5; i++) add('lupo_turn' + i);
  for (let i = 0; i < 3; i++) add('lupo_idle' + i);
  for (let i = 0; i < 2; i++) add('lupo_stalk' + i, 'lupo_lunge' + i);
  add('monumento_vincolo');
  ['spada', 'anello', 'anello_lato', 'anello_sigillo', 'campanella', 'campana', 'lanterna_a', 'lanterna', 'lanterna_c'].forEach(k => add('item_' + k));
  // Boss e finali: servono dopo il Santuario
  for (const k of ['re_oscurita', 'angelo_luce', 'ombra_equilibrio', 'rabbia', 'paura', 'invidia', 'avidita']) for (const p of ['front', 'q34', 'back']) add(k + '_' + p);

  const CRITICAL = /^(vegliante_|edran_|lupo_|item_|monumento_vincolo)/;
  window.ASSET_MANIFEST = {
    sprites,
    isCritical: k => CRITICAL.test(k),
    // fondali del percorso: Atrio, Bosco Spoglio (x3), Corridoio, Soglia del Guardiano, Santuario del Legame
    backgroundsCritical: ['tut_1', 'foresta_1', 'foresta_2', 'foresta_3', 'tut_2', 'tut_3', 'santuario'],
    // zone successive: Preload.tryBg() prova il file solo quando il giocatore entra nella zona (se manca, sfondo procedurale)
    backgroundsOptional: ['villaggio', 'foresta', 'cratere', 'catacombe', 'palude', 'torre', 'giardino', 'gola', 'monte', 'tesoro', 'bastione', 'cattedrale'],
    // musiche nell'ordine in cui servono: titolo/filmati/boss -> tutorial -> boss del tutorial -> hub
    audioCritical: [
      ['gate', 'assets/audio/The Frameless Gate.mp3'],
      ['chapel', 'assets/audio/Stone Corridors of the Chapel.mp3'],
      ['oath', 'assets/audio/The Oath That Outlived the.mp3'],
      ['sanctuary', 'assets/audio/The Sanctuary Loop.mp3']
    ]
    // 'wistful' (Wistful Solemnity) non è più usata da AudioFX.MUSIC: non viene scaricata.
  };
})();
