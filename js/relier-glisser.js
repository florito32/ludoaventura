// « Relier » en glissant le doigt (v11.67, demande du 14/12/2026, backlog 790) : dans TOUS les exercices « Relier » du jeu (Histoire, Géographie,
// Anglais, Grammaire, Phonèmes, Baby jeux, mini-jeux), on pose le doigt (ou la souris) sur un point d'une colonne, on glisse jusqu'à un
// point de l'autre colonne et on lève : les deux sont reliés par un trait. Toucher l'un puis l'autre marche toujours, au toucher comme au clavier.
// Principe : ce module ne change aucune règle des exercices. Un glissé-déposé est traduit en « touchers » (clics) dans le bon ordre,
// ce qui passe par le même code que d'habitude (liens, correction, sauvegarde). Deux familles de colonnes :
//   - grammaire : .gram-relier / .gram-mot-relier[data-cote][data-i] (js/grammaire-carte.js, aussi Phonèmes, Baby jeux, Anglais R) ;
//   - savoirs   : .relier / .relier-g[data-g], .relier-d[data-d] (js/savoirs-carte.js : Histoire, Géographie, Anglais).
// Il dessine aussi le fil qui suit le doigt, et les traits des paires reliées de la famille « savoirs » (la grammaire a déjà les siens).
(function () {
  'use strict';

  var SEUIL = 8;                      // pixels à parcourir avant que ce soit un glissé (sinon c'est un simple toucher)
  var NS = 'http://www.w3.org/2000/svg';
  var COULEURS_SAVOIRS = ['#c0392b', '#1c3473', '#1f6f3a', '#8e44ad', '#b35400', '#006d77']; // comme .lien-1 à .lien-6 (css/site.css)

  var FAMILLES = {
    gram: {
      zone: '.gram-relier', item: '.gram-mot-relier',
      cote: function (e) { return e.dataset.cote; },
      id: function (e) { return e.dataset.i; },
      trouver: function (z, c, id) { return z.querySelector('.gram-mot-relier[data-cote="' + c + '"][data-i="' + id + '"]'); },
      lie: function (e) { return e.classList.contains('lie'); },
      choisi: function (e) { return e.classList.contains('choisi'); },
      lier: lierGram
    },
    sav: {
      zone: '.relier', item: '.relier-g, .relier-d',
      cote: function (e) { return e.classList.contains('relier-g') ? 'g' : 'd'; },
      id: function (e) { return e.classList.contains('relier-g') ? e.dataset.g : e.dataset.d; },
      trouver: function (z, c, id) {
        if (c === 'g') return z.querySelector('.relier-g[data-g="' + id + '"]');
        var l = z.querySelectorAll('.relier-d'); for (var i = 0; i < l.length; i++) if (l[i].dataset.d === id) return l[i];
        return null;
      },
      lie: function (e) { return e.classList.contains('relie'); },
      choisi: function (e) { return e.classList.contains('choisi'); },
      lier: lierSav
    }
  };

  function famille(el) {
    if (!el || !el.closest) return null;
    var e = el.closest('.gram-mot-relier');
    if (e && e.closest('.gram-relier:not(.corrige)')) return { f: FAMILLES.gram, el: e, zone: e.closest('.gram-relier') };
    e = el.closest('.relier-g, .relier-d');
    if (e && e.closest('.relier')) return { f: FAMILLES.sav, el: e, zone: e.closest('.relier') };
    return null;
  }

  // ---------- Traduction du glissé en touchers ----------
  // Grammaire : toucher un mot relié le détache et le choisit ; toucher ensuite un mot de l'autre colonne les relie.
  function lierGram(f, get, A, B) {
    var a = get(A), b = get(B), zone = a && a.closest('.gram-relier');
    if (!a || !b || !zone) return;
    var choisi = zone.querySelector('.gram-mot-relier.choisi');
    if (choisi && choisi !== a && choisi !== b) choisi.click();        // une autre sélection en cours : on l'annule d'abord
    a = get(A); if (a && f.lie(a)) a.click();                           // détache le départ (il devient le mot choisi)
    b = get(B); if (b && f.lie(b)) b.click();                           // détache l'arrivée (elle devient le mot choisi)
    a = get(A); b = get(B);
    if (!a || !b) return;
    if (f.choisi(b)) a.click();                                         // l'arrivée est choisie : toucher le départ les relie
    else { if (!f.choisi(a)) a.click(); b = get(B); if (b) b.click(); }
  }
  // Savoirs : toucher un élément de gauche le choisit (et le détache s'il était relié), toucher une réponse le relie à l'élément choisi.
  function lierSav(f, get, A, B) {
    var g = A.cote === 'g' ? A : B, d = A.cote === 'g' ? B : A, e = get(g);
    if (e) e.click();
    e = get(d); if (e) e.click();
  }

  // ---------- Geste ----------
  var geste = null, supprimerClic = false;

  function mesure(zone) { var r = zone.getBoundingClientRect(), k = zone.offsetWidth ? r.width / zone.offsetWidth : 1; return { r: r, k: k || 1 }; }
  function couche(zone) {
    var s = zone.querySelector(':scope > .relier-fil');
    if (!s) {
      s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', 'relier-fil'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
      zone.appendChild(s);
    }
    var m = mesure(zone);
    s.setAttribute('width', zone.offsetWidth); s.setAttribute('height', zone.offsetHeight);
    s.setAttribute('viewBox', '0 0 ' + zone.offsetWidth + ' ' + zone.offsetHeight);
    return s;
  }
  // Point d'accroche d'un élément : bord intérieur de la colonne (droite pour la gauche, gauche pour la droite), au milieu de la hauteur.
  function point(el, zone, cote) {
    var m = mesure(zone), r = el.getBoundingClientRect();
    return { x: ((cote === 'g' ? r.right : r.left) - m.r.left) / m.k, y: (r.top + r.height / 2 - m.r.top) / m.k };
  }
  function filTemporaire() {
    var s = couche(geste.zone), l = s.querySelector('.fil-temp'), m = mesure(geste.zone);
    if (!l) { l = document.createElementNS(NS, 'line'); l.setAttribute('class', 'fil-temp'); s.appendChild(l); }
    var p = point(geste.el, geste.zone, geste.cote);
    l.setAttribute('x1', p.x); l.setAttribute('y1', p.y);
    l.setAttribute('x2', (geste.x - m.r.left) / m.k); l.setAttribute('y2', (geste.y - m.r.top) / m.k);
  }
  function viser(x, y) {
    var cible = document.elementFromPoint(x, y), t = cible && famille(cible);
    if (!t || t.zone !== geste.zone || t.f.cote(t.el) === geste.cote || t.el.disabled) t = null;
    if (geste.vise && (!t || t.el !== geste.vise)) { geste.vise.classList.remove('vise'); geste.vise = null; }
    if (t && t.el !== geste.vise) { geste.vise = t.el; t.el.classList.add('vise'); }
  }
  function finir() {
    if (!geste) return;
    if (geste.vise) geste.vise.classList.remove('vise');
    geste.el.classList.remove('saisi');
    var l = geste.zone.querySelector('.fil-temp'); if (l) l.remove();
    if (geste.capture && geste.zone.releasePointerCapture) { try { geste.zone.releasePointerCapture(geste.id); } catch (e) { /* déjà relâché */ } }
    geste = null;
  }

  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || !e.isPrimary) return;
    var t = famille(e.target);
    if (!t || t.el.disabled) return;
    geste = { f: t.f, el: t.el, zone: t.zone, cote: t.f.cote(t.el), idItem: t.f.id(t.el), id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, glisse: false, vise: null, capture: false, racine: t.zone.parentElement };
  });
  document.addEventListener('pointermove', function (e) {
    if (!geste || e.pointerId !== geste.id) return;
    geste.x = e.clientX; geste.y = e.clientY;
    if (!geste.glisse) {
      if (Math.hypot(e.clientX - geste.x0, e.clientY - geste.y0) < SEUIL) return;
      geste.glisse = true; geste.el.classList.add('saisi');
      if (geste.zone.setPointerCapture) { try { geste.zone.setPointerCapture(e.pointerId); geste.capture = true; } catch (err) { /* sans capture, ça marche aussi */ } }
    }
    e.preventDefault();
    filTemporaire(); viser(e.clientX, e.clientY);
  });
  function lever(e) {
    if (!geste || e.pointerId !== geste.id) return;
    var g = geste, valide = e.type === 'pointerup' && g.glisse, cible = valide ? g.vise : null;
    var arrivee = cible ? { cote: g.f.cote(cible), id: g.f.id(cible) } : null;
    finir();
    if (g.glisse) { supprimerClic = true; setTimeout(function () { supprimerClic = false; }, 0); } // le clic du navigateur qui suit un glissé ne compte pas
    if (!arrivee) return;
    var racine = g.racine && g.racine.isConnected ? g.racine : document;
    function get(x) { var z = racine.querySelector(g.f.zone) || document.querySelector(g.f.zone); return z ? g.f.trouver(z, x.cote, x.id) : null; }
    supprimerClic = false; // nos propres touchers (ci-dessous) doivent passer
    g.f.lier(g.f, get, { cote: g.cote, id: g.idItem }, arrivee);
    supprimerClic = true; setTimeout(function () { supprimerClic = false; }, 0);
  }
  document.addEventListener('pointerup', lever);
  document.addEventListener('pointercancel', lever);
  document.addEventListener('click', function (e) {
    if (supprimerClic) { e.stopPropagation(); e.preventDefault(); supprimerClic = false; }
  }, true);

  // ---------- Traits des paires reliées (famille « savoirs » ; la grammaire dessine les siens) ----------
  function tracerSavoirs(zone) {
    var s = couche(zone), pose = Array.prototype.slice.call(s.querySelectorAll('.paire')); pose.forEach(function (n) { n.remove(); });
    var gauches = zone.querySelectorAll('.relier-g.relie'), droites = zone.querySelectorAll('.relier-d.relie'), fait = !!zone.querySelector('.relier-g.bonne, .relier-g.fausse');
    Array.prototype.forEach.call(gauches, function (g) {
      var puce = g.querySelector('.puce-lien'), num = puce && puce.textContent, d = null, i;
      for (i = 0; i < droites.length; i++) { var p = droites[i].querySelector('.puce-lien'); if (p && p.textContent === num) d = droites[i]; }
      if (!d) return;
      var a = point(g, zone, 'g'), b = point(d, zone, 'd'), l = document.createElementNS(NS, 'line');
      var k = (Number(g.dataset.g) % COULEURS_SAVOIRS.length), juste = g.classList.contains('bonne');
      l.setAttribute('class', 'paire' + (fait && !juste ? ' fausse' : ''));
      l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
      l.setAttribute('stroke', fait ? (juste ? '#1e7b45' : '#b03a2e') : COULEURS_SAVOIRS[k]);
      s.insertBefore(l, s.firstChild);
    });
  }
  function toutTracer() { Array.prototype.forEach.call(document.querySelectorAll('.relier'), function (z) { if (z.offsetWidth) tracerSavoirs(z); }); }
  var attente = 0;
  function plusTard() { if (attente) return; attente = requestAnimationFrame(function () { attente = 0; toutTracer(); }); }
  new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) { if (m[i].target.closest && m[i].target.closest('.relier-fil')) continue; plusTard(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  window.addEventListener('resize', plusTard);
  window.RelierGlisser = { tracer: toutTracer };
})();
