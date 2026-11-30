// Aucun défilement d'écran (v10.63, demande du 30/11/2026).
// Filet de sécurité : certains cadres du jeu (réglages Lettres/Chiffres, choix de la matière, question…) avaient un défilement
// interne quand l'écran est petit. Ici, si le contenu d'un de ces cadres dépasse sa hauteur, on le RÉTRÉCIT (propriété CSS « zoom »
// appliquée à ses enfants, par dichotomie : le plus grand zoom qui tient) au lieu de le laisser défiler. Petit écran = petit jeu.
// Le cadre est ensuite coupé (.sans-defilement : overflow hidden) : même si un écart de 1 px subsiste, rien ne défile.
// Rejoué à chaque changement de l'écran (contenu, classes, hidden), de taille de fenêtre ou d'orientation.
(function () {
  'use strict';

  // Cadres de réglages et de mini-jeux dont le contenu peut dépasser la hauteur (ils défilaient ou étaient coupés avant la v10.63).
  // Pas les cartes de question (#tour) : une carte avec une carte géographique ou une image qui remplit la largeur ne rétrécit pas avec un zoom
  // (sa hauteur suit sa largeur) ; elles se règlent par leur propre CSS (hauteur maximale en dvh).
  var SELECTEURS = ['#reglages-baby', '.avec-rail .packs', '#sons-phon', '#minijeu-corps'];
  var ZOOM_MIN = 0.4; // en dessous, le texte serait illisible : le cadre reste coupé plutôt que plus petit
  var plan = 0;

  function zoomer(cadre, z) {
    for (var i = 0; i < cadre.children.length; i++) cadre.children[i].style.zoom = z >= 1 ? '' : String(z);
  }
  function tient(cadre) { return cadre.scrollHeight <= cadre.clientHeight + 1; }

  // Met le contenu du cadre à la plus grande taille qui tient dans sa hauteur ; renvoie le zoom retenu.
  function ajuster(cadre) {
    if (!cadre.classList.contains('sans-defilement')) cadre.classList.add('sans-defilement');
    zoomer(cadre, 1);
    if (tient(cadre) || !cadre.clientHeight) return 1;
    var bas = ZOOM_MIN, haut = 1;
    for (var k = 0; k < 7; k++) {
      var milieu = (bas + haut) / 2;
      zoomer(cadre, milieu);
      if (tient(cadre)) bas = milieu; else haut = milieu;
    }
    zoomer(cadre, bas);
    return bas;
  }

  function tout() {
    plan = 0;
    var vus = document.querySelectorAll(SELECTEURS.join(','));
    for (var i = 0; i < vus.length; i++) {
      var c = vus[i];
      if (c.closest('[hidden]') || !c.getClientRects().length) continue;
      ajuster(c);
    }
  }
  var retard = 0;
  function planifier() {
    if (!plan) plan = window.requestAnimationFrame(tout);
    // Seconde passe 350 ms plus tard : une police ou une image qui arrive en retard change la hauteur du contenu sans toucher au DOM.
    clearTimeout(retard);
    retard = setTimeout(function () { if (!plan) plan = window.requestAnimationFrame(tout); }, 350);
  }

  function demarrer() {
    new MutationObserver(planifier).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    window.addEventListener('resize', planifier);
    window.addEventListener('orientationchange', function () { setTimeout(planifier, 200); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', planifier);
    window.addEventListener('load', function () { planifier(); setTimeout(planifier, 400); });
    if (document.fonts) { if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', planifier); if (document.fonts.ready) document.fonts.ready.then(planifier); }
    document.addEventListener('click', function () { setTimeout(planifier, 260); }, true); // après les animations d'ouverture (bandeaux…)
    planifier();
  }

  window.AjusteEcran = { ajuster: ajuster, tout: tout, SELECTEURS: SELECTEURS };
  if (document.body) demarrer(); else document.addEventListener('DOMContentLoaded', demarrer);
}());
