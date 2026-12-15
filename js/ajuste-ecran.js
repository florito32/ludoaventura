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
  // v10.85 : la liste des mini-jeux aussi (19 tuiles : sur petit écran, les dernières rangées étaient coupées sous le cadre).
  // v10.91 : la liste des mini-jeux (12 lignes) n'est plus rétrécie : elle défile dans son cadre (#minijeux-corps).
  // 13/12/2026 (paysage imposé) : les réglages des matières (Mathématiques niveau Expert, thèmes d'orthographe…) ne tiennent pas
  // dans un téléphone en paysage de 360 px de haut : ils rétrécissent aussi.
  var SELECTEURS = ['#reglages-baby', '.avec-rail .packs', '#sons-phon', '#minijeu-corps'];
  var SELECTEURS_PAYSAGE = ['#reglages-maths', '#ortho-packs', '#reglages-ortho', '#savoir-jeux', '#reglages-gram', '#reglages-phon'];
  var paysageTactile = window.matchMedia('(pointer: coarse) and (min-aspect-ratio: 5/4)');
  var ZOOM_MIN = 0.4; // en dessous, le texte serait illisible : le cadre reste coupé plutôt que plus petit
  // Ligne 592 (30/11/2026) : en paysage (844×390, 667×375) et en carré (480×480), un relevé de ~2 000 cartes a trouvé des questions
  // qui dépassaient de l'encadré du tour (Relier les paires, Classer, Remettre dans l'ordre, Relier les drapeaux, bulles…) : il fallait
  // le faire défiler et le bouton OK cachait des réponses. L'encadré qui montre une carte rétrécit donc lui aussi, sauf si la carte
  // contient une carte géographique (sa hauteur suit sa largeur : le zoom ne la réduirait pas ; elle a ses propres hauteurs en vh).
  // Plancher plus haut (0,6) : en dessous, on garde le défilement de l'encadré plutôt qu'une carte coupée ou illisible.
  var TOUR = '#tour:has(#carte-piochee:not([hidden])):not(:has(.carte-geo))';
  var TOUR_MIN = 0.6;
  var plan = 0;

  function zoomer(cadre, z) {
    for (var i = 0; i < cadre.children.length; i++) cadre.children[i].style.zoom = z >= 1 ? '' : String(z);
  }
  function tient(cadre) { return cadre.scrollHeight <= cadre.clientHeight + 1; }

  // Met le contenu du cadre à la plus grande taille qui tient dans sa hauteur ; renvoie le zoom retenu.
  // min : zoom le plus petit permis ; garder : si même au plus petit le contenu ne tient pas, on remet la taille normale et le défilement.
  function ajuster(cadre, min, garder) {
    min = min || ZOOM_MIN;
    if (!cadre.classList.contains('sans-defilement')) cadre.classList.add('sans-defilement');
    zoomer(cadre, 1);
    if (tient(cadre) || !cadre.clientHeight) return 1;
    if (garder) {
      zoomer(cadre, min);
      if (!tient(cadre)) { zoomer(cadre, 1); cadre.classList.remove('sans-defilement'); return 1; }
    }
    var bas = min, haut = 1;
    for (var k = 0; k < 7; k++) {
      var milieu = (bas + haut) / 2;
      zoomer(cadre, milieu);
      if (tient(cadre)) bas = milieu; else haut = milieu;
    }
    zoomer(cadre, bas);
    return bas;
  }

  var tourRegle = null; // encadré du tour rétréci : il reprend sa taille quand il ne montre plus de carte (ou une carte géographique)
  function tout() {
    plan = 0;
    var vus = document.querySelectorAll(SELECTEURS.concat(paysageTactile.matches ? SELECTEURS_PAYSAGE : []).join(','));
    for (var i = 0; i < vus.length; i++) {
      var c = vus[i];
      if (c.closest('[hidden]') || !c.getClientRects().length) continue;
      ajuster(c);
    }
    var t = null;
    try { t = document.querySelector(TOUR); } catch (e) { t = null; } // :has() inconnu des vieux navigateurs : le tour défile comme avant
    if (tourRegle && tourRegle !== t) { zoomer(tourRegle, 1); tourRegle.classList.remove('sans-defilement'); }
    tourRegle = t;
    if (t && !t.closest('[hidden]') && t.getClientRects().length) ajuster(t, TOUR_MIN, true);
    ajusterCarteGeo();
  }

  // v11.78 (demande du 15/12/2026) : carte de question avec une carte géographique (France, Europe, Monde, quiz ou à toucher).
  // Le zoom ci-dessus ne la réduit pas (sa hauteur suit sa largeur) : quand la correction apparaît, l'encadré du tour débordait
  // et défilait jusqu'en bas, ce qui coupait le titre et le haut de la carte. Ici, tout doit tenir sans défiler :
  //  1. la carte géographique rétrécit (hauteur maximale en px ; le dessin reste centré dans son cadre bleu) ;
  //  2. si elle atteint sa hauteur minimale, les réponses passent sur 2 colonnes, en boutons plus bas (.serre) ;
  //  3. une fois la réponse donnée (la carte ne se touche plus), si cela ne suffit pas, tout l'encadré rétrécit un peu
  //     (zoom CSS, plancher 0,6 comme les autres cartes : la carte géographique a maintenant une hauteur fixe en px, le zoom la réduit) ;
  //  4. si rien ne suffit (encadré trop bas, ex. écran carré où le plateau revient après la réponse),
  //     on remet la taille normale et l'encadré défile comme avant (une carte minuscule ET coupée serait pire).
  // Boutons de zoom : sur une carte basse, ils passent en ligne (.basse) pour ne pas déborder sur les réponses.
  var CARTE_GEO_MIN = 110; // en dessous, les pays ne se distinguent plus
  var svgRegle = null;
  function deborde(tour) { return tour.scrollHeight - tour.clientHeight; }
  function remettreGeo(svg) {
    if (!svg) return;
    var tour = document.getElementById('tour');
    if (tour && tour.classList.contains('geo-zoome')) { zoomer(tour, 1); tour.classList.remove('geo-zoome', 'sans-defilement'); }
    svg.style.maxHeight = '';
    var geo = svg.closest('.carte-geo'), savoir = svg.closest('.carte-savoir');
    if (geo) geo.classList.remove('basse');
    if (savoir) savoir.classList.remove('serre');
  }
  function retrecirSvg(tour, svg) {
    for (var k = 0; k < 4; k++) {
      var trop = deborde(tour);
      if (trop <= 1) return true;
      var h = svg.getBoundingClientRect().height, cible = Math.floor(h - trop - 2);
      if (cible < CARTE_GEO_MIN) { if (h > CARTE_GEO_MIN) svg.style.maxHeight = CARTE_GEO_MIN + 'px'; return deborde(tour) <= 1; }
      svg.style.maxHeight = cible + 'px';
    }
    return deborde(tour) <= 1;
  }
  function ajusterCarteGeo() {
    var tour = document.getElementById('tour');
    var svg = tour && tour.querySelector('#carte-piochee:not([hidden]) .carte-geo svg');
    if (svgRegle && svgRegle !== svg) remettreGeo(svgRegle);
    svgRegle = svg;
    if (!svg || tour.closest('[hidden]') || !tour.clientHeight) return;
    remettreGeo(svg);
    if (deborde(tour) <= 1) return;
    var savoir = svg.closest('.carte-savoir');
    var tient = retrecirSvg(tour, svg);
    if (!tient && savoir) { svg.style.maxHeight = ''; savoir.classList.add('serre'); tient = retrecirSvg(tour, svg); }
    var rep = document.getElementById('carte-reponse');
    if (!tient && rep && !rep.hidden) {
      tour.classList.add('geo-zoome');
      ajuster(tour, TOUR_MIN, true);
      tient = deborde(tour) <= 1;
    }
    if (!tient) { remettreGeo(svg); return; }
    // Boutons de zoom en ligne si la colonne (+, −, ↔) est plus haute que la carte.
    var geo = svg.closest('.carte-geo'), zoom = geo && geo.querySelector('.carte-zoom');
    if (zoom && zoom.getBoundingClientRect().height + 12 > svg.getBoundingClientRect().height) geo.classList.add('basse');
    tour.scrollTop = 0;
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
