// Mini-jeu « Le pendu » en anglais (v11.47, demande du 12/12/2026, backlog ligne 763).
// Réglages choisis par l'utilisateur sur la page de test (12/12/2026) : indice = image (le mot français quand le mot n'a pas de
// pictogramme), erreurs = une montgolfière tenue par 6 ballons (un ballon s'envole à chaque mauvaise lettre), clavier ABC.
// 10 niveaux (de traduction depuis v11.55, voir plus bas) ; une partie = 5 mots de 3 à 10 lettres (hypothèse à valider).
// v11.52 : petite icône 🔊 près de l'indice, un clic dit le mot (demande du 13/12/2026).
// v11.55 (demande du 13/12/2026) : niveaux de traduction (A().tirerTraduction) : un mot proche du français reste aux premiers
// niveaux ; les niveaux hauts = mots très différents du français, rares et pièges d'orthographe (« recite » n'est plus au niveau 9).
// Le clavier de l'ordinateur marche aussi (touches A à Z). Fin : nombre de mots trouvés ; le mode Mini-jeux donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJPenduAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var MOTS = 5, BALLONS = 6, ABC = 'abcdefghijklmnopqrstuvwxyz';
  var COULEURS = ['#e3262a', '#ffe600', '#2f9e5b', '#1c3473', '#e8562a', '#8fc8ea'];
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };
  var bonMot = function (m) { return /^[a-z]{3,10}$/.test(m.en); };

  // La montgolfière : 6 ballons au-dessus d'une nacelle ; restants = ballons encore attachés.
  function montgolfiere(restants) {
    var s = '<svg class="mjp-ballons" viewBox="0 0 140 112" role="img" aria-label="' + restants + ' ballon' + (restants > 1 ? 's' : '') + ' sur ' + BALLONS + '">';
    for (var i = 0; i < BALLONS; i++) {
      var x = 15 + i * 22, y = 24 + (i % 2) * 8;
      if (i < restants) s += '<line x1="70" y1="86" x2="' + x + '" y2="' + (y + 13) + '" stroke="#5e4a3a" stroke-width="1"/><ellipse cx="' + x + '" cy="' + y + '" rx="10" ry="13" fill="' + COULEURS[i] + '" stroke="#3b2a1e" stroke-width="1.2"/>';
    }
    return s + '<rect x="56" y="86" width="28" height="18" rx="4" fill="#a0702a" stroke="#3b2a1e" stroke-width="1.5"/></svg>';
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, minuterie = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjp', dernier: dernier, detail: function () { return MOTS + ' mots à deviner, ' + BALLONS + ' ballons par mot'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      var l = A().tirerTraduction(n, MOTS, bonMot, 'pendu');
      p = { niveau: n, mots: l, k: 0, trouves: 0, verrou: false };
      courant = p;
      mot();
    }
    function mot() {
      var m = p.mots[p.k];
      p.vues = {}; p.erreurs = 0; p.lettres = 0; p.verrou = false;
      var h = '<section class="mja mja-pendu"><div class="mjh-haut"><span class="mjp-num">Mot ' + (p.k + 1) + ' / ' + p.mots.length + '</span><span class="mjh-niv">Niveau ' + p.niveau + '</span></div>' +
        '<div class="mjp-scene"><div class="mjp-indice">' + A().indice(m) +
        '<button type="button" class="btn-ecoute-anglais mjp-son" aria-label="Écouter le mot en anglais"><span aria-hidden="true">🔊</span></button></div><div class="mjp-air">' + montgolfiere(BALLONS) + '</div></div>' +
        '<div class="mjp-mot" aria-label="Mot de ' + m.en.length + ' lettres" lang="en">';
      for (var i = 0; i < m.en.length; i++) h += '<span class="mjp-case"></span>';
      h += '</div><p class="mja-retour" role="status"></p><div class="mjp-clavier" role="group" aria-label="Lettres">';
      for (var j = 0; j < ABC.length; j++) h += '<button type="button" class="mjp-touche" data-l="' + ABC[j] + '">' + ABC[j] + '</button>';
      h += '</div><button type="button" class="btn btn-principal mjh-suite mjp-suite" hidden>' + (p.k === p.mots.length - 1 ? 'Voir mon score' : 'Mot suivant') + '</button></section>';
      hote.innerHTML = h;
    }
    function jouer(l) {
      if (!p || !vivant || p.verrou || p.vues[l]) return;
      var m = p.mots[p.k], b = hote.querySelector('.mjp-touche[data-l="' + l + '"]');
      p.vues[l] = true;
      if (b) b.disabled = true;
      if (m.en.indexOf(l) >= 0) {
        if (b) b.classList.add('bonne');
        var cases = hote.querySelectorAll('.mjp-case');
        for (var i = 0; i < m.en.length; i++) if (m.en[i] === l) { cases[i].textContent = l; p.lettres++; }
        if (p.lettres === m.en.length) finMot(true);
      } else {
        if (b) b.classList.add('fausse');
        p.erreurs++;
        hote.querySelector('.mjp-air').innerHTML = montgolfiere(BALLONS - p.erreurs);
        if (p.erreurs >= BALLONS) finMot(false);
      }
    }
    function finMot(gagne) {
      var m = p.mots[p.k];
      p.verrou = true;
      if (gagne) p.trouves++;
      hote.querySelectorAll('.mjp-case').forEach(function (c, i) { if (!c.textContent) { c.textContent = m.en[i]; c.classList.add('manquee'); } });
      hote.querySelectorAll('.mjp-touche').forEach(function (b) { b.disabled = true; });
      var r = hote.querySelector('.mja-retour');
      r.className = 'mja-retour ' + (gagne ? 'juste' : 'faux');
      r.textContent = (gagne ? 'Bravo ! ' : 'Tous les ballons sont partis… ') + m.en + ' = ' + m.fr;
      A().dire(m.en);
      var s = hote.querySelector('.mjp-suite'); s.hidden = false; s.focus({ preventScroll: true });
    }
    function suite() {
      if (!p || !vivant) return;
      p.k++;
      if (p.k < p.mots.length) { mot(); return; }
      var fin = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Le pendu › niveau ' + fin.niveau + ' : ' + esc(A().NOMS[fin.niveau]) + '</span><br>Mots trouvés : <strong class="quiz-score">' + fin.trouves + ' / ' + fin.mots.length + '</strong>';
      if (opts.fini) opts.fini(fin.trouves * 2 >= fin.mots.length, ligne);
    }
    function clic(e) {
      var t = e.target.closest('.mjp-touche'); if (t && hote.contains(t)) { jouer(t.dataset.l); return; }
      if (e.target.closest('.mjp-son')) { if (p && vivant) A().dire(p.mots[p.k].en); return; } // 🔊 : la voix anglaise dit le mot
      if (e.target.closest('.mjp-suite')) suite();
    }
    function touche(e) {
      if (!p || e.ctrlKey || e.metaKey || e.altKey || !hote.isConnected) return;
      var l = String(e.key || '').toLowerCase();
      if (l.length === 1 && ABC.indexOf(l) >= 0) { e.preventDefault(); jouer(l); }
    }
    hote.addEventListener('click', clic);
    document.addEventListener('keydown', touche);
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; if (minuterie) clearTimeout(minuterie); document.removeEventListener('keydown', touche); A().taire(); } };
  }

  racine.MJPenduAnglais = { monter: monter, MOTS: MOTS, BALLONS: BALLONS, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
