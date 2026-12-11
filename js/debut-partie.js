// Animation de début de partie (demande du 11/12/2026, réglages choisis sur la page de test « Test animation début de partie »).
// Au clic sur « Lancer la partie », avant que le premier joueur avance :
//   1. l'image de la construction (drakkar, pyramide…) et la pastille de comptage grossissent depuis le parchemin jusqu'à presque tout le plateau ;
//   2. chaque étape de la construction tremble, éclate en éclats, et devient une forme de l'aventure (tronc, pierre, épée…) ;
//   3. l'image revient sur le parchemin, vidée (étapes en filigrane) pendant que les formes sont lancées sur le plateau, par 4, en rebondissant ;
//   4. quand le personnage commence à avancer, les formes disparaissent en fondu.
// Cette animation (≈ 5 s) laisse aussi au jeu le temps de charger les questions.
// Réglages choisis par l'utilisateur : vitesse 0,6 ×, zoom 92 % (ressort, 700 ms, départ 15 %), pause 200 ms, tremblement puis éclat par 4
// (écart 120 ms, 450 ms), formes moyennes, rebonds par 4 (écart 150 ms, 800 ms), retour de l'image 700 ms. Toutes les durées sont divisées par la vitesse.
// Module sans état global : la page (js/plateau.js) l'appelle et reçoit la fin ; il ne touche pas aux règles du jeu.
(function (racine) {
  'use strict';

  var R = { vitesse: 0.6, zoom: 0.92, depart: 0.15, zoomMs: 700, ressort: 'cubic-bezier(.2,1.9,.45,.95)', pause: 200,
    groupe: 4, ecartGroupe: 120, eclatMs: 450, taille: 0.08, lot: 4, ecartLot: 150, volMs: 800, retourMs: 700, fonduMs: 450 };

  var NS = 'http://www.w3.org/2000/svg';
  function aleat(a, b) { return a + Math.random() * (b - a); }
  function tf(x, y, s, r) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + (r || 0) + 'deg) scale(' + s + ')'; }
  function cT(x, y, s) { return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; }
  // Propriétés posées une à une : style.cssText est refusé par la CSP stricte du jeu (audit M3).
  function styler(el, css) { for (var k in css) el.style.setProperty(k, css[k]); }
  function px(v) { return Math.round(v * 100) / 100 + 'px'; }
  function sansId(el) { if (el.removeAttribute) el.removeAttribute('id'); [].forEach.call(el.querySelectorAll('[id]'), function (e) { e.removeAttribute('id'); }); }

  // Lance l'animation. o : plateau (figure), couche (calque d'envol), ecran (section de l'écran plateau), cadre (parchemin),
  // pastille (comptage), construction (dessin), symbole (forme de l'aventure), auFin() (le personnage peut avancer).
  // Renvoie { annuler }.
  function lancer(o) {
    var etat = { actif: true, anims: [], minuteurs: [], els: [] };
    var D = function (ms) { return ms / R.vitesse; };
    function garde() { if (!etat.actif) throw 'annule'; }
    function jouer(el, images, opts) { var a = el.animate(images, opts); etat.anims.push(a); return a.finished.then(garde); }
    function attendre(ms) { return new Promise(function (res) { etat.minuteurs.push(setTimeout(res, D(ms))); }).then(garde); }
    function ajouter(parent, el) { parent.appendChild(el); etat.els.push(el); return el; }
    function nettoyer() {
      etat.minuteurs.forEach(clearTimeout);
      etat.anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* déjà finie */ } });
      etat.els.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
      etat.minuteurs = []; etat.anims = []; etat.els = [];
      o.ecran.classList.remove('intro-actif');
    }

    // ---- Mesures (tout en pixels, dans le repère du calque) ----
    var pl = o.couche.getBoundingClientRect(), W = pl.width, H = pl.height;
    function rel(r) { return { x: r.left - pl.left, y: r.top - pl.top, w: r.width, h: r.height }; }
    var cr = rel(o.cadre.getBoundingClientRect()), pr = rel(o.pastille.getBoundingClientRect());
    var U = { x: Math.min(cr.x, pr.x), y: Math.min(cr.y, pr.y) };
    U.w = Math.max(cr.x + cr.w, pr.x + pr.w) - U.x; U.h = Math.max(cr.y + cr.h, pr.y + pr.h) - U.y;
    var k = Math.min(W * R.zoom / U.w, H * R.zoom / U.h); // grossissement final de la carte (image + pastille)
    var sz = Math.sqrt(W * H) * R.taille, ss = 1 / k, cx0 = U.x + U.w / 2, cy0 = U.y + U.h / 2;
    var tx = (W - U.w * k) / 2, ty = (H - U.h * k) / 2;
    var csC = getComputedStyle(o.construction), csP = getComputedStyle(o.pastille);

    // ---- La carte : copies de l'image et de la pastille, tracées directement à leur taille finale (nettes) ----
    var carte = document.createElement('div');
    carte.className = 'intro-carte'; carte.setAttribute('aria-hidden', 'true');
    ajouter(o.couche, carte);
    styler(carte, { width: px(U.w * k), height: px(U.h * k), transform: cT(U.x, U.y, ss), opacity: '0' });
    var art = o.construction.cloneNode(true); sansId(art); art.removeAttribute('role'); art.removeAttribute('aria-label'); art.classList.remove('recoit', 'complete');
    carte.appendChild(art);
    styler(art, { left: px((cr.x - U.x) * k), top: px((cr.y - U.y) * k), width: px(cr.w * k), height: px(cr.h * k),
      'border-width': px(parseFloat(csC.borderTopWidth) * k), 'border-radius': px(parseFloat(csC.borderTopLeftRadius) * k) });
    var etapes = [].slice.call(art.querySelectorAll('.etape'));
    etapes.forEach(function (g) { g.classList.add('vue'); g.classList.remove('nouvelle'); g.style.setProperty('transform-box', 'fill-box'); g.style.setProperty('transform-origin', 'center'); });
    var pas = o.pastille.cloneNode(true); sansId(pas);
    carte.appendChild(pas);
    var fs = function (sel) { var e = o.pastille.querySelector(sel); return e ? parseFloat(getComputedStyle(e).fontSize) * k : 0; };
    styler(pas, { left: px((pr.x - U.x) * k), top: px((pr.y - U.y) * k), width: px(pr.w * k), height: px(pr.h * k),
      padding: px(parseFloat(csP.paddingTop) * k) + ' ' + px(parseFloat(csP.paddingLeft) * k), gap: px(parseFloat(csP.columnGap) * k || 0),
      'border-width': px(parseFloat(csP.borderTopWidth) * k), 'box-shadow': '0 ' + px(2 * k) + ' 0 rgb(0 0 0 / .25)' });
    var ic = pas.querySelector('.points-icone'), ric = o.pastille.querySelector('.points-icone');
    if (ic && ric) styler(ic, { width: px(ric.getBoundingClientRect().width * k) });
    var pv = pas.querySelector('.points-valeur'), ps = pas.querySelector('.points-sur'), jg = pas.querySelector('.jauge'), rjg = o.pastille.querySelector('.jauge');
    if (pv) styler(pv, { 'font-size': px(fs('.points-valeur')) });
    if (ps) styler(ps, { 'font-size': px(fs('.points-sur')) });
    if (jg && rjg) styler(jg, { height: px(rjg.getBoundingClientRect().height * k) });
    o.ecran.classList.add('intro-actif'); // cache le vrai parchemin et la vraie pastille, et bloque le panneau de jeu

    var N = etapes.length, items = [], parties = [], ctr = [];

    // ---- Cibles des formes lancées : partout sur le plateau, hors de la carte rangée, des cases et du bouton Menu ----
    function cible() {
      var evite = [], marge = sz * 0.8;
      [].forEach.call(o.plateau.querySelectorAll('.case'), function (c) { var r = c.getBoundingClientRect(); evite.push({ x: r.left - pl.left, y: r.top - pl.top }); });
      var menu = o.plateau.querySelector('.plateau-outils'), mr = menu ? rel(menu.getBoundingClientRect()) : null;
      function valide(x, y, liste, min) {
        if (x < marge || x > W - marge || y < marge || y > H - marge) return false;
        if (x > U.x - sz * 0.7 && x < U.x + U.w + sz * 0.7 && y > U.y - sz * 0.7) return false;
        if (mr && x > mr.x - sz && y < mr.y + mr.h + sz) return false;
        var i;
        for (i = 0; i < evite.length; i++) if (Math.hypot(evite[i].x - x, evite[i].y - y) < sz * 0.9) return false;
        for (i = 0; i < liste.length; i++) if (Math.hypot(liste[i].x - x, liste[i].y - y) < min) return false;
        return true;
      }
      var out = [], min = sz * 1.15, essais = 0, x, y;
      while (out.length < N) {
        x = aleat(0, W); y = aleat(0, H);
        if (valide(x, y, out, min)) out.push({ x: x, y: y });
        if (++essais > 600) { min *= 0.85; essais = 0; }
      }
      return out;
    }

    // ---- Éclatement d'une étape ----
    function eclats(c, couleur, delai, d) {
      for (var j = 0; j < 9; j++) (function () {
        var e = document.createElement('i'), t = aleat(4, 9), a = aleat(0, 6.283), dist = aleat(0.35, 0.9) * sz * 1.6;
        e.className = 'intro-eclat';
        ajouter(o.couche, e);
        styler(e, { width: px(t), height: px(t), background: couleur });
        etat.anims.push(e.animate([{ transform: 'translate(' + c.x + 'px,' + c.y + 'px) scale(1)', opacity: 1 },
          { transform: 'translate(' + (c.x + Math.cos(a) * dist) + 'px,' + (c.y + Math.sin(a) * dist) + 'px) rotate(' + aleat(-300, 300) + 'deg) scale(.3)', opacity: 0 }],
          { duration: d * 0.9, delay: delai, fill: 'both', easing: 'cubic-bezier(.1,.8,.3,1)' }));
      })();
    }
    function eclater(i, retard) {
      var g = etapes[i], it = items[i], d = D(R.eclatMs), dl = D(retard), c = ctr[i], rouleau = [0, -8, 8, -8, 8, -6, 6];
      var couleur = (g.querySelector('[fill]:not([fill="none"])') || g).getAttribute('fill') || '#c9a066';
      var images = rouleau.map(function (a, n) { return { transform: 'rotate(' + a + 'deg)', offset: n * 0.1 }; });
      images.push({ transform: 'scale(1.25)', opacity: 1, offset: 0.78 }, { transform: 'scale(0)', opacity: 0, offset: 1 });
      var a1 = g.animate(images, { delay: dl, duration: d * 1.1, fill: 'both', easing: 'linear' });
      parties[i] = a1; etat.anims.push(a1);
      eclats(c, couleur, dl + d * 0.8, d * 0.7);
      function F(s, r, op, off, e) { return { transform: tf(it.x, it.y, s, r), opacity: op, offset: off, easing: e || 'linear' }; }
      var a2 = it.el.animate([F(0, it.r0 - 90, 0, 0), F(1.3, it.r0 + 10, 1, 0.6, 'ease-out'), F(1, it.r0, 1, 1)], { delay: dl + d * 0.8, duration: d * 0.5, fill: 'both', easing: 'ease-out' });
      etat.anims.push(a2);
      return Promise.all([a1.finished, a2.finished]);
    }

    // ---- Lancer d'une forme : arc, puis rebonds ----
    function rebond(it, to) {
      var from = { x: it.x, y: it.y }, dir = to.x >= from.x ? 1 : -1, rFin = it.r1 + dir * 360, mx = (from.x + to.x) / 2;
      var ay = Math.min(from.y, to.y) - H * aleat(0.1, 0.18), lx = to.x - dir * sz * 0.9;
      function rot(o2) { return it.r0 + (rFin - it.r0) * Math.min(1, o2 / 0.6); }
      function F(x, y, off, e) { return { transform: tf(x, y, 1, rot(off)), opacity: 1, offset: off, easing: e || 'linear' }; }
      return [F(from.x, from.y, 0, 'ease-out'), F(mx, ay, 0.3, 'ease-in'), F(lx, to.y, 0.55, 'ease-out'), F(lx + dir * sz * 0.5, to.y - sz * 0.9, 0.7, 'ease-in'),
        F(to.x - dir * sz * 0.2, to.y, 0.83, 'ease-out'), F(to.x, to.y - sz * 0.3, 0.92, 'ease-in'), F(to.x, to.y, 1)];
    }

    // ---- Déroulé ----
    var debut = Promise.resolve();
    var ps = debut.then(function () {
      // 1. L'image grossit depuis le parchemin (ressort).
      var s0 = ss * R.depart, x0 = cx0 - U.w * k * s0 / 2, y0 = cy0 - U.h * k * s0 / 2;
      return jouer(carte, [{ transform: cT(x0, y0, s0), opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: cT(tx, ty, 1), opacity: 1 }],
        { duration: D(R.zoomMs), easing: R.ressort, fill: 'forwards' });
    }).then(function () { return attendre(R.pause); }).then(function () {
      // 2. Chaque étape tremble, éclate et devient une forme (par groupes de R.groupe).
      etapes.forEach(function (g, i) {
        var r = rel(g.getBoundingClientRect()), c = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
        ctr.push(c);
        var el = document.createElementNS(NS, 'svg'), it = { el: el, r0: aleat(-35, 35), r1: aleat(-60, 60), x: c.x - sz / 2, y: c.y - sz / 2 };
        el.setAttribute('class', 'envol-forme'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('viewBox', '0 0 48 48');
        el.innerHTML = '<use href="#' + o.symbole + '"/>';
        ajouter(o.couche, el);
        styler(el, { left: '0', top: '0', width: px(sz), height: px(sz), opacity: '0' });
        items.push(it);
      });
      var envoi = [];
      etapes.forEach(function (g, i) { envoi.push(eclater(i, Math.floor(i / R.groupe) * R.ecartGroupe + (R.groupe > 1 ? (i % R.groupe) * 18 : 0))); });
      return Promise.all(envoi).then(garde);
    }).then(function () {
      // 3. L'image revient sur le parchemin, vidée (étapes en filigrane) ; les formes sont lancées sur le plateau par lots.
      parties.forEach(function (a) { a.cancel(); });
      etapes.forEach(function (g) { etat.anims.push(g.animate([{ opacity: 0, filter: 'grayscale(1)' }, { opacity: 0.14, filter: 'grayscale(1)' }], { duration: D(300), fill: 'forwards' })); });
      var retour = jouer(carte, [{ transform: cT(tx, ty, 1) }, { transform: cT(U.x, U.y, ss) }], { duration: D(R.retourMs), easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
      var cibles = cible(), vols = items.map(function (it, n) {
        var a = it.el.animate(rebond(it, { x: cibles[n].x - sz / 2, y: cibles[n].y - sz / 2 }),
          { duration: D(R.volMs), delay: D(Math.floor(n / R.lot) * R.ecartLot + (n % R.lot) * 35), fill: 'forwards' });
        etat.anims.push(a);
        return a.finished;
      });
      return Promise.all([retour].concat(vols)).then(garde);
    }).then(function () {
      // 4. L'image rangée laisse la place au vrai parchemin ; le personnage avance, les formes disparaissent en fondu.
      o.ecran.classList.remove('intro-actif');
      var f = carte.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }); etat.anims.push(f);
      var fondu = items.map(function (it) { var a = it.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D(R.fonduMs), fill: 'forwards' }); etat.anims.push(a); return a.finished; });
      if (o.auFin) o.auFin();
      return Promise.all(fondu);
    }).then(function () { if (etat.actif) { etat.actif = false; nettoyer(); } }).catch(function (e) {
      if (e !== 'annule' && !(e && e.name === 'AbortError')) { etat.actif = false; nettoyer(); if (o.auFin) o.auFin(); throw e; }
    });
    ps.catch(function () { /* erreur déjà traitée */ });
    return { annuler: function () { etat.actif = false; nettoyer(); } };
  }

  var api = { REGLAGES: R, lancer: lancer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.DebutPartie = api;
})(this);
