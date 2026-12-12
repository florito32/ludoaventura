// Mini-jeu « Pendu anglais » (v11.47, demande du 12/12/2026, backlog lignes 716 et 762).
// Réglages choisis par l'utilisateur sur la page de test (12/12/2026) : indice = image du mot (sinon le mot français), chaque erreur
// fait s'envoler un ballon (6 ballons), clavier A à Z dans l'ordre de l'alphabet. 10 niveaux (mots de la banque, js/mj-anglais.js).
// Hypothèse à valider : 5 mots par partie, partie réussie si au moins 3 mots sont trouvés.
// Le mode Mini-jeux lance ce module : window.MJPenduAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var MOTS_PAR_PARTIE = 5, REUSSITE = 3, BALLONS = 6, ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };

  // Mots jouables : une seule suite de lettres a-z (ni espace, ni tiret, ni apostrophe), 3 à 9 lettres.
  function joli(m) { return /^[a-z]{3,9}$/i.test(m.en); }
  function mots(niveau) {
    var l = A().tirer(niveau, MOTS_PAR_PARTIE, joli);
    return l.length ? l : A().tirer(niveau, MOTS_PAR_PARTIE);
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, suite = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjpa', dernier: dernier, detail: function () { return MOTS_PAR_PARTIE + ' mots, ' + BALLONS + ' ballons'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      p = { niveau: n, mots: mots(n), i: 0, score: 0 };
      courant = p;
      var h = '<section class="mja mja-pendu"><div class="mjh-haut"><span>Mot <strong class="mjpa-num">1</strong> / ' + p.mots.length + '</span><span class="mjh-niv">Niveau ' + n + '</span>' +
        '<span>Trouvés : <strong class="mja-trouves">0</strong></span></div>' +
        '<div class="mjpa-ballons" role="img" aria-label=""></div><div class="mjpa-indice"></div>' +
        '<p class="mjpa-mot" aria-live="polite"></p><p class="mja-retour" role="status"></p><div class="mjpa-clavier" role="group" aria-label="Clavier">';
      for (var k = 0; k < ALPHABET.length; k++) h += '<button type="button" class="mjpa-touche" data-l="' + ALPHABET[k] + '">' + ALPHABET[k] + '</button>';
      hote.innerHTML = h + '</div></section>';
      mot();
    }
    // Prépare le mot suivant : cases vides, 6 ballons, clavier libre.
    function mot() {
      var m = p.mots[p.i];
      p.mot = m; p.lettres = m.en.toUpperCase(); p.essais = {}; p.erreurs = 0; p.fini = false;
      hote.querySelector('.mjpa-num').textContent = p.i + 1;
      hote.querySelector('.mjpa-indice').innerHTML = A().indice(m);
      var b = '';
      for (var k = 0; k < BALLONS; k++) b += '<span class="mjpa-ballon" data-b="' + k + '"></span>';
      hote.querySelector('.mjpa-ballons').innerHTML = b;
      hote.querySelectorAll('.mjpa-touche').forEach(function (t) { t.disabled = false; t.classList.remove('juste', 'faux'); t.removeAttribute('aria-disabled'); });
      hote.querySelector('.mja-retour').textContent = ''; hote.querySelector('.mja-retour').className = 'mja-retour';
      affiche();
    }
    function affiche() {
      var t = '', dit = '';
      for (var k = 0; k < p.lettres.length; k++) {
        var vu = p.essais[p.lettres[k]] || p.fini;
        t += '<span class="mjpa-case' + (vu && !p.essais[p.lettres[k]] ? ' rate' : '') + '">' + (vu ? p.lettres[k] : '') + '</span>';
        dit += (vu ? p.lettres[k] : 'vide') + ' ';
      }
      var e = hote.querySelector('.mjpa-mot'); e.innerHTML = t; e.setAttribute('aria-label', 'Mot de ' + p.lettres.length + ' lettres : ' + dit);
      hote.querySelector('.mjpa-ballons').setAttribute('aria-label', (BALLONS - p.erreurs) + ' ballons sur ' + BALLONS);
    }
    function essayer(l) {
      if (!p || !vivant || p.fini || p.essais[l] !== undefined || ALPHABET.indexOf(l) < 0) return;
      var bonne = p.lettres.indexOf(l) >= 0, t = hote.querySelector('.mjpa-touche[data-l="' + l + '"]');
      p.essais[l] = bonne;
      t.disabled = true; t.classList.add(bonne ? 'juste' : 'faux');
      if (!bonne) {
        p.erreurs++;
        var b = hote.querySelector('.mjpa-ballon[data-b="' + (BALLONS - p.erreurs) + '"]'); if (b) b.classList.add('envole');
      }
      var complet = p.lettres.split('').every(function (c) { return p.essais[c]; });
      if (complet) return fin(true);
      if (p.erreurs >= BALLONS) return fin(false);
      affiche();
    }
    function fin(trouve) {
      p.fini = true; if (trouve) p.score++;
      hote.querySelectorAll('.mjpa-touche').forEach(function (t) { t.disabled = true; });
      hote.querySelector('.mja-trouves').textContent = p.score;
      var r = hote.querySelector('.mja-retour');
      r.className = 'mja-retour' + (trouve ? ' juste' : ' faux');
      r.textContent = (trouve ? 'Bravo ! ' : 'Raté. ') + p.mot.en + ' = ' + p.mot.fr;
      if (trouve) A().dire(p.mot.en);
      affiche();
      suite = setTimeout(function () {
        suite = null; if (!vivant || !p) return;
        if (p.i + 1 < p.mots.length) { p.i++; mot(); } else terminer();
      }, trouve ? 1600 : 2400);
    }
    function terminer() {
      var f = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Pendu anglais › niveau ' + f.niveau + ' : ' + esc(A().NOMS[f.niveau]) + '</span><br><strong class="quiz-score">' + f.score + ' / ' + f.mots.length + '</strong> mots trouvés';
      if (opts.fini) opts.fini(f.score >= REUSSITE, ligne);
    }
    hote.addEventListener('click', function (e) { var b = e.target.closest('.mjpa-touche'); if (b && hote.contains(b)) essayer(b.dataset.l); });
    // Clavier de l'ordinateur : les lettres A à Z jouent aussi (sans Ctrl ni Alt).
    function touche(e) { if (e.ctrlKey || e.altKey || e.metaKey || !p || !hote.querySelector('.mjpa-clavier')) return; if (/^[a-z]$/i.test(e.key)) essayer(e.key.toUpperCase()); }
    document.addEventListener('keydown', touche);
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; if (suite) clearTimeout(suite); document.removeEventListener('keydown', touche); A().taire(); } };
  }

  racine.MJPenduAnglais = { monter: monter, mots: mots, MOTS_PAR_PARTIE: MOTS_PAR_PARTIE, BALLONS: BALLONS, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
