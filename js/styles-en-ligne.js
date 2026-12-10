// Styles calculés compatibles avec la Content-Security-Policy (audit de sécurité M3, 10/12/2026).
// La CSP du jeu (balise meta d'index.html) n'autorise que les feuilles de style du site (style-src 'self') : un attribut style="…" écrit
// dans du HTML est refusé par le navigateur. Les écrans qui ont besoin d'une valeur calculée (largeur d'une jauge, couleur d'un lien,
// position d'une bulle…) l'écrivent donc dans data-css="…". Cet outil la recopie propriété par propriété avec élément.style.setProperty(),
// puis retire l'attribut. MDN (« CSP: style-src-attr ») : setAttribute('style') et style.cssText sont bloqués par une CSP stricte, alors
// qu'une propriété posée une à une sur élément.style ne l'est pas. Ne jamais écrire style.cssText dans le jeu : utiliser StylesEnLigne.poser().
// - window.StylesEnLigne(racine) : à appeler juste après un innerHTML quand le code mesure tout de suite la mise en page ;
// - sinon, un MutationObserver applique les styles de tout ce qui est ajouté à la page, avant l'affichage suivant.
// À charger en premier (avant les autres scripts du jeu).
(function () {
  'use strict';
  // « a:1px;--b:2 » → setProperty('a', '1px'), setProperty('--b', '2'). Les valeurs du jeu ne contiennent jamais de « ; ».
  function proprietes(el, css) {
    String(css || '').split(';').forEach(function (d) {
      var i = d.indexOf(':');
      if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim());
    });
    return el;
  }
  function poser(el) {
    var css = el.getAttribute('data-css');
    el.removeAttribute('data-css');
    proprietes(el, css);
  }
  function appliquer(racine) {
    if (!racine || racine.nodeType !== 1) return racine;
    if (racine.hasAttribute('data-css')) poser(racine);
    var l = racine.querySelectorAll('[data-css]');
    for (var i = 0; i < l.length; i++) poser(l[i]);
    return racine;
  }
  window.StylesEnLigne = appliquer;
  appliquer.poser = proprietes; // StylesEnLigne.poser(élément, 'left:10px;top:4px') : remplace style.cssText
  if (typeof MutationObserver === 'function') {
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'attributes') { if (m.target.hasAttribute('data-css')) poser(m.target); continue; }
        for (var k = 0; k < m.addedNodes.length; k++) appliquer(m.addedNodes[k]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-css'] });
  }
})();
