// Didacticiel de Ludo (v10.99, demande du 02/12/2026, backlog lignes 651 à 658).
// Il démarre à la première connexion avec un vrai compte (la création du compte, c'est la toute première page : il ne la présente pas) :
//   1. « Mon compte » : le premier joueur (« Joueur 1 », déjà créé avec le compte) reçoit son prénom et son personnage ;
//      Ludo dit qu'on pourra en créer d'autres pour jouer ensemble ; puis les matières (jauges, « Évaluer »), les étoiles, les coffres ;
//   2. l'accueil : « Commencer l'aventure », « Défi du jour », « Mini-jeux », puis la pastille d'aide de Ludo.
// Visuel retenu sur la page de test du 02/12/2026 (v1.0) : Ludo (buste, en bas à gauche) parle avec une bulle BD dont la queue part de sa
// bouche ; tout l'écran est voilé (noir à 62 %) sauf la zone à toucher ; flèche pleine jaune qui pulse ; texte qui s'écrit petit à petit.
// Le voile bloque les touchers hors de la zone ; pour les étapes qui expliquent seulement, la zone aussi est bloquée (bouton « Suivant »).
// L'aide à la demande (toucher la pastille de Ludo) reste dans js/ludo.js.
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var q = function (sel) { return document.querySelector(sel); };
  var CLE_VU = 'ludo-vu';       // localStorage : le didacticiel a été fini (ou arrêté) sur cet appareil
  var CLE_ETAPE = 'ludo-dida';  // sessionStorage : numéro de l'étape en cours (survit à un rechargement)

  // Réglages choisis par l'utilisateur sur la page de test.
  var VOILE = 0.62, MARGE = 6, ARRONDI = 16, FLECHE_H = 76, LUDO_L = 150, LARGEUR_BULLE = 281;
  var BOUCHE = { x: 275 / 495, y: 185 / 640 }, RATIO = 640 / 495; // bouche de Ludo sur img/ludo-bulle.webp
  var ENCRE = '#3b2a1e', FOND_BULLE = '#fffdf6', TRAIT = 2;

  function lire(stock, cle) { try { return window[stock].getItem(cle); } catch (e) { return null; } }
  function ecrire(stock, cle, v) {
    try { if (v === null) window[stock].removeItem(cle); else window[stock].setItem(cle, v); } catch (e) { /* stockage bloqué */ }
  }
  function ecranVisible() { var e = q('.ecran:not([hidden])'); return e ? e.id : null; }
  function visible(el) { return !!el && !el.hidden && el.getClientRects().length > 0; }
  function sansAnimation() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---------- Les étapes ----------
  // agir : le joueur touche lui-même la zone montrée (le didacticiel avance dès que c'est fait) ; sinon « Suivant ».
  var ETAPES = [
    { cle: 'compte', ecran: 'ecran-accueil', agir: true, cible: function () { return $('btn-compte'); },
      fait: function () { return ecranVisible() === 'ecran-compte'; },
      texte: 'Bienvenue ! Je suis Ludo, ton guide. Touche « Mon compte » pour préparer ton premier joueur.' },
    { cle: 'crayon', ecran: 'ecran-compte', agir: true, cible: function () { return q('#joueurs-liste .joueur-carte [data-act="modifier"]'); },
      fait: function () { return !!q('#joueurs-liste .joueur-edition') || !!q('#joueurs-liste .joueur-stats:not([hidden])'); },
      texte: 'Voici ton premier joueur. Touche le crayon pour écrire ton prénom et choisir ton personnage.' },
    { cle: 'edition', ecran: 'ecran-compte', agir: true, cible: function () { return q('#joueurs-liste .joueur-edition .joueur-form'); },
      fait: function () { return !q('#joueurs-liste .joueur-edition'); },
      texte: 'Écris ton prénom et choisis ton personnage, puis touche « Enregistrer ».' },
    { cle: 'principal', ecran: 'ecran-compte', cible: function () { return q('#joueurs-liste .joueur-carte .principal-btn'); },
      texte: 'La couronne montre le joueur principal : c’est lui qui joue d’abord en solo et en mini-jeu, et qui gagne les étoiles. Pour changer, touche la couronne grise d’un autre joueur, puis confirme.' },
    { cle: 'autres', ecran: 'ecran-compte', cible: function () { return q('#joueurs-liste .joueur-ajout'); },
      texte: 'Tu pourras aussi créer d’autres joueurs avec « Créer un joueur », pour faire des parties ensemble dans l’aventure !' },
    { cle: 'stats', ecran: 'ecran-compte', agir: true, cible: function () { return q('#joueurs-liste .joueur-carte .stats-btn'); },
      fait: function () { return !!q('#joueurs-liste .joueur-stats:not([hidden])'); },
      texte: 'Touche « Statistiques » : tu y trouves tes matières, tes étoiles et tes coffres.' },
    { cle: 'matieres', ecran: 'ecran-compte', cible: function () { return q('#joueurs-liste .joueur-stats:not([hidden]) .joueur-jauges'); },
      texte: 'Voici ta carte de joueur ! Chaque matière a sa jauge de niveau. Tu pourras t’évaluer en allant sur « Évaluer » : 10 questions pour trouver ton niveau de départ. Tu pourras suivre ta progression dans les aventures.' },
    { cle: 'etoiles', ecran: 'ecran-compte', cible: function () { return q('#joueurs-liste .joueur-stats:not([hidden]) .jt-etoiles'); },
      texte: 'Ici, tes étoiles. Tu en gagnes en terminant des aventures, des défis et des mini-jeux. Touche le « ? » pour tout savoir.' },
    { cle: 'coffres', ecran: 'ecran-compte', cible: function () { return q('#joueurs-liste .joueur-stats:not([hidden]) .js-resume .btn-icone'); },
      texte: 'Et là, tes coffres : un coffre du jour chaque jour, un coffre à chaque nouveau niveau, et un méga coffre si tu viens 5 jours d’affilée !' },
    { cle: 'retour', ecran: 'ecran-compte', agir: true, cible: function () { return q('#ecran-compte [data-retour-accueil]'); },
      fait: function () { return ecranVisible() === 'ecran-accueil'; },
      texte: 'Touche « Accueil » pour revenir à l’écran de départ.' },
    { cle: 'aventure', ecran: 'ecran-accueil', cible: function () { return $('btn-commencer'); },
      texte: 'Retour à l’accueil ! « Commencer l’aventure » : une partie sur le plateau, en équipe, de 1 à 4 joueurs, jusqu’à l’arrivée.' },
    { cle: 'defi', ecran: 'ecran-accueil', cible: function () { return $('btn-defi'); },
      texte: 'Le « Défi du jour » : une fois par jour, les étoiles de la partie sont triplées (×3). Tu choisis juste tes profils.' },
    { cle: 'minijeux', ecran: 'ecran-accueil', cible: function () { return $('btn-minijeux'); },
      texte: 'Les « Mini-jeux » : plein de petits jeux au choix, sans plateau. Chaque partie rapporte 10 étoiles.' },
    { cle: 'pastille', ecran: 'ecran-accueil', cote: 'droite', cible: function () { return $('ludo-bouton'); },
      texte: 'Si tu as besoin d’aide, touche-moi ici, en bas à gauche de chaque page. À toi de jouer !' }
  ];

  // ---------- Éléments (créés une fois, cachés tant que le didacticiel ne parle pas) ----------
  var racine = document.createElement('div');
  racine.className = 'dida sans-transition';
  racine.id = 'didacticiel';
  racine.hidden = true;
  racine.innerHTML =
    '<div class="dida-bloc" data-bloc="haut"></div><div class="dida-bloc" data-bloc="bas"></div>' +
    '<div class="dida-bloc" data-bloc="gauche"></div><div class="dida-bloc" data-bloc="droite"></div>' +
    '<div class="dida-trou" id="dida-trou" aria-hidden="true"></div>' +
    '<div class="dida-bloc" id="dida-bouclier" hidden></div>' +
    '<svg class="dida-queue" id="dida-queue" aria-hidden="true" focusable="false"></svg>' +
    '<div class="dida-fleche" id="dida-fleche" aria-hidden="true"><div class="dida-fleche-anim"><svg viewBox="0 0 64 80" width="100%" height="100%" focusable="false">' +
    '<path d="M22 4h20v36h16L32 76 6 40h16z" fill="#ffe600" stroke="' + ENCRE + '" stroke-width="4" stroke-linejoin="round"/></svg></div></div>' +
    '<div class="dida-ludo" id="dida-ludo"><img src="img/ludo-bulle.webp" alt="" width="330" height="427"></div>' +
    '<div class="dida-bulle" id="dida-bulle" role="region" aria-label="Ludo, ton guide">' +
    '<p class="dida-nom" aria-hidden="true">Ludo</p>' +
    '<p class="dida-texte" id="dida-texte"></p>' +
    '<div class="dida-bas"><span class="dida-compteur" id="dida-compteur"></span>' +
    '<span class="dida-actions"><button type="button" class="btn btn-secondaire" id="dida-arret">Arrêter</button>' +
    '<button type="button" class="btn btn-principal" id="dida-suite">Suivant ▶</button></span></div></div>';
  document.body.appendChild(racine);

  var etat = { actif: false, n: 0, sig: '', minuterie: null };

  // ---------- Dessin d'une étape ----------
  function commun(a, b) {
    var l = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    var h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return l * h;
  }
  function rect(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }

  // Texte qui s'écrit petit à petit : la bulle garde sa taille finale (la fin est écrite en transparent) ; lecteurs d'écran : texte entier.
  function ecrireTexte(t) {
    clearInterval(etat.minuterie);
    var el = $('dida-texte');
    el.innerHTML = '<span class="dida-vh"></span><span aria-hidden="true"><span class="dida-ecrit"></span><span class="dida-reste"></span></span>';
    el.firstChild.textContent = t;
    var ecrit = el.querySelector('.dida-ecrit'), reste = el.querySelector('.dida-reste');
    var vitesse = typeof window.AVENTURA_DIDA_VITESSE === 'number' ? window.AVENTURA_DIDA_VITESSE : 22;
    if (!vitesse || sansAnimation()) { ecrit.textContent = t; return; }
    var i = 0;
    reste.textContent = t;
    etat.minuterie = setInterval(function () {
      i += 1; ecrit.textContent = t.slice(0, i); reste.textContent = t.slice(i);
      if (i >= t.length) clearInterval(etat.minuterie);
    }, vitesse);
  }

  function dessiner(e, cible) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var r = rect(cible);
    var trou = { left: Math.max(0, r.left - MARGE), top: Math.max(0, r.top - MARGE), right: Math.min(vw, r.right + MARGE), bottom: Math.min(vh, r.bottom + MARGE) };

    // Voile : la zone à toucher reste en clair, le reste est assombri ; quatre blocs transparents empêchent de toucher ailleurs.
    var t = $('dida-trou');
    t.style.left = trou.left + 'px'; t.style.top = trou.top + 'px';
    t.style.width = (trou.right - trou.left) + 'px'; t.style.height = (trou.bottom - trou.top) + 'px';
    t.style.borderRadius = ARRONDI + 'px';
    t.style.boxShadow = '0 0 0 100vmax rgba(0,0,0,' + VOILE + ')';
    var blocs = {
      haut: [0, 0, vw, trou.top], bas: [0, trou.bottom, vw, vh - trou.bottom],
      gauche: [0, trou.top, trou.left, trou.bottom - trou.top], droite: [trou.right, trou.top, vw - trou.right, trou.bottom - trou.top]
    };
    Object.keys(blocs).forEach(function (k) {
      var b = racine.querySelector('[data-bloc="' + k + '"]'), v = blocs[k];
      b.style.left = v[0] + 'px'; b.style.top = v[1] + 'px'; b.style.width = Math.max(0, v[2]) + 'px'; b.style.height = Math.max(0, v[3]) + 'px';
    });
    var bouclier = $('dida-bouclier');
    bouclier.hidden = !!e.agir; // étape qui explique seulement : la zone aussi est bloquée
    bouclier.style.left = trou.left + 'px'; bouclier.style.top = trou.top + 'px';
    bouclier.style.width = (trou.right - trou.left) + 'px'; bouclier.style.height = (trou.bottom - trou.top) + 'px';

    // Ludo : à gauche (ou à droite), le plus grand possible sans cacher la zone à toucher.
    var base = Math.max(84, Math.min(LUDO_L, vh * 0.24, vw * 0.34)), lw = base, cote = e.cote || 'gauche';
    function boiteLudo(c, w) { var h = w * RATIO; return { left: c === 'gauche' ? 4 : vw - 4 - w, right: c === 'gauche' ? 4 + w : vw - 4, top: vh - h, bottom: vh }; }
    if (!e.cote) {
      var meilleur = Infinity;
      [1, 0.82, 0.66, 0.52].some(function (f) {
        return ['gauche', 'droite'].some(function (c) {
          var o = commun(boiteLudo(c, base * f), trou);
          if (o < meilleur) { meilleur = o; cote = c; lw = base * f; }
          return o === 0;
        });
      });
    }
    var lh = lw * RATIO, rLudo = boiteLudo(cote, lw);
    var ludo = $('dida-ludo');
    ludo.style.width = lw + 'px'; ludo.style.height = lh + 'px';
    ludo.style.left = cote === 'gauche' ? '4px' : 'auto'; ludo.style.right = cote === 'droite' ? '4px' : 'auto';
    ludo.classList.toggle('droite', cote === 'droite');
    var mx = rLudo.left + lw * (cote === 'gauche' ? BOUCHE.x : 1 - BOUCHE.x), my = rLudo.top + lh * BOUCHE.y;

    // Flèche pleine : au-dessus de la zone (pointe vers le bas), sinon dessous (pointe vers le haut).
    var fl = $('dida-fleche'), fh = FLECHE_H, fw = fh * 0.8;
    var cx = Math.min(Math.max((trou.left + trou.right) / 2, fw / 2 + 4), vw - fw / 2 - 4);
    var haut = trou.top - fh - 2 >= 6;
    var fy = haut ? trou.top - fh - 2 : Math.min(trou.bottom + 2, vh - fh);
    fl.style.left = (cx - fw / 2) + 'px'; fl.style.top = fy + 'px'; fl.style.width = fw + 'px'; fl.style.height = fh + 'px';
    fl.firstChild.style.rotate = haut ? '0deg' : '180deg';
    var rFleche = { left: cx - fw / 2, right: cx + fw / 2, top: fy, bottom: fy + fh };

    // Bulle : de préférence près de la bouche de Ludo, du côté où il regarde ; elle ne cache ni la zone, ni la flèche, ni Ludo.
    var b = $('dida-bulle'), bw = Math.min(LARGEUR_BULLE, vw - 16);
    b.style.width = bw + 'px';
    b.classList.toggle('petit', vw <= 380 || vh <= 560);
    var hb = b.offsetHeight;
    var zones = [[trou, 1000], [rLudo, 1000], [rFleche, 1000], [{ left: 0, top: 0, right: vw, bottom: 52 }, 20]];
    document.querySelectorAll('button, a[href], input, select, textarea').forEach(function (el) {
      if (el.closest('#didacticiel') || !visible(el)) return;
      var x = rect(el); if (x.right > 0 && x.bottom > 0 && x.left < vw && x.top < vh) zones.push([x, 4]);
    });
    var xs = cote === 'gauche' ? [8, (vw - bw) / 2, vw - bw - 8] : [vw - bw - 8, (vw - bw) / 2, 8];
    var ys = [rLudo.top - hb - 34]; for (var y = 8; y <= vh - hb - 8; y += 10) ys.push(y);
    var cout0 = Infinity, choix = { x: 8, y: 8 };
    ys.forEach(function (yy) {
      xs.forEach(function (xx) {
        var x = Math.min(Math.max(xx, 8), vw - bw - 8), y2 = Math.min(Math.max(yy, 8), vh - hb - 8);
        var boite = { left: x, right: x + bw, top: y2, bottom: y2 + hb }, cout = 0;
        zones.forEach(function (z) { cout += commun(boite, z[0]) * z[1]; });
        var dx = Math.max(boite.left - mx, 0, mx - boite.right), dy = Math.max(boite.top - my, 0, my - boite.bottom);
        cout += Math.sqrt(dx * dx + dy * dy) * 2;
        // Du côté où Ludo regarde : sinon la queue de la bulle traverserait sa tête.
        if (cote === 'gauche' ? boite.left < mx + 4 : boite.right > mx - 4) cout += 5000;
        if (cout < cout0 - 0.5) { cout0 = cout; choix = { x: x, y: y2 }; }
      });
    });
    b.style.left = choix.x + 'px'; b.style.top = choix.y + 'px';
    queue({ left: choix.x, top: choix.y, right: choix.x + bw, bottom: choix.y + hb }, mx, my, vw, vh);
  }

  // Queue de la bulle : un triangle qui part du bord de la bulle et se termine sur la bouche de Ludo.
  function queue(B, mx, my, vw, vh) {
    var s = $('dida-queue');
    s.setAttribute('width', vw); s.setAttribute('height', vh); s.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    var cx = Math.min(Math.max(mx, B.left + 28), B.right - 28), cy = Math.min(Math.max(my, B.top + 28), B.bottom - 28), demi = 13;
    var d1, d2;
    if (my >= B.bottom - 2) { d1 = [cx - demi, B.bottom - TRAIT]; d2 = [cx + demi, B.bottom - TRAIT]; }
    else if (my <= B.top + 2) { d1 = [cx - demi, B.top + TRAIT]; d2 = [cx + demi, B.top + TRAIT]; }
    else if (mx < B.left) { d1 = [B.left + TRAIT, cy - demi]; d2 = [B.left + TRAIT, cy + demi]; }
    else { d1 = [B.right - TRAIT, cy - demi]; d2 = [B.right - TRAIT, cy + demi]; }
    var pts = d1.join(',') + ' ' + mx + ',' + my + ' ' + d2.join(',');
    // Le fond de la queue efface le trait de la bulle à sa base ; ses deux côtés sont tracés au trait d'encre.
    s.innerHTML = '<polygon points="' + pts + '" fill="' + FOND_BULLE + '"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="' + ENCRE + '" stroke-width="' + TRAIT + '" stroke-linejoin="round"/>';
  }

  // ---------- Déroulement ----------
  function montrer(e) {
    var b = $('dida-bulle');
    $('dida-compteur').textContent = (etat.n + 1) + ' / ' + ETAPES.length;
    $('dida-suite').hidden = !!e.agir;
    $('dida-suite').textContent = etat.n === ETAPES.length - 1 ? 'Terminer ✔' : 'Suivant ▶';
    ecrireTexte(e.texte);
    b.classList.remove('apparait'); void b.offsetWidth; b.classList.add('apparait');
  }

  function masquer() {
    if (racine.hidden) return;
    racine.hidden = true; etat.sig = '';
  }

  function aller(i) {
    clearInterval(etat.minuterie);
    etat.sig = '';
    if (i >= ETAPES.length) { terminer(); return; }
    etat.n = i;
    ecrire('sessionStorage', CLE_ETAPE, String(i));
    tick();
  }

  function terminer() {
    clearInterval(etat.minuterie);
    ecrire('localStorage', CLE_VU, '1');
    ecrire('sessionStorage', CLE_ETAPE, null);
    etat.actif = false; etat.sig = '';
    racine.hidden = true;
    if (window.Ludo && window.Ludo.fermer) window.Ludo.fermer();
  }

  function demarrer(i) {
    etat.actif = true; etat.n = i || 0; etat.sig = '';
    ecrire('sessionStorage', CLE_ETAPE, String(etat.n));
    racine.classList.add('sans-transition');
    tick();
    setTimeout(function () { racine.classList.remove('sans-transition'); }, 120);
  }

  // Première connexion avec un vrai compte, sur l'accueil, sans fenêtre ouverte : le didacticiel démarre seul.
  function compteReel() {
    return window.AVENTURA_DIDA === true || !!(window.Compte && window.Compte.reel && window.Compte.reel());
  }
  function fenetreOuverte() { return !!q('dialog[open]'); }
  function demarrageAuto() {
    var memo = lire('sessionStorage', CLE_ETAPE);
    if (memo !== null && !isNaN(+memo) && compteReel()) { demarrer(Math.min(+memo, ETAPES.length - 1)); return; }
    if (lire('localStorage', CLE_VU) || !compteReel()) return;
    if (ecranVisible() !== 'ecran-accueil' || fenetreOuverte()) return;
    demarrer(0);
  }

  function tick() {
    if (!etat.actif) { demarrageAuto(); return; }
    var e = ETAPES[etat.n];
    if (!e) { terminer(); return; }
    if (e.agir && e.fait()) { aller(etat.n + 1); return; } // l'action est faite (même si l'écran a déjà changé)
    if (fenetreOuverte() || ecranVisible() !== e.ecran) { masquer(); return; }
    var cible = e.cible();
    if (!visible(cible)) { masquer(); return; }
    var r = cible.getBoundingClientRect();
    var sig = [etat.n, window.innerWidth, window.innerHeight, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join('|');
    if (!racine.hidden && sig === etat.sig) return;
    var nouvelle = racine.hidden || etat.sig.split('|')[0] !== String(etat.n);
    // Une zone à moitié hors de l'écran : on la ramène dans l'écran (une fois par étape).
    if (nouvelle && (r.top < 0 || r.bottom > window.innerHeight)) {
      try { cible.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (x) { /* ancien navigateur */ }
      r = cible.getBoundingClientRect();
      sig = [etat.n, window.innerWidth, window.innerHeight, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join('|');
    }
    racine.hidden = false;
    etat.sig = sig;
    if (nouvelle) montrer(e);
    dessiner(e, cible);
    if (nouvelle && !e.agir) { try { $('dida-suite').focus({ preventScroll: true }); } catch (x) { /* */ } }
  }

  $('dida-suite').addEventListener('click', function () { aller(etat.n + 1); });
  $('dida-arret').addEventListener('click', terminer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && etat.actif && !racine.hidden && !fenetreOuverte()) terminer(); });
  document.addEventListener('click', function () { setTimeout(tick, 0); }, true);
  document.addEventListener('change', function () { setTimeout(tick, 0); }, true);
  document.addEventListener('aventura-ecran', function () { setTimeout(tick, 0); });
  window.addEventListener('resize', function () { etat.sig = ''; tick(); });
  setInterval(tick, 250);
  setTimeout(tick, 400); // laisse l'accueil se dessiner avant que Ludo ne parle

  window.Didacticiel = {
    actif: function () { return etat.actif && !racine.hidden; },
    lancer: function () { ecrire('localStorage', CLE_VU, null); demarrer(0); },
    etat: etat, ETAPES: ETAPES
  };
})();
