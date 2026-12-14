// Mini-jeu « Mots mêlés » en anglais (v11.51, demandes du 12/12/2026 à 12 h 24 et 12 h 29, backlog ligne 765 ; v11.52, demande du 13/12/2026).
// Réglages choisis par l'utilisateur : liste des mots à trouver en images (le mot français quand le mot n'a pas de pictogramme),
// grille qui grandit avec le niveau (v11.52) : niveaux 1-4 → 5 × 5, niveaux 5-8 → 6 × 6, niveaux 9-10 → 6 colonnes × 8 lignes.
// Toucher une image de la liste dit le mot en anglais (voix en-GB). Les mots ne sont pas en ligne droite : chacun suit un chemin libre de case en case voisine
// (ligne, colonne ou diagonale, avec des changements de sens, y compris vers le haut), sans jamais repasser par la même case.
// Une case n'appartient qu'à un seul mot ; les autres cases reçoivent des lettres au hasard.
// Tracer un mot : appuyer sur sa première lettre, garder le doigt (ou le bouton de la souris) enfoncé et glisser de lettre en
// lettre ; chaque lettre survolée s'allume, revenir sur l'avant-dernière lettre efface la dernière ; lâcher pour valider.
// Au clavier : Tab jusqu'à une lettre puis Entrée, lettre voisine après lettre voisine (le mot est validé dès qu'il est complet).
// 10 niveaux (js/mj-anglais.js) ; mots par grille (choix « Progressif » du 13/12/2026) : 3 mots de 3 à 5 lettres en 5 × 5,
// 4 mots de 3 à 6 lettres en 6 × 6, 5 mots de 3 à 7 lettres en 6 × 8. Fin : tous les mots trouvés, temps
// affiché ; le mode Mini-jeux donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJMelesAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  // Réglages selon le niveau : taille de la grille, nombre de mots et longueur maximale d'un mot.
  function reglages(niveau) {
    if (niveau <= 4) return { cols: 5, lignes: 5, nb: 3, max: 5 };
    if (niveau <= 8) return { cols: 6, lignes: 6, nb: 4, max: 6 };
    // v11.59 (demande du 14/12/2026) : en paysage (écran plus large que haut), on inverse colonnes et lignes : 8 × 6 au lieu de 6 × 8, pour gagner de la place.
    var large = !!(racine.matchMedia && racine.matchMedia('(min-aspect-ratio: 5/4)').matches);
    return { cols: large ? 8 : 6, lignes: large ? 6 : 8, nb: 5, max: 7 };
  }
  var REMPLISSAGE = 'eeeaaiioonnrrssttlldcumhgpbfywkv'; // lettres au hasard, les plus courantes plus souvent
  var COULEURS = ['#2f9e5b', '#3b6cf6', '#e8562a', '#a347c8', '#d6336c']; // mêmes couleurs que .mjx-c0 à .mjx-c4 (css/site.css)
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };
  var bonMot = function (max) { return function (m) { return new RegExp('^[a-z]{3,' + max + '}$').test(m.en); }; };

  // d = { cols, lignes } : la taille de la grille (une case = ligne × cols + colonne).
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
      var v = A().melanger(voisins(ch[ch.length - 1], dim)).filter(function (k) { return libre[k] && ch.indexOf(k) < 0; });
      for (var i = 0; i < v.length; i++) { var r = pousser(ch.concat(v[i])); if (r) return r; }
      return null;
    }
    var depart = A().melanger(libre.map(function (x, k) { return x ? k : -1; }).filter(function (k) { return k >= 0; }));
    for (var d = 0; d < depart.length && essais <= 4000; d++) { var r = pousser([depart[d]]); if (r) return r; }
    return null;
  }

  // Une grille : r.nb mots placés en chemins libres, le reste rempli au hasard. Renvoie { cols, lignes, lettres[cols × lignes], mots[{ mot, cases }] }.
  // Liste en images : on prend les mots imagés quand le niveau en a assez (15 ou plus : niveaux 1 à 4), sinon tous les mots.
  function grille(niveau) {
    var r = reglages(niveau), bon = bonMot(r.max), imagé = function (m) { return bon(m) && !!m.picto; },
      filtre = A().mots(niveau, imagé).length >= 15 ? imagé : bon;
    for (var essai = 0; essai < 60; essai++) {
      var choisis = A().tirer(niveau, r.nb, filtre), libre = [], lettres = [], ok = true, places = [];
      for (var k = 0; k < r.cols * r.lignes; k++) { libre.push(true); lettres.push(''); }
      // Les plus longs d'abord : plus faciles à caser dans une grille encore vide.
      choisis.sort(function (a, b) { return b.en.length - a.en.length; });
      for (var i = 0; i < choisis.length && ok; i++) {
        var ch = chemin(libre, choisis[i].en.length, r);
        if (!ch) { ok = false; break; }
        ch.forEach(function (c, j) { libre[c] = false; lettres[c] = choisis[i].en[j]; });
        places.push({ mot: choisis[i], cases: ch, trouve: false });
      }
      if (!ok || choisis.length < r.nb) continue;
      for (var f = 0; f < lettres.length; f++) if (!lettres[f]) lettres[f] = REMPLISSAGE[Math.floor(Math.random() * REMPLISSAGE.length)];
      return { cols: r.cols, lignes: r.lignes, lettres: lettres, mots: A().melanger(places) };
    }
    return null;
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, tic = null, trace = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjx', dernier: dernier, detail: function (n) { var r = reglages(n); return r.nb + ' mots cachés dans une grille de ' + r.cols + ' × ' + r.lignes; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      var g = grille(n);
      if (!g) { choix(); return; }
      p = { niveau: n, g: g, trouves: 0, debut: Date.now(), sel: [], clavier: false };
      courant = p;
      var h = '<section class="mja mja-meles"><div class="mjh-haut"><span>Mots : <strong class="mjx-trouves">0</strong> / ' + g.mots.length + '</span><span class="mjh-niv">Niveau ' + n + '</span><span class="mjx-temps" role="timer">0:00</span></div>' +
        '<ul class="mjx-liste" aria-label="Mots à trouver">';
      g.mots.forEach(function (w, i) { h += '<li class="mjx-mot mjx-c' + (i % COULEURS.length) + '" data-m="' + i + '"><button type="button" class="mjx-dire" data-m="' + i + '" aria-label="Écouter le mot : ' + esc(w.mot.fr) + '">' + A().indice(w.mot, 'mja-picto mjx-picto') + '</button><span class="mjx-en" lang="en"></span></li>'; });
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
      var t = sel.map(function (k) { return p.g.lettres[k]; }).join('');
      for (var i = 0; i < p.g.mots.length; i++) if (!p.g.mots[i].trouve && p.g.mots[i].mot.en === t) return i;
      return -1;
    }
    function valider(fin) {
      var i = motDu(p.sel), r = hote.querySelector('.mja-retour');
      if (i >= 0) {
        var w = p.g.mots[i]; w.trouve = true; w.trace = p.sel.slice(); p.trouves++;
        var li = hote.querySelector('.mjx-mot[data-m="' + i + '"]'); li.classList.add('trouve'); li.querySelector('.mjx-en').textContent = w.mot.en;
        hote.querySelector('.mjx-trouves').textContent = p.trouves;
        r.className = 'mja-retour juste'; r.textContent = 'Bravo ! ' + w.mot.en + ' = ' + w.mot.fr;
        A().dire(w.mot.en);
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
      var ligne = '<span class="quiz-contexte">Mots mêlés › niveau ' + fin.niveau + ' : ' + esc(A().NOMS[fin.niveau]) + '</span><br>' + fin.g.mots.length + ' mots trouvés en <strong class="quiz-score">' +
        (s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60 < 10 ? '0' : '') + (s % 60) : s) + ' s</strong>';
      setTimeout(function () { if (vivant && opts.fini) opts.fini(true, ligne); }, 900);
    }

    // ---------- Le geste : appuyer, glisser, lâcher ----------
    // La case sous le doigt est cherchée avec elementFromPoint (le doigt reste « capturé » par la première case touchée).
    // Une case ne compte que si le doigt passe près de son centre (zone de 72 %), pour que les diagonales ne touchent pas leurs voisines.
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
    // Toucher l'image (ou le mot français) d'un mot de la liste : la voix anglaise le dit, trouvé ou non.
    function dire(e) {
      var b = e.target.closest('.mjx-dire');
      if (!p || !b || !hote.contains(b)) return;
      A().dire(p.g.mots[Number(b.dataset.m)].mot.en);
    }
    hote.addEventListener('click', clic);
    hote.addEventListener('click', dire);
    choix();
    return { detruire: function () {
      vivant = false; p = null; courant = null; clearInterval(tic); A().taire();
      document.removeEventListener('pointermove', bouge); document.removeEventListener('pointerup', haut); document.removeEventListener('pointercancel', haut);
    } };
  }

  racine.MJMelesAnglais = { monter: monter, grille: grille, voisin: voisin, reglages: reglages, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
