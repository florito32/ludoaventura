// Mini-jeu « Mots mêlés » en français (v11.81, demande du 18/12/2026, backlog lignes 823 et 824).
// Calqué sur les mots mêlés d'anglais (js/mj-meles-anglais.js) : liste des mots à trouver en images (Twemoji), chaque mot suit un chemin
// libre de cases voisines (ligne, colonne ou diagonale, changements de sens), jamais deux fois la même case ; une case n'appartient
// qu'à un seul mot ; les autres reçoivent des lettres au hasard. Tracé : appuyer sur la première lettre, garder le doigt (ou le bouton
// de la souris) enfoncé, glisser de lettre en lettre, lâcher ; revenir sur l'avant-dernière lettre efface la dernière.
// Un mot peut aussi être tracé en partant de sa dernière lettre.
// Au clavier : Tab jusqu'à une lettre puis Entrée, lettre voisine après lettre voisine (le mot est validé dès qu'il est complet).
// Différences avec l'anglais : la grille fait toujours 8 colonnes × 6 lignes (demande du 18/12/2026), à tous les niveaux ; le niveau
// règle le nombre de mots (3 aux niveaux 1-4, 4 aux niveaux 5-8, 5 aux niveaux 9-10) et leur longueur maximale (5, 6 ou 7 lettres,
// choix « Progressif » repris de l'anglais, à valider). Pas de voix : l'image est l'indice, dire le mot donnerait la réponse.
// Les lettres de la grille n'ont pas d'accent (é → e) ; le mot s'écrit avec ses accents dans la liste quand on l'a trouvé.
// Fin : tous les mots trouvés, temps affiché ; le mode Mini-jeux donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJMelesFrancais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var COLS = 8, LIGNES = 6;
  function reglages(niveau) {
    if (niveau <= 4) return { cols: COLS, lignes: LIGNES, nb: 3, max: 5 };
    if (niveau <= 8) return { cols: COLS, lignes: LIGNES, nb: 4, max: 6 };
    return { cols: COLS, lignes: LIGNES, nb: 5, max: 7 };
  }
  var REMPLISSAGE = 'eeeaaiioonnrrssttlldcumhgpbfvqjxz'; // lettres au hasard, les plus courantes plus souvent
  var COULEURS = ['#2f9e5b', '#3b6cf6', '#e8562a', '#a347c8', '#d6336c']; // mêmes couleurs que .mjx-c0 à .mjx-c4 (css/site.css)
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var F = function () { return racine.MJFrancais; };

  function voisins(k, d) {
    var r = Math.floor(k / d.cols), c = k % d.cols, l = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < d.lignes && cc >= 0 && cc < d.cols) l.push(rr * d.cols + cc);
    }
    return l;
  }
  function voisin(a, b, d) { return voisins(a, d).indexOf(b) >= 0; }

  // Un chemin de n cases libres voisines (recherche en profondeur au hasard, avec retour en arrière et une limite d'essais).
  function chemin(libre, n, dim) {
    var essais = 0;
    function pousser(ch) {
      if (ch.length === n) return ch;
      if (++essais > 4000) return null;
      var v = F().melanger(voisins(ch[ch.length - 1], dim)).filter(function (k) { return libre[k] && ch.indexOf(k) < 0; });
      for (var i = 0; i < v.length; i++) { var r = pousser(ch.concat(v[i])); if (r) return r; }
      return null;
    }
    var depart = F().melanger(libre.map(function (x, k) { return x ? k : -1; }).filter(function (k) { return k >= 0; }));
    for (var d = 0; d < depart.length && essais <= 4000; d++) { var r = pousser([depart[d]]); if (r) return r; }
    return null;
  }

  // Une grille : r.nb mots placés en chemins libres, le reste rempli au hasard. Renvoie { cols, lignes, lettres[cols × lignes], mots[{ mot, cases }] }.
  function grille(niveau) {
    var r = reglages(niveau);
    for (var essai = 0; essai < 60; essai++) {
      var choisis = F().tirer(niveau, r.nb, 3, r.max), libre = [], lettres = [], ok = true, places = [];
      for (var k = 0; k < r.cols * r.lignes; k++) { libre.push(true); lettres.push(''); }
      // Les plus longs d'abord : plus faciles à caser dans une grille encore vide.
      choisis.sort(function (a, b) { return b.cle.length - a.cle.length; });
      for (var i = 0; i < choisis.length && ok; i++) {
        var ch = chemin(libre, choisis[i].cle.length, r);
        if (!ch) { ok = false; break; }
        ch.forEach(function (c, j) { libre[c] = false; lettres[c] = choisis[i].cle[j]; });
        places.push({ mot: choisis[i], cases: ch, trouve: false });
      }
      if (!ok || choisis.length < r.nb) continue;
      for (var f = 0; f < lettres.length; f++) if (!lettres[f]) lettres[f] = REMPLISSAGE[Math.floor(Math.random() * REMPLISSAGE.length)];
      return { cols: r.cols, lignes: r.lignes, lettres: lettres, mots: F().melanger(places) };
    }
    return null;
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, tic = null, trace = null, esc = F().esc;

    function choix() {
      F().choixNiveau(hote, { id: 'mjf', dernier: dernier, detail: function (n) { var r = reglages(n); return r.nb + ' mots cachés dans une grille de ' + r.cols + ' × ' + r.lignes; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      var g = grille(n);
      if (!g) { choix(); return; }
      p = { niveau: n, g: g, trouves: 0, debut: Date.now(), sel: [], clavier: false };
      courant = p;
      var h = '<section class="mja mja-meles mja-meles-fr"><div class="mjh-haut"><span>Mots : <strong class="mjx-trouves">0</strong> / ' + g.mots.length + '</span><span class="mjh-niv">Niveau ' + n + '</span><span class="mjx-temps" role="timer">0:00</span></div>' +
        '<ul class="mjx-liste" aria-label="Mots à trouver, donnés en images">';
      g.mots.forEach(function (w, i) { h += '<li class="mjx-mot mjx-c' + (i % COULEURS.length) + '" data-m="' + i + '"><span class="mjx-dire mjx-image">' + F().image(w.mot, 'mja-picto mjx-picto') + '</span><span class="mjx-en"></span></li>'; });
      h += '</ul><div class="mjx-grille mjx-g' + g.cols + 'x' + g.lignes + '" role="grid" aria-label="Grille de lettres, ' + g.cols + ' colonnes et ' + g.lignes + ' lignes"><svg class="mjx-traits" viewBox="0 0 ' + g.cols + ' ' + g.lignes + '" aria-hidden="true" focusable="false"></svg>';
      g.lettres.forEach(function (l, k) { h += '<button type="button" class="mjx-case" data-k="' + k + '" aria-label="Ligne ' + (Math.floor(k / g.cols) + 1) + ', colonne ' + (k % g.cols + 1) + ' : ' + l + '">' + l + '</button>'; });
      h += '</div><p class="mja-retour" role="status"></p></section>';
      hote.innerHTML = h;
      tic = setInterval(temps, 1000);
    }
    function temps() { if (!p || !vivant) return; var s = Math.floor((Date.now() - p.debut) / 1000); hote.querySelector('.mjx-temps').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }

    // Traits : un trait épais arrondi par mot trouvé (sa couleur), et le tracé en cours (jaune).
    function trait(cases, couleur, classe) {
      return '<polyline class="' + classe + '" points="' + cases.map(function (k) { return (k % p.g.cols + 0.5) + ',' + (Math.floor(k / p.g.cols) + 0.5); }).join(' ') + '" stroke="' + couleur + '"/>' +
        (cases.length === 1 ? '<circle class="' + classe + '" cx="' + (cases[0] % p.g.cols + 0.5) + '" cy="' + (Math.floor(cases[0] / p.g.cols) + 0.5) + '" r=".3" fill="' + couleur + '"/>' : '');
    }
    function dessiner() {
      var s = '';
      p.g.mots.forEach(function (w, i) { if (w.trouve) s += trait(w.trace, COULEURS[i % COULEURS.length], 'mjx-trait'); });
      if (p.sel.length) s += trait(p.sel, '#ffd23f', 'mjx-trait mjx-encours');
      hote.querySelector('.mjx-traits').innerHTML = s;
      hote.querySelectorAll('.mjx-case.choisie').forEach(function (b) { b.classList.remove('choisie'); });
      p.sel.forEach(function (k) { hote.querySelector('.mjx-case[data-k="' + k + '"]').classList.add('choisie'); });
    }
    // Ajoute une case au tracé : la première, une voisine libre de la dernière, ou l'avant-dernière (retour en arrière).
    function etendre(k) {
      var s = p.sel, n = s.length;
      if (!n) { s.push(k); dessiner(); return true; }
      if (k === s[n - 1]) return false;
      if (n > 1 && k === s[n - 2]) { s.pop(); dessiner(); return true; }
      if (s.indexOf(k) >= 0 || !voisin(s[n - 1], k, p.g)) return false;
      s.push(k); dessiner(); return true;
    }
    // Le tracé forme-t-il un mot pas encore trouvé ? (n'importe quel chemin de cases voisines qui l'écrit compte)
    function motDu(sel) {
      var t = sel.map(function (k) { return p.g.lettres[k]; }).join(''), env = t.split('').reverse().join(''); // un mot tracé à l'envers compte aussi
      for (var i = 0; i < p.g.mots.length; i++) if (!p.g.mots[i].trouve && (p.g.mots[i].mot.cle === t || p.g.mots[i].mot.cle === env)) return i;
      return -1;
    }
    function valider(fin) {
      var i = motDu(p.sel), r = hote.querySelector('.mja-retour');
      if (i >= 0) {
        var w = p.g.mots[i]; w.trouve = true; w.trace = p.sel.slice(); p.trouves++;
        var li = hote.querySelector('.mjx-mot[data-m="' + i + '"]'); li.classList.add('trouve'); li.querySelector('.mjx-en').textContent = w.mot.mot;
        hote.querySelector('.mjx-trouves').textContent = p.trouves;
        r.className = 'mja-retour juste'; r.textContent = 'Bravo ! ' + w.mot.mot;
        p.sel = []; dessiner();
        if (p.trouves === p.g.mots.length) finir();
        return;
      }
      if (fin) {
        if (p.sel.length > 1) { r.className = 'mja-retour'; r.textContent = ''; var gr = hote.querySelector('.mjx-grille'); gr.classList.add('secoue'); setTimeout(function () { gr.classList.remove('secoue'); }, 500); }
        p.sel = []; dessiner();
      }
    }
    function finir() {
      clearInterval(tic); tic = null;
      var fin = p, s = Math.round((Date.now() - fin.debut) / 1000); p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Mots mêlés › niveau ' + fin.niveau + ' : ' + esc(F().NOMS[fin.niveau]) + '</span><br>' + fin.g.mots.length + ' mots trouvés en <strong class="quiz-score">' +
        (s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60 < 10 ? '0' : '') + (s % 60) : s) + ' s</strong>';
      setTimeout(function () { if (vivant && opts.fini) opts.fini(true, ligne); }, 900);
    }

    // ---------- Le geste : appuyer, glisser, lâcher ----------
    // La case sous le doigt est cherchée avec elementFromPoint ; elle ne compte que si le doigt passe près de son centre (zone de 72 %),
    // pour que les diagonales ne touchent pas leurs voisines.
    function caseSous(x, y) {
      var e = document.elementFromPoint(x, y), b = e && e.closest ? e.closest('.mjx-case') : null;
      if (!b || !hote.contains(b)) return -1;
      var r = b.getBoundingClientRect(), dx = Math.abs(x - (r.left + r.width / 2)), dy = Math.abs(y - (r.top + r.height / 2));
      return dx <= r.width * 0.36 && dy <= r.height * 0.36 ? Number(b.dataset.k) : -1;
    }
    function bas(e) {
      var b = e.target.closest('.mjx-case');
      if (!p || !b || !hote.contains(b) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      p.clavier = false; p.sel = [];
      trace = e.pointerId;
      try { b.releasePointerCapture(e.pointerId); } catch (x) { /* rien */ }
      etendre(Number(b.dataset.k));
    }
    function bouge(e) {
      if (!p || trace !== e.pointerId) return;
      e.preventDefault();
      var k = caseSous(e.clientX, e.clientY);
      if (k >= 0) etendre(k);
    }
    function haut(e) {
      if (!p || trace !== e.pointerId) return;
      trace = null;
      valider(true);
    }
    // Clavier (Entrée ou Espace sur une lettre) : la lettre s'ajoute au tracé ; le mot est validé dès qu'il est complet.
    function clic(e) {
      var b = e.target.closest('.mjx-case');
      if (!p || !b || !hote.contains(b) || e.detail !== 0) return;
      var k = Number(b.dataset.k);
      if (!p.clavier) { p.clavier = true; p.sel = []; }
      if (!etendre(k)) { p.sel = []; etendre(k); }
      valider(false);
    }
    hote.addEventListener('pointerdown', bas);
    document.addEventListener('pointermove', bouge, { passive: false });
    document.addEventListener('pointerup', haut);
    document.addEventListener('pointercancel', haut);
    hote.addEventListener('click', clic);
    choix();
    return { detruire: function () {
      vivant = false; p = null; courant = null; clearInterval(tic);
      document.removeEventListener('pointermove', bouge); document.removeEventListener('pointerup', haut); document.removeEventListener('pointercancel', haut);
    } };
  }

  racine.MJMelesFrancais = { monter: monter, grille: grille, voisin: voisin, reglages: reglages, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
