// Script de outils/propositions-reperes-visuels.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function () {
  'use strict';

  /* ======================= Données ======================= */
  var ALPHA = 'abcdefghijklmnopqrstuvwxyz'.split('');
  // Lettres qui se ressemblent (« sosies »), en minuscules et en majuscules ; réunies par lettre de base.
  var SOS_MIN = { b: 'dpqhl', d: 'bqpag', p: 'qbdg', q: 'pdbg', m: 'nwhr', n: 'muhr', u: 'nvy', v: 'uwy', w: 'mvu', a: 'oedg', o: 'ace', c: 'eoa', e: 'coa', f: 'tlj', t: 'fli', i: 'jlt', j: 'igy', l: 'itbh', h: 'nbkm', k: 'hxl', g: 'qyjp', y: 'gvu', r: 'nvt', s: 'zce', z: 'sx', x: 'kzy' };
  var SOS_MAJ = { B: 'DPRE', D: 'BOQP', P: 'RBFD', Q: 'OGC', M: 'NWHV', N: 'MHZW', W: 'MVNU', V: 'UWYA', U: 'VYWO', H: 'NMAK', E: 'FBLP', F: 'EPTL', A: 'HVRK', O: 'QCDG', C: 'GOUS', G: 'COQS', I: 'LJT', J: 'IUL', K: 'XHRY', L: 'IETJ', R: 'PBKA', S: 'ZCG', T: 'IFLY', X: 'KYZV', Y: 'VXTU', Z: 'NSXL' };
  var CLASSIQUES = 'bdpqmnuwvh'.split(''); // lettres les plus confondues : le « hasard » les préfère
  function sosies(base) {
    var u = {}, s = (SOS_MIN[base] || '') + (SOS_MAJ[base.toUpperCase()] || '').toLowerCase();
    for (var i = 0; i < s.length; i++) if (s[i] !== base) u[s[i]] = 1;
    return Object.keys(u);
  }
  var PAL = {
    parchemin: { n: 'Parchemin (jeu)', bg: '#f6eedb', surf: '#ffffff', ink: '#3b2a1e', soft: '#5e4a3a', line: '#d8c7a0' },
    ciel: { n: 'Ciel', bg: '#bfe3fa', surf: '#ffffff', ink: '#16325c', soft: '#2f4f7f', line: '#7fb6df' },
    prairie: { n: 'Prairie', bg: '#cde8c0', surf: '#ffffff', ink: '#1f3d25', soft: '#35603c', line: '#8fbf85' },
    nuit: { n: 'Nuit', bg: '#1e2b4f', surf: '#2d3f73', ink: '#ffffff', soft: '#d4dcf5', line: '#5a6fb0', dark: true },
    blanc: { n: 'Blanc', bg: '#ffffff', surf: '#ffffff', ink: '#222222', soft: '#555555', line: '#cccccc' },
    cahier: { n: 'Cahier à lignes', bg: '#ffffff', surf: '#ffffff', ink: '#1c3473', soft: '#1c3473', line: '#b9d0ee', cahier: true }
  };
  var COULEURS = { rouge: ['Rouge', '#e3262a', '#fff'], vert: ['Vert', '#1f7a3a', '#fff'], bleu: ['Bleu', '#1c3473', '#fff'], jaune: ['Jaune', '#ffe600', '#3b2a1e'], encre: ['Brun foncé', '#3b2a1e', '#fff'] };
  var VARIEES = ['#c0392b', '#1c3473', '#2f7d3c', '#8e44ad', '#c25a00', '#00796b'];
  var VARIEES_CLAIR = ['#ff9b8f', '#9db8ff', '#8fe0a0', '#d8a8ff', '#ffc27a', '#7fe3d4'];
  var UNIES = { encre: 'Encre de la palette', bleu: '#1c3473', noir: '#111111', rouge: '#a8161b' };
  var POLICES = {
    andika: 'Andika, Verdana, sans-serif', rockwell: 'Rockwell, "Roboto Slab", Georgia, serif', arial: 'Arial, Helvetica, sans-serif',
    moderne: '"Playwrite FR Moderne", cursive', trad: '"Playwrite FR Trad", cursive'
  };
  var PROFILS = { lina: { nom: 'Lina', record: 23 }, hugo: { nom: 'Hugo', record: 17 }, moussa: { nom: 'Moussa', record: 0 } };
  var ETOILES = 10;

  var OPT_PAL = Object.keys(PAL).map(function (k) { return [k, PAL[k].n]; });
  var OPT_COUL = Object.keys(COULEURS).map(function (k) { return [k, COULEURS[k][0]]; });
  // Réglages propres à chaque côté : { k: clé, t: sel|rng|chk, l: libellé, o: options, min, max, step, u: unité, A: défaut côté A, B: défaut côté B }
  var SCHEMA = [
    { g: 'Page de préparation', items: [
      { k: 'pFond', t: 'sel', l: 'Couleur de fond', o: OPT_PAL, A: 'parchemin', B: 'ciel' },
      { k: 'pDispo', t: 'sel', l: 'Choix de la lettre', o: [['grille', '26 touches'], ['carrousel', 'Grosse lettre + flèches']], A: 'grille', B: 'carrousel' },
      { k: 'pTouche', t: 'sel', l: 'Forme des touches', o: [['tuile', 'Tuile'], ['bulle', 'Bulle'], ['ardoise', 'Ardoise']], A: 'tuile', B: 'bulle' },
      { k: 'pBouton', t: 'sel', l: 'Bouton « Jouer »', o: OPT_COUL.slice(0, 4), A: 'rouge', B: 'vert' },
      { k: 'pRecord', t: 'sel', l: 'Record du profil', o: [['bandeau', 'Bandeau'], ['medaille', 'Médaille']], A: 'bandeau', B: 'medaille' }
    ] },
    { g: 'Page de jeu : décor et bandeau', items: [
      { k: 'jFond', t: 'sel', l: 'Fond des lettres', o: OPT_PAL, A: 'parchemin', B: 'cahier' },
      { k: 'jBandeau', t: 'sel', l: 'Couleur du bandeau', o: OPT_COUL, A: 'rouge', B: 'bleu' },
      { k: 'jChrono', t: 'sel', l: 'Chronomètre', o: [['chiffres', 'Chiffres'], ['barre', 'Barre'], ['les2', 'Chiffres + barre']], A: 'les2', B: 'barre' },
      { k: 'jErreurs', t: 'chk', l: 'Afficher le nombre d\'erreurs', A: true, B: false }
    ] },
    { g: 'Page de jeu : les lettres', items: [
      { k: 'jForme', t: 'sel', l: 'Forme', o: [['tuile', 'Tuile arrondie'], ['bulle', 'Bulle ronde'], ['carte', 'Carte de papier'], ['aucune', 'Sans fond']], A: 'tuile', B: 'bulle' },
      { k: 'jPoliceImp', t: 'sel', l: 'Police imprimerie', o: [['andika', 'Andika (apprentissage)'], ['rockwell', 'Rockwell (jeu)'], ['arial', 'Arial']], A: 'andika', B: 'rockwell' },
      { k: 'jPoliceCur', t: 'sel', l: 'Police cursive', o: [['moderne', 'Moderne (sans boucles)'], ['trad', 'Traditionnelle (boucles)']], A: 'moderne', B: 'trad' },
      { k: 'jTaille', t: 'rng', l: 'Taille des lettres', min: 60, max: 110, step: 5, u: ' %', A: 100, B: 100 },
      { k: 'jCouleurs', t: 'sel', l: 'Couleur des lettres', o: [['unie', 'Une seule couleur'], ['variee', 'Variées (sans lien avec la cible)']], A: 'unie', B: 'variee' },
      { k: 'jUnie', t: 'sel', l: 'La couleur unique', o: [['encre', 'Encre de la palette'], ['bleu', 'Bleu'], ['noir', 'Noir'], ['rouge', 'Rouge foncé']], A: 'encre', B: 'bleu' },
      { k: 'jRot', t: 'rng', l: 'Inclinaison au hasard', min: 0, max: 20, step: 1, u: '°', A: 0, B: 6 },
      { k: 'jContour', t: 'rng', l: 'Épaisseur du contour', min: 0, max: 5, step: 1, u: ' px', A: 3, B: 2 },
      { k: 'jOmbre', t: 'rng', l: 'Ombre portée', min: 0, max: 8, step: 1, u: ' px', A: 4, B: 3 },
      { k: 'jRetour', t: 'sel', l: 'Quand on touche une lettre', o: [['pastille', '✓ +1 / ✗ qui monte'], ['flash', 'Flash vert / rouge'], ['aucun', 'Rien']], A: 'pastille', B: 'flash' }
    ] },
    { g: 'Écran de fin', items: [
      { k: 'fFond', t: 'sel', l: 'Couleur de fond', o: OPT_PAL, A: 'parchemin', B: 'prairie' },
      { k: 'fBouton', t: 'sel', l: 'Bouton « Rejouer »', o: OPT_COUL.slice(0, 4), A: 'rouge', B: 'bleu' }
    ] }
  ];
  // Règles du jeu, communes aux deux côtés
  var REGLES_SCHEMA = [
    { k: 'rNb', l: 'Lettres à l\'écran', min: 10, max: 20, step: 1, u: '', v: 15 },
    { k: 'rDelai', l: 'Une lettre change toutes les', min: 1, max: 4, step: 0.5, u: ' s', v: 2 },
    { k: 'rDuree', l: 'Durée de la partie', min: 10, max: 90, step: 5, u: ' s', v: 60 },
    { k: 'rPart', l: 'Part de lettres demandées à l\'écran', min: 20, max: 50, step: 1, u: ' %', v: 33 },
    { k: 'rMax', l: 'Lettres demandées au maximum sur la partie', min: 30, max: 60, step: 1, u: '', v: 48 }
  ];
  var regles = {};
  REGLES_SCHEMA.forEach(function (r) { regles[r.k] = r.v; });

  /* ======================= Outils ======================= */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function alea(n) { return Math.floor(Math.random() * n); }
  function tirer(t) { return t[alea(t.length)]; }
  function melanger(t) { for (var i = t.length - 1; i > 0; i--) { var j = alea(i + 1), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function reduit() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function libelle(lettre, casse) { return casse === 'maj' ? lettre.toUpperCase() : casse === 'min' ? lettre : lettre.toUpperCase() + lettre; }
  function varsPalette(p) { var c = PAL[p]; return '--bg:' + c.bg + ';--surf:' + c.surf + ';--ink:' + c.ink + ';--soft:' + c.soft + ';--line:' + c.line + ';'; }

  /* ======================= Un côté (A ou B) ======================= */
  function Cote(id, hote) {
    var me = this;
    this.id = id; this.hote = hote; this.s = {};
    SCHEMA.forEach(function (g) { g.items.forEach(function (it) { me.s[it.k] = it[id]; }); });
    this.choix = { profil: 'lina', lettre: null, casse: 'maj', style: 'imp' }; // lettre null = au hasard
    this.vue = 'prep'; this.jeu = null; this.dernier = null;
    this.bati();
    this.montrer('prep');
  }
  Cote.prototype.bati = function () {
    var me = this, id = this.id, h = '<h2><span class="pastille">' + id + '</span> ' + (id === 'A' ? 'Parchemin et encre' : 'Ciel, bulles et cahier') + '</h2>' +
      '<p class="devise">' + (id === 'A' ? 'Dans la charte du jeu : fond parchemin, tuiles à contour brun, bandeau rouge.' : 'Plus joueur : fond bleu, bulles inclinées, couleurs variées, flèches pour choisir la lettre.') + '</p>' +
      '<div class="onglets" role="group" aria-label="Écran affiché">' +
      '<button type="button" data-vue="prep" aria-pressed="true">1. Préparation</button><button type="button" data-vue="jeu" aria-pressed="false">2. Jeu</button><button type="button" data-vue="fin" aria-pressed="false">3. Fin</button></div>' +
      '<div class="zone-ecran"><div class="ecran ' + $('#format').value + '">' +
      '<div class="vue prep" data-v="prep"></div>' +
      '<div class="vue jeu" data-v="jeu" hidden></div>' +
      '<div class="vue fin" data-v="fin" hidden></div></div></div><div class="reglages"></div>';
    this.hote.innerHTML = h;
    var regl = $('.reglages', this.hote), r = '';
    SCHEMA.forEach(function (g, gi) {
      r += '<details' + (gi === 0 ? ' open' : '') + '><summary>' + esc(g.g) + '</summary><div class="grille">';
      g.items.forEach(function (it) {
        var nom = 'r-' + id + '-' + it.k, v = me.s[it.k];
        if (it.t === 'sel') {
          r += '<label class="ch">' + esc(it.l) + '<select data-k="' + it.k + '">' + it.o.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
        } else if (it.t === 'rng') {
          r += '<label class="ch">' + esc(it.l) + ' <output>' + v + it.u + '</output><input type="range" data-k="' + it.k + '" min="' + it.min + '" max="' + it.max + '" step="' + it.step + '" value="' + v + '"></label>';
        } else {
          r += '<label class="ch coche"><input type="checkbox" data-k="' + it.k + '"' + (v ? ' checked' : '') + '> ' + esc(it.l) + '</label>';
        }
      });
      r += '</div></details>';
    });
    regl.innerHTML = r;
    regl.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      var it = null; SCHEMA.forEach(function (g) { g.items.forEach(function (x) { if (x.k === k) it = x; }); });
      me.s[k] = it.t === 'chk' ? e.target.checked : it.t === 'rng' ? Number(e.target.value) : e.target.value;
      if (it.t === 'rng') e.target.parentNode.querySelector('output').textContent = e.target.value + it.u;
      me.rafraichir();
    });
    $('.onglets', this.hote).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-vue]'); if (!b) return;
      if (b.dataset.vue === 'jeu') me.lancer(); else me.montrer(b.dataset.vue);
    });
    this.hote.addEventListener('click', function (e) { me.clic(e); });
    this.ecran = $('.ecran', this.hote);
    if (window.ResizeObserver) new ResizeObserver(function () { me.redim(); }).observe(this.ecran);
  };
  Cote.prototype.formater = function (f) { this.ecran.className = 'ecran ' + f; };
  Cote.prototype.v = function (nom) { return $('.vue[data-v="' + nom + '"]', this.hote); };
  Cote.prototype.montrer = function (nom) {
    if (nom !== 'jeu') this.arreter();
    this.vue = nom;
    var me = this;
    ['prep', 'jeu', 'fin'].forEach(function (x) { me.v(x).hidden = x !== nom; });
    Array.prototype.forEach.call($('.onglets', this.hote).children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.vue === nom)); });
    if (nom === 'prep') this.dessinerPrep();
    if (nom === 'fin') this.dessinerFin();
  };
  Cote.prototype.rafraichir = function () {
    if (this.vue === 'prep') this.dessinerPrep();
    else if (this.vue === 'fin') this.dessinerFin();
    else if (this.jeu) this.habillerTout();
  };
  Cote.prototype.police = function () { return POLICES[this.choix.style === 'cur' ? this.s.jPoliceCur : this.s.jPoliceImp]; };

  /* ---------- Préparation ---------- */
  Cote.prototype.dessinerPrep = function () {
    var s = this.s, c = this.choix, p = PROFILS[c.profil], el = this.v('prep');
    el.className = 'vue prep' + (PAL[s.pFond].dark ? ' nuit' : '') + (PAL[s.pFond].cahier ? ' fond-cahier' : '');
    el.setAttribute('style', varsPalette(s.pFond));
    var h = '<div class="prep-haut"><label class="ch" style="flex-direction:row;align-items:center;gap:6px">Qui joue ? <select class="profil" aria-label="Profil">' +
      Object.keys(PROFILS).map(function (k) { return '<option value="' + k + '"' + (k === c.profil ? ' selected' : '') + '>' + PROFILS[k].nom + '</option>'; }).join('') + '</select></label>' +
      '<span class="record ' + s.pRecord + '">' + (s.pRecord === 'medaille' ? '🏅 Record <b>' + p.record + '</b>' : '🏅 Record : <b>' + (p.record ? p.record + ' lettres' : 'à battre !') + '</b>') + '</span></div>' +
      '<h3>Trouve les lettres !</h3><div class="prep-corps"><div class="col-lettres"><p class="q">Quelle lettre cherches-tu ?</p>';
    var cls = 'touche ' + s.pTouche;
    if (s.pDispo === 'grille') {
      h += '<div class="touches" role="group" aria-label="Choix de la lettre">' + ALPHA.map(function (l) {
        return '<button type="button" class="' + cls + '" data-l="' + l + '" aria-pressed="' + (c.lettre === l) + '" style="font-family:' + (c.style === 'cur' ? POLICES[s.jPoliceCur] : POLICES[s.jPoliceImp]) + '">' + libelle(l, c.casse) + '</button>';
      }).join('') + '<button type="button" class="' + cls + ' hasard" data-l="?" aria-pressed="' + (c.lettre === null) + '">🎲 Au hasard</button></div>';
    } else {
      var aff = c.lettre === null ? '?' : libelle(c.lettre, c.casse);
      h += '<div class="carrousel"><button type="button" class="fl" data-fl="-1" aria-label="Lettre précédente">◀</button><div class="grand" aria-live="polite" style="font-family:' + (c.style === 'cur' ? POLICES[s.jPoliceCur] : POLICES[s.jPoliceImp]) + '">' + esc(aff) + '</div><button type="button" class="fl" data-fl="1" aria-label="Lettre suivante">▶</button></div>' +
        '<button type="button" class="' + cls + ' hasard" data-l="?" aria-pressed="' + (c.lettre === null) + '" style="width:100%">🎲 Au hasard</button>';
    }
    h += '</div><div class="col-options"><div class="seg" role="group" aria-label="Majuscule ou minuscule">' +
      [['maj', 'A majuscule'], ['min', 'a minuscule'], ['mix', 'Aa mélange']].map(function (o) { return '<button type="button" data-casse="' + o[0] + '" aria-pressed="' + (c.casse === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<div class="seg" role="group" aria-label="Style d\'écriture">' +
      '<button type="button" data-style="imp" aria-pressed="' + (c.style === 'imp') + '">Imprimerie</button><button type="button" class="cursive" data-style="cur" aria-pressed="' + (c.style === 'cur') + '" style="font-family:' + POLICES[s.jPoliceCur] + '">Cursive</button></div>' +
      '<button type="button" class="btn-jouer b-' + s.pBouton + '" data-jouer="1">Jouer ! (' + regles.rDuree + ' s)</button></div></div>';
    el.innerHTML = h;
  };

  /* ---------- Clics (préparation, fin) ---------- */
  Cote.prototype.clic = function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-l]'))) { this.choix.lettre = b.dataset.l === '?' ? null : b.dataset.l; this.dessinerPrep(); return; }
    if ((b = t.closest('[data-fl]'))) {
      var i = this.choix.lettre === null ? -1 : ALPHA.indexOf(this.choix.lettre);
      i = (i + Number(b.dataset.fl) + 26) % 26; if (this.choix.lettre === null && b.dataset.fl === '-1') i = 25;
      this.choix.lettre = ALPHA[i]; this.dessinerPrep(); return;
    }
    if ((b = t.closest('[data-casse]'))) { this.choix.casse = b.dataset.casse; this.dessinerPrep(); return; }
    if ((b = t.closest('[data-style]'))) { this.choix.style = b.dataset.style; this.dessinerPrep(); return; }
    if (t.closest('[data-jouer]')) { this.lancer(); return; }
    if (t.closest('[data-rejouer]')) { this.lancer(); return; }
    if (t.closest('[data-retour]')) { this.montrer('prep'); return; }
  };

  /* ---------- Le jeu ---------- */
  Cote.prototype.arreter = function () {
    if (this.jeu && this.jeu.timer) clearInterval(this.jeu.timer);
    if (this.jeu && this.jeu.depart) clearTimeout(this.jeu.depart);
    this.jeu = null;
  };
  Cote.prototype.lancer = function () {
    var me = this, c = this.choix;
    this.arreter(); this.montrer('jeu');
    var base = c.lettre;
    if (base === null) base = Math.random() < .7 ? tirer(CLASSIQUES) : tirer(ALPHA); // le hasard préfère les lettres les plus confondues
    var el = this.v('jeu');
    el.className = 'vue jeu'; el.removeAttribute('style');
    el.innerHTML = '<div class="hud"></div><div class="aire" role="group" aria-label="Lettres à toucher"></div>';
    this.jeu = { base: base, casse: c.casse, style: c.style, nbBons: 0, nbMauvais: 0, apparues: 0, slots: [], timer: null, fin: false, prochain: 0, debut: 0, duree: regles.rDuree, depart: null };
    this.aire = $('.aire', el); this.hud = $('.hud', el);
    this.dessinerHud();
    this.bat();
    // Un décompte court laisse l'enfant regarder la lettre demandée avant de commencer.
    var d = document.createElement('div'); d.className = 'depart'; d.textContent = '3'; this.aire.appendChild(d);
    var n = 3, j = this.jeu;
    j.timer = setInterval(function () {
      n--; if (n > 0) { d.textContent = n; return; }
      clearInterval(j.timer); d.remove(); me.commencer();
    }, 700);
  };
  Cote.prototype.dessinerHud = function () {
    var s = this.s, j = this.jeu, col = COULEURS[s.jBandeau];
    this.hud.style.setProperty('--bandeau', col[1]); this.hud.style.setProperty('--bandeau-txt', col[2]);
    var cible = j.casse === 'maj' ? j.base.toUpperCase() : j.casse === 'min' ? j.base : j.base.toUpperCase() + ' ' + j.base;
    this.hud.innerHTML = '<div class="cible"><small>Trouve<br>les</small><span class="lettre-cible" style="font-family:' + this.police() + '">' + esc(cible) + '</span></div>' +
      '<div class="temps"><span class="t-chiffres">' + this.fmt(j.duree) + '</span><div class="barre" aria-hidden="true"><span></span></div></div>' +
      '<div class="compte"><span class="c-bons">✓ 0</span><small class="c-mauvais"></small></div>';
    this.majHud(j.duree);
  };
  Cote.prototype.fmt = function (sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); };
  Cote.prototype.majHud = function (restant) {
    var s = this.s, j = this.jeu; if (!j || !this.hud) return;
    var ch = $('.t-chiffres', this.hud), ba = $('.barre', this.hud);
    ch.style.display = s.jChrono === 'barre' ? 'none' : ''; ba.style.display = s.jChrono === 'chiffres' ? 'none' : '';
    ch.textContent = this.fmt(restant); $('span', ba).style.width = Math.max(0, restant / j.duree * 100) + '%';
    $('.c-bons', this.hud).textContent = '✓ ' + j.nbBons;
    $('.c-mauvais', this.hud).textContent = s.jErreurs ? '✗ ' + j.nbMauvais : '';
  };
  // Disposition : des emplacements fixes (un peu décalés au hasard), plus nombreux que les lettres : une lettre qui
  // apparaît « ailleurs » prend un emplacement libre.
  Cote.prototype.bat = function () {
    var j = this.jeu, aire = this.aire, W = aire.clientWidth || 300, H = aire.clientHeight || 300;
    var nb = regles.rNb, S = nb + Math.max(4, Math.round(nb * .35)), best = null;
    for (var c = 2; c <= 8; c++) { var r = Math.ceil(S / c), m = Math.min(W / c, H / r); if (!best || m > best.m) best = { c: c, r: r, m: m }; }
    j.c = best.c; j.r = best.r;
    var cells = []; for (var y = 0; y < best.r; y++) for (var x = 0; x < best.c; x++) cells.push([x, y]);
    melanger(cells); cells = cells.slice(0, S);
    this.aire.className = 'aire' + (j.style === 'cur' ? ' cursive' : '');
    var me = this;
    cells.forEach(function (cl) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'let vide';
      aire.appendChild(b);
      var slot = { el: b, cx: (cl[0] + .5) / best.c, cy: (cl[1] + .5) / best.r, jx: Math.random() - .5, jy: Math.random() - .5, occ: false, rot: Math.random() * 2 - 1, col: alea(6) };
      b.addEventListener('click', function () { me.toucher(slot); });
      j.slots.push(slot);
    });
    this.redim();
  };
  Cote.prototype.redim = function () {
    var j = this.jeu; if (!j || !j.slots.length) return;
    var W = this.aire.clientWidth, H = this.aire.clientHeight; if (!W || !H) return;
    var L = Math.max(40, Math.min(W / j.c, H / j.r) * .84 * this.s.jTaille / 100);
    this.aire.style.setProperty('--L', L + 'px');
    j.slots.forEach(function (sl) {
      var ex = Math.max(0, (W / j.c - L)) * .8 / W, ey = Math.max(0, (H / j.r - L)) * .8 / H; // place libre autour de la lettre
      sl.el.style.setProperty('--x', (sl.cx + sl.jx * ex).toFixed(4)); sl.el.style.setProperty('--y', (sl.cy + sl.jy * ey).toFixed(4));
    });
  };
  // Une lettre : demandée ou non. Les « sosies » (b/d, m/n…) font environ 2 leurres sur 3.
  Cote.prototype.nouvelle = function (cible) {
    var j = this.jeu, l;
    if (cible) l = j.base;
    else if (Math.random() < .67) l = tirer(sosies(j.base));
    else { do { l = tirer(ALPHA); } while (l === j.base); }
    var maj = j.casse === 'maj' ? true : j.casse === 'min' ? false : Math.random() < .5;
    return { l: maj ? l.toUpperCase() : l, cible: !!cible };
  };
  Cote.prototype.cibles = function () { return this.jeu.slots.filter(function (s) { return s.occ && s.data.cible; }).length; };
  // La nouvelle lettre est-elle demandée ? On garde à peu près le même nombre de lettres demandées à l'écran,
  // tant que le plafond de la partie n'est pas atteint.
  Cote.prototype.veutCible = function () {
    var j = this.jeu; if (j.apparues >= regles.rMax) return false;
    var vis = this.cibles(), voulu = Math.round(regles.rNb * regles.rPart / 100);
    if (vis < Math.max(2, voulu - 1)) return true;
    if (vis > voulu) return false;
    return Math.random() < regles.rPart / 100;
  };
  Cote.prototype.poser = function (slot, cible) {
    var j = this.jeu; slot.data = this.nouvelle(cible); slot.occ = true; slot.rot = Math.random() * 2 - 1; slot.col = alea(6);
    if (cible) j.apparues++;
    this.habiller(slot);
    slot.el.classList.remove('vide', 'flash-bon', 'flash-mauvais');
    if (!reduit()) { slot.el.classList.remove('entre'); void slot.el.offsetWidth; slot.el.classList.add('entre'); }
  };
  Cote.prototype.habiller = function (slot) {
    if (!slot.data) return;
    var s = this.s, pal = PAL[s.jFond], el = slot.el, j = this.jeu;
    el.className = 'let f-' + s.jForme + (slot.occ ? '' : ' vide');
    el.textContent = slot.data.l;
    el.setAttribute('aria-label', 'Lettre ' + slot.data.l);
    var coul = s.jCouleurs === 'variee' ? (pal.dark ? VARIEES_CLAIR : VARIEES)[slot.col] : (s.jUnie === 'encre' ? pal.ink : UNIES[s.jUnie]);
    el.style.setProperty('--col', coul); el.style.setProperty('--ink', pal.ink); el.style.setProperty('--surf', pal.surf); el.style.setProperty('--line', pal.line);
    el.style.setProperty('--contour', s.jContour + 'px'); el.style.setProperty('--ombre', s.jOmbre + 'px');
    el.style.setProperty('--police', POLICES[j.style === 'cur' ? s.jPoliceCur : s.jPoliceImp]);
    el.style.setProperty('--r', (slot.rot * s.jRot).toFixed(1) + 'deg');
  };
  Cote.prototype.habillerTout = function () {
    var me = this, s = this.s, pal = PAL[s.jFond];
    this.aire.style.setProperty('--bg', pal.bg);
    this.aire.classList.toggle('fond-cahier', !!pal.cahier);
    this.dessinerHud(); this.redim();
    this.jeu.slots.forEach(function (sl) { me.habiller(sl); });
  };
  Cote.prototype.commencer = function () {
    var me = this, j = this.jeu, voulu = Math.round(regles.rNb * regles.rPart / 100);
    this.habillerTout();
    var libres = melanger(j.slots.slice()), i;
    for (i = 0; i < regles.rNb; i++) this.poser(libres[i], i < voulu);
    j.debut = performance.now(); j.prochain = j.debut + regles.rDelai * 1000;
    j.timer = setInterval(function () { me.tic(); }, 100);
  };
  Cote.prototype.vides = function (sauf) { return this.jeu.slots.filter(function (s) { return !s.occ && s !== sauf; }); };
  Cote.prototype.retirer = function (slot, bon) {
    slot.occ = false;
    var el = slot.el, s = this.s;
    if (s.jRetour === 'flash' && !reduit()) {
      el.classList.add(bon ? 'flash-bon' : 'flash-mauvais');
      setTimeout(function () { if (!slot.occ) el.classList.add('vide'); }, 140);
    } else el.classList.add('vide');
  };
  Cote.prototype.toucher = function (slot) {
    var j = this.jeu; if (!j || j.fin || !slot.occ) return;
    var bon = slot.data.cible;
    if (bon) j.nbBons++; else j.nbMauvais++;
    this.retour(slot, bon);
    this.retirer(slot, bon);
    // Une nouvelle lettre apparaît ailleurs, jamais à la place de celle qu'on vient de toucher.
    var ou = this.vides(slot); if (ou.length) this.poser(tirer(ou), this.veutCible());
    this.majHud(j.duree - (performance.now() - j.debut) / 1000);
    this.verifierFin();
  };
  Cote.prototype.retour = function (slot, bon) {
    if (this.s.jRetour !== 'pastille') return;
    var p = document.createElement('div'); p.className = 'pastille-fb ' + (bon ? 'bon' : 'mauvais'); p.textContent = bon ? '✓ +1' : '✗';
    p.style.left = (parseFloat(slot.el.style.getPropertyValue('--x')) * 100) + '%'; p.style.top = (parseFloat(slot.el.style.getPropertyValue('--y')) * 100) + '%';
    this.aire.appendChild(p); setTimeout(function () { p.remove(); }, 700);
  };
  // Toutes les N secondes, une lettre non demandée disparaît et une autre apparaît ailleurs (parfois une lettre demandée).
  Cote.prototype.tic = function () {
    var j = this.jeu; if (!j || j.fin) return;
    var now = performance.now(), restant = j.duree - (now - j.debut) / 1000;
    if (now >= j.prochain) {
      j.prochain += regles.rDelai * 1000;
      var non = j.slots.filter(function (s) { return s.occ && !s.data.cible; });
      if (non.length) {
        var vieux = tirer(non); this.retirer(vieux, false);
        var ou = this.vides(vieux); if (ou.length) this.poser(tirer(ou), this.veutCible());
      }
    }
    this.majHud(restant);
    if (restant <= 0) this.finir('temps'); else this.verifierFin();
  };
  // Plus aucune lettre demandée à l'écran et plus aucune à venir : la partie s'arrête.
  Cote.prototype.verifierFin = function () {
    var j = this.jeu; if (!j || j.fin) return;
    if (j.apparues >= regles.rMax && this.cibles() === 0) this.finir('toutes');
  };
  Cote.prototype.finir = function (raison) {
    var j = this.jeu; if (!j || j.fin) return;
    j.fin = true; clearInterval(j.timer);
    var p = PROFILS[this.choix.profil], nouveau = j.nbBons > p.record;
    if (nouveau) p.record = j.nbBons;
    this.dernier = { bons: j.nbBons, mauvais: j.nbMauvais, nouveau: nouveau, raison: raison, base: j.base, casse: j.casse, style: j.style, record: p.record };
    this.jeu = null;
    this.montrer('fin');
  };

  /* ---------- Fin de partie ---------- */
  Cote.prototype.dessinerFin = function () {
    var s = this.s, d = this.dernier || { bons: 24, mauvais: 3, nouveau: true, raison: 'temps', base: 'm', casse: 'maj', style: 'imp', record: 24, exemple: true }, el = this.v('fin');
    el.className = 'vue fin' + (PAL[s.fFond].dark ? ' nuit' : '') + (PAL[s.fFond].cahier ? ' fond-cahier' : '');
    el.setAttribute('style', varsPalette(s.fFond));
    var nom = PROFILS[this.choix.profil].nom;
    el.innerHTML = '<h3>' + (d.raison === 'toutes' ? 'Tu les as toutes trouvées !' : d.bons >= 20 ? 'Bravo ' + esc(nom) + ' !' : 'Bien joué ' + esc(nom) + ' !') + '</h3>' +
      '<div class="score" aria-label="' + d.bons + ' lettres trouvées">' + d.bons + '</div><p>lettre' + (d.bons > 1 ? 's' : '') + ' « ' + esc(libelle(d.base, d.casse).replace(/(.)(.)/, '$1 $2')) + ' » trouvée' + (d.bons > 1 ? 's' : '') + '</p>' +
      '<p>' + d.mauvais + ' erreur' + (d.mauvais > 1 ? 's' : '') + '</p>' +
      (d.nouveau ? '<p class="nouveau">🏅 Nouveau record !</p>' : '<p>Ton record : <b>' + d.record + '</b></p>') +
      '<p class="gain">⭐ +' + ETOILES + ' étoiles</p>' +
      '<div class="actions"><button type="button" class="btn-jouer b-' + s.fBouton + '" data-rejouer="1">Rejouer</button><button type="button" class="btn-second" data-retour="1">Changer de lettre</button></div>' +
      (d.exemple ? '<p class="info" style="font-weight:400;font-size:.8rem">(exemple — joue une partie pour voir ton vrai résultat)</p>' : '');
  };

  /* ======================= Mise en place ======================= */
  var cotes = $('#cotes'), A, B;
  ['A', 'B'].forEach(function (id) { var d = document.createElement('section'); d.className = 'cote'; d.setAttribute('aria-label', 'Proposition ' + id); cotes.appendChild(d); (id === 'A' ? (A = new Cote(id, d)) : (B = new Cote(id, d))); });

  // Règles communes
  var comm = $('.commun');
  REGLES_SCHEMA.forEach(function (r) {
    var l = document.createElement('label'); l.className = 'ch';
    l.innerHTML = esc(r.l) + ' <output>' + r.v + r.u + '</output><input type="range" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" value="' + r.v + '">';
    l.querySelector('input').addEventListener('input', function (e) {
      regles[r.k] = Number(e.target.value); l.querySelector('output').textContent = e.target.value + r.u;
      [A, B].forEach(function (c) { if (c.vue === 'prep') c.dessinerPrep(); });
      resume();
    });
    comm.appendChild(l);
  });
  $('#format').addEventListener('change', function (e) { [A, B].forEach(function (c) { c.formater(e.target.value); if (c.vue === 'jeu') c.lancer(); }); resume(); });

  // Version : clic = historique
  $('#version').addEventListener('click', function () { var d = $('#histo'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });

  /* ---------- « Copier mes choix » ---------- */
  function ligneReglages(c) {
    var out = [];
    SCHEMA.forEach(function (g) {
      out.push('  [' + g.g + ']');
      g.items.forEach(function (it) {
        var v = c.s[it.k];
        if (it.t === 'sel') { var o = it.o.filter(function (x) { return x[0] === v; })[0]; v = o ? o[1] : v; } else if (it.t === 'chk') v = v ? 'oui' : 'non'; else v = v + it.u;
        out.push('  - ' + it.l + ' : ' + v);
      });
    });
    return out.join('\n');
  }
  function resume() {
    var t = [];
    function radio(n) { var r = document.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ''; }
    t.push('MES CHOIX — Jeu des repères visuels (page de test v1.0)');
    t.push('Page de préparation : ' + radio('c-prep'));
    t.push('Page de jeu : ' + radio('c-jeu'));
    t.push('Écran de fin : ' + radio('c-fin'));
    t.push('Format testé : ' + $('#format').selectedOptions[0].textContent);
    t.push('Remarques : ' + ($('#remarques').value.trim() || '(aucune)'));
    t.push('');
    t.push('RÈGLES COMMUNES');
    REGLES_SCHEMA.forEach(function (r) { t.push('- ' + r.l + ' : ' + regles[r.k] + r.u); });
    t.push('');
    t.push('RÉGLAGES DE A'); t.push(ligneReglages(A));
    t.push('');
    t.push('RÉGLAGES DE B'); t.push(ligneReglages(B));
    $('#resume').textContent = t.join('\n');
    return t.join('\n');
  }
  document.addEventListener('input', function (e) { if (e.target.closest('.choix') || e.target.closest('.reglages')) resume(); });
  document.addEventListener('change', resume);
  $('#copier').addEventListener('click', function () {
    var txt = resume(), msg = $('#copie-msg');
    function secours() {
      var r = document.createRange(); r.selectNodeContents($('#resume')); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      msg.textContent = 'Copie impossible ici : le texte est sélectionné, copie-le à la main (Ctrl+C).';
    }
    try { navigator.clipboard.writeText(txt).then(function () { msg.textContent = 'Copié ! Colle-le dans la discussion.'; }, secours); } catch (e) { secours(); }
  });
  resume();

  // Pour les tests automatiques de la page
  window.__test = { A: A, B: B, regles: regles, PROFILS: PROFILS };
})();
