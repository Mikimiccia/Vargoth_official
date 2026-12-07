// Nemici comuni più vari: LUPI (branco, corpo a corpo veloce), UOMINI DEL BOSCO (corazzati, lenti, colpo pesante) e ARCIERI (da lontano, frecce).
// Si innestano su Minion (WorldScene.js) senza toccarne la logica: per gli stili 'wolf' | 'woodman' | 'archer' update/draw sono sostituiti,
// per tutti gli altri stili (dash, leap, ring, sniper, blink, fan) non cambia nulla. In `world.js` basta scrivere nel nemico:
//   { name: 'Lupo Grigio',   style: 'wolf',     sprite: 'lupo', color: '#b0bec5', hp: 30, r: 16, speed: 150, souls: 18 }
//   { name: 'Uomo del Bosco', style: 'woodman',  color: '#8d7b5a', hp: 78, r: 22, speed: 62, armor: 0.4, souls: 40 }   // armor = quota di danno assorbita
//   { name: 'Arciere Spoglio', style: 'archer',  color: '#a5d6a7', hp: 30, r: 15, speed: 92, souls: 26 }
(() => {
  // ---- Freccia: asta, punta e penne orientate come il volo ----------------------------------------------------------------------
  class Arrow extends Projectile {
    constructor(x, y, ang, speed, dmg, color) { super(x, y, ang, speed, dmg, 'boss', color, 4); this.life = 2.4; }
    draw(r) {
      const g = r.g, a = Math.atan2(this.vy, this.vx);
      g.save(); g.translate(this.x, this.y); g.rotate(a);
      g.lineCap = 'round'; g.strokeStyle = '#d9c8a0'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-13, 0); g.lineTo(8, 0); g.stroke();
      g.strokeStyle = '#cfd8c0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-13, 0); g.lineTo(-17, -3); g.moveTo(-13, 0); g.lineTo(-17, 3); g.moveTo(-10, 0); g.lineTo(-14, -3); g.moveTo(-10, 0); g.lineTo(-14, 3); g.stroke();
      g.shadowColor = this.color; g.shadowBlur = 7; g.fillStyle = this.color;
      g.beginPath(); g.moveTo(14, 0); g.lineTo(7, -3.2); g.lineTo(7, 3.2); g.closePath(); g.fill();
      g.restore();
    }
  }
  window.Arrow = Arrow;

  const _update = Minion.prototype.update, _draw = Minion.prototype.draw, _td = Minion.prototype.takeDamage, _wp = Minion.prototype.wolfPose;

  // movimento comune: limiti, muri vecchio stile e collisioni delle zone illustrate
  function move(m, dt, scene) {
    const B = scene.bounds;
    let nx = U.clamp(m.x + m.vx * dt, B.x0 + 16, B.x1 - 16), ny = U.clamp(m.y + m.vy * dt, B.y0 + 16, B.y1 - 16);
    if (scene.walls) for (const w of scene.walls) {
      if (nx > w.x - m.r && nx < w.x + w.w + m.r && ny > w.y - m.r && ny < w.y + w.h + m.r) { nx = m.x; ny = m.y; m.vx *= -0.5; m.vy *= -0.5; break; }
    }
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(m.r, 11)); nx = q[0]; ny = q[1]; }
    m.x = nx; m.y = ny;
  }
  // se il giocatore è lontano torna al punto di partenza; true = sta tornando
  function goHome(m) {
    const d = U.dist(m, { x: m.homeX, y: m.homeY });
    if (d > 30) { const ha = U.ang(m, { x: m.homeX, y: m.homeY }); m.vx = Math.cos(ha) * 60; m.vy = Math.sin(ha) * 60; m.fa = ha; } else { m.vx = m.vy = 0; }
  }
  const pop = (scene, m, s, c, sz = 14) => { if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 24, s, c, sz); };

  const FOE = {
    // ---- LUPO: gira attorno al giocatore, si accuccia (!), scatta con un morso e si ritira. I lupi non attaccano mai insieme: si alternano. ----
    wolf: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'stalk'; m.wt = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.orb = 160 + Math.random() * 60; m.cd = 0.8 + Math.random() * 1.4; m.flipT = 2 + Math.random() * 2; m.hitDone = false; }
        m.wt -= dt; m.cd -= dt; m.dashT = 0;
        if (dist > 520 && m.ws === 'stalk') { goHome(m); return; }
        switch (m.ws) {
          case 'stalk': {
            m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 2 + Math.random() * 2.5; }
            const rad = U.clamp((dist - m.orb) / 70, -1, 1), tx = Math.cos(a), ty = Math.sin(a);
            m.vx = (tx * rad * 0.9 - ty * m.dir * 0.85) * m.speed; m.vy = (ty * rad * 0.9 + tx * m.dir * 0.85) * m.speed; m.fa = a;
            if (m.cd <= 0 && dist < 340 && scene.t >= (scene.packUntil || 0)) { m.ws = 'wind'; m.wt = 0.4; m.aimAng = a; scene.packUntil = scene.t + 0.8; pop(scene, m, '!', '#ff8a65'); }
            break; }
          case 'wind': // si accuccia: l'ultimo istante la direzione è bloccata, quindi si può schivare
            m.vx *= 0.8; m.vy *= 0.8; if (m.wt > 0.12) m.aimAng = a; m.fa = m.aimAng;
            if (m.wt <= 0) { m.ws = 'lunge'; m.wt = 0.42; m.vx = Math.cos(m.aimAng) * 410; m.vy = Math.sin(m.aimAng) * 410; m.hitDone = false; }
            break;
          case 'lunge':
            m.dashT = Math.max(0.01, m.wt); m.fa = Math.atan2(m.vy, m.vx);
            if (!m.hitDone && dist < m.r + p.r + 2) {
              m.hitDone = true; p.takeDamage(Math.round(13 * m.dmgScale), scene); m.vx *= 0.25; m.vy *= 0.25;
              if (scene.fx) scene.fx.burst(p.x, p.y, 6, ['*', '/', '\\', 'x'], '#ff8a65', 120, 14, 0.3);
            }
            if (m.wt <= 0) { m.ws = 'recover'; m.wt = 0.75; m.cd = 1.7 + Math.random() * 1.3; }
            break;
          case 'recover': // dopo il morso arretra
            m.vx = -Math.cos(a) * m.speed * 0.75; m.vy = -Math.sin(a) * m.speed * 0.75; m.fa = a;
            if (m.wt <= 0) { m.ws = 'stalk'; m.dir = Math.random() < 0.5 ? -1 : 1; }
            break;
        }
        if (m.ws !== 'lunge' && dist < m.r + p.r - 6) p.takeDamage(Math.round(4 * m.dmgScale), scene);
      },
      draw(m, r) {
        _draw.call(m, r);
        if (m.ws === 'wind') r.arc(m.x, m.y, m.r + 9, 0, Math.PI * 2, '#ff8a65', 0.6);
      }
    },

    // ---- UOMO DEL BOSCO: lento e corazzato (armor assorbe parte del danno). Colpo pesante a cono, ben segnalato; sotto metà vita si infuria. ----
    woodman: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'walk'; m.wt = 0; m.wmax = 0.85; m.swing = 0; m.cd = 1.2 + Math.random() * 1.2; m.enr = false; m.fa = a; }
        const enr = m.hp < m.maxHp * 0.5;
        if (enr && !m.enr) { m.enr = true; pop(scene, m, 'GRRR!', '#ff5252', 15); }
        const sp = m.speed * (enr ? 1.25 : 1);
        m.wt -= dt; m.cd -= dt; m.swing = Math.max(0, m.swing - dt);
        if (dist > 520 && m.ws === 'walk') { goHome(m); return; }
        switch (m.ws) {
          case 'walk':
            m.vx = dist > 62 ? Math.cos(a) * sp : 0; m.vy = dist > 62 ? Math.sin(a) * sp : 0; m.fa = a;
            if (m.cd <= 0 && dist < 108) { m.ws = 'wind'; m.wmax = enr ? 0.6 : 0.85; m.wt = m.wmax; m.aimAng = a; pop(scene, m, '!!', '#ffd54f'); }
            break;
          case 'wind': // alza l'arma: il cono segnala l'area del colpo, la direzione si blocca poco prima
            m.vx = m.vy = 0; if (m.wt > 0.22) m.aimAng = a; m.fa = m.aimAng;
            if (m.wt <= 0) {
              const reach = 118;
              if (dist < reach + p.r && Math.abs(U.angDiff(U.ang(m, p), m.aimAng)) < 0.95) p.takeDamage(Math.round(19 * m.dmgScale), scene);
              scene.shake = Math.max(scene.shake || 0, 6);
              if (scene.fx) { scene.fx.burst(m.x + Math.cos(m.aimAng) * 80, m.y + Math.sin(m.aimAng) * 80, 12, ['#', '*', '^', '.'], '#bca27a', 140, 15, 0.4); scene.fx.ring(m.x + Math.cos(m.aimAng) * 70, m.y + Math.sin(m.aimAng) * 70, 46, ['*', '#', '.'], '#bca27a', 0.3, 10); }
              m.ws = 'recover'; m.wt = 0.75; m.swing = 0.35; m.cd = (enr ? 1.8 : 2.5) + Math.random() * 0.7;
            }
            break;
          case 'recover':
            m.vx = m.vy = 0; if (m.wt <= 0) m.ws = 'walk';
            break;
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(6 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'woodman'); }
    },

    // ---- ARCIERE: tiene la distanza, si sposta di lato, prende la mira (linea gialla) e scocca; ogni terza volta una raffica da tre frecce. ----
    archer: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'move'; m.wt = 0; m.wmax = 0.65; m.cd = 1 + Math.random() * 1.2; m.shots = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.flipT = 2 + Math.random() * 1.5; m.fa = a; }
        m.wt -= dt; m.cd -= dt;
        if (dist > 560 && m.ws === 'move') { goHome(m); return; }
        if (m.ws === 'move') {
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 2 + Math.random() * 2; }
          const tx = Math.cos(a), ty = Math.sin(a), side = 0.55 * m.dir;
          const fwd = dist < 190 ? -1.05 : dist > 380 ? 0.8 : 0;
          m.vx = (tx * fwd - ty * side) * m.speed; m.vy = (ty * fwd + tx * side) * m.speed; m.fa = a;
          if (m.cd <= 0 && dist < 430 && dist > 100) { m.ws = 'aim'; m.wmax = 0.65; m.wt = m.wmax; m.aimAng = a; }
        } else { // mira
          m.vx *= 0.7; m.vy *= 0.7; if (m.wt > 0.18) m.aimAng = a; m.fa = m.aimAng;
          if (m.wt <= 0) {
            m.shots++; const volley = m.shots % 3 === 0, dmg = Math.round(11 * m.dmgScale);
            const n = volley ? 3 : 1;
            for (let k = 0; k < n; k++) scene.add(new Arrow(m.x + Math.cos(m.aimAng) * 18, m.y - 6 + Math.sin(m.aimAng) * 18, m.aimAng + (k - (n - 1) / 2) * 0.13, 350, dmg, '#ffe082'));
            m.vx = -Math.cos(m.aimAng) * 90; m.vy = -Math.sin(m.aimAng) * 90; m.ws = 'move'; m.cd = 2.1 + Math.random() * 0.8;
          }
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'archer'); }
    },

    // ---- FOLLETTO GUERRIERO: rapido, spada dentata e scudo. Carica il fendente alzando la spada (atk0) e colpisce con un arco (atk1). ----
    warrior: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'walk'; m.wt = 0; m.wmax = 0.58; m.swing = 0; m.cd = 0.9 + Math.random() * 1.0; m.fa = a; }
        m.wt -= dt; m.cd -= dt; m.swing = Math.max(0, m.swing - dt);
        if (dist > 520 && m.ws === 'walk') { goHome(m); return; }
        switch (m.ws) {
          case 'walk':
            m.vx = dist > 54 ? Math.cos(a) * m.speed : 0; m.vy = dist > 54 ? Math.sin(a) * m.speed : 0; m.fa = a;
            if (m.cd <= 0 && dist < 96) { m.ws = 'wind'; m.wmax = 0.55; m.wt = m.wmax; m.aimAng = a; pop(scene, m, '!', '#ffd54f'); }
            break;
          case 'wind':
            m.vx = m.vy = 0; if (m.wt > 0.16) m.aimAng = a; m.fa = m.aimAng;
            if (m.wt <= 0) {
              const reach = 98;
              if (dist < reach + p.r && Math.abs(U.angDiff(U.ang(m, p), m.aimAng)) < 0.88) p.takeDamage(Math.round(15 * m.dmgScale), scene);
              scene.shake = Math.max(scene.shake || 0, 4);
              if (scene.fx) scene.fx.slashArc(m.x, m.y, m.aimAng, reach, '#cfd8dc', false);
              m.ws = 'recover'; m.wt = 0.58; m.swing = 0.34; m.cd = 1.6 + Math.random() * 0.7;
            }
            break;
          case 'recover':
            m.vx = m.vy = 0; if (m.wt <= 0) m.ws = 'walk';
            break;
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'warrior'); }
    },

    // ---- DRUIDA CORAZZATO: tiene media distanza, solleva il bastone col cristallo viola (cast0/cast1) e lancia dardi arcani. ----
    druid: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'pace'; m.wt = 0; m.wmax = 0.75; m.cd = 1.1 + Math.random() * 1.1; m.casts = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.flipT = 2 + Math.random() * 2; m.fa = a; }
        m.wt -= dt; m.cd -= dt;
        if (dist > 560 && m.ws === 'pace') { goHome(m); return; }
        if (m.ws === 'pace') {
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 2 + Math.random() * 2; }
          const tx = Math.cos(a), ty = Math.sin(a), fwd = dist < 165 ? -0.9 : dist > 330 ? 0.85 : 0;
          m.vx = (tx * fwd - ty * 0.5 * m.dir) * m.speed; m.vy = (ty * fwd + tx * 0.5 * m.dir) * m.speed; m.fa = a;
          if (m.cd <= 0 && dist < 410) { m.ws = 'cast'; m.wmax = 0.72; m.wt = m.wmax; m.aimAng = a; pop(scene, m, '✦', '#b388ff'); }
        } else if (m.ws === 'cast') {
          m.vx *= 0.7; m.vy *= 0.7; if (m.wt > 0.2) m.aimAng = a; m.fa = m.aimAng;
          if (m.wt <= 0) {
            m.casts++; const spread = m.casts % 2 === 0 ? 3 : 1, dmg = Math.round(13 * m.dmgScale);
            for (let k = 0; k < spread; k++) {
              const ang = m.aimAng + (k - (spread - 1) / 2) * 0.24;
              scene.add(new Projectile(m.x + Math.cos(ang) * 16, m.y - 10 + Math.sin(ang) * 16, ang, 270, dmg, 'boss', '#b388ff', 6));
            }
            if (scene.fx) scene.fx.burst(m.x, m.y - 18, 8, ['*', '✦', '+'], '#b388ff', 100, 14, 0.35);
            m.ws = 'recover'; m.wt = 0.45; m.cd = 2.0 + Math.random() * 0.8;
          }
        } else {
          m.vx = m.vy = 0; if (m.wt <= 0) m.ws = 'pace';
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'druid'); }
    }
  };

  // ---- Disegno delle due sagome umane (stile del gioco: colori scuri con contorno, tutto col codice) -----------------------------
  function drawFolk(r, m, kind) {
    if (m.dead) return;
    const g = r.g, t = performance.now() / 1000, wood = kind === 'woodman' || kind === 'warrior', s = wood ? 1.18 : 0.95;
    const face = Math.cos(m.fa) < 0 ? -1 : 1, moving = Math.hypot(m.vx, m.vy) > 20;
    const step = moving ? Math.sin(t * (wood ? 6 : 9) + m.homeX) : 0, bob = Math.abs(step) * 1.8, hem = Math.sin(t * 3 + m.homeX) * 1.5;
    const fy = m.y + m.r * 0.85, flash = m.hit > 0, c = (col) => flash ? '#ffffff' : col, line = flash ? '#ffffff' : '#0c0f0a';
    const enr = wood && m.enr, eye = enr ? '#ff5252' : wood ? '#ffb74d' : '#ffe08a';
    r.ellipse(m.x, fy, m.r * 0.95, m.r * 0.3, '#000', 0.5);
    if ((kind === 'woodman' || kind === 'warrior') && m.ws === 'wind') { // cono del colpo: cresce con la carica
      const wp = 1 - m.wt / m.wmax, reach = kind === 'warrior' ? 98 : 118, arc = kind === 'warrior' ? 0.88 : 0.95;
      g.save(); g.translate(m.x, m.y); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, reach, m.aimAng - arc, m.aimAng + arc); g.closePath();
      g.fillStyle = `rgba(255,70,50,${0.08 + 0.26 * wp})`; g.fill(); g.strokeStyle = `rgba(255,140,100,${0.35 + 0.4 * wp})`; g.lineWidth = 1.5; g.stroke(); g.restore();
    }
    if (kind === 'druid' && m.ws === 'cast') {
      const cp = 1 - m.wt / m.wmax;
      r.circle(m.x, m.y - 28, 8 + cp * 10, '#b388ff', 0.3 + cp * 0.35, 16);
      r.arc(m.x, m.y - 28, 14 + cp * 12, 0, Math.PI * 2, '#d1b3ff', 0.65);
    }
    if (kind === 'archer' && m.ws === 'aim') r.line(m.x, m.y - 8, m.x + Math.cos(m.aimAng) * 380, m.y - 8 + Math.sin(m.aimAng) * 380, '#ffd54f', 1.2, m.wt > 0.18 ? 0.22 : 0.55 + 0.3 * Math.sin(t * 40));
    let sprKey = m.sprite;
    if (m.sprite === 'folletto_arciere') {
      if (m.ws === 'aim') sprKey = 'folletto_arciere_aim0';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'folletto_arciere_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = 'folletto_arciere_d0';
      else sprKey = 'folletto_arciere_s0';
    } else if (m.sprite === 'folletto_guerriero') {
      if (m.ws === 'wind') sprKey = 'folletto_guerriero_atk0';
      else if (m.swing > 0 || m.ws === 'recover') sprKey = 'folletto_guerriero_atk1';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'folletto_guerriero_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = 'folletto_guerriero_d0';
      else sprKey = 'folletto_guerriero_s0';
    } else if (m.sprite === 'druida_corazzato') {
      if (m.ws === 'cast') sprKey = m.wt < m.wmax * 0.5 ? 'druida_corazzato_cast1' : 'druida_corazzato_cast0';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'druida_corazzato_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = moving && Math.sin(t * 7) > 0 ? 'druida_corazzato_d1' : 'druida_corazzato_d0';
      else sprKey = moving && Math.sin(t * 7) > 0 ? 'druida_corazzato_s1' : 'druida_corazzato_s0';
    }
    const sprite = (sprKey && Assets.img(sprKey)) || (m.sprite && Assets.img(m.sprite));
    if (sprite) {
      const h = kind === 'druid' ? 76 : kind === 'warrior' ? 68 : 62, y = fy - bob;
      r.spriteFit(sprite, m.x, y, h, { flipX: face < 0, alpha: flash ? 0.65 : 1 });
      if (m.hp < m.maxHp) r.bar(m.x - 20, y - h - 8, 40, 4, m.hp / m.maxHp, kind === 'druid' ? '#b388ff' : wood ? '#bca27a' : '#a5d6a7');
      r.text(`Lv.${m.lv}`, m.x, y - h - 14, { size: 9, align: 'center', color: '#ffd54f', alpha: 0.85 });
      if (wood && m.hit > 0 && m.armor) r.circle(m.x, fy - 24 * s, m.r * 0.9, '#cfd8dc', 0.18);
      return;
    }
    g.save(); g.translate(m.x, fy - bob); g.scale(face * s, s); g.lineWidth = 1.3; g.strokeStyle = line; g.lineJoin = 'round';
    if (wood) {
      g.fillStyle = c('#2a2118'); g.fillRect(-8 + step * 3, -13, 7, 13); g.fillRect(1 - step * 3, -13, 7, 13);                         // gambe
      g.fillStyle = c('#1a140e'); g.fillRect(-9 + step * 3, -4, 9, 4); g.fillRect(0 - step * 3, -4, 9, 4);                            // stivali
      g.fillStyle = c('#34402c'); g.beginPath(); g.moveTo(-13, -14); g.lineTo(-17, -36); g.lineTo(-6, -44); g.lineTo(6, -44); g.lineTo(17, -36); g.lineTo(13, -14);
      g.lineTo(6, -8 + hem); g.lineTo(0, -12); g.lineTo(-6, -8 + hem); g.closePath(); g.fill(); g.stroke();                              // mantello di muschio
      g.fillStyle = c('#6a5638'); g.beginPath(); g.ellipse(-16, -38, 8, 6, -0.3, 0, 6.283); g.fill(); g.stroke();                      // spallacci di corteccia
      g.beginPath(); g.ellipse(16, -38, 8, 6, 0.3, 0, 6.283); g.fill(); g.stroke();
      g.fillRect(-9, -38, 18, 16); g.strokeRect(-9, -38, 18, 16);                                                                        // pettorale
      g.strokeStyle = c('#3d2f1e'); g.beginPath(); g.moveTo(-3, -38); g.lineTo(-3, -22); g.moveTo(3, -38); g.lineTo(3, -22); g.stroke(); g.strokeStyle = line;
      g.fillStyle = c('#5c8a3e'); g.beginPath(); g.ellipse(-18, -42, 3.2, 2, 0, 0, 6.283); g.ellipse(14, -41, 3.2, 2, 0, 0, 6.283); g.fill();
      g.fillStyle = c('#273020'); g.beginPath(); g.moveTo(-9, -42); g.lineTo(-7, -56); g.lineTo(0, -62); g.lineTo(7, -56); g.lineTo(9, -42); g.closePath(); g.fill(); g.stroke(); // cappuccio
      g.strokeStyle = c('#8d7b5a'); g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -58); g.lineTo(-12, -68); g.moveTo(6, -58); g.lineTo(12, -68); g.stroke(); g.lineWidth = 1.3; g.strokeStyle = line;
      g.fillStyle = c('#0a0c08'); g.beginPath(); g.ellipse(0, -50, 5.5, 6.5, 0, 0, 6.283); g.fill();
      g.fillStyle = eye; g.shadowColor = eye; g.shadowBlur = enr ? 9 : 5; g.fillRect(-4, -52, 2.5, 2); g.fillRect(1.5, -52, 2.5, 2); g.shadowBlur = 0;
      const wp = m.ws === 'wind' ? 1 - m.wt / m.wmax : 0, sw = m.swing > 0 ? m.swing / 0.35 : 0, ang = m.ws === 'wind' ? 0.5 - wp * 1.9 : 0.5 + 1.2 * sw;
      g.save(); g.translate(15, -28); g.rotate(ang);                                                                                     // clava ferrata
      g.strokeStyle = c('#6d4c2f'); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -36); g.stroke();
      g.fillStyle = c('#5d4037'); g.strokeStyle = line; g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, -42, 8, 11, 0, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = c('#aab0b4'); for (const [sx, sy] of [[-4, -46], [4, -44], [0, -38], [-3, -52]]) { g.beginPath(); g.arc(sx, sy, 1.4, 0, 6.283); g.fill(); }
      g.restore();
    } else {
      g.fillStyle = c('#262018'); g.fillRect(-5 + step * 2.5, -12, 4.5, 12); g.fillRect(0.5 - step * 2.5, -12, 4.5, 12);                // gambe
      g.fillStyle = c('#5d4630'); g.beginPath(); g.moveTo(-12, -40); g.lineTo(-7, -42); g.lineTo(-3, -24); g.lineTo(-9, -22); g.closePath(); g.fill(); g.stroke(); // faretra
      g.strokeStyle = c('#cfd8c0'); g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(-10 + k * 2.2, -41); g.lineTo(-12 + k * 2.6, -48); } g.stroke(); g.strokeStyle = line; g.lineWidth = 1.3;
      g.fillStyle = c('#27382e'); g.beginPath(); g.moveTo(-9, -38); g.lineTo(9, -38); g.lineTo(13, -8 + hem); g.lineTo(6, -5); g.lineTo(0, -9); g.lineTo(-6, -5); g.lineTo(-13, -8 + hem); g.closePath(); g.fill(); g.stroke(); // mantello
      g.fillStyle = c('#3b2d1e'); g.fillRect(-9, -24, 18, 3);
      g.fillStyle = c('#1d2a22'); g.beginPath(); g.moveTo(-8, -36); g.lineTo(-6, -50); g.lineTo(0, -56); g.lineTo(6, -50); g.lineTo(8, -36); g.closePath(); g.fill(); g.stroke(); // cappuccio
      g.fillStyle = c('#08100c'); g.beginPath(); g.ellipse(0, -45, 4.8, 5.5, 0, 0, 6.283); g.fill();
      g.fillStyle = eye; g.shadowColor = eye; g.shadowBlur = 5; g.fillRect(-3.5, -47, 2.2, 1.8); g.fillRect(1.3, -47, 2.2, 1.8); g.shadowBlur = 0;
    }
    g.restore();
    if (!wood) { // arco: puntato verso il bersaglio, corda tesa mentre prende la mira
      const A = m.ws === 'aim' ? m.aimAng : m.fa, hx = m.x + Math.cos(A) * 9, hy = fy - 24 * s - bob + Math.sin(A) * 6;
      g.save(); g.translate(hx, hy); g.rotate(A); g.lineCap = 'round';
      g.strokeStyle = flash ? '#fff' : '#8d6e4a'; g.lineWidth = 2.6; g.beginPath(); g.arc(-7, 0, 15, -1.1, 1.1); g.stroke();
      const pull = m.ws === 'aim' ? Math.min(1, 1 - m.wt / m.wmax + 0.15) : 0, ex = -7 + 15 * Math.cos(1.1), ey = 15 * Math.sin(1.1);
      g.strokeStyle = 'rgba(235,235,215,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex, -ey); g.lineTo(ex - pull * 11, 0); g.lineTo(ex, ey); g.stroke();
      if (m.ws === 'aim') {
        const bx = ex - pull * 11; g.strokeStyle = '#d9c8a0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + 26, 0); g.stroke();
        g.fillStyle = m.color; g.shadowColor = m.color; g.shadowBlur = 6; g.beginPath(); g.moveTo(bx + 32, 0); g.lineTo(bx + 25, -2.8); g.lineTo(bx + 25, 2.8); g.closePath(); g.fill();
      }
      g.restore();
    }
    const top = fy - 70 * s;
    if (m.hp < m.maxHp) r.bar(m.x - 20, top - 8, 40, 4, m.hp / m.maxHp, wood ? '#bca27a' : '#a5d6a7');
    r.text(`Lv.${m.lv}`, m.x, top - 14, { size: 9, align: 'center', color: '#ffd54f', alpha: 0.85 });
    if (wood && m.hit > 0 && m.armor) { /* lampo grigio: l'armatura assorbe */ r.circle(m.x, fy - 24 * s, m.r * 0.9, '#cfd8dc', 0.18); }
  }

  // ---- Innesto su Minion ---------------------------------------------------------------------------------------------------------
  Minion.prototype.update = function (dt, scene) {
    const f = FOE[this.style]; if (!f) return _update.call(this, dt, scene);
    if (this.dead) return;
    this.hit = Math.max(0, this.hit - dt); this.cd -= dt;
    const p = scene.player, a = U.ang(this, p), dist = U.dist(this, p);
    if (!this.updateAwareness(dt, scene, dist)) {
      this.moveHome(dt);
      move(this, dt, scene);
      return;
    }
    f.update(this, dt, scene, p, a, dist);
    move(this, dt, scene);
    if (this.fa == null) this.fa = a;
  };
  Minion.prototype.draw = function (r) { const f = FOE[this.style]; if (!f) return _draw.call(this, r); if (this.dead) return; f.draw(this, r); this.drawAwareness(r); };
  // l'armatura assorbe una quota del danno (e fa scintille)
  Minion.prototype.takeDamage = function (d, scene, type = 'physical') {
    const reduction = Math.max(type === 'physical' ? this.armor : 0, this.resistances[type] || 0);
    if (reduction > 0) {
      d = Math.max(1, Math.round(d * (1 - reduction)));
      if (scene.fx && Math.random() < 0.6) scene.fx.burst(this.x, this.y - 6, 4, ['+', '*', '#'], '#cfd8dc', 80, 12, 0.2);
    }
    return _td.call(this, d, scene);
  };
  // lupo accucciato (prima dello scatto)
  Minion.prototype.wolfPose = function (t) {
    if (this.ws === 'wind') return { key: 'lupo_lunge0', flip: Math.cos(this.fa) < 0, sc: 1 };
    return _wp.call(this, t);
  };
})();
