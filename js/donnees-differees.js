// Données lourdes chargées après l'accueil (demande du 11/12/2026, validée le 12/12/2026, backlog ligne 752).
// Avant, ces fichiers (≈ 1,4 Mo) passaient avec les autres scripts « defer » : l'accueil attendait qu'ils soient
// téléchargés ET exécutés. Ils ne servent qu'en partie : questions des 7 périodes d'Histoire, vocabulaire anglais,
// cartes de géographie. Maintenant ils partent dès que l'accueil est prêt (DOMContentLoaded), en arrière-plan.
// js/histoire.js reste au lancement : il construit la liste des jeux d'Histoire et les tuiles des quiz.
// Toucher un bouton pendant ce chargement : le geste est gardé, un petit message « Chargement des questions… »
// s'affiche, puis le geste est rejoué dès que tout est là (aucune partie ne démarre avec des questions manquantes).
(function (racine) {
  'use strict';
  // Ordre important : les périodes complètent les jeux de js/histoire.js (déjà exécuté, script « defer »).
  var FICHIERS = ['js/histoire-pre.js', 'js/histoire-mag.js', 'js/histoire-ren.js', 'js/histoire-mod.js', 'js/histoire-ant.js',
    'js/histoire-xix.js', 'js/histoire-xx.js', 'js/anglais-vocabulaire.js', 'js/cartes-geo.js'];
  var pret = false, lance = false, attente = [], geste = null, message = null, secours = null;

  function quandPret(f) { if (pret) f(); else attente.push(f); }

  function terminer() {
    if (pret) return;
    pret = true;
    clearTimeout(secours);
    document.documentElement.classList.remove('donnees-en-cours');
    if (message) { message.remove(); message = null; }
    attente.splice(0).forEach(function (f) { try { f(); } catch (e) { setTimeout(function () { throw e; }); } });
    if (geste && geste.isConnected) { var g = geste; geste = null; g.click(); } // le dernier bouton touché, rejoué
    geste = null;
  }

  function charger() {
    if (lance) return;
    lance = true;
    document.documentElement.classList.add('donnees-en-cours');
    var restants = FICHIERS.length;
    function un() { if (--restants === 0) terminer(); }
    FICHIERS.forEach(function (src) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;            // exécutés dans l'ordre de la liste, chacun dès qu'il est arrivé
      s.onload = un;
      s.onerror = un;             // un fichier en échec ne bloque pas le jeu (il manquera seulement ses questions)
      document.body.appendChild(s);
    });
    secours = setTimeout(terminer, 30000); // sécurité : jamais bloqué plus de 30 s
  }

  // Message discret pendant l'attente (annoncé aux lecteurs d'écran).
  function montrerAttente() {
    if (message || pret) return;
    message = document.createElement('p');
    message.className = 'donnees-attente';
    message.setAttribute('role', 'status');
    message.textContent = 'Chargement des questions…';
    document.body.appendChild(message);
  }

  // Gestes pendant le chargement : gardés puis rejoués (phase de capture : avant les écouteurs du jeu).
  document.addEventListener('click', function (e) {
    if (pret || !lance) return;
    var cible = e.target && e.target.closest && e.target.closest('button, a[href], [role="button"], input, label, summary, select');
    if (!cible || cible.closest('#lancement')) return;
    // Saisie (connexion, pseudo…) : on laisse faire, rien n'y dépend des questions.
    if (cible.matches('input[type="text"], input[type="email"], input[type="password"], input:not([type]), select')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    geste = cible;
    montrerAttente();
  }, true);

  // Ce fichier est lui-même « defer » : pendant qu'il s'exécute, readyState vaut déjà « interactive » mais les autres scripts
  // du jeu n'ont pas tous tourné. On attend donc DOMContentLoaded (sauf s'il est déjà passé). Les fichiers ajoutés à ce moment
  // retardent encore l'événement « load » (Playwright l'attend dans page.goto) mais plus l'affichage de l'accueil.
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (document.readyState === 'complete' || (nav && nav.domContentLoadedEventEnd > 0)) charger();
  else document.addEventListener('DOMContentLoaded', charger, { once: true });

  racine.DonneesDifferees = { pret: function () { return pret; }, quandPret: quandPret, FICHIERS: FICHIERS };
})(this);
