// Mini-jeu « Le pendu » en français (v11.81, demande du 18/12/2026, backlog lignes 823 et 825).
// Calqué sur le pendu d'anglais (js/mj-pendu-anglais.js) : une montgolfière tenue par 6 ballons (un ballon s'envole à chaque mauvaise
// lettre), clavier ABC (celui de l'ordinateur marche aussi), 5 mots par partie, 10 niveaux.
// Différence voulue : l'indice est caché. On ne voit pas d'image ; le bouton « 💡 Indice » révèle seulement le THÈME du mot
// (Animaux, Fruits, Nature…). Hypothèse à valider : l'indice est gratuit et sans limite (il ne coûte pas de ballon).
// Longueur des mots selon le niveau (hypothèse à valider) : 1-2 → 3 à 5 lettres, 3-4 → 4 à 6, 5-6 → 5 à 7, 7-8 → 6 à 9, 9-10 → 7 à 11.
// Les accents sont rendus quand la lettre est trouvée : la touche E dévoile é, è, ê et e ; les touches ne comptent pas les accents.
// Fin : nombre de mots trouvés ; le mode Mini-jeux donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJPenduFrancais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var MOTS = 5, BALLONS = 6, ABC = 'abcdefghijklmnopqrstuvwxyz';
  var COULEURS = ['#e3262a', '#ffe600', '#2f9e5b', '#1c3473', '#e8562a', '#8fc8ea'];
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var F = function () { return racine.MJFrancais; };

  function longueurs(niveau) {
    if (niveau <= 2) return [3, 5];
    if (niveau <= 4) return [4, 6];
    if (niveau <= 6) return [5, 7];
    if (niveau <= 8) return [6, 9];
    return [7, 11];
  }

  // La montgolfière : 6 ballons au-dessus d'une nacelle ; restants = ballons encore attachés (même dessin que le pendu d'anglais).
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
    var vivant = true, p = null, esc = F().esc;

    function choix() {
      F().choixNiveau(hote, { id: 'mjq', dernier: dernier, detail: function (n) { var l = longueurs(n); return MOTS + ' mots de ' + l[0] + ' à ' + l[1] + ' lettres, ' + BALLONS + ' ballons par mot'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      var l = longueurs(n);
      p = { niveau: n, mots: F().tirer(n, MOTS, l[0], l[1]), k: 0, trouves: 0, verrou: false };
      courant = p;
      mot();
    }
    function mot() {
      var m = p.mots[p.k];
      p.vues = {}; p.erreurs = 0; p.lettres = 0; p.verrou = false; p.indice = false;
      var h = '<section class="mja mja-pendu mja-pendu-fr"><div class="mjh-haut"><span class="mjp-num">Mot ' + (p.k + 1) + ' / ' + p.mots.length + '</span><span class="mjh-niv">Niveau ' + p.niveau + '</span></div>' +
        '<div class="mjp-scene"><div class="mjp-indice mjp-theme"><span class="mjp-theme-txt" role="status"><span aria-hidden="true">❓</span> Thème caché</span>' +
        '<button type="button" class="btn mjp-indice-btn">💡 Indice</button></div><div class="mjp-air">' + montgolfiere(BALLONS) + '</div></div>' +
        '<div class="mjp-mot" aria-label="Mot de ' + m.cle.length + ' lettres">';
      for (var i = 0; i < m.cle.length; i++) h += '<span class="mjp-case"></span>';
      h += '</div><p class="mja-retour" role="status"></p><div class="mjp-clavier" role="group" aria-label="Lettres">';
      for (var j = 0; j < ABC.length; j++) h += '<button type="button" class="mjp-touche" data-l="' + ABC[j] + '">' + ABC[j] + '</button>';
      h += '</div><button type="button" class="btn btn-principal mjh-suite mjp-suite" hidden>' + (p.k === p.mots.length - 1 ? 'Voir mon score' : 'Mot suivant') + '</button></section>';
      hote.innerHTML = h;
    }
    function indice() {
      if (!p || !vivant || p.indice) return;
      p.indice = true;
      hote.querySelector('.mjp-theme-txt').innerHTML = '<span aria-hidden="true">💡</span> Thème : <strong>' + esc(p.mots[p.k].theme) + '</strong>';
      var b = hote.querySelector('.mjp-indice-btn'); if (b) b.hidden = true;
    }
    function jouer(l) {
      if (!p || !vivant || p.verrou || p.vues[l]) return;
      var m = p.mots[p.k], b = hote.querySelector('.mjp-touche[data-l="' + l + '"]');
      p.vues[l] = true;
      if (b) b.disabled = true;
      if (m.cle.indexOf(l) >= 0) {
        if (b) b.classList.add('bonne');
        var cases = hote.querySelectorAll('.mjp-case');
        for (var i = 0; i < m.cle.length; i++) if (m.cle[i] === l) { cases[i].textContent = m.mot[i]; p.lettres++; } // avec son accent
        if (p.lettres === m.cle.length) finMot(true);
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
      hote.querySelectorAll('.mjp-case').forEach(function (c, i) { if (!c.textContent) { c.textContent = m.mot[i]; c.classList.add('manquee'); } });
      hote.querySelectorAll('.mjp-touche').forEach(function (b) { b.disabled = true; });
      indice(); // le thème s'affiche à la fin du mot
      var r = hote.querySelector('.mja-retour');
      r.className = 'mja-retour ' + (gagne ? 'juste' : 'faux');
      r.textContent = (gagne ? 'Bravo ! ' : 'Tous les ballons sont partis… ') + 'Le mot était « ' + m.mot + ' ».';
      var s = hote.querySelector('.mjp-suite'); s.hidden = false; s.focus({ preventScroll: true });
    }
    function suite() {
      if (!p || !vivant) return;
      p.k++;
      if (p.k < p.mots.length) { mot(); return; }
      var fin = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Le pendu › niveau ' + fin.niveau + ' : ' + esc(F().NOMS[fin.niveau]) + '</span><br>Mots trouvés : <strong class="quiz-score">' + fin.trouves + ' / ' + fin.mots.length + '</strong>';
      if (opts.fini) opts.fini(fin.trouves * 2 >= fin.mots.length, ligne);
    }
    function clic(e) {
      var t = e.target.closest('.mjp-touche'); if (t && hote.contains(t)) { jouer(t.dataset.l); return; }
      if (e.target.closest('.mjp-indice-btn')) { indice(); return; }
      if (e.target.closest('.mjp-suite')) suite();
    }
    function touche(e) {
      if (!p || e.ctrlKey || e.metaKey || e.altKey || !hote.isConnected) return;
      var l = F().sansAccent(String(e.key || ''));
      if (l.length === 1 && ABC.indexOf(l) >= 0) { e.preventDefault(); jouer(l); }
    }
    hote.addEventListener('click', clic);
    document.addEventListener('keydown', touche);
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; document.removeEventListener('keydown', touche); } };
  }

  racine.MJPenduFrancais = { monter: monter, MOTS: MOTS, BALLONS: BALLONS, longueurs: longueurs, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
