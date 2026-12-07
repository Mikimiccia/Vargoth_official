// Motore audio: riproduce le tracce MP3 (Wistful Solemnity / The Frameless Gate) con fallback procedurale WebAudio ed effetti sonori.
class AudioFX {
  static ctx = null;
  static muted = false;
  static mode = null;
  static timer = null;
  static step = 0;
  static tracks = {};
  static currentAudio = null;
  static outputHandlingReady = false;
  static masterVolume = 1;

  static setMasterVolume(value) {
    AudioFX.masterVolume = Math.max(0, Math.min(1, Number(value) || 0));
    for (const track of Object.values(AudioFX.tracks)) {
      if (!track._fade && !track.paused) track.volume = (track._targetVolume || 0) * AudioFX.masterVolume;
    }
  }

  static unlock() {
    if (!AudioFX.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) AudioFX.ctx = new AC();
    }
    if (AudioFX.ctx && AudioFX.ctx.state !== 'running') AudioFX.ctx.resume().catch(() => {});
    if (AudioFX.currentAudio && AudioFX.currentAudio.paused && !AudioFX.muted) {
      const c = AudioFX.currentAudio; c.volume = 0; c.play().catch(() => {});
      AudioFX.fade(c, (AudioFX.MUSIC[AudioFX.mode] || AudioFX.MUSIC.explore).vol, 1400);
    }
  }

  static handleOutputChange() {
    // Audio elements and AudioContext.destination follow the browser/system default output.
    // Never pin playback to a device ID: that would prevent automatic headphone handoff.
    if (AudioFX.ctx && AudioFX.ctx.state !== 'running' && !document.hidden) {
      AudioFX.ctx.resume().catch(() => {});
    }
    const track = AudioFX.currentAudio;
    if (track && track.paused && !AudioFX.muted) track.play().catch(() => {});
  }

  static watchOutputChanges() {
    if (AudioFX.outputHandlingReady) return;
    AudioFX.outputHandlingReady = true;
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', () => AudioFX.handleOutputChange());
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) AudioFX.handleOutputChange();
    });
  }

  static getTrack(key) {
    if (AudioFX.tracks[key]) return AudioFX.tracks[key];
    const map = {
      wistful: 'assets/audio/Wistful Solemnity.mp3',
      gate: 'assets/audio/The Frameless Gate.mp3',
      chapel: 'assets/audio/Stone Corridors of the Chapel.mp3',
      oath: 'assets/audio/The Oath That Outlived the.mp3',
      sanctuary: 'assets/audio/The Sanctuary Loop.mp3'
    };
    const src = (window.AUDIO_DATA && window.AUDIO_DATA[key]) || map[key];
    if (!src) return null;
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0;
    a._targetVolume = 0;
    a.onerror = () => { a._failed = true; };
    AudioFX.tracks[key] = a;
    return a;
  }

  static tone(freq, dur = 0.2, type = 'sine', vol = 0.08, slide = 0) {
    if (AudioFX.muted || !AudioFX.ctx) return;
    const c = AudioFX.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * AudioFX.masterVolume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // Quale traccia per quale momento. The Sanctuary Loop SOLO nell'hub; Stone Corridors of the Chapel nel tutorial; The Oath That Outlived the nel boss del tutorial; The Frameless Gate per titolo, filmati e boss.
  // null = nessun MP3: musica procedurale di sottofondo (zone di esplorazione diverse dall'hub).
  static MUSIC = {
    title:   { track: 'gate',    vol: 0.40, fade: 900 },
    lore:    { track: 'gate',    vol: 0.36 },
    boss:    { track: 'gate',    vol: 0.42 },
    hub:     { track: 'sanctuary', vol: 0.30 },   // Santuario del Legame (sostituisce Wistful Solemnity)
    tutorial:{ track: 'chapel',  vol: 0.32 },   // tut_1, tut_2, tut_3 (prima dell'attivazione del boss)
    tutboss: { track: 'oath',    vol: 0.42 },   // Custode della Soglia (boss del tutorial)
    explore: { track: null,      vol: 0.28 }
  };

  // true se il browser lascia partire l'audio senza un gesto dell'utente (es. app installata)
  static canAutoplay() {
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; const c = new AC(), ok = c.state === 'running'; c.close(); return ok; } catch (e) { return false; }
  }

  static fade(a, to, ms, done) {
    clearInterval(a._fade);
    const from = a.volume, t0 = performance.now(), duration = Math.max(1, ms);
    a._targetVolume = Math.max(0, Math.min(1, to));
    a._fade = setInterval(() => {
      const u = Math.min(1, (performance.now() - t0) / duration), target = a._targetVolume * AudioFX.masterVolume;
      a.volume = Math.max(0, Math.min(1, from + (target - from) * u));
      if (u >= 1) { clearInterval(a._fade); a._fade = null; a.volume = target; if (done) done(); }
    }, 40);
  }

  static setMusic(mode, opts = {}) {
    if (AudioFX.mode === mode) return;
    const prevMode = AudioFX.mode;
    AudioFX.mode = mode;
    if (AudioFX.timer) { clearInterval(AudioFX.timer); AudioFX.timer = null; }
    const old = AudioFX.currentAudio; AudioFX.currentAudio = null;
    const cfg = AudioFX.MUSIC[mode] || AudioFX.MUSIC.explore;
    const track = (!mode || AudioFX.muted || !cfg.track) ? null : AudioFX.getTrack(cfg.track);
    if (old && old !== track) {
      if (opts.keepBg && !old.paused && !old._failed) {
        if (AudioFX.keptBg && AudioFX.keptBg !== old) {
          const prevKept = AudioFX.keptBg;
          AudioFX.fade(prevKept, 0, 500, () => { prevKept.pause(); });
        }
        AudioFX.keptBg = old;
        AudioFX.keptBgMode = prevMode;
        AudioFX.fade(old, 0, 700);
      } else {
        AudioFX.fade(old, 0, 700, () => { old.pause(); });
      }
    }
    if (AudioFX.keptBg && AudioFX.keptBg !== track && !opts.keepBg) {
      const kb = AudioFX.keptBg; AudioFX.keptBg = null; AudioFX.keptBgMode = null;
      AudioFX.fade(kb, 0, 500, () => { kb.pause(); });
    }
    if (!mode || AudioFX.muted) return;
    if (track && !track._failed) {
      AudioFX.currentAudio = track;
      const resumedBg = (track === AudioFX.keptBg);
      if (resumedBg) { AudioFX.keptBg = null; AudioFX.keptBgMode = null; }
      if (old !== track && !resumedBg) { track.volume = 0; if (track.paused) track.currentTime = 0; }
      if (track.paused) track.play().catch(() => {});
      AudioFX.fade(track, cfg.vol, cfg.fade || 1400);
      return;
    }

    const scales = {
      lore: [146.83, 174.61, 220.00, 261.63, 220.00, 174.61, 164.81, 130.81],
      explore: [130.81, 155.56, 196.00, 233.08, 196.00, 155.56, 146.83, 116.54],
      boss: [110.00, 110.00, 130.81, 146.83, 110.00, 164.81, 155.56, 103.83]
    };
    const tempo = mode === 'boss' ? 240 : mode === 'lore' ? 680 : 540;
    AudioFX.timer = setInterval(() => {
      if (!AudioFX.ctx || AudioFX.ctx.state !== 'running' || AudioFX.muted) return;
      const sc = scales[AudioFX.mode] || scales.explore;
      const f = sc[AudioFX.step % sc.length];
      AudioFX.tone(f, mode === 'boss' ? 0.22 : 0.65, mode === 'boss' ? 'sawtooth' : 'triangle', mode === 'boss' ? 0.045 : 0.032);
      if (AudioFX.step % 4 === 0) AudioFX.tone(f * 0.5, 0.9, 'sine', 0.04);
      AudioFX.step++;
    }, tempo);
  }

  static play(sfx) {
    if (AudioFX.muted || !AudioFX.ctx) return;
    if (sfx === 'slash') AudioFX.tone(320, 0.11, 'sawtooth', 0.07, 95);
    else if (sfx === 'bolt') AudioFX.tone(540, 0.16, 'triangle', 0.07, 240);
    else if (sfx === 'nova') { AudioFX.tone(220, 0.35, 'sawtooth', 0.09, 65); AudioFX.tone(440, 0.3, 'sine', 0.06, 880); }
    else if (sfx === 'hit') AudioFX.tone(140, 0.14, 'square', 0.08, 55);
    else if (sfx === 'heal') { AudioFX.tone(392, 0.18, 'sine', 0.06); setTimeout(() => AudioFX.tone(523.25, 0.25, 'sine', 0.06), 90); }
    else if (sfx === 'pickup') { AudioFX.tone(587, 0.12, 'triangle', 0.06); setTimeout(() => AudioFX.tone(880, 0.22, 'triangle', 0.06), 80); }
    else if (sfx === 'crystal') { AudioFX.tone(523.25, 0.25, 'sine', 0.07); setTimeout(() => AudioFX.tone(659.25, 0.3, 'triangle', 0.06), 80); setTimeout(() => AudioFX.tone(783.99, 0.4, 'sine', 0.07), 160); }
  }
}
window.AudioFX = AudioFX; // le 'class' non finiscono su window: senza questa riga tutti i controlli `window.AudioFX` erano falsi e il gioco restava muto
AudioFX.watchOutputChanges();
window.addEventListener('pointerdown', () => AudioFX.unlock());
window.addEventListener('keydown', () => AudioFX.unlock());
