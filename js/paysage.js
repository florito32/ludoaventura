// Paysage imposé sur téléphone et tablette (demande du 13/12/2026, choix de la page de test « mode paysage » v1.0).
// 1. Tenu à la verticale, un écran tactile ne montre que « Tourne ton téléphone » : c'est le CSS seul qui le fait
//    (css/site.css, « Paysage imposé »), dès l'ouverture, accueil compris. Ce fichier ne s'en occupe pas.
// 2. Plateau en paysage (proposition A) : le bouton Menu et le bouton plein écran passent dans le parchemin du tour de jeu,
//    à droite de « À Léa de jouer » (le plateau, lui, remplit sa colonne). Ils reviennent à leur place sur un autre écran.
// 3. Plein écran : une fenêtre « Joue en grand ! » à l'ouverture sur les téléphones et tablettes dont le navigateur sait
//    passer en plein écran (Android, iPad ; pas l'iPhone). Le plein écran ne peut s'ouvrir qu'après un toucher (MDN,
//    Element.requestFullscreen : « transient user activation ») : d'où le bouton. Une fois en plein écran, le paysage est
//    verrouillé là où le navigateur le permet (ScreenOrientation.lock : Chrome Android oui, Safari non).
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  // Mêmes conditions que dans css/site.css : écran tactile, plus large que haut (5/4 : un téléphone carré garde l'ancienne mise en page).
  var paysage = window.matchMedia('(pointer: coarse) and (min-aspect-ratio: 5/4)');
  var tactile = window.matchMedia('(pointer: coarse)');
  var racine = document.documentElement;
  // Tests automatiques seulement (tests/base.js) : les anciens tests des formats en hauteur jouent sans le message « Tourne ton téléphone ».
  if (window.AVENTURA_TESTS_PORTRAIT === true && window.AVENTURA_TESTS_TOURNE !== true) racine.classList.add('portrait-permis');

  // ---------- 2. Menu et plein écran dans le parchemin ----------
  var menu = $('btn-menu'), plein = $('btn-plein-ecran');
  var origines = [];
  function retenir(el) { if (el) origines.push({ el: el, parent: el.parentNode, apres: el.nextSibling }); }
  retenir(plein); retenir(menu);
  var outils = null; // <span class="tour-outils"> créé au premier besoin, au bout de .tour-joueur

  var ecranPlateau = $('ecran-plateau');
  function placer() {
    var ligne = document.querySelector('.tour-joueur');
    if (!ligne || !menu) return;
    // Seulement pendant que le plateau est affiché : ailleurs, le bouton plein écran reste dans son coin, sur toutes les pages.
    if (paysage.matches && ecranPlateau && !ecranPlateau.hidden) {
      if (!outils) { outils = document.createElement('span'); outils.className = 'tour-outils'; }
      if (outils.parentNode !== ligne) ligne.appendChild(outils);
      if (plein && plein.parentNode !== outils) outils.appendChild(plein);
      if (menu.parentNode !== outils) outils.appendChild(menu);
    } else {
      origines.forEach(function (o) {
        if (o.el.parentNode === o.parent) return;
        o.parent.insertBefore(o.el, o.apres && o.apres.parentNode === o.parent ? o.apres : null);
      });
    }
  }
  if (paysage.addEventListener) paysage.addEventListener('change', placer);
  if (ecranPlateau && window.MutationObserver) new MutationObserver(placer).observe(ecranPlateau, { attributes: true, attributeFilter: ['hidden'] });
  placer();

  // ---------- 3. Plein écran ----------
  var demander = racine.requestFullscreen || racine.webkitRequestFullscreen;
  // v11.86 : installée avec le manifeste « fullscreen », l'application est déjà en plein écran : pas de fenêtre « Joue en grand ! ».
  var dejaPlein = !!(window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches);
  var possible = !dejaPlein && !!(demander && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
  function actif() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  // Verrouille l'écran en paysage (Chrome Android) ; ailleurs le navigateur refuse : rien ne change.
  function verrouiller() {
    try {
      var so = window.screen && window.screen.orientation;
      if (so && so.lock) { var p = so.lock('landscape'); if (p && p.catch) p.catch(function () {}); }
    } catch (e) { /* refusé */ }
  }
  // Plein écran gardé d'une page à l'autre (demande du 14/12/2026). « Retour à l'accueil » recharge la page, et un rechargement
  // fait toujours quitter le plein écran : sans mémoire, la fenêtre « Joue en grand ! » revenait à chaque fin de partie.
  // On note donc dans l'onglet (sessionStorage) que le joueur est en plein écran ; il n'en sort QUE par le bouton rond
  // (ou le geste du système) : une sortie qui n'est pas due au déchargement de la page efface la note.
  var CLE_PLEIN = 'ludoaventura-plein';
  var dechargement = false; // vrai dès que la page se ferme ou se recharge : la sortie du plein écran n'est alors pas un choix du joueur
  function noter(oui) { try { if (oui) sessionStorage.setItem(CLE_PLEIN, '1'); else sessionStorage.removeItem(CLE_PLEIN); } catch (e) { /* stockage refusé */ } }
  function note() { try { return sessionStorage.getItem(CLE_PLEIN) === '1'; } catch (e) { return false; } }
  window.addEventListener('beforeunload', function () { dechargement = true; });
  window.addEventListener('pagehide', function () { dechargement = true; });

  // Toute entrée en plein écran sur un écran tactile (fenêtre d'ouverture ou bouton ⛶) verrouille le paysage.
  function surChangement() {
    if (actif()) { noter(true); if (tactile.matches) verrouiller(); }
    else if (!dechargement) noter(false);
  }
  document.addEventListener('fullscreenchange', surChangement);
  document.addEventListener('webkitfullscreenchange', surChangement);

  var dlg = $('dlg-plein');
  function fermer() { if (dlg && dlg.open) dlg.close(); }
  function passerEnPlein() {
    fermer();
    try {
      var p = demander.call(racine, { navigationUI: 'hide' });
      if (p && p.then) p.then(verrouiller, function () {});
    } catch (e) { /* refusé par le navigateur */ }
  }
  if (dlg) {
    $('btn-plein-oui').addEventListener('click', passerEnPlein);
    $('btn-plein-non').addEventListener('click', fermer);
  }

  // La fenêtre s'ouvre à chaque ouverture du jeu (hypothèse à valider), seulement sur écran tactile, si le plein écran existe.
  // Les tests automatiques l'écartent (drapeau AVENTURA_TESTS_SANS_PLEIN, tests/base.js) sauf s'ils posent AVENTURA_PLEIN_ECRAN.
  function inviter() {
    if (!dlg || !possible || actif() || !tactile.matches) return;
    if (window.AVENTURA_TESTS_SANS_PLEIN === true && window.AVENTURA_PLEIN_ECRAN !== true) return;
    // Le joueur était déjà en plein écran avant le rechargement : pas de fenêtre, on le remet en plein écran au premier toucher.
    if (note()) { rearmer(); return; }
    if (!dlg.open && dlg.showModal) dlg.showModal();
  }
  // Le navigateur n'accepte le plein écran qu'après un geste du joueur : on attend donc le premier toucher ou la première touche
  // (le bouton ⛶ lui-même est laissé tranquille : il gère son propre clic, sinon il ressortirait aussitôt du plein écran).
  var arme = false;
  function rearmer() {
    if (arme) return;
    arme = true;
    var evts = ['pointerup', 'touchend', 'click', 'keydown'];
    var declencher = function (e) {
      if (e && e.target && e.target.closest && e.target.closest('#btn-plein-ecran')) return;
      evts.forEach(function (n) { window.removeEventListener(n, declencher, true); });
      arme = false;
      if (!actif() && note()) passerEnPlein();
    };
    evts.forEach(function (n) { window.addEventListener(n, declencher, true); });
  }
  if (document.readyState === 'complete') setTimeout(inviter, 300);
  else window.addEventListener('load', function () { setTimeout(inviter, 300); });

  window.Paysage = { placer: placer, inviter: inviter, verrouiller: verrouiller, note: note };
})();
