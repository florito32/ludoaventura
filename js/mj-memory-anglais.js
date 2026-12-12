// Mini-jeu « Memory anglais » (v11.46, demande du 12/12/2026, backlog lignes 716 et 760 à 767).
// Réglages choisis par l'utilisateur sur la page de test (12/12/2026) : paires mot français ↔ mot anglais, 6 paires, la voix dit le mot
// anglais quand on retourne sa carte. 10 niveaux (mots de la banque, js/mj-anglais.js).
// On retourne deux cartes : si elles vont ensemble, elles restent visibles (vertes) ; sinon elles se recachent après un court instant.
// Fin : toutes les paires trouvées, nombre de coups affiché ; le mode Mini-jeux (js/minijeux.js) donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJMemoryAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var PAIRES = 6, ATTENTE = 1000; // ms avant de recacher deux cartes qui ne vont pas ensemble
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };

  // Les 12 cartes d'une partie : pour chaque mot, une carte française et une carte anglaise, mélangées.
  function cartes(niveau) {
    var l = A().tirer(niveau, PAIRES, function (m) { return m.en.length <= 18 && m.fr.length <= 22; });
    if (l.length < PAIRES) l = A().tirer(niveau, PAIRES);
    var c = [];
    l.forEach(function (m, i) { c.push({ p: i, langue: 'fr', texte: m.fr, mot: m }, { p: i, langue: 'en', texte: m.en, mot: m }); });
    return A().melanger(c);
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, minuterie = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjm', dernier: dernier, detail: function () { return PAIRES + ' paires français ↔ anglais'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      p = { niveau: n, cartes: cartes(n), ouvertes: [], trouvees: 0, coups: 0, verrou: false };
      courant = p;
      var h = '<section class="mja mja-memory"><div class="mjh-haut"><span class="mja-coups">Coups : 0</span><span class="mjh-niv">Niveau ' + n + '</span>' +
        '<span>Paires : <strong class="mja-paires">0</strong> / ' + PAIRES + '</span></div><div class="mjm-grille" role="group" aria-label="Cartes du memory">';
      p.cartes.forEach(function (c, i) {
        h += '<button type="button" class="mjm-carte" data-i="' + i + '" aria-label="Carte ' + (i + 1) + ', cachée"><span class="mjm-face" lang="' + c.langue + '">' + esc(c.texte) + '</span></button>';
      });
      h += '</div><p class="mja-retour" role="status"></p></section>';
      hote.innerHTML = h;
    }
    function nommer(b, c) { b.setAttribute('aria-label', 'Carte ' + (Number(b.dataset.i) + 1) + (c ? ', ' + (c.langue === 'en' ? 'anglais : ' : 'français : ') + c.texte : ', cachée')); }
    function retourner(i) {
      if (!p || !vivant || p.verrou) return;
      var c = p.cartes[i], b = hote.querySelector('.mjm-carte[data-i="' + i + '"]');
      if (!c || !b || c.trouvee || p.ouvertes.indexOf(i) >= 0) return;
      b.classList.add('vue'); nommer(b, c);
      if (c.langue === 'en') A().dire(c.texte);
      p.ouvertes.push(i);
      if (p.ouvertes.length < 2) return;
      p.coups++;
      hote.querySelector('.mja-coups').textContent = 'Coups : ' + p.coups;
      var a = p.cartes[p.ouvertes[0]], deux = p.ouvertes.slice(); p.ouvertes = [];
      var r = hote.querySelector('.mja-retour');
      if (a.p === c.p) {
        a.trouvee = c.trouvee = true; p.trouvees++;
        deux.forEach(function (k) { var x = hote.querySelector('.mjm-carte[data-i="' + k + '"]'); x.classList.remove('vue'); x.classList.add('trouvee'); x.setAttribute('aria-disabled', 'true'); });
        hote.querySelector('.mja-paires').textContent = p.trouvees;
        r.className = 'mja-retour juste'; r.textContent = 'Bravo ! ' + c.mot.en + ' = ' + c.mot.fr;
        if (p.trouvees === PAIRES) finir();
      } else {
        p.verrou = true;
        r.className = 'mja-retour'; r.textContent = '';
        minuterie = setTimeout(function () {
          minuterie = null; if (!p || !vivant) return;
          deux.forEach(function (k) { var x = hote.querySelector('.mjm-carte[data-i="' + k + '"]'); x.classList.remove('vue'); nommer(x, null); });
          p.verrou = false;
        }, ATTENTE);
      }
    }
    function finir() {
      var fin = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Memory anglais › niveau ' + fin.niveau + ' : ' + esc(A().NOMS[fin.niveau]) + '</span><br>' + PAIRES + ' paires en <strong class="quiz-score">' + fin.coups + ' coups</strong>';
      setTimeout(function () { if (vivant && opts.fini) opts.fini(true, ligne); }, 700);
    }
    hote.addEventListener('click', function (e) { var b = e.target.closest('.mjm-carte'); if (b && hote.contains(b)) retourner(Number(b.dataset.i)); });
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; if (minuterie) clearTimeout(minuterie); A().taire(); } };
  }

  racine.MJMemoryAnglais = { monter: monter, cartes: cartes, PAIRES: PAIRES, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
