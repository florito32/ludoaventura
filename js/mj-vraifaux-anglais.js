// Mini-jeu « Vrai ou faux express » (v11.50, demande du 12/12/2026, backlog ligne 764).
// Réglages choisis par l'utilisateur sur la page de test (12/12/2026) : carte = image + voix, 60 secondes. Une image s'affiche (le mot
// français quand le mot n'a pas de pictogramme) et la voix dit un mot anglais : est-ce le bon mot ? Une fois sur deux c'est vrai.
// Le mot anglais n'est pas écrit avant la réponse (on écoute) ; « Réécoute » le redit. Bonne réponse : +1 et la série grandit ;
// après chaque réponse, le bon mot anglais s'affiche un instant. 10 niveaux (js/mj-anglais.js).
// Fin au bout de 60 s : nombre de bonnes réponses et meilleure série ; le mode Mini-jeux donne ses 10 étoiles.
// Le mode Mini-jeux lance ce module : window.MJVraiFauxAnglais.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var DUREE = 60, PAUSE = 900; // secondes de jeu ; ms pendant lesquelles la correction reste affichée
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)
  var A = function () { return racine.MJAnglais; };

  // Une carte : le mot montré (image ou français) et le mot anglais dit ; vrai une fois sur deux.
  // Le mot montré est pris parmi les mots imagés quand le niveau en a assez (20 ou plus : niveaux 1 à 4), sinon parmi tous les mots.
  function carte(niveau, avant) {
    var tous = A().mots(niveau), images = tous.filter(function (x) { return x.picto; }), l = images.length >= 20 ? images : tous, m, autre, essais = 0;
    do { m = l[Math.floor(Math.random() * l.length)]; } while (avant && m === avant && ++essais < 10);
    var vrai = Math.random() < 0.5;
    if (!vrai) do { autre = tous[Math.floor(Math.random() * tous.length)]; } while (autre === m || autre.en.toLowerCase() === m.en.toLowerCase());
    return { mot: m, dit: vrai ? m.en : autre.en, vrai: vrai };
  }

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null, tic = null, pause = null, esc = A().esc;

    function choix() {
      A().choixNiveau(hote, { id: 'mjv', dernier: dernier, detail: function () { return DUREE + ' secondes pour un maximum de bonnes réponses'; }, lancer: demarrer });
    }
    function demarrer(n) {
      dernier = n;
      var duree = (racine.AVENTURA_VRAIFAUX && racine.AVENTURA_VRAIFAUX.duree) || DUREE; // tests : window.AVENTURA_VRAIFAUX = { duree (s), pause (ms) }
      p = { niveau: n, score: 0, serie: 0, meilleure: 0, reste: duree, nb: 0, verrou: false };
      courant = p;
      hote.innerHTML = '<section class="mja mja-vraifaux"><div class="mjh-haut"><span class="mjv-score">★ 0</span><span class="mjv-serie"></span><span class="mjv-temps" role="timer">' + DUREE + ' s</span></div>' +
        '<div class="mjv-carte" aria-live="polite"></div><button type="button" class="btn btn-bleu mjv-ecoute">🔊 Réécoute</button>' +
        '<div class="mjv-boutons"><button type="button" class="mjv-rep faux" data-r="0">✗ Faux</button><button type="button" class="mjv-rep vrai" data-r="1">✓ Vrai</button></div></section>';
      suivante();
      tic = setInterval(function () {
        if (!p || !vivant) return;
        p.reste--;
        hote.querySelector('.mjv-temps').textContent = p.reste + ' s';
        if (p.reste <= 0) finir();
      }, 1000);
    }
    function suivante() {
      p.c = carte(p.niveau, p.c && p.c.mot);
      p.verrou = false;
      var el = hote.querySelector('.mjv-carte');
      el.className = 'mjv-carte';
      el.innerHTML = A().indice(p.c.mot, 'mja-picto mjv-picto') + '<span class="mjv-dit" lang="en"></span>';
      hote.querySelectorAll('.mjv-rep').forEach(function (b) { b.disabled = false; });
      A().dire(p.c.dit);
    }
    function repondre(r) {
      if (!p || !vivant || p.verrou) return;
      p.verrou = true; p.nb++;
      var juste = (r === 1) === p.c.vrai, el = hote.querySelector('.mjv-carte');
      if (juste) { p.score++; p.serie++; p.meilleure = Math.max(p.meilleure, p.serie); } else p.serie = 0;
      el.classList.add(juste ? 'juste' : 'faux');
      el.querySelector('.mjv-dit').textContent = p.c.vrai ? p.c.mot.en + ' ✓' : p.c.dit + ' ✗ ' + p.c.mot.en;
      hote.querySelector('.mjv-score').textContent = '★ ' + p.score;
      hote.querySelector('.mjv-serie').textContent = p.serie > 1 ? 'Série × ' + p.serie : '';
      hote.querySelectorAll('.mjv-rep').forEach(function (b) { b.disabled = true; });
      pause = setTimeout(function () { pause = null; if (p && vivant) suivante(); }, (racine.AVENTURA_VRAIFAUX && racine.AVENTURA_VRAIFAUX.pause) || PAUSE);
    }
    function finir() {
      clearInterval(tic); tic = null; if (pause) { clearTimeout(pause); pause = null; }
      var fin = p; p = null; courant = null; A().taire();
      var ligne = '<span class="quiz-contexte">Vrai ou faux express › niveau ' + fin.niveau + ' : ' + esc(A().NOMS[fin.niveau]) + '</span><br>Bonnes réponses : <strong class="quiz-score">' + fin.score + ' / ' + fin.nb + '</strong>' +
        (fin.meilleure > 1 ? '<br>Meilleure série : ' + fin.meilleure : '');
      if (opts.fini) opts.fini(fin.nb > 0 && fin.score * 2 >= fin.nb, ligne);
    }
    hote.addEventListener('click', function (e) {
      var b = e.target.closest('.mjv-rep');
      if (b && hote.contains(b)) repondre(Number(b.dataset.r));
      else if (e.target.closest('.mjv-ecoute') && p && p.c) A().dire(p.c.dit);
    });
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; clearInterval(tic); if (pause) clearTimeout(pause); A().taire(); } };
  }

  racine.MJVraiFauxAnglais = { monter: monter, carte: carte, DUREE: DUREE, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
