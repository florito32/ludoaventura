// Mini-jeux « partie de 10 » (demande de l'utilisateur du 26/12/2026) : 10 niveaux au choix, 10 questions par partie,
// 3 cœurs (une erreur en retire un), pas de chrono. Gagné = les 10 questions finies avec au moins un cœur.
// Ce fichier est le moteur commun ; les mots sont dans js/mj-dix-contenu.js, qui déclare chaque jeu avec window.MJDix.creer(cfg).
// cfg : { module (nom global), id (préfixe des champs), nom, langue ('fr' | 'en'), type, detail (texte sous les niveaux), questions(niveau) }
// type « trier » : voir TYPES.trier ci-dessous.
// type « relier » : questions() rend des planches de 5 paires { consigne, paires: [[a, b], …] } (10 paires au total).
(function (racine) {
  'use strict';

  var TOTAL = 10, VIES = 3, NIVEAUX = 10;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function melanger(l) { var a = l.slice(), j, t; for (var i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function coeurs(n) {
    var s = '';
    for (var i = 0; i < VIES; i++) s += i < n ? '♥' : '<span class="perdu">♥</span>';
    return s;
  }

  // Les différentes façons de jouer. Chacune : lancer(partie) dessine dans partie.zone et utilise partie.juste() / partie.erreur().
  var TYPES = {
    relier: function (partie) {
      var planches = partie.cfg.questions(partie.niveau), k = 0, choisi = null, restant = 0;
      var lang = partie.lang;
      function planche() {
        var pl = planches[k], paires = pl.paires;
        choisi = null; restant = paires.length;
        function colonne(cote) {
          return '<div class="mjd-col">' + melanger(paires.map(function (p, i) { return i; })).map(function (i) {
            return '<button type="button" class="mjd-mot" data-cote="' + cote + '" data-i="' + i + '" aria-pressed="false"' + lang + '>' + esc(paires[i][cote]) + '</button>';
          }).join('') + '</div>';
        }
        partie.zone.innerHTML = '<p class="mjd-consigne">' + esc(pl.consigne) + '</p><div class="mjd-relier">' + colonne(0) + colonne(1) + '</div>';
      }
      partie.zone.addEventListener('click', function (e) {
        var b = e.target.closest('.mjd-mot');
        if (!b || b.disabled || partie.fini) return;
        if (!choisi || choisi.dataset.cote === b.dataset.cote) { // premier mot d'une paire (ou changement d'avis)
          if (choisi) choisi.setAttribute('aria-pressed', 'false');
          choisi = choisi === b ? null : b;
          if (choisi) b.setAttribute('aria-pressed', 'true');
          return;
        }
        var a = choisi; choisi = null; a.setAttribute('aria-pressed', 'false');
        var paires = planches[k].paires, i = Number(a.dataset.i), j = Number(b.dataset.i);
        var gauche = a.dataset.cote === '0' ? paires[i][0] : paires[j][0], droite = a.dataset.cote === '1' ? paires[i][1] : paires[j][1];
        if (i === j) {
          [a, b].forEach(function (x) { x.disabled = true; x.classList.add('juste'); });
          restant--;
          partie.juste(gauche + ' → ' + droite);
          if (restant === 0) partie.apres(function () { k++; if (k < planches.length) planche(); else partie.terminer(); });
        } else {
          [a, b].forEach(function (x) { x.classList.add('faux'); });
          partie.attente(function () { [a, b].forEach(function (x) { x.classList.remove('faux'); }); }, 600);
          partie.erreur('Ces deux mots ne vont pas ensemble.');
        }
      });
      planche();
    },
    // « trier » : questions() rend 10 mots { mot, paniers: [noms], bon (numéro du panier), consigne }.
    trier: function (partie) {
      var liste = partie.cfg.questions(partie.niveau), k = 0, verrou = false, lang = partie.lang;
      function carte() {
        var q = liste[k]; verrou = false;
        partie.zone.innerHTML = '<p class="mjd-consigne">' + esc(q.consigne) + '</p><p class="mjd-vedette"' + lang + '>' + esc(q.mot) + '</p>' +
          '<div class="mjd-paniers">' + q.paniers.map(function (n, i) {
            return '<button type="button" class="mjd-mot mjd-panier" data-i="' + i + '"' + lang + '>' + esc(n) + '</button>';
          }).join('') + '</div>';
      }
      partie.zone.addEventListener('click', function (e) {
        var b = e.target.closest('.mjd-panier');
        if (!b || verrou || partie.fini) return;
        verrou = true;
        var q = liste[k], ok = Number(b.dataset.i) === q.bon;
        partie.zone.querySelector('.mjd-panier[data-i="' + q.bon + '"]').classList.add('juste');
        if (ok) partie.juste('');
        else { b.classList.add('faux'); partie.faite(); partie.erreur('« ' + q.mot + ' » va dans : ' + q.paniers[q.bon] + '.'); }
        if (!partie.fini) partie.attente(function () { k++; if (k < liste.length) { partie.effacer(); carte(); } else partie.terminer(); }, ok ? 800 : 1800);
      });
      carte();
    },
    // « choix » : questions() rend 10 questions { consigne, phrase, choix: [textes ou { picto, alt }], bon, correction, audio }.
    // audio : texte anglais dit par la voix (🔊 pour le réécouter). cfg.style : classe ajoutée aux réponses (« mjd-train » : wagons).
    choix: function (partie) {
      var liste = partie.cfg.questions(partie.niveau), k = 0, verrou = false, lang = partie.lang;
      function dire() {
        var V = racine.Voix;
        return !!(liste[k].audio && V && V.direAnglais && V.direAnglais(liste[k].audio));
      }
      function carte() {
        var q = liste[k]; verrou = false; partie.question = q;
        var V = racine.Voix, muet = q.audio && !(V && V.disponible && V.disponible());
        var h = '<p class="mjd-consigne">' + esc(q.consigne) + '</p>';
        if (q.audio) h += '<button type="button" class="btn btn-bleu mjd-ecoute">🔊 Écouter</button>' + (muet ? '<p class="mjd-muet" lang="en">' + esc(q.audio) + '</p>' : '');
        if (q.phrase) h += '<p class="mjd-vedette"' + lang + '>' + esc(q.phrase) + '</p>';
        h += '<div class="mjd-paniers ' + (partie.cfg.style || '') + '" data-n="' + q.choix.length + '">' +
          (partie.cfg.style === 'mjd-train' ? '<span class="mjd-loco" aria-hidden="true">🚂</span>' : '') +
          q.choix.map(function (c, i) {
            return '<button type="button" class="mjd-mot mjd-panier" data-i="' + i + '"' + (c.picto ? '' : lang) + '>' +
              (c.picto ? '<img src="' + c.picto + '" alt="' + esc(c.alt) + '" width="72" height="72" decoding="async">' : esc(c)) + '</button>';
          }).join('') + '</div>';
        partie.zone.innerHTML = h;
        dire();
      }
      partie.zone.addEventListener('click', function (e) {
        if (partie.fini) return;
        if (e.target.closest('.mjd-ecoute')) { dire(); return; }
        var b = e.target.closest('.mjd-panier');
        if (!b || verrou) return;
        verrou = true;
        var q = liste[k], ok = Number(b.dataset.i) === q.bon;
        partie.zone.querySelector('.mjd-panier[data-i="' + q.bon + '"]').classList.add('juste');
        if (ok) partie.juste(q.correction || '');
        else { b.classList.add('faux'); partie.faite(); partie.erreur('La bonne réponse : ' + (q.correction || q.choix[q.bon])); }
        if (!partie.fini) partie.attente(function () { k++; if (k < liste.length) { partie.effacer(); carte(); } else partie.terminer(); }, ok ? 900 : 2200);
      });
      carte();
    }
  };

  function creer(cfg) {
    var dernier = 1;      // niveau gardé pour « Rejouer »
    var courant = null;   // partie en cours (tests)

    function monter(hote, opts) {
      opts = opts || {};
      var vivant = true, p = null, minuteries = [];

      function choix() {
        var h = '<section class="mjh mjh-choix mja-choix"><fieldset class="defi-choix"><legend>Niveau (1 à 10)</legend><div class="packs quiz-niveaux">';
        for (var n = 1; n <= NIVEAUX; n++) h += '<label class="pack"><input type="radio" name="' + cfg.id + '-niveau" value="' + n + '"' + (n === dernier ? ' checked' : '') + '><span>' + n + '</span></label>';
        h += '</div></fieldset><p class="quiz-info" id="' + cfg.id + '-info" role="status"></p><button type="button" class="btn btn-principal" id="' + cfg.id + '-lancer">Valider</button></section>';
        hote.innerHTML = h;
        var niveau = dernier;
        function info() { var e = hote.querySelector('#' + cfg.id + '-info'); if (e) e.textContent = 'Niveau ' + niveau + ' · ' + cfg.detail + ' · 3 cœurs'; }
        info();
        hote.querySelectorAll('input[name="' + cfg.id + '-niveau"]').forEach(function (r) { r.addEventListener('change', function () { niveau = Number(r.value) || 1; info(); }); });
        hote.querySelector('#' + cfg.id + '-lancer').addEventListener('click', function () { demarrer(niveau); });
      }

      // Haut de l'écran : avancement, cœurs, niveau ; la zone de jeu dessous ; le message en bas.
      function maj() {
        hote.querySelector('.mjd-num').textContent = p.faites + ' / ' + TOTAL;
        var c = hote.querySelector('.mj-coeurs');
        c.innerHTML = coeurs(p.vies);
        c.setAttribute('aria-label', p.vies + (p.vies > 1 ? ' vies' : ' vie') + ' sur ' + VIES);
      }
      function message(classe, texte) {
        var r = hote.querySelector('.mja-retour');
        r.className = 'mja-retour ' + classe; r.textContent = texte;
      }
      function demarrer(n) {
        dernier = n;
        hote.innerHTML = '<section class="mja mjd"><div class="mjh-haut"><span class="mjd-num"></span><span class="mj-coeurs" role="img"></span><span class="mjh-niv">Niveau ' + n + '</span></div>' +
          '<div class="mjd-zone"></div><p class="mja-retour" role="status"></p></section>';
        p = courant = {
          cfg: cfg, niveau: n, faites: 0, reussies: 0, vies: VIES, fini: false, lang: cfg.langue === 'en' ? ' lang="en"' : '',
          zone: hote.querySelector('.mjd-zone'),
          attente: function (fn, ms) { minuteries.push(setTimeout(function () { if (vivant) fn(); }, ms)); },
          apres: function (fn) { p.attente(function () { if (!p.fini) fn(); }, 800); },
          juste: function (texte) { p.faites++; p.reussies++; maj(); message('juste', 'Bravo ! ' + (texte || '')); },
          faite: function () { p.faites++; }, // question passée après une erreur (la bonne réponse est montrée)
          effacer: function () { message('', ''); },
          erreur: function (texte) {
            p.vies--; maj(); message('faux', texte);
            if (p.vies <= 0) { p.fini = true; p.attente(function () { p.terminer(); }, 1100); }
          },
          terminer: function () {
            var fin = p; p.fini = true; courant = null;
            var ligne = '<span class="quiz-contexte">' + esc(cfg.nom) + ' › niveau ' + fin.niveau + '</span><br>Réussies : <strong class="quiz-score">' + fin.reussies + ' / ' + TOTAL + '</strong>' +
              (fin.vies <= 0 ? '<br>Tes 3 cœurs sont partis.' : '');
            if (opts.fini) opts.fini(fin.vies > 0, ligne);
          }
        };
        maj();
        TYPES[cfg.type](p);
      }

      choix();
      return { detruire: function () { vivant = false; courant = null; minuteries.forEach(clearTimeout); if (racine.Voix && racine.Voix.taire) racine.Voix.taire(); } };
    }

    racine[cfg.module] = { monter: monter, courant: function () { return courant; }, questions: cfg.questions };
  }

  racine.MJDix = { creer: creer, melanger: melanger, TOTAL: TOTAL, VIES: VIES, TYPES: TYPES };
})(window);
