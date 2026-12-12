// Mise à jour automatique, sans bouton (v11.23, demande du 10/12/2026).
// Problème corrigé : le navigateur gardait parfois l'ancien index.html avec le nouveau style, d'où une page « cassée » après une mise en ligne.
// Au lancement, on lit js/version.js directement sur le serveur (cache:'no-store') et on le compare à la version chargée.
// Si elles diffèrent, la page se recharge une seule fois. Si la vérification est impossible (réseau coupé), on réessaie
// à la première interaction (toucher, clic, touche ou défilement). Pas de service worker : le jeu reste un site normal.
(function () {
  'use strict';
  var CLE = 'maj-auto-version';   // version déjà tentée dans cet onglet : évite toute boucle de rechargement
  var fait = false;

  function versionEnLigne() {
    return fetch('js/version.js?verif=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
      .then(function (t) { var m = /VERSION\s*=\s*'([^']+)'/.exec(t); if (!m) throw new Error('format'); return m[1]; });
  }

  // Tests Playwright (backlog 768, 12/12/2026) : le cache de GitHub Pages sert parfois, pendant quelques minutes, deux copies
  // différentes de js/version.js ; la page se rechargeait alors sous les pieds des tests en ligne (« Recompenses » introuvable,
  // 201 à 271 échecs en v11.46 et v11.47). Les tests posent AVENTURA_TESTS_SANS_MAJ (tests/base.js) ; le test de cette
  // mise à jour (tests/maj-auto.spec.js) pose en plus AVENTURA_MAJ_AUTO = true, prioritaire.
  function horsTests() { return window.AVENTURA_TESTS_SANS_MAJ !== true || window.AVENTURA_MAJ_AUTO === true; }

  function verifier() {
    if (fait || !window.fetch || !horsTests()) return;
    fait = true;
    versionEnLigne().then(function (enLigne) {
      if (enLigne === window.SITE_VERSION) return;
      try { if (sessionStorage.getItem(CLE) === enLigne) return; sessionStorage.setItem(CLE, enLigne); } catch (e) { /* stockage refusé : on recharge quand même, une fois */ }
      location.reload();
    }).catch(function () {
      fait = false;                 // impossible maintenant : la première interaction relancera la vérification
      armerInteraction();
    });
  }

  var arme = false;
  function armerInteraction() {
    if (arme) return;
    arme = true;
    var evts = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    var declencher = function () {
      evts.forEach(function (e) { window.removeEventListener(e, declencher, true); });
      arme = false;
      verifier();
    };
    evts.forEach(function (e) { window.addEventListener(e, declencher, { capture: true, passive: true, once: false }); });
  }

  verifier();
})();
