// Parchemin vertical ou horizontal selon la forme de chaque grande surface (v10.99, demande du 02/12/2026).
// Une surface plus haute que large reçoit le parchemin vertical, sinon l'horizontal : l'image n'est jamais étirée d'un format à l'autre.
// Le choix passe par l'attribut data-parchemin="v" | "h" (voir css/site.css). Sans JavaScript, le parchemin horizontal sert partout.
(function () {
  'use strict';

  var SELECTEUR = '.fin, .version-dialog, .carte-page, .bloc';
  var observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(function (entrees) {
    entrees.forEach(function (e) { marquer(e.target); });
  }) : null;

  // Pose le format de l'élément selon sa taille actuelle (rien si l'élément est caché : taille nulle).
  function marquer(el) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var format = r.width < r.height * 1.02 ? 'v' : 'h';
    if (el.getAttribute('data-parchemin') !== format) el.setAttribute('data-parchemin', format);
  }

  function suivre(el) {
    if (el.__parchemin) return;
    el.__parchemin = true;
    marquer(el);
    if (observateur) observateur.observe(el);
  }

  function balayer(racine) {
    if (racine.matches && racine.matches(SELECTEUR)) suivre(racine);
    if (racine.querySelectorAll) Array.prototype.forEach.call(racine.querySelectorAll(SELECTEUR), suivre);
  }

  function demarrer() {
    balayer(document);
    // Surfaces ajoutées plus tard par d'autres scripts.
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function (lots) {
        lots.forEach(function (l) { Array.prototype.forEach.call(l.addedNodes, function (n) { if (n.nodeType === 1) balayer(n); }); });
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener('resize', function () { document.querySelectorAll('[data-parchemin]').forEach(marquer); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
