// Schermata iniziale in stile Dark Souls II: dal buio emerge il titolo lettera per lettera, poi il sottotitolo, infine il menu.
// Un tasto o un click qualsiasi salta l'animazione. Le tempistiche sono nel CSS (css/title.css) e qui sotto (MENU_AT).
const TitleFX = {
  MENU_AT: 4600, // ms: da quando i tasti diventano cliccabili
  play(root) {
    const h1 = root.querySelector('h1');
    if (!h1.dataset.split) {
      const txt = h1.textContent.trim(); h1.setAttribute('aria-label', txt); h1.textContent = '';
      [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); h1.appendChild(s); });
      h1.dataset.split = '1';
    }
    root.querySelectorAll('.menuBtns button:not([hidden])').forEach((b, i) => b.style.setProperty('--k', i)); // ritardo a cascata dei soli tasti visibili
    root.classList.remove('ds2-go', 'ds2-menu', 'ds2-done'); void root.offsetWidth; root.classList.add('ds2');
    const quick = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quick) { root.classList.add('ds2-done', 'ds2-menu'); return; }
    root.classList.add('ds2-go');
    let timer = setTimeout(() => root.classList.add('ds2-menu'), TitleFX.MENU_AT);
    const skip = () => {
      clearTimeout(timer); root.classList.add('ds2-done', 'ds2-menu');
      window.removeEventListener('keydown', skip, true); root.removeEventListener('pointerdown', skip, true);
    };
    window.addEventListener('keydown', skip, true); root.addEventListener('pointerdown', skip, true);
  }
};
