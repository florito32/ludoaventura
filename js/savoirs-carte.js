// Géographie et Histoire (v7.0) : affichage d'une carte « savoir » dans le Tour de jeu, selon son format
// (relier, choix multiples, ordre, vrai ou faux, classer, qui suis-je ?). La question ouverte utilise la
// case de réponse commune (#carte-saisie, voir js/plateau.js).
// SavoirsCarte.montrer(c, rappels) dessine la carte dans #carte-savoir à partir de son état (gardé dans c,
// donc rejoué tel quel après un rechargement). rappels = { change() : état modifié (sauvegarde),
// repondu() : le joueur a fini, à corriger, taille() : le contenu a changé de hauteur }.
(function (racine) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var S = racine.Savoirs;

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // Drapeau (flag-icons, licence MIT) : le nom du pays n'est pas donné (ce serait la réponse).
  function drapeau(code, classe) {
    return '<img class="drapeau ' + (classe || '') + '" src="img/drapeaux/' + esc(code) + '.svg" alt="Drapeau à reconnaître" width="64" height="48">';
  }
  function texteGauche(c, x) { return c.image === 'drapeau' ? drapeau(x) : esc(x); }
  function corrigee(c) { return c.reponseDonnee != null; }

  var COULEURS = 6; // puce-liens des paires reliées (.lien-1 à .lien-6)

  function montrer(c, rappels) {
    var box = $('carte-savoir');
    box.hidden = false;
    box.className = 'carte-savoir format-' + c.format;
    var html = '';
    var fait = corrigee(c);
    if (c.format === 'R') html = relier(c, fait);
    else if (c.format === 'Q') html = sujet(c) + options(c, c.options, fait, null, c.longues, c.motsPhrase);
    else if (c.format === 'V') html = vraiFaux(c, fait);
    else if (c.format === 'F') html = ordre(c, fait);
    else if (c.format === 'K') html = classer(c, fait);
    else if (c.format === 'I') html = indices(c, fait);
    else if (c.format === 'O') html = sujet(c);
    else if (c.format === 'C') html = carteGeo(c, fait);
    box.innerHTML = html;
    box.hidden = !html; // question ouverte : rien ici, la case de réponse commune suffit
    brancher(c, box, rappels, fait);
    if (box.querySelector('.carte-geo')) zoomCarte(box.querySelector('.carte-geo'));
    // Phrase de correction sous la carte (même endroit que pour le calcul et l'orthographe).
    var rep = $('carte-reponse');
    if (fait && c.format !== 'O') {
      rep.hidden = false;
      rep.className = 'carte-reponse ' + (c.juste ? 'juste' : 'fausse');
      rep.textContent = correction(c);
    } else if (c.format !== 'O') { rep.hidden = true; rep.className = 'carte-reponse'; }
  }

  // Ce qu'on demande (drapeau, monument…) au-dessus des réponses.
  // v8.0 : en mode Quiz, la carte avec la zone en vert, les indices de « Qui suis-je ? », la question de « Classer ».
  function sujet(c) {
    if (c.ortho) return sujetOrtho(c);
    if (c.image === 'drapeau' && c.sujet) return '<p class="savoir-sujet">' + drapeau(c.sujet, 'grand') + '</p>';
    if (c.verte) return carteGeo(c, false, c.verte);
    if (c.indicesQuiz) return '<ol class="indices">' + c.indicesQuiz.map(function (t, k) { return '<li><span class="indice-num">Indice ' + (k + 1) + '</span> ' + esc(t) + '</li>'; }).join('') + '</ol>';
    if (c.question) return '<p class="savoir-question">' + esc(c.question) + '</p>';
    // Anglais (v11.24) : pictogramme à nommer (Twemoji, CC BY 4.0) ou mot anglais à traduire, avec son bouton 🔊.
    // Écoute (v11.31) : rien d'écrit, seulement le grand bouton pour (ré)entendre le mot anglais.
    if (c.ecouteAnglais) return '<p class="savoir-sujet ecoute-anglais">' + boutonEcouteGrand() + '</p>';
    if (c.picto) return '<p class="savoir-sujet"><img class="picto-anglais" src="img/twemoji/' + esc(c.picto) + '.svg" alt="Image à nommer en anglais" width="96" height="96"></p>';
    if (c.motAnglais) return '<p class="savoir-sujet mot-anglais"><span lang="en">' + esc(c.motAnglais) + '</span>' + boutonEcoute() + '</p>';
    return '';
  }
  // Grand bouton « Écouter » (Écoute) ; désactivé, avec une phrase d'explication, si l'appareil n'a pas de voix.
  function boutonEcouteGrand() {
    var voix = racine.Voix && racine.Voix.disponible && racine.Voix.disponible();
    return '<button type="button" class="btn-ecoute-anglais grand" data-dire="1"' + (voix ? '' : ' disabled') +
      ' aria-label="Écouter en anglais"><span aria-hidden="true">🔊</span> Écouter</button>' +
      (voix ? '' : '<span class="ecoute-absente">La lecture à voix haute n’est pas disponible sur cet appareil.</span>');
  }
  // Orthographe d'anglais (v11.33) : pictogramme (s'il y en a un), mot à trou, lettres mélangées, bouton de la dictée ou phrase à
  // trou, puis l'indice (la traduction). Le texte anglais porte lang="en" (lecteurs d'écran).
  function sujetOrtho(c) {
    var h = '';
    // Écoute (v11.41) : le grand bouton « Écouter » au-dessus du reste ; la phrase entendue n'est jamais écrite.
    if (c.ecouteAnglais) h += boutonEcouteGrand();
    // Énoncé en français (Vrai ou faux, question du dialogue).
    if (c.enonce) h += '<p class="enonce-fr">' + esc(c.enonce) + '</p>';
    if (c.picto) h += '<img class="picto-anglais" src="img/twemoji/' + esc(c.picto) + '.svg" alt="" width="96" height="96">';
    if (c.trou) h += '<p class="mot-trou" lang="en">' + esc(c.trou[0]) + '<span class="trou"><span class="visually-hidden">lettre manquante</span></span>' + esc(c.trou[1]) + '</p>';
    if (c.lettres) h += '<p class="lettres-melangees" lang="en" aria-label="Lettres mélangées : ' + esc(c.lettres.join(', ')) + '">' +
      c.lettres.map(function (l) { return '<span class="lettre-melee" aria-hidden="true">' + esc(l) + '</span>'; }).join('') + '</p>';
    // Les temps dans la phrase (v11.37) : les paroles de départ du discours rapporté, au-dessus de la phrase à compléter.
    if (c.phraseSource) h += '<p class="phrase-source" lang="en">' + esc(c.phraseSource) + '</p>';
    if (c.dictee) h += '<p class="dictee-ecoute"><button type="button" class="btn btn-secondaire btn-dictee-anglais" data-dire="1">' +
      '<span aria-hidden="true">🔊</span> Écouter le mot</button></p>';
    if (c.phraseAnglaise) {
      var t = c.phraseAnglaise.split('___');
      h += '<p class="phrase-anglaise" lang="en">' + esc(t[0]) + '<span class="trou trou-mot"><span class="visually-hidden">mot manquant</span></span>' + esc(t[1] || '') + '</p>';
    }
    // Conjugaison d'anglais (v11.34) : la phrase de départ à transformer.
    if (c.phraseBase) h += '<p class="phrase-anglaise" lang="en">' + esc(c.phraseBase) + '</p>';
    if (c.indice) h += '<p class="indice-anglais">Indice : <span>' + esc(c.indice) + '</span></p>';
    return '<div class="savoir-sujet sujet-ortho">' + h + '</div>';
  }
  // Bouton « Écouter en anglais » (voix anglaise britannique, js/voix.js → direAnglais).
  function boutonEcoute() {
    return racine.Voix && racine.Voix.disponible && racine.Voix.disponible()
      ? ' <button type="button" class="btn-ecoute-anglais" data-dire="1" aria-label="Écouter le mot en anglais"><span aria-hidden="true">🔊</span></button>' : '';
  }

  // motsPhrase (v11.37, « Toucher le mot indicateur ») : les réponses sont les morceaux d'une phrase, dans l'ordre, côte à côte.
  function options(c, liste, fait, nom, longues, motsPhrase) {
    return '<div class="savoir-options' + (longues ? ' longues' : '') + (motsPhrase ? ' mots-phrase' : '') + (c.optionsImages ? ' options-images' : '') + '" role="group" aria-label="' + (nom || 'Réponses proposées') + '">' + liste.map(function (o) {
      var cl = 'btn-option';
      if (fait && o === c.bonne) cl += ' bonne';
      else if (fait && o === c.reponseDonnee) cl += ' fausse';
      // Écoute (v11.31) : les réponses sont des pictogrammes (Twemoji), nommés en français pour les lecteurs d'écran.
      var contenu = c.optionsImages
        ? '<img class="picto-option" src="img/twemoji/' + esc(o) + '.svg" alt="' + esc((c.nomsImages && c.nomsImages[o]) || 'image') + '" width="64" height="64">'
        : esc(o);
      return '<button type="button" class="' + cl + '" data-option="' + esc(o) + '"' + (c.langOptions ? ' lang="' + c.langOptions + '"' : '') + (fait ? ' disabled' : '') + '>' + contenu + '</button>';
    }).join('') + '</div>';
  }

  function vraiFaux(c, fait) {
    var h = c.question ? '<p class="savoir-question">' + esc(c.question) + '</p><p class="savoir-affirmation">Réponse proposée : <strong>' + esc(c.affirmation) + '</strong></p>'
      : '<p class="savoir-affirmation"><strong>' + esc(c.affirmation) + '</strong></p>';
    return h + options(c, ['Vrai', 'Faux'], fait, 'Vrai ou faux');
  }

  // Relier : à gauche les éléments numérotés, à droite les réponses. Toucher un élément à gauche puis sa
  // réponse à droite les relie (même puce-lien de couleur). Toucher une paire reliée la défait.
  function relier(c, fait) {
    var sel = c.choisi == null ? -1 : c.choisi;
    var g = c.gauche.map(function (x, i) {
      var lien = c.liens[i], cl = 'relier-g' + (i === sel ? ' choisi' : '') + (lien != null ? ' relie lien-' + (i % COULEURS + 1) : '');
      if (fait) cl += lien === c.bonnes[i] ? ' bonne' : ' fausse';
      return '<button type="button" class="' + cl + '" data-g="' + i + '" aria-pressed="' + (i === sel) + '"' + (fait ? ' disabled' : '') + '>' +
        '<span class="puce-lien" aria-hidden="true">' + (i + 1) + '</span><span class="relier-texte">' + texteGauche(c, x) + '</span>' +
        (lien != null ? '<span class="visually-hidden"> relié à ' + esc(lien) + '</span>' : '') + '</button>';
    }).join('');
    var d = c.droite.map(function (x) {
      var i = c.liens.indexOf(x), cl = 'relier-d' + (i >= 0 ? ' relie lien-' + (i % COULEURS + 1) : '');
      return '<button type="button" class="' + cl + '" data-d="' + esc(x) + '"' + (fait ? ' disabled' : '') + '>' +
        (i >= 0 ? '<span class="puce-lien" aria-hidden="true">' + (i + 1) + '</span>' : '<span class="puce-lien vide" aria-hidden="true"></span>') +
        '<span class="relier-texte">' + esc(x) + '</span></button>';
    }).join('');
    var complet = c.liens.every(function (l) { return l != null; });
    // v11.67 : les deux colonnes ont autant de rangées de même hauteur (--n) : chaque réponse est alignée avec un élément ; entre elles, la place des traits.
    return '<div class="relier' + (c.image ? ' avec-images' : '') + '" data-css="--n:' + c.gauche.length + '"><div class="relier-col" role="group" aria-label="À relier">' + g +
      '</div><div class="relier-col" role="group" aria-label="Réponses">' + d + '</div></div>' +
      (fait ? '' : '<button type="button" class="btn btn-principal btn-savoir-ok" data-ok="1"' + (complet ? '' : ' disabled') + '>OK</button>');
  }

  // Remettre dans l'ordre : on touche les éléments dans l'ordre, ils vont dans la case suivante.
  function ordre(c, fait) {
    var places = c.places;
    var haut = c.elements.map(function (x, k) {
      var pris = places.indexOf(k) >= 0;
      return '<button type="button" class="ordre-el" data-k="' + k + '"' + (pris || fait ? ' disabled' : '') + (pris ? ' data-pris="1"' : '') + '>' + esc(x) + '</button>';
    }).join('');
    var bas = places.map(function (k, i) {
      var cl = 'ordre-case' + (k == null ? ' vide' : '');
      if (fait) cl += k != null && c.elements[k] === c.bonnes[i] ? ' bonne' : ' fausse';
      return '<li><button type="button" class="' + cl + '" data-i="' + i + '"' + (k == null || fait ? ' disabled' : '') + '>' +
        '<span class="ordre-num">' + (i + 1) + '</span><span class="ordre-texte">' + (k == null ? '' : esc(c.elements[k])) + '</span></button></li>';
    }).join('');
    var complet = places.every(function (k) { return k != null; });
    // v11.89 (demande du 20/12/2026) : anglais « Remettre les mots dans l'ordre » : le bouton qui fait dire la phrase à former.
    var ecoute = c.phraseDite ? '<button type="button" class="btn btn-bleu ordre-ecoute-phrase" data-dire-phrase="1">🔊 Écouter la phrase</button>' : '';
    return ecoute + '<div class="ordre-pioche" role="group" aria-label="Éléments à ranger">' + haut + '</div>' +
      '<p class="ordre-sens"><span>↓ ' + esc(c.sens[0]) + '</span></p><ol class="ordre-cases" aria-label="Ton ordre">' + bas + '</ol>' +
      '<p class="ordre-sens"><span>↑ ' + esc(c.sens[1]) + '</span></p>' +
      (fait ? '' : '<div class="savoir-actions"><button type="button" class="btn btn-secondaire" data-remettre="1"' + (places.some(function (k) { return k != null; }) ? '' : ' disabled') + '>↺ Tout remettre</button>' +
        '<button type="button" class="btn btn-principal btn-savoir-ok" data-ok="1"' + (complet ? '' : ' disabled') + '>OK</button></div>');
  }

  // Classer : chaque élément va dans la colonne A ou B (deux boutons par ligne).
  function classer(c, fait) {
    var lignes = c.elements.map(function (x, i) {
      var r = c.rangs[i];
      var cl = 'classer-ligne' + (fait ? (r === c.bonnes[i] ? ' bonne' : ' fausse') : '');
      return '<li class="' + cl + '"><span class="classer-texte">' + esc(x) + '</span><span class="classer-choix" role="group" aria-label="' + esc(x) + '">' +
        [0, 1].map(function (k) {
          return '<button type="button" class="btn-col col-' + k + '" data-i="' + i + '" data-col="' + k + '" aria-pressed="' + (r === k) + '"' + (fait ? ' disabled' : '') + '>' + esc(c.colonnes[k]) + '</button>';
        }).join('') + '</span></li>';
    }).join('');
    var complet = c.rangs.every(function (r) { return r != null; });
    return '<ul class="classer">' + lignes + '</ul>' +
      (fait ? '' : '<button type="button" class="btn btn-principal btn-savoir-ok" data-ok="1"' + (complet ? '' : ' disabled') + '>OK</button>');
  }

  // Qui suis-je ? : 5 indices dévoilés un à un ; on peut répondre à tout moment (6 points au 1er indice…).
  function indices(c, fait) {
    var vus = c.indices.slice(0, c.vus).map(function (t, k) { return '<li><span class="indice-num">Indice ' + (k + 1) + '</span> ' + esc(t) + '</li>'; }).join('');
    var pts = 7 - c.vus;
    var h = '<ol class="indices" aria-live="polite">' + vus + '</ol>';
    if (!fait) {
      h += '<p class="indices-points">Si tu trouves maintenant : <strong>' + pts + ' point' + (pts > 1 ? 's' : '') + '</strong></p>';
      if (c.vus < c.indices.length) h += '<button type="button" class="btn btn-secondaire btn-indice" data-indice="1">Indice suivant (' + (c.vus + 1) + ' sur ' + c.indices.length + ')</button>';
    }
    return h + options(c, c.options, fait, 'Qui suis-je ?');
  }

  // Toucher sur la carte (v7.1) : la carte SVG de js/cartes-geo.js ; chaque zone se touche.
  // Les zones assez grandes (« cibles ») se prennent aussi au clavier ; les petites restent touchables (réponse fausse).
  // verte (mode Quiz, v8.0) : la zone à nommer est en vert ; la carte se zoome mais ne se touche pas.
  function carteGeo(c, fait, verte) {
    var carte = racine.CartesGeo && racine.CartesGeo.CARTES[c.carte];
    if (!carte) return '<p>Carte indisponible.</p>';
    var zones = carte.zones.map(function (z) {
      var cl = 'zone' + (z.cible ? ' demandable' : '') + (z.cible && !verte && !fait ? ' cible' : ''); // v9.5 : plus de survol jaune une fois répondu
      if (verte ? z.id === verte : fait && z.id === c.bonne) cl += ' bonne';
      else if (fait && z.id === c.touche) cl += ' fausse';
      var acces = z.cible && !fait && !verte ? ' role="button" tabindex="0" aria-label="' + esc(z.nom) + '"' : ' aria-hidden="true"';
      return '<path class="' + cl + '" data-zone="' + z.id + '" d="' + z.d + '"' + acces + '></path>';
    }).join('');
    // v7.2 : boutons de zoom (la carte seule grossit, pas la page) ; on peut aussi pincer à deux doigts ou tourner la molette.
    var zoom = '<div class="carte-zoom" role="group" aria-label="Zoom de la carte">' +
      '<button type="button" class="btn-zoom" data-zoom="plus" aria-label="Zoomer sur la carte"><span aria-hidden="true">+</span></button>' +
      '<button type="button" class="btn-zoom" data-zoom="moins" aria-label="Dézoomer la carte" disabled><span aria-hidden="true">−</span></button>' +
      '<button type="button" class="btn-zoom" data-zoom="tout" aria-label="Revoir toute la carte" hidden><span aria-hidden="true">⤢</span></button></div>';
    var nom = verte ? 'Carte : ' + carte.titre + ', une zone en vert' : 'Carte : ' + carte.titre;
    return '<div class="carte-geo' + (verte ? ' carte-quiz' : '') + '"><svg viewBox="' + carte.vb + '" role="' + (verte ? 'img' : 'group') + '" aria-label="' + esc(nom) + '">' + zones + '</svg>' + zoom + '</div>';
  }

  // ---------- Zoom de la carte à toucher (v7.2, zoom bien plus fort en v9.5) ----------
  // On change le viewBox du SVG : seule la carte grossit, la page garde sa taille (touch-action: none sur la carte,
  // donc le navigateur ne zoome pas la page quand on pince dessus). Pincer à deux doigts ou la molette : zoom autour
  // des doigts / du pointeur ; un doigt glissé : déplace la carte zoomée. Un toucher sans glisser choisit une zone.
  // v9.5 : le zoom maximal dépend de la carte : on peut zoomer jusqu'à ce que la plus petite zone à trouver
  // (Israël, Liban, Paris…) fasse au moins CIBLE_PX pixels de large, la taille d'un doigt. La carte du monde,
  // très large, est aussi plus haute sur téléphone (mer en haut et en bas) pour laisser de la place au zoom.
  var ZOOM_MIN_MAX = 8, ZOOM_PLAFOND = 400, CIBLE_PX = 44, SEUIL = 8; // SEUIL en pixels : au-delà, c'est un glissé
  function zoomCarte(geo) {
    var svg = geo.querySelector('svg');
    if (!svg) return;
    var v0 = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    var z = 1, cx = v0[0] + v0[2] / 2, cy = v0[1] + v0[3] / 2; // niveau de zoom et centre de la vue (unités de la carte)
    var doigts = {}, depart = null, bouge = false, ecart = 0, milieu = null;

    // Plus petit côté de la plus petite zone qu'on peut demander (ou de la zone verte du quiz), en unités de la carte.
    var petit = Infinity;
    Array.prototype.forEach.call(svg.querySelectorAll('.zone.demandable, .zone.bonne'), function (p) {
      try { var bb = p.getBBox(); if (bb.width && bb.height) petit = Math.min(petit, bb.width, bb.height); } catch (err) { /* rien */ }
    });

    // Hauteur de la carte : au moins les 3/4 de sa largeur (carte du monde sur téléphone) ; le plafond
    // max-height du CSS s'applique toujours.
    function hauteur() {
      var l = svg.clientWidth;
      if (l) svg.style.height = Math.round(Math.max(l * v0[3] / v0[2], l * 0.75)) + 'px';
    }
    // Rapport largeur / hauteur de la carte à l'écran (la vue a toujours ce rapport : pas de bande perdue).
    function rapport() {
      var l = svg.clientWidth, h = svg.clientHeight;
      return l && h ? l / h : v0[2] / v0[3];
    }
    // Vue à zoom 1 : toute la carte, centrée (de la mer autour si l'écran n'a pas la même forme).
    function base() { var r = rapport(), w = Math.max(v0[2], v0[3] * r); return [w, w / r]; }
    function zoomMax() {
      var l = svg.clientWidth;
      if (!l || !isFinite(petit)) return ZOOM_MIN_MAX;
      var pxParUnite = l / base()[0]; // à zoom 1
      return Math.min(ZOOM_PLAFOND, Math.max(ZOOM_MIN_MAX, Math.ceil(CIBLE_PX / (petit * pxParUnite))));
    }
    function appliquer() {
      var b = base(), zm = zoomMax();
      z = Math.min(zm, Math.max(1, z));
      var w = b[0] / z, h = b[1] / z;
      // Le centre reste dans la carte (ou au milieu si la vue est plus grande que la carte).
      cx = w >= v0[2] ? v0[0] + v0[2] / 2 : Math.min(v0[0] + v0[2] - w / 2, Math.max(v0[0] + w / 2, cx));
      cy = h >= v0[3] ? v0[1] + v0[3] / 2 : Math.min(v0[1] + v0[3] - h / 2, Math.max(v0[1] + h / 2, cy));
      svg.setAttribute('viewBox', [cx - w / 2, cy - h / 2, w, h].map(function (n) { return Math.round(n * 1000) / 1000; }).join(' '));
      var zoome = z > 1.001;
      geo.classList.toggle('zoomee', zoome);
      geo.querySelector('[data-zoom="moins"]').disabled = !zoome;
      geo.querySelector('[data-zoom="plus"]').disabled = z >= zm - 0.001;
      geo.querySelector('[data-zoom="tout"]').hidden = !zoome;
    }
    // Point de l'écran → point de la carte.
    function versCarte(x, y) {
      var m = svg.getScreenCTM();
      if (!m) return { x: cx, y: cy };
      var p = svg.createSVGPoint(); p.x = x; p.y = y;
      return p.matrixTransform(m.inverse());
    }
    // Zoom d'un facteur f autour du point (x, y) de l'écran : ce point reste sous le doigt.
    function zoomer(f, x, y) {
      var p = versCarte(x, y);
      var nz = Math.min(zoomMax(), Math.max(1, z * f)), k = z / nz;
      cx = p.x - (p.x - cx) * k; cy = p.y - (p.y - cy) * k;
      z = nz;
      appliquer();
    }
    function deplacer(dx, dy) {
      var m = svg.getScreenCTM(), a = m && m.a ? m.a : 1;
      cx -= dx / a; cy -= dy / a;
      appliquer();
    }
    function centreEcran() { var r = svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

    geo.querySelector('.carte-zoom').addEventListener('click', function (e) {
      var b = e.target.closest('[data-zoom]');
      if (!b) return;
      e.stopPropagation(); // ce n'est pas un toucher de zone
      var c = centreEcran();
      if (b.dataset.zoom === 'plus') zoomer(2, c[0], c[1]);
      else if (b.dataset.zoom === 'moins') zoomer(0.5, c[0], c[1]);
      else { z = 1; appliquer(); }
    });
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoomer(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY);
    }, { passive: false });

    function liste() { return Object.keys(doigts).map(function (k) { return doigts[k]; }); }
    function mesure() {
      var d = liste();
      if (d.length < 2) return;
      ecart = Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y);
      milieu = { x: (d[0].x + d[1].x) / 2, y: (d[0].y + d[1].y) / 2 };
    }
    svg.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!liste().length) { bouge = false; depart = { x: e.clientX, y: e.clientY }; }
      doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (liste().length >= 2) { bouge = true; mesure(); }
    });
    svg.addEventListener('pointermove', function (e) {
      var d = doigts[e.pointerId];
      if (!d) return;
      var n = liste().length;
      if (n >= 2) {
        d.x = e.clientX; d.y = e.clientY;
        var avant = ecart, m0 = milieu;
        mesure();
        if (avant > 0) zoomer(ecart / avant, m0.x, m0.y);
        deplacer(milieu.x - m0.x, milieu.y - m0.y);
        return;
      }
      if (!bouge && depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > SEUIL) {
        bouge = true;
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
      }
      if (bouge && geo.classList.contains('zoomee')) deplacer(e.clientX - d.x, e.clientY - d.y);
      d.x = e.clientX; d.y = e.clientY;
    });
    function lever(e) {
      delete doigts[e.pointerId];
      mesure();
    }
    svg.addEventListener('pointerup', lever);
    svg.addEventListener('pointercancel', lever);
    // Après un glissé ou un pincement, le « clic » final n'est pas un choix de zone.
    geo.addEventListener('click', function (e) {
      if (bouge && !e.target.closest('.carte-zoom')) { e.stopPropagation(); e.preventDefault(); }
      if (!liste().length) bouge = false;
    }, true);
    // Écran tourné ou redimensionné : même zoom et même centre, la vue suit la nouvelle forme de la carte.
    if (typeof ResizeObserver === 'function') {
      var vue = new ResizeObserver(function () { if (!svg.isConnected) { vue.disconnect(); return; } hauteur(); appliquer(); });
      vue.observe(geo);
    }
    hauteur();
    // Quiz (v8.0) : une petite zone verte serait invisible sur toute la carte ; on zoome d'abord autour d'elle
    // (assez large pour voir les pays voisins). v9.5 : pareil après une réponse, autour de la bonne zone (en vert)
    // et de la zone touchée (en rouge), pour bien voir où était la réponse. Le bouton ⤢ remontre toute la carte.
    var vues = Array.prototype.slice.call(svg.querySelectorAll('.zone.bonne, .zone.fausse'));
    if (vues.length && vues[0].getBBox) {
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      vues.forEach(function (p) { var bb = p.getBBox(); x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y); x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height); });
      var r = rapport(), cote = Math.max(x1 - x0, (y1 - y0) * r) * (vues.length > 1 ? 1.6 : 7);
      if (cote < base()[0] * 0.9) {
        z = base()[0] / cote;
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
      }
    }
    appliquer();
  }

  function brancher(c, box, rappels, fait) {
    box.onkeydown = null;
    // Anglais : le bouton 🔊 marche avant comme après la réponse.
    var ecoute = function (e) {
      var ph = e.target.closest && e.target.closest('[data-dire-phrase]'); // v11.89 : la phrase anglaise à former, dite en anglais
      if (ph && c.phraseDite) { if (racine.Voix && racine.Voix.direAnglais) racine.Voix.direAnglais(c.phraseDite); return true; }
      var b = e.target.closest && e.target.closest('[data-dire]');
      if (!b) return false;
      if (racine.Voix && racine.Voix.direAnglais) racine.Voix.direAnglais(c.motAnglais || c.dire);
      return true;
    };
    if (fait) { box.onclick = c.motAnglais || c.ecouteAnglais || c.dictee || c.phraseDite ? ecoute : null; return; }
    // Écoute (v11.31) et Dictée d'anglais (v11.33) : le mot est dit tout seul quand la carte apparaît (une seule fois) ; « Écouter » le redit.
    if ((c.ecouteAnglais || c.dictee) && !c.entendu && racine.Voix && racine.Voix.direAnglais) { c.entendu = true; racine.Voix.direAnglais(c.dire); if (rappels.change) rappels.change(); }
    if (c.format === 'C') {
      var choisir = function (e) {
        var z = e.target.closest && e.target.closest('[data-zone]');
        if (!z) return;
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        c.touche = z.getAttribute('data-zone');
        c.reponseDonnee = c.touche;
        rappels.repondu();
      };
      box.onclick = choisir;
      box.onkeydown = choisir;
      return;
    }
    box.onclick = function (e) {
      if (ecoute(e)) return;
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.option != null) { c.reponseDonnee = b.dataset.option; rappels.repondu(); return; }
      if (b.dataset.indice) { c.vus = Math.min(c.indices.length, c.vus + 1); rappels.change(); montrer(c, rappels); rappels.taille(); return; }
      if (b.dataset.ok) { c.reponseDonnee = 'ok'; rappels.repondu(); return; }
      if (c.format === 'R') {
        if (b.dataset.g != null) {
          var i = Number(b.dataset.g);
          if (c.liens[i] != null) c.liens[i] = null; c.choisi = i; // toucher un élément relié le détache et le choisit
        } else if (b.dataset.d != null) {
          var d = b.dataset.d, deja = c.liens.indexOf(d);
          if (c.choisi == null) {
            // Réponse touchée d'abord : on la relie au premier élément libre… seulement si un élément est choisi.
            if (deja >= 0) { c.liens[deja] = null; c.choisi = deja; }
          } else {
            if (deja >= 0) c.liens[deja] = null;
            c.liens[c.choisi] = d;
            // Élément suivant encore libre, pour enchaîner sans toucher la colonne de gauche.
            var libre = c.liens.indexOf(null);
            c.choisi = libre >= 0 ? libre : null;
          }
        }
      } else if (c.format === 'F') {
        if (b.dataset.k != null) { var vide = c.places.indexOf(null); if (vide >= 0) c.places[vide] = Number(b.dataset.k); }
        else if (b.dataset.i != null) c.places[Number(b.dataset.i)] = null;
        else if (b.dataset.remettre) c.places = c.places.map(function () { return null; });
      } else if (c.format === 'K' && b.dataset.col != null) {
        var n = Number(b.dataset.i), k = Number(b.dataset.col);
        c.rangs[n] = c.rangs[n] === k ? null : k;
      }
      rappels.change();
      montrer(c, rappels);
      // Le focus reste sur un bouton équivalent (clavier, lecteurs d'écran).
      var sel = b.dataset.g != null ? '[data-g="' + b.dataset.g + '"]' : b.dataset.col != null ? '[data-i="' + b.dataset.i + '"][data-col="' + b.dataset.col + '"]' : '.btn-savoir-ok:not([disabled])';
      var cible = box.querySelector(sel) || box.querySelector('button:not([disabled])');
      if (cible) cible.focus({ preventScroll: true });
    };
  }

  // Phrase écrite après la réponse.
  function correction(c) {
    var ok = c.juste;
    if (c.format === 'R') {
      if (ok) return 'Bravo, tout est bien relié !' + (c.fauxAmis && c.explication ? ' ' + c.explication : ''); // faux amis (v11.43) : rappel du piège
      return 'Pas tout à fait. La bonne réponse : ' + c.gauche.map(function (g, i) {
        return (c.image === 'drapeau' ? (i + 1) : g) + ' → ' + c.bonnes[i];
      }).join(' ; ') + '.' + (c.fauxAmis && c.explication ? ' Attention aux pièges : ' + c.explication : '');
    }
    if (c.format === 'F') return (ok ? 'Bravo, c’est le bon ordre ! ' : 'Ce n’est pas le bon ordre. ') +
      'Le bon ordre : ' + c.bonnes.map(function (b, i) { return b + (c.valeurs[i] ? ' (' + c.valeurs[i] + ')' : ''); }).join(', ') + '.';
    if (c.format === 'K') {
      if (ok) return 'Bravo, tout est bien rangé !';
      return 'Pas tout à fait. ' + c.colonnes[0] + ' : ' + c.elements.filter(function (x, i) { return c.bonnes[i] === 0; }).join(', ') +
        '. ' + c.colonnes[1] + ' : ' + c.elements.filter(function (x, i) { return c.bonnes[i] === 1; }).join(', ') + '.';
    }
    if (c.format === 'V') return (ok ? 'Bonne réponse ! ' : 'Ce n’est pas ça. ') + 'C’est ' + c.bonne.toLowerCase() + '. ' + (c.explication || '');
    if (c.format === 'I') {
      if (ok) { var p = 7 - c.vus; return 'Bravo, c’est ' + c.bonne + ' ! Trouvé au ' + (c.vus === 1 ? '1er' : c.vus + 'e') + ' indice : ' + p + ' point' + (p > 1 ? 's' : '') + '.'; }
      return 'Ce n’est pas ça : c’était ' + c.bonne + '. Tu gagnes quand même 1 point.';
    }
    if (c.format === 'C') {
      if (ok) return 'Bravo, c’est bien ' + c.bonneNom + ' !';
      var carte = racine.CartesGeo && racine.CartesGeo.CARTES[c.carte];
      var t = carte && carte.zones.filter(function (z) { return z.id === c.touche; })[0];
      return 'Ce n’est pas ça' + (t && t.nom ? ' : tu as touché ' + t.nom : '') + '. ' + c.bonneNom + ' est en vert sur la carte.';
    }
    if (c.explication) return (ok ? 'Bonne réponse ! ' : 'Ce n’est pas ça. ') + c.explication; // anglais (v11.24) : l'explication donne la bonne réponse
    return ok ? 'Bonne réponse ! ' + c.bonne : 'Ce n’est pas ça. La bonne réponse : ' + c.bonne + '.';
  }

  // Texte lu par « Écouter ».
  function texteOral(c) {
    var t = c.consigne || '';
    if (c.format === 'V') t = c.question ? c.question + ' Réponse proposée : ' + c.affirmation + '. Vrai ou faux ?' : c.affirmation + ' Vrai ou faux ?';
    if (c.format === 'Q' && c.image !== 'drapeau' && !c.optionsImages) t += ' ' + c.options.join(', ') + '.';
    if (c.format === 'I') t = 'Qui suis-je ? ' + c.indices.slice(0, c.vus).join(' ');
    if (c.format === 'Q' && c.indicesQuiz) t = 'Qui suis-je ? ' + c.indicesQuiz.join(' ') + ' ' + c.options.join(', ') + '.';
    return t;
  }

  racine.SavoirsCarte = { montrer: montrer, correction: correction, texteOral: texteOral, sujet: sujet, zoomer: zoomCarte }; // sujet, zoomer : repris par le mini-jeu Quiz (js/mj-quiz.js)
})(this);
