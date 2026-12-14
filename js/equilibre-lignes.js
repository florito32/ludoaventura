// Lettres équilibrées (v11.65, demande du 14/12/2026, backlog 791) : quand les lettres proposées ne tiennent pas sur une ligne,
// elles se répartissent en lignes de même longueur (à une lettre près, la dernière ligne étant la plus courte) ; jamais
// « toutes les lettres sauf une, puis une lettre seule ». Si tout tient, elles restent sur une seule ligne.
// Principe : on mesure les lignes que le navigateur a faites (rangées flex avec retour à la ligne), puis on réduit la largeur
// maximale de la rangée à celle de ceux qui doivent tenir sur une ligne (nombre de lettres ÷ nombre de lignes, arrondi au-dessus).
// Rangées concernées : lettres mélangées et cases du mot, lettres du jeu « Fabrique de mots », mot du pendu.
(function () {
  'use strict';

  var SELECTEUR = '.lettres-rangee, .lettres-melangees, .baby-touches, .mjp-mot';

  // Lignes occupées par les enfants visibles de la rangée (position verticale distincte).
  function lignes(enfants) {
    var tops = [];
    enfants.forEach(function (e) { var t = Math.round(e.getBoundingClientRect().top); if (tops.indexOf(t) < 0) tops.push(t); });
    return tops.length;
  }

  function equilibrer(rangee) {
    rangee.style.maxWidth = '';
    rangee.style.marginInline = '';
    if (!rangee.offsetParent && getComputedStyle(rangee).position !== 'fixed') return; // caché : rien à mesurer
    var enfants = Array.prototype.filter.call(rangee.children, function (e) { return e.getClientRects().length; });
    var n = enfants.length;
    if (n < 3) return;
    var k = lignes(enfants);
    if (k < 2) return; // tout tient sur une ligne : parfait
    var total = rangee.getBoundingClientRect().width;
    var ecart = parseFloat(getComputedStyle(rangee).columnGap) || 0;
    // Largeur de la plus large des lignes de « par » lettres.
    function largeurPour(par) {
      var voulue = 0;
      for (var i = 0; i < n; i += par) {
        var morceau = enfants.slice(i, i + par), w = 0;
        morceau.forEach(function (e) { w += e.getBoundingClientRect().width; });
        voulue = Math.max(voulue, w + (morceau.length - 1) * ecart);
      }
      return voulue;
    }
    // Nombre de lettres par ligne : on part de n ÷ k (arrondi au-dessus), puis on essaie plus large tant que cela tient dans
    // la carte et améliore l'équilibre (écart entre la première ligne et la dernière) ; la dernière ligne a toujours 2 lettres ou plus.
    var par = Math.ceil(n / k), meilleur = par, ecartMin = Infinity;
    for (var p = par; p < n && largeurPour(p) <= total; p++) {
      var derniere = n % p || p, e = p - derniere;
      if (derniere >= 2 && e < ecartMin) { ecartMin = e; meilleur = p; }
    }
    par = meilleur;
    var voulue = largeurPour(par);
    rangee.style.marginInline = 'auto';
    // On part un peu au-dessus de la largeur voulue, puis on élargit tant que cela fait plus de lignes qu'avant.
    for (var w2 = Math.ceil(voulue) + 1; w2 < total; w2 += 2) {
      rangee.style.maxWidth = w2 + 'px';
      if (lignes(enfants) <= k) return;
    }
    rangee.style.maxWidth = ''; // aucune largeur ne convient mieux : on laisse le navigateur
  }

  function tout(racine) {
    Array.prototype.forEach.call((racine || document).querySelectorAll(SELECTEUR), equilibrer);
  }

  var attente = 0;
  function plusTard() {
    if (attente) return;
    attente = requestAnimationFrame(function () { attente = 0; tout(); });
  }

  window.EquilibreLignes = { tout: tout, un: equilibrer };
  // Nouvelles lettres, écran montré ou caché, fenêtre redimensionnée ou pivotée.
  new MutationObserver(plusTard).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  window.addEventListener('resize', plusTard);
  window.addEventListener('orientationchange', plusTard);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plusTard);
  plusTard();
})();
