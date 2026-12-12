// Écran de lancement (v11.39, demande du 11/12/2026, backlog ligne 751) : l'arche « Aventura » s'éclaire sur le fond vert
// pendant le chargement, avec une vraie barre de progression (scripts du jeu déjà reçus), puis glisse à sa place sur
// l'accueil quand le jeu est prêt (DOMContentLoaded : tous les scripts « defer » ont tourné). Chargé en « async » :
// il démarre dès qu'il arrive, sans attendre les autres scripts. Il n'ajoute aucune attente : l'écran part dès que le jeu
// est prêt (0,4 s de fondu, touchers déjà possibles). Prêt en moins de 0,1 s : l'écran est retiré sans animation.
(function () {
  'use strict';
  // v11.44 (blocage signalé le 12/12/2026 au retour à l'accueil) : au rechargement, ce script (déjà en cache) peut s'exécuter
  // AVANT que le navigateur ait lu l'écran #lancement dans le body. Il ne le trouvait pas, abandonnait, et l'écran vert restait
  // à jamais, jauge vide. Maintenant : si l'écran n'est pas encore là, on attend DOMContentLoaded (il y est forcément).
  if (document.getElementById('lancement')) demarrer(false);
  else document.addEventListener('DOMContentLoaded', function () { demarrer(true); }, { once: true });

  function demarrer(dansDCL) {
  var ecran = document.getElementById('lancement');
  if (!ecran) return;
  if (document.documentElement.classList.contains('sans-lancement')) { ecran.remove(); return; } // retour à l'accueil (v11.44)
  var barre = ecran.querySelector('.lancement-barre i');
  var etape = ecran.querySelector('.lancement-etape');
  var ETAPES = ['Le plateau', 'Les questions', 'Les mini-jeux', 'Ton compte', 'C’est parti !'];
  var fini = false, recus = 0, observateur = null, affiche = 0, minuterie = null;

  // Progression : scripts du jeu (js/…) reçus / scripts « defer » de la page (connus une fois la page lue).
  function total() { return document.querySelectorAll('script[defer]').length || 94; }
  // Barre : 80 % pour les téléchargements, puis elle avance doucement vers 95 % pendant que les scripts s'exécutent.
  function avancer() {
    var cible = 0.8 * Math.min(1, recus / total());
    if (recus >= total()) cible = Math.max(cible, affiche + (0.95 - affiche) * 0.08);
    affiche = Math.max(affiche, cible);
    montrer(affiche);
  }
  function montrer(p) {
    p = Math.max(0, Math.min(1, p));
    if (barre) barre.style.setProperty('width', Math.round(p * 100) + '%');
    if (etape) etape.textContent = ETAPES[Math.min(ETAPES.length - 1, Math.floor(p * ETAPES.length))];
  }
  if (typeof PerformanceObserver === 'function') {
    try {
      observateur = new PerformanceObserver(function (liste) {
        liste.getEntries().forEach(function (e) { if (/\/js\/[^?]+\.js$/.test(e.name)) recus++; });
        if (!fini) avancer();
      });
      observateur.observe({ type: 'resource', buffered: true });
    } catch (e) { observateur = null; }
  }
  minuterie = setInterval(function () { if (!fini) avancer(); }, 120);

  function terminer() {
    if (fini) return;
    fini = true;
    if (observateur) observateur.disconnect();
    clearInterval(minuterie);
    montrer(1);
    if (performance.now() < 100) { ecran.remove(); return; } // choix de l'utilisateur : prêt en moins de 0,1 s → pas d'écran
    var arche = ecran.querySelector('.lancement-arche');
    var cible = document.querySelector('#ecran-accueil:not([hidden]) .calque.arche');
    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (arche && cible && !reduit) {
      var a = arche.getBoundingClientRect(), b = cible.getBoundingClientRect();
      if (a.width > 0 && b.width > 0) {
        var dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
        arche.style.setProperty('transform', 'translate(' + dx + 'px, ' + dy + 'px) scale(' + (b.width / a.width) + ')');
      }
    }
    ecran.classList.add('fin');
    setTimeout(function () { ecran.remove(); }, 450);
  }
  function quandPret() { requestAnimationFrame(function () { requestAnimationFrame(terminer); }); }
  // Attention : « defer » → readyState vaut déjà « interactive » pendant que les scripts du jeu tournent encore. Le jeu n'est prêt
  // qu'à DOMContentLoaded (après le dernier script defer) : on regarde si cet événement est déjà passé.
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var dejaPret = document.readyState === 'complete' || (nav && nav.domContentLoadedEventEnd > 0);
  if (dejaPret || dansDCL) quandPret(); // dansDCL : DOMContentLoaded est justement en train de se produire
  else {
    document.addEventListener('DOMContentLoaded', quandPret, { once: true });
    window.addEventListener('load', quandPret, { once: true }); // filet, si le navigateur ne donne pas le temps de navigation
  }
  setTimeout(terminer, 20000); // sécurité : jamais bloqué plus de 20 s, même si un script échoue
  }
})();
