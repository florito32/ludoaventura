// Mini-jeu « Spelling Bee » (v11.48, demande du 12/12/2026, backlog ligne 763).
// Réglages choisis par l'utilisateur sur la page de test (12/12/2026) : la voix dit le mot anglais, aide = image (le mot français quand
// le mot n'a pas de pictogramme), lettres = celles du mot + 3 lettres pièges. On touche les lettres dans l'ordre : chacune va dans la
// première case libre ; toucher une case remplie rend sa lettre. Mot complet : juste → vert ; faux → les cases tremblent et se vident.
// 10 niveaux de traduction depuis v11.55 (mêmes que le pendu, js/mj-anglais.js : mot proche du français en bas, éloigné,
// rare et dur à écrire en haut ; choix de l'utilisateur du 13/12/2026) ; une partie = 5 mots de 3 à 10 lettres ; 3 essais par mot, puis le mot est montré (hypothèses à valider).
// Le mode Mini-jeux lance ce module : window.MJAbeilleAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var MOTS = 5, PIEGES = 3, ESSAIS = 3, ABC = 'abcdefghijklmnopqrstuvwxyz';
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };
  var bonMot = function (m) { return /^[a-z]{3,10}$/.test(m.en); };

  // Les tuiles d'un mot : ses lettres et 3 lettres qu'il n'a pas, mélangées.
  function tuiles(en) {
    var pieges = A().melanger(ABC.split('').filter(function (l) { return en.indexOf(l) < 0; })).slice(0, PIEGES);
    return A().melanger(en.split('').concat(pieges));
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, minuterie = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjs', dernier: dernier, detail: function () { return MOTS + ' mots à écrire en écoutant'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      p = { niveau: n, mots: A().tirerTraduction(n, MOTS, bonMot, 'pendu'), k: 0, trouves: 0 };
      courant = p;
      mot();
    }
    function mot() {
      var m = p.mots[p.k];
      p.lettres = tuiles(m.en); p.pose = m.en.split('').map(function () { return null; }); p.essais = 0; p.verrou = false;
      var h = '<section class="mja mja-abeille"><div class="mjh-haut"><span class="mjs-num">Mot ' + (p.k + 1) + ' / ' + p.mots.length + '</span><span class="mjh-niv">Niveau ' + p.niveau + '</span>' +
        '<span class="mjs-essais">Essais : ' + ESSAIS + '</span></div><div class="mjs-indice">' + A().indice(m) + '</div>' +
        '<button type="button" class="btn btn-bleu mjs-ecoute">🔊 Écoute le mot</button><div class="mjs-cases" role="group" aria-label="Ta réponse, ' + m.en.length + ' lettres" lang="en">';
      p.pose.forEach(function (x, i) { h += '<button type="button" class="mjs-case" data-c="' + i + '" aria-label="Case ' + (i + 1) + ', vide"></button>'; });
      h += '</div><div class="mjs-tuiles" role="group" aria-label="Lettres à placer">';
      p.lettres.forEach(function (l, i) { h += '<button type="button" class="mjs-tuile" data-t="' + i + '">' + l + '</button>'; });
      h += '</div><p class="mja-retour" role="status"></p><button type="button" class="btn btn-principal mjh-suite mjs-suite" hidden>' + (p.k === p.mots.length - 1 ? 'Voir mon score' : 'Mot suivant') + '</button></section>';
      hote.innerHTML = h;
      A().dire(m.en);
    }
    function caseHtml(i) {
      var c = hote.querySelector('.mjs-case[data-c="' + i + '"]'), t = p.pose[i];
      c.textContent = t == null ? '' : p.lettres[t];
      c.classList.toggle('pleine', t != null);
      c.setAttribute('aria-label', 'Case ' + (i + 1) + (t == null ? ', vide' : ', ' + p.lettres[t]));
    }
    function poser(t) {
      if (!p || !vivant || p.verrou) return;
      var i = p.pose.indexOf(null), b = hote.querySelector('.mjs-tuile[data-t="' + t + '"]');
      if (i < 0 || !b || b.disabled) return;
      p.pose[i] = t; b.disabled = true; caseHtml(i);
      if (p.pose.indexOf(null) < 0) verifier();
    }
    function rendre(i) {
      if (!p || !vivant || p.verrou || p.pose[i] == null) return;
      hote.querySelector('.mjs-tuile[data-t="' + p.pose[i] + '"]').disabled = false;
      p.pose[i] = null; caseHtml(i);
    }
    function verifier() {
      var m = p.mots[p.k], ecrit = p.pose.map(function (t) { return p.lettres[t]; }).join(''), r = hote.querySelector('.mja-retour');
      if (ecrit === m.en) { p.trouves++; finMot(true); return; }
      p.essais++;
      hote.querySelector('.mjs-essais').textContent = 'Essais : ' + (ESSAIS - p.essais);
      if (p.essais >= ESSAIS) { finMot(false); return; }
      p.verrou = true;
      var cs = hote.querySelector('.mjs-cases'); cs.classList.add('secoue');
      r.className = 'mja-retour faux'; r.textContent = 'Pas tout à fait : écoute encore et réessaie.';
      minuterie = setTimeout(function () {
        minuterie = null; if (!p || !vivant) return;
        cs.classList.remove('secoue');
        p.pose.forEach(function (t, i) { hote.querySelector('.mjs-tuile[data-t="' + t + '"]').disabled = false; p.pose[i] = null; caseHtml(i); });
        p.verrou = false;
      }, 700);
    }
    function finMot(juste) {
      var m = p.mots[p.k], r = hote.querySelector('.mja-retour');
      p.verrou = true;
      if (!juste) m.en.split('').forEach(function (l, i) { var c = hote.querySelector('.mjs-case[data-c="' + i + '"]'); c.textContent = l; c.classList.add('pleine'); });
      hote.querySelector('.mjs-cases').classList.add(juste ? 'juste' : 'montre');
      hote.querySelectorAll('.mjs-tuile, .mjs-case').forEach(function (b) { b.disabled = true; });
      r.className = 'mja-retour ' + (juste ? 'juste' : 'faux');
      r.textContent = (juste ? 'Bravo ! ' : 'Le mot était : ') + m.en + ' = ' + m.fr;
      A().dire(m.en);
      var s = hote.querySelector('.mjs-suite'); s.hidden = false; s.focus({ preventScroll: true });
    }
    function suite() {
      if (!p || !vivant) return;
      p.k++;
      if (p.k < p.mots.length) { mot(); return; }
      var fin = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Spelling Bee › niveau ' + fin.niveau + ' : ' + esc(A().NOMS[fin.niveau]) + '</span><br>Mots bien écrits : <strong class="quiz-score">' + fin.trouves + ' / ' + fin.mots.length + '</strong>';
      if (opts.fini) opts.fini(fin.trouves * 2 >= fin.mots.length, ligne);
    }
    hote.addEventListener('click', function (e) {
      var t = e.target.closest('.mjs-tuile'), c = e.target.closest('.mjs-case');
      if (t && hote.contains(t)) poser(Number(t.dataset.t));
      else if (c && hote.contains(c)) rendre(Number(c.dataset.c));
      else if (e.target.closest('.mjs-ecoute') && p) A().dire(p.mots[p.k].en);
      else if (e.target.closest('.mjs-suite')) suite();
    });
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; if (minuterie) clearTimeout(minuterie); A().taire(); } };
  }

  racine.MJAbeilleAnglais = { monter: monter, tuiles: tuiles, MOTS: MOTS, PIEGES: PIEGES, ESSAIS: ESSAIS, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
