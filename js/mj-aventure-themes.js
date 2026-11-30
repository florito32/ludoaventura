// Thèmes de fond de l'« Aventure des multiplications » (demande du 30/11/2026) : dix ambiances (les dix aventures du jeu) × huit teintes.
// Chaque niveau tire un thème et une teinte au hasard : « Chevalier » + « Rose » = un château rose, etc.
// v10.72 (demande du 30/11/2026 : « des graphismes beaucoup plus élaborés ») : ciel en dégradé, soleil qui rayonne, nuages ombrés, oiseaux,
// brume lointaine, collines en dégradé avec lisière éclairée, trois plans qui défilent à des vitesses différentes (parallaxe), et pour chaque
// thème un décor détaillé (ombres, briques, fenêtres éclairées, drapeaux qui flottent, fumée, lucioles…) qui s'anime avec le temps « t ».
// Une teinte = une seule valeur (la couleur dominante, en degrés de teinte) dont tout le reste découle. Tout est dessiné en code (canvas).
// Utilisé par js/mj-aventure.js et par la page de test outils/propositions-aventure-themes.html.
(function (racine) {
  'use strict';

  var ENC = '#3b2a1e'; // encre brune de la charte
  var TEINTES = [
    { id: 'vert', nom: 'Vert', h: 135 }, { id: 'jaune', nom: 'Jaune', h: 46 }, { id: 'bleu', nom: 'Bleu', h: 212 }, { id: 'rose', nom: 'Rose', h: 332 },
    { id: 'orange', nom: 'Orange', h: 24 }, { id: 'violet', nom: 'Violet', h: 272 }, { id: 'turquoise', nom: 'Turquoise', h: 176 }, { id: 'rouge', nom: 'Rouge', h: 356 }
  ];

  function c(h, s, l, a) { h = ((h % 360) + 360) % 360; return a == null ? 'hsl(' + h + ',' + s + '%,' + l + '%)' : 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')'; }
  function alea(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); } // « hasard » fixe : le même décor à chaque image
  function trait(ctx, lw, couleur) { ctx.lineWidth = lw || 1.4; ctx.strokeStyle = couleur || ENC; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function remplir(ctx, fill, lw) { ctx.fillStyle = fill; ctx.fill(); if (lw !== 0) trait(ctx, lw || 1.3); }
  function deg(ctx, x0, y0, x1, y1, a, b) { var g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function teinte(id) { return TEINTES.filter(function (t) { return t.id === id; })[0] || TEINTES[0]; }

  // Palette d'une teinte. « classique » : le sol garde son vert et sa terre d'origine (seul le fond change de couleur).
  function palette(id, classique) {
    var h = teinte(id).h;
    var p = { h: h, ciel1: c(h, 62, 72), ciel2: c(h, 74, 94), brume: c(h, 34, 80), loin: c(h, 32, 46), loinClair: c(h, 34, 58), pres: c(h, 44, 52), presClair: c(h, 50, 66),
      decor: c(h, 28, 40), clair: c(h, 55, 90), pierre: c(h, 42, 80), ombre: c(h, 42, 62), accent: c(h + 175, 66, 52), accentClair: c(h + 175, 70, 68), soleil: '#ffe600' };
    if (classique) { p.herbe = '#2f9e5b'; p.herbeClair = '#5cc27a'; p.terre = '#9b6233'; p.terreFonce = '#6f4322'; p.terreClair = '#b27a45'; }
    else { p.herbe = c(h, 52, 40); p.herbeClair = c(h, 56, 56); p.terre = c(h + 15, 38, 42); p.terreFonce = c(h + 15, 38, 28); p.terreClair = c(h + 15, 38, 54); }
    return p;
  }

  /* ---------- Briques de dessin ---------- */
  // Profil d'une colline : rond (sinus), pointes (montagnes), dunes (deux vagues).
  function profil(t, type) {
    if (type === 'pointes') return (2 / Math.PI) * Math.asin(Math.sin(t));
    if (type === 'dunes') return Math.sin(t) * 0.75 + Math.sin(t * 2.3 + 1) * 0.25;
    return Math.sin(t);
  }
  function crete(col, x, cam, k, G) { return G + 6 - col.haut - col.amp * profil((x + cam * k) / col.per, col.type); }
  // Une colline : remplissage en dégradé, lisière éclairée, contour sur la crête seulement (pas de trait en bas ni sur les côtés).
  function collines(ctx, W, G, couleur, clair, cam, k, col, contour) {
    ctx.beginPath(); ctx.moveTo(0, G);
    var x, y;
    for (x = 0; x <= W; x += 5) { y = crete(col, x, cam, k, G); ctx.lineTo(x, y); }
    ctx.lineTo(W, G); ctx.closePath();
    ctx.fillStyle = deg(ctx, 0, G - col.haut - col.amp, 0, G, clair, couleur); ctx.fill();
    if (!contour) return;
    ctx.beginPath();
    for (x = 0; x <= W; x += 5) { y = crete(col, x, cam, k, G); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgb(255 255 255 / .16)'; ctx.stroke(); trait(ctx, contour); // lisière claire puis contour brun
  }
  // Répète un motif tous les « pas » pixels, en suivant le défilement (parallaxe k) ; i = numéro du motif (pour varier taille et forme).
  // Le motif est posé sur la colline « col » : sa base (3e argument de fn) est le point le plus bas de la crête sous lui, donc rien ne flotte
  // (la colline, dessinée ensuite, cache le bas du motif).
  function repete(W, cam, k, pas, col, G, fn) {
    var dec = cam * k, i0 = Math.floor(dec / pas);
    for (var i = i0 - 1; i * pas - dec < W + pas; i++) {
      var x = i * pas - dec, b = 0;
      for (var d = 0; d <= 110; d += 22) b = Math.max(b, G + 6 - col.haut - col.amp * profil((x + d + dec) / col.per, col.type));
      fn(x, i, b + 2);
    }
  }
  function poly(ctx, pts, fill, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); remplir(ctx, fill, lw);
  }
  function rect(ctx, x, y, w, h, fill, lw) { ctx.beginPath(); ctx.rect(x, y, w, h); remplir(ctx, fill, lw); }
  function cercle(ctx, x, y, r, fill, lw) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); remplir(ctx, fill, lw); }
  function ligne(ctx, x0, y0, x1, y1, lw, couleur) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); trait(ctx, lw, couleur); }
  function fenetre(ctx, x, y, w, h, lumiere) { // fenêtre en arc, éclairée
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
    remplir(ctx, lumiere || '#ffd96b', 1);
  }
  function drapeau(ctx, x, y, w, h, couleur, t, ph) { // drapeau qui flotte
    ligne(ctx, x, y, x, y - h * 2.2, 1.6);
    ctx.beginPath(); ctx.moveTo(x, y - h * 2.2);
    var k;
    for (k = 1; k <= 4; k++) ctx.lineTo(x + w * k / 4, y - h * 2.2 + Math.sin(t * 4 + ph + k) * h * 0.18 + h * 0.15 * k / 4);
    for (k = 4; k >= 0; k--) ctx.lineTo(x + w * k / 4, y - h * 1.2 + Math.sin(t * 4 + ph + k) * h * 0.18);
    ctx.closePath(); remplir(ctx, couleur, 1);
  }
  function fumee(ctx, x, y, t, ph, s) { // volutes de fumée qui montent
    for (var k = 0; k < 4; k++) {
      var u = ((t * 0.35 + k / 4 + ph) % 1), r = (2.5 + u * 6) * s;
      ctx.globalAlpha = (1 - u) * 0.55; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.sin(u * 5 + k) * 5 * s, y - u * 34 * s, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Éléments de décor (chacun : x = bord gauche, b = base, s = échelle, t = temps) ---------- */
  function palmier(ctx, p, x, b, s, t) {
    var L = p.h, sw = Math.sin(t * 1.4 + x * 0.02) * 2 * s;
    ctx.beginPath(); ctx.moveTo(x, b); ctx.quadraticCurveTo(x + 7 * s, b - 22 * s, x + 2 * s + sw, b - 44 * s);
    ctx.lineWidth = 5 * s; ctx.strokeStyle = ENC; ctx.stroke(); ctx.lineWidth = 3 * s; ctx.strokeStyle = c(L + 15, 35, 48); ctx.stroke();
    for (var k = -3; k <= 3; k++) {
      var ex = x + 2 * s + sw + k * 14 * s, ey = b - 40 * s + Math.abs(k) * 7 * s + Math.sin(t * 1.4 + k) * 1.5 * s;
      ctx.beginPath(); ctx.moveTo(x + 2 * s + sw, b - 44 * s); ctx.quadraticCurveTo(x + 2 * s + sw + k * 11 * s, b - 62 * s + Math.abs(k) * 4 * s, ex, ey);
      ctx.lineWidth = 4 * s; ctx.strokeStyle = ENC; ctx.stroke(); ctx.lineWidth = 2.4 * s; ctx.strokeStyle = k % 2 ? p.pres : p.presClair; ctx.stroke();
    }
    cercle(ctx, x + 1 * s + sw, b - 43 * s, 2.4 * s, c(L + 20, 40, 36), 1); cercle(ctx, x + 4 * s + sw, b - 41 * s, 2.2 * s, c(L + 20, 40, 36), 1); // noix de coco
  }
  function pyramide(ctx, p, x, b, s) {
    var w = 130 * s, h = 80 * s, m = x + w / 2, i;
    poly(ctx, [[x, b], [m, b - h], [m + 8 * s, b]], deg(ctx, x, 0, m, 0, p.clair, p.pierre));
    poly(ctx, [[m, b - h], [x + w, b], [m + 8 * s, b]], deg(ctx, m, 0, x + w, 0, p.ombre, c(p.h, 42, 50)));
    for (i = 1; i < 6; i++) ligne(ctx, m - (w / 2) * (1 - i / 6), b - h * i / 6, m + (w / 2) * (1 - i / 6), b - h * i / 6, 0.7, 'rgb(59 42 30 / .35)'); // assises de pierre
    poly(ctx, [[m - 6 * s, b - h + 10 * s], [m, b - h], [m + 6 * s, b - h + 10 * s]], c(48, 90, 70), 0.8); // sommet doré
  }
  function obelisque(ctx, p, x, b, s) {
    poly(ctx, [[x, b], [x + 3 * s, b - 54 * s], [x + 9 * s, b - 54 * s], [x + 12 * s, b]], deg(ctx, x, 0, x + 12 * s, 0, p.clair, p.ombre));
    poly(ctx, [[x + 3 * s, b - 54 * s], [x + 6 * s, b - 64 * s], [x + 9 * s, b - 54 * s]], c(48, 90, 70), 1);
    for (var k = 1; k < 5; k++) ligne(ctx, x + 4 * s, b - k * 10 * s, x + 8 * s, b - k * 10 * s, 0.8, 'rgb(59 42 30 / .5)'); // hiéroglyphes
  }
  function chateau(ctx, p, x, b, s, t, i) {
    var w = 84 * s, h = 40 * s, L = p.h, k;
    rect(ctx, x, b - h, w, h, deg(ctx, x, 0, x + w, 0, c(L, 24, 56), c(L, 28, 36)));
    for (k = 1; k < 4; k++) ligne(ctx, x, b - h + k * h / 4, x + w, b - h + k * h / 4, 0.6, 'rgb(59 42 30 / .3)');
    for (k = 0; k < 6; k++) rect(ctx, x + k * w / 6 + 1, b - h - 7 * s, w / 6 - 4, 7 * s, c(L, 26, 46), 1);
    ctx.beginPath(); ctx.moveTo(x + w / 2 - 9 * s, b); ctx.lineTo(x + w / 2 - 9 * s, b - 14 * s); ctx.arc(x + w / 2, b - 14 * s, 9 * s, Math.PI, 0); ctx.lineTo(x + w / 2 + 9 * s, b); ctx.closePath(); remplir(ctx, c(L, 30, 14), 1.1); // porte
    for (k = -3; k <= 3; k++) ligne(ctx, x + w / 2 + k * 2.4 * s, b - 22 * s, x + w / 2 + k * 2.4 * s, b, 0.5, 'rgb(255 255 255 / .35)'); // herse
    fenetre(ctx, x + 10 * s, b - h + 9 * s, 6 * s, 11 * s); fenetre(ctx, x + w - 16 * s, b - h + 9 * s, 6 * s, 11 * s);
    [x - 11 * s, x + w - 6 * s].forEach(function (tx, j) {
      rect(ctx, tx, b - h - 26 * s, 17 * s, h + 26 * s, deg(ctx, tx, 0, tx + 17 * s, 0, c(L, 24, 58), c(L, 28, 34)));
      fenetre(ctx, tx + 5.5 * s, b - h - 14 * s, 6 * s, 11 * s);
      poly(ctx, [[tx - 4 * s, b - h - 26 * s], [tx + 8.5 * s, b - h - 52 * s], [tx + 21 * s, b - h - 26 * s]], deg(ctx, tx, 0, tx + 21 * s, 0, p.accentClair, p.accent), 1.2);
      drapeau(ctx, tx + 8.5 * s, b - h - 52 * s, 13 * s, 4 * s, j ? c(L + 175, 70, 60) : '#fff', t, i + j);
    });
  }
  function mesa(ctx, p, x, b, s) { // butte plate à strates de couleurs
    var L = p.h, w = 112 * s, h = 58 * s;
    poly(ctx, [[x, b], [x + 10 * s, b - h], [x + w - 12 * s, b - h], [x + w, b]], deg(ctx, x, 0, x + w, 0, c(L, 44, 66), c(L, 44, 42)));
    [0.3, 0.55, 0.78].forEach(function (f, j) { ligne(ctx, x + 6 * s * (1 - f) + 2 * s, b - h * f, x + w - 6 * s * (1 - f) - 2 * s, b - h * f, 1.6, c(L + j * 8, 55, 52 - j * 6, 0.7)); });
    ligne(ctx, x + 30 * s, b - h, x + 26 * s, b - h * 0.6, 0.8, 'rgb(59 42 30 / .45)'); ligne(ctx, x + 70 * s, b - h, x + 76 * s, b - h * 0.5, 0.8, 'rgb(59 42 30 / .45)');
  }
  function cactus(ctx, p, x, b, s) {
    var v = deg(ctx, x, 0, x + 10 * s, 0, p.presClair, p.pres);
    function tige(x0, y0, w, h) { ctx.beginPath(); ctx.moveTo(x0, y0 + h); ctx.lineTo(x0, y0 + w / 2); ctx.arc(x0 + w / 2, y0 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x0 + w, y0 + h); ctx.closePath(); remplir(ctx, v, 1.3); ligne(ctx, x0 + w / 2, y0 + 3, x0 + w / 2, y0 + h - 2, 0.6, 'rgb(59 42 30 / .4)'); }
    tige(x, b - 50 * s, 10 * s, 50 * s); tige(x - 12 * s, b - 36 * s, 7 * s, 14 * s); tige(x - 12 * s, b - 36 * s, 14 * s, 6 * s);
    tige(x + 10 * s, b - 30 * s, 14 * s, 6 * s); tige(x + 17 * s, b - 40 * s, 7 * s, 16 * s);
    cercle(ctx, x + 5 * s, b - 52 * s, 2.4 * s, c(335, 80, 66), 0.9); // fleur
  }
  function montagne(ctx, p, x, b, s) {
    var w = 140 * s, h = 90 * s, m = x + w / 2;
    poly(ctx, [[x, b], [m, b - h], [m + 6 * s, b - h * 0.6], [x + w, b]], deg(ctx, x, 0, x + w, 0, p.ombre, c(p.h, 40, 44)));
    poly(ctx, [[m, b - h], [m + 6 * s, b - h * 0.6], [m + 22 * s, b - h * 0.18], [m + w * 0.12, b]], 'rgb(0 0 0 / .13)', 0);
    poly(ctx, [[m - 19 * s, b - h + 28 * s], [m - 8 * s, b - h + 22 * s], [m, b - h], [m + 9 * s, b - h + 20 * s], [m + 19 * s, b - h + 30 * s], [m + 9 * s, b - h + 25 * s], [m, b - h + 32 * s], [m - 9 * s, b - h + 26 * s]], '#fff', 1.2);
  }
  function sapin(ctx, p, x, b, s) {
    rect(ctx, x - 2 * s, b - 8 * s, 4 * s, 8 * s, c(p.h + 15, 35, 30), 1);
    for (var k = 0; k < 3; k++) poly(ctx, [[x - (14 - k * 3) * s, b - (6 + k * 11) * s], [x, b - (22 + k * 11) * s], [x + (14 - k * 3) * s, b - (6 + k * 11) * s]], deg(ctx, x - 14 * s, 0, x + 14 * s, 0, p.presClair, p.loin), 1.2);
  }
  function maisonViking(ctx, p, x, b, s, t, i) {
    var L = p.h, k;
    rect(ctx, x, b - 22 * s, 60 * s, 22 * s, deg(ctx, x, 0, x + 60 * s, 0, c(L + 15, 38, 52), c(L + 15, 38, 34)));
    for (k = 1; k < 5; k++) ligne(ctx, x, b - k * 4.4 * s, x + 60 * s, b - k * 4.4 * s, 0.6, 'rgb(59 42 30 / .35)'); // rondins
    poly(ctx, [[x - 7 * s, b - 22 * s], [x + 30 * s, b - 48 * s], [x + 67 * s, b - 22 * s]], deg(ctx, 0, b - 48 * s, 0, b - 22 * s, c(L, 30, 52), c(L, 30, 34)), 1.3);
    for (k = 0; k < 4; k++) ligne(ctx, x - 1 * s + k * 17 * s, b - 22 * s, x + 14 * s + k * 5 * s, b - 38 * s, 0.7, 'rgb(59 42 30 / .35)'); // chaume
    ctx.beginPath(); ctx.moveTo(x + 22 * s, b); ctx.lineTo(x + 22 * s, b - 12 * s); ctx.arc(x + 29 * s, b - 12 * s, 7 * s, Math.PI, 0); ctx.lineTo(x + 36 * s, b); ctx.closePath(); remplir(ctx, c(L, 30, 16), 1);
    for (k = 0; k < 3; k++) cercle(ctx, x + 8 * s + k * 7 * s, b - 15 * s, 2.8 * s, k % 2 ? p.accent : '#fff', 0.9); // boucliers
    ligne(ctx, x + 55 * s, b - 36 * s, x + 55 * s, b - 24 * s, 3 * s, ENC); fumee(ctx, x + 55 * s, b - 38 * s, t, alea(i), s);
  }
  function volcan(ctx, p, x, b, s, t, i) {
    var L = p.h, m = x + 65 * s, k;
    poly(ctx, [[x, b], [m - 14 * s, b - 82 * s], [m + 14 * s, b - 82 * s], [x + 130 * s, b]], deg(ctx, x, 0, x + 130 * s, 0, p.ombre, c(L, 36, 36)));
    poly(ctx, [[m - 14 * s, b - 82 * s], [m + 14 * s, b - 82 * s], [m + 9 * s, b - 76 * s], [m - 9 * s, b - 76 * s]], p.accentClair, 1);
    ctx.beginPath(); ctx.moveTo(m - 6 * s, b - 80 * s); ctx.quadraticCurveTo(m - 12 * s, b - 60 * s, m - 20 * s, b - 40 * s); ctx.lineWidth = 3 * s; ctx.strokeStyle = p.accent; ctx.stroke(); // coulée de lave
    ctx.beginPath(); ctx.moveTo(m + 5 * s, b - 80 * s); ctx.quadraticCurveTo(m + 10 * s, b - 64 * s, m + 6 * s, b - 52 * s); ctx.stroke();
    for (k = 0; k < 5; k++) { // panache de fumée
      var u = (t * 0.22 + k / 5 + alea(i)) % 1; ctx.globalAlpha = (1 - u) * 0.8; ctx.fillStyle = c(L, 8, 92 - u * 25);
      ctx.beginPath(); ctx.arc(m + Math.sin(u * 4 + k) * 8 * s + u * 14 * s, b - 84 * s - u * 46 * s, (6 + u * 9) * s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function fougere(ctx, p, x, b, s, t) {
    for (var k = -4; k <= 4; k++) {
      var sw = Math.sin(t * 1.6 + k + x * 0.03) * 2 * s;
      ctx.beginPath(); ctx.moveTo(x, b); ctx.quadraticCurveTo(x + k * 9 * s, b - 38 * s, x + k * 17 * s + sw, b - 22 * s + Math.abs(k) * 7 * s);
      ctx.lineWidth = 4.4 * s; ctx.strokeStyle = ENC; ctx.stroke(); ctx.lineWidth = 2.6 * s; ctx.strokeStyle = k % 2 ? p.pres : p.presClair; ctx.stroke();
    }
  }
  function ptero(ctx, x, y, t, s) { // ptérodactyle qui plane
    var f = Math.sin(t * 5) * 5 * s;
    ctx.beginPath(); ctx.moveTo(x - 20 * s, y + f); ctx.quadraticCurveTo(x - 8 * s, y - 8 * s - f, x, y); ctx.quadraticCurveTo(x + 8 * s, y - 8 * s - f, x + 20 * s, y + f); ctx.quadraticCurveTo(x + 6 * s, y + 3 * s, x, y + 7 * s); ctx.quadraticCurveTo(x - 6 * s, y + 3 * s, x - 20 * s, y + f);
    ctx.fillStyle = ENC; ctx.fill(); ligne(ctx, x, y + 2 * s, x + 9 * s, y - 1 * s, 1.6 * s);
  }
  function acacia(ctx, p, x, b, s) {
    var L = p.h;
    ctx.beginPath(); ctx.moveTo(x, b); ctx.quadraticCurveTo(x + 2 * s, b - 20 * s, x + 6 * s, b - 28 * s); ctx.lineTo(x + 22 * s, b - 40 * s);
    ctx.lineWidth = 5 * s; ctx.strokeStyle = ENC; ctx.stroke(); ctx.lineWidth = 3 * s; ctx.strokeStyle = c(L + 15, 35, 40); ctx.stroke();
    for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + (10 + k * 4) * s, b - (44 + k * 3) * s, (30 - k * 6) * s, (8 - k) * s, 0, 0, 7); remplir(ctx, k ? p.presClair : p.pres, 1.2); }
  }
  function baobab(ctx, p, x, b, s) {
    var L = p.h;
    poly(ctx, [[x, b], [x + 5 * s, b - 36 * s], [x + 3 * s, b - 52 * s], [x + 25 * s, b - 52 * s], [x + 23 * s, b - 36 * s], [x + 28 * s, b]], deg(ctx, x, 0, x + 28 * s, 0, c(L + 15, 30, 52), c(L + 15, 34, 34)), 1.3);
    for (var k = 0; k < 4; k++) { ligne(ctx, x + 14 * s, b - 52 * s, x + (14 + (k - 1.5) * 12) * s, b - 64 * s, 2.6 * s, ENC); cercle(ctx, x + (14 + (k - 1.5) * 12) * s, b - 66 * s, 7 * s, k % 2 ? p.pres : p.presClair, 1.1); }
  }
  function herbes(ctx, p, x, b, s) { for (var k = -2; k <= 2; k++) ligne(ctx, x + k * 3 * s, b, x + k * 5 * s, b - (10 - Math.abs(k) * 2) * s, 1.6, p.presClair); }
  function pagode(ctx, p, x, b, s) {
    var L = p.h, k;
    rect(ctx, x + 16 * s, b - 14 * s, 26 * s, 14 * s, c(L, 24, 58), 1);
    for (k = 0; k < 4; k++) {
      var y = b - k * 20 * s, w = (62 - k * 10) * s, cx = x + 29 * s;
      rect(ctx, cx - (w - 14 * s) / 2, y - 16 * s, w - 14 * s, 14 * s, c(L, 30, 60), 1);
      rect(ctx, cx - (w - 14 * s) / 2 + 2 * s, y - 14 * s, 3 * s, 12 * s, p.accent, 0.6); rect(ctx, cx + (w - 14 * s) / 2 - 5 * s, y - 14 * s, 3 * s, 12 * s, p.accent, 0.6);
      fenetre(ctx, cx - 3 * s, y - 14 * s, 6 * s, 10 * s);
      ctx.beginPath(); ctx.moveTo(cx - w / 2 - 6 * s, y - 14 * s); ctx.quadraticCurveTo(cx - w / 4, y - 15 * s, cx - 5 * s, y - 28 * s + k * 2 * s); ctx.lineTo(cx + 5 * s, y - 28 * s + k * 2 * s);
      ctx.quadraticCurveTo(cx + w / 4, y - 15 * s, cx + w / 2 + 6 * s, y - 14 * s); ctx.closePath(); remplir(ctx, deg(ctx, 0, y - 28 * s, 0, y - 14 * s, p.accentClair, p.accent), 1.2);
      cercle(ctx, cx - w / 2 - 6 * s, y - 13 * s, 1.8 * s, '#ffd96b', 0.8); cercle(ctx, cx + w / 2 + 6 * s, y - 13 * s, 1.8 * s, '#ffd96b', 0.8); // lanternes
    }
    ligne(ctx, x + 29 * s, b - 80 * s, x + 29 * s, b - 94 * s, 2);
  }
  function bambou(ctx, p, x, b, s, t) {
    for (var k = 0; k < 3; k++) {
      var bx = x + k * 11 * s, h = (58 + (k * 9) % 22) * s, sw = Math.sin(t * 1.2 + k + x * 0.05) * 2 * s, j;
      ctx.beginPath(); ctx.moveTo(bx, b); ctx.lineTo(bx + sw, b - h); ctx.lineWidth = 6 * s; ctx.strokeStyle = ENC; ctx.stroke(); ctx.lineWidth = 3.6 * s; ctx.strokeStyle = k % 2 ? p.pres : p.presClair; ctx.stroke();
      for (j = 1; j < 4; j++) ligne(ctx, bx - 2.4 * s + sw * j / 4, b - j * h / 4, bx + 2.4 * s + sw * j / 4, b - j * h / 4, 1, ENC);
      for (j = 0; j < 2; j++) { ctx.beginPath(); ctx.ellipse(bx + sw + (j ? 7 : -7) * s, b - h + j * 8 * s, 6 * s, 2.2 * s, j ? 0.5 : -0.5, 0, 7); remplir(ctx, p.presClair, 0.9); }
    }
  }
  function petales(ctx, W, G, t, cam) { // pétales de cerisier qui tombent
    for (var k = 0; k < 14; k++) {
      var u = (t * 0.12 + alea(k) * 3) % 1, x = (((alea(k + 20) * W * 1.3 - cam * 0.18 + Math.sin(u * 6 + k) * 14) % (W + 40)) + W + 40) % (W + 40) - 20, y = u * (G - 10);
      ctx.fillStyle = 'rgb(255 190 215 / .85)'; ctx.beginPath(); ctx.ellipse(x, y, 2.6, 1.5, u * 6 + k, 0, 7); ctx.fill();
    }
  }
  function etagee(ctx, p, x, b, s) { // pyramide à degrés (Mayas, Incas)
    var L = p.h, k, n = 6;
    for (k = 0; k < n; k++) {
      var w = (112 - k * 16) * s, xx = x + k * 8 * s, yy = b - (k + 1) * 11 * s;
      rect(ctx, xx, yy, w, 11 * s, deg(ctx, xx, 0, xx + w, 0, k % 2 ? p.pierre : p.clair, p.ombre), 1.1);
      rect(ctx, xx + w * 0.78, yy, w * 0.22, 11 * s, 'rgb(0 0 0 / .14)', 0);
    }
    for (k = 0; k < n; k++) rect(ctx, x + 51 * s, b - (k + 1) * 11 * s, 10 * s, 11 * s, c(L, 30, 36 + k * 2), 0.6); // escalier central
    rect(ctx, x + 36 * s, b - 77 * s, 36 * s, 13 * s, p.pierre, 1.1); rect(ctx, x + 48 * s, b - 76 * s, 12 * s, 11 * s, c(L, 30, 12), 0.9);
    rect(ctx, x + 33 * s, b - 82 * s, 42 * s, 5 * s, p.accent, 0.9);
  }
  function trilithe(ctx, p, x, b, s) { // deux pierres dressées et un linteau (cercle de pierres des druides)
    var L = p.h;
    rect(ctx, x, b - 48 * s, 15 * s, 48 * s, deg(ctx, x, 0, x + 15 * s, 0, p.pierre, p.ombre), 1.2); rect(ctx, x + 42 * s, b - 48 * s, 15 * s, 48 * s, deg(ctx, x + 42 * s, 0, x + 57 * s, 0, p.pierre, p.ombre), 1.2);
    rect(ctx, x - 6 * s, b - 62 * s, 70 * s, 15 * s, deg(ctx, 0, b - 62 * s, 0, b - 47 * s, p.pierre, p.ombre), 1.3);
    ctx.beginPath(); ctx.ellipse(x + 4 * s, b - 48 * s, 5 * s, 2 * s, 0, 0, 7); ctx.fillStyle = c(L + 40, 45, 46); ctx.fill(); // mousse
    ctx.beginPath(); ctx.ellipse(x + 30 * s, b - 62 * s, 12 * s, 2.4 * s, 0, Math.PI, 0); ctx.fillStyle = c(L + 40, 45, 46); ctx.fill();
  }
  function menhir(ctx, p, x, b, s, t, i) {
    var h = (34 + alea(i) * 22) * s;
    ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x + 2 * s, b - h + 10 * s); ctx.quadraticCurveTo(x + 10 * s, b - h - 4 * s, x + 19 * s, b - h + 8 * s); ctx.lineTo(x + 21 * s, b); ctx.closePath();
    remplir(ctx, deg(ctx, x, 0, x + 21 * s, 0, p.pierre, p.ombre), 1.3);
    ctx.beginPath(); ctx.arc(x + 10 * s, b - h * 0.5, 4 * s, 0, 5.2); trait(ctx, 0.9, 'rgb(59 42 30 / .6)'); // spirale gravée
    ctx.beginPath(); ctx.arc(x + 10 * s, b - h * 0.5, 2 * s, 0, 4); trait(ctx, 0.9, 'rgb(59 42 30 / .6)');
    ctx.beginPath(); ctx.ellipse(x + 10 * s, b - h + 6 * s, 7 * s, 2 * s, 0, Math.PI, 0); ctx.fillStyle = c(p.h + 40, 45, 46); ctx.fill();
  }
  function lucioles(ctx, p, W, G, t, cam) { // lucioles qui dansent au-dessus des collines
    for (var k = 0; k < 12; k++) {
      var x = (((alea(k) * W * 1.4 - cam * 0.22 + Math.sin(t * 0.7 + k) * 12) % (W + 40)) + W + 40) % (W + 40) - 20, y = G - 30 - alea(k + 9) * 60 + Math.cos(t * 0.9 + k * 2) * 8;
      var a = 0.5 + 0.5 * Math.sin(t * 2.4 + k * 3);
      var g = ctx.createRadialGradient(x, y, 0, x, y, 7); g.addColorStop(0, 'rgb(255 245 160 / ' + (a * 0.9) + ')'); g.addColorStop(1, 'rgb(255 245 160 / 0)');
      ctx.fillStyle = g; ctx.fillRect(x - 7, y - 7, 14, 14);
    }
  }
  function moulin(ctx, p, x, b, s, t) { // moulin à vent de la prairie : les ailes tournent
    var L = p.h, k;
    poly(ctx, [[x, b], [x + 5 * s, b - 38 * s], [x + 25 * s, b - 38 * s], [x + 30 * s, b]], deg(ctx, x, 0, x + 30 * s, 0, c(L, 20, 88), c(L, 25, 66)), 1.3);
    poly(ctx, [[x + 2 * s, b - 38 * s], [x + 15 * s, b - 54 * s], [x + 28 * s, b - 38 * s]], deg(ctx, x, 0, x + 30 * s, 0, p.accentClair, p.accent), 1.3);
    rect(ctx, x + 12 * s, b - 12 * s, 7 * s, 12 * s, c(L + 15, 35, 36), 0.9); fenetre(ctx, x + 12.5 * s, b - 32 * s, 5 * s, 8 * s);
    for (k = 0; k < 4; k++) {
      var a = t * 0.8 + k * Math.PI / 2, ex = x + 15 * s + Math.cos(a) * 24 * s, ey = b - 42 * s + Math.sin(a) * 24 * s;
      ligne(ctx, x + 15 * s, b - 42 * s, ex, ey, 1.6, ENC);
      ctx.save(); ctx.translate(x + 15 * s + Math.cos(a) * 15 * s, b - 42 * s + Math.sin(a) * 15 * s); ctx.rotate(a); rect(ctx, -9 * s, -2.6 * s, 18 * s, 5.2 * s, '#fff', 1); ctx.restore();
    }
    cercle(ctx, x + 15 * s, b - 42 * s, 2.6 * s, ENC, 0);
  }
  function chene(ctx, p, x, b, s) { // chêne rond de la prairie
    rect(ctx, x + 8 * s, b - 22 * s, 7 * s, 22 * s, deg(ctx, x + 8 * s, 0, x + 15 * s, 0, c(p.h + 15, 35, 46), c(p.h + 15, 35, 30)), 1);
    cercle(ctx, x + 4 * s, b - 28 * s, 11 * s, p.pres, 1.2); cercle(ctx, x + 20 * s, b - 28 * s, 11 * s, p.pres, 1.2); cercle(ctx, x + 12 * s, b - 38 * s, 13 * s, p.presClair, 1.2);
    cercle(ctx, x + 8 * s, b - 40 * s, 3 * s, 'rgb(255 255 255 / .3)', 0);
  }
  function oiseaux(ctx, W, t, cam, n, y0) { // petits oiseaux qui battent des ailes
    for (var k = 0; k < n; k++) {
      var x = (((t * (14 + k * 3) + k * 150 - cam * 0.2) % (W + 80)) + W + 80) % (W + 80) - 40, y = y0 + (k % 3) * 14 + Math.sin(t * 0.8 + k) * 5, f = Math.sin(t * 9 + k * 2) * 3;
      ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.quadraticCurveTo(x - 3, y - 3, x, y); ctx.quadraticCurveTo(x + 3, y - 3, x + 6, y - f); trait(ctx, 1.4, ENC);
    }
  }

  /* ---------- Les thèmes ----------
     col : forme des collines (loin / pres) ; soleil : [x, y, rayon, couleur] ; nuages : nombre ; oiseaux : nombre ;
     loin / pres : décor posé derrière la colline lointaine / proche ; ciel : décor devant le ciel (ptérodactyles, pétales) ; avant : devant tout (lucioles). */
  function modulo(x, m) { return ((x % m) + m) % m; }
  var THEMES = [
    { id: 'prairie', nom: 'Prairie', soleil: [335, 46, 20], nuages: 8, oiseaux: 3, col: { loin: { haut: 50, amp: 18, per: 70, type: 'rond' }, pres: { haut: 34, amp: 18, per: 55, type: 'rond' } },
      loin: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.12, 520, col, G, function (x, i, b) { moulin(c, p, x + 30, b, 0.8 + alea(i) * 0.4, t); }); },
      pres: function (c, p, W, G, cam, col) { repete(W, cam, 0.25, 210, col, G, function (x, i, b) { if (alea(i + 6) > 0.35) chene(c, p, x + 20, b, 0.7 + alea(i) * 0.5); }); } },
    { id: 'chevalier', nom: 'Chevalier', soleil: [60, 50, 18], nuages: 5, oiseaux: 2, col: { loin: { haut: 46, amp: 16, per: 80, type: 'rond' }, pres: { haut: 30, amp: 12, per: 60, type: 'rond' } },
      loin: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.12, 400, col, G, function (x, i, b) { chateau(c, p, x + 40, b, 0.8 + alea(i) * 0.5, t, i); }); },
      pres: function (c, p, W, G, cam, col) { repete(W, cam, 0.25, 260, col, G, function (x, i, b) { if (alea(i + 1) > 0.4) chene(c, p, x + 20, b, 0.6 + alea(i) * 0.4); }); } },
    { id: 'egypte', nom: 'Égypte', soleil: [335, 52, 24, '#ffd23a'], nuages: 2, oiseaux: 2, col: { loin: { haut: 34, amp: 12, per: 110, type: 'dunes' }, pres: { haut: 22, amp: 12, per: 80, type: 'dunes' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 330, col, G, function (x, i, b) { pyramide(c, p, x, b, 0.7 + alea(i) * 0.7); if (alea(i + 4) > 0.5) obelisque(c, p, x + 150, b, 0.9); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 260, col, G, function (x, i, b) { if (alea(i + 9) > 0.3) palmier(c, p, x + 30, b, 0.8 + alea(i) * 0.3, t); }); } },
    { id: 'farwest', nom: 'Far West', soleil: [320, 60, 26, '#ffb52e'], nuages: 2, oiseaux: 1, col: { loin: { haut: 28, amp: 8, per: 120, type: 'dunes' }, pres: { haut: 20, amp: 8, per: 90, type: 'dunes' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 380, col, G, function (x, i, b) { mesa(c, p, x, b, 0.7 + alea(i) * 0.6); }); },
      pres: function (c, p, W, G, cam, col) { repete(W, cam, 0.25, 210, col, G, function (x, i, b) { if (alea(i + 5) > 0.25) cactus(c, p, x + 40, b, 0.8 + alea(i) * 0.5); }); } },
    { id: 'viking', nom: 'Viking', soleil: [66, 44, 16, '#f4f0d0'], nuages: 7, oiseaux: 2, col: { loin: { haut: 40, amp: 26, per: 60, type: 'pointes' }, pres: { haut: 26, amp: 10, per: 70, type: 'rond' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 230, col, G, function (x, i, b) { montagne(c, p, x, b, 0.8 + alea(i) * 0.8); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 330, col, G, function (x, i, b) { maisonViking(c, p, x + 30, b, 0.9 + alea(i) * 0.3, t, i); sapin(c, p, x + 140, b, 0.9 + alea(i + 2) * 0.5); sapin(c, p, x + 160, b, 0.7 + alea(i + 3) * 0.4); }); } },
    { id: 'prehistoire', nom: 'Préhistoire', soleil: [330, 44, 20, '#ffc83a'], nuages: 5, oiseaux: 0, col: { loin: { haut: 42, amp: 14, per: 80, type: 'rond' }, pres: { haut: 28, amp: 12, per: 60, type: 'rond' } },
      ciel: function (c, p, W, G, cam, t) { ptero(c, modulo(t * 22 - cam * 0.15, W + 120) - 40, 40 + Math.sin(t * 0.6) * 8, t, 1); ptero(c, modulo(t * 17 + 200 - cam * 0.15, W + 120) - 40, 72 + Math.sin(t * 0.5) * 6, t, 0.7); },
      loin: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.12, 520, col, G, function (x, i, b) { volcan(c, p, x + 60, b, 0.8 + alea(i) * 0.5, t, i); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 160, col, G, function (x, i, b) { if (alea(i + 3) > 0.3) fougere(c, p, x + 20, b, 0.8 + alea(i) * 0.6, t); }); } },
    { id: 'savane', nom: 'Savane', soleil: [300, 92, 34, '#ff9d2e'], nuages: 2, oiseaux: 3, col: { loin: { haut: 36, amp: 12, per: 100, type: 'dunes' }, pres: { haut: 24, amp: 10, per: 75, type: 'dunes' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 400, col, G, function (x, i, b) { if (alea(i) > 0.4) baobab(c, p, x + 30, b, 0.8 + alea(i + 1) * 0.5); }); },
      pres: function (c, p, W, G, cam, col) { repete(W, cam, 0.25, 250, col, G, function (x, i, b) { acacia(c, p, x + 30, b, 0.8 + alea(i) * 0.6); herbes(c, p, x + 130, b, 1); herbes(c, p, x + 170, b, 0.8); }); } },
    { id: 'chine', nom: 'Chine', soleil: [66, 52, 18, '#ff6b4a'], nuages: 6, oiseaux: 2, col: { loin: { haut: 52, amp: 26, per: 55, type: 'pointes' }, pres: { haut: 30, amp: 12, per: 65, type: 'rond' } },
      ciel: function (c, p, W, G, cam, t) { petales(c, W, G, t, cam); },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 440, col, G, function (x, i, b) { pagode(c, p, x + 30, b, 0.8 + alea(i) * 0.3); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 150, col, G, function (x, i, b) { if (alea(i + 7) > 0.35) bambou(c, p, x, b, 0.8 + alea(i) * 0.4, t); }); } },
    { id: 'mayas', nom: 'Mayas', soleil: [335, 46, 20], nuages: 5, oiseaux: 4, col: { loin: { haut: 46, amp: 14, per: 85, type: 'rond' }, pres: { haut: 30, amp: 14, per: 55, type: 'rond' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 470, col, G, function (x, i, b) { etagee(c, p, x + 30, b, 0.75 + alea(i) * 0.4); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 230, col, G, function (x, i, b) { if (alea(i + 2) > 0.3) palmier(c, p, x + 30, b, 0.8 + alea(i) * 0.3, t); chene(c, p, x + 110, b, 0.5 + alea(i + 3) * 0.3); }); } },
    { id: 'druides', nom: 'Druides', soleil: [335, 50, 17, '#f4f0d0'], nuages: 6, oiseaux: 0, col: { loin: { haut: 44, amp: 16, per: 75, type: 'rond' }, pres: { haut: 28, amp: 12, per: 60, type: 'rond' } },
      loin: function (c, p, W, G, cam, col) { repete(W, cam, 0.12, 360, col, G, function (x, i, b) { trilithe(c, p, x + 20, b, 0.8 + alea(i) * 0.4); }); },
      pres: function (c, p, W, G, cam, col, t) { repete(W, cam, 0.25, 170, col, G, function (x, i, b) { if (alea(i + 4) > 0.3) menhir(c, p, x, b, 0.8 + alea(i) * 0.7, t, i); }); },
      avant: function (c, p, W, G, cam, t) { lucioles(c, p, W, G, t, cam); } }
  ];
  function theme(id) { return THEMES.filter(function (t) { return t.id === id; })[0] || THEMES[0]; }

  function nuage(ctx, x, y, s, p) { // nuage ombré : dessus blanc, dessous teinté
    ctx.fillStyle = c(p.h, 40, 90);
    [[0, 4, 26, 9], [20, 1, 18, 9], [-18, 3, 15, 7]].forEach(function (e) { ctx.beginPath(); ctx.ellipse(x + e[0] * s, y + e[1] * s, e[2] * s, e[3] * s, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#ffffff';
    [[0, 0, 26, 9], [20, -4, 18, 9], [-18, -2, 15, 7], [6, -7, 14, 7]].forEach(function (e) { ctx.beginPath(); ctx.ellipse(x + e[0] * s, y + e[1] * s, e[2] * s, e[3] * s, 0, 0, Math.PI * 2); ctx.fill(); });
  }

  // Dessine tout le fond d'un niveau dans un canvas déjà mis à l'échelle (W × H logiques) ; cam = défilement horizontal du jeu ; t = temps (s) pour les animations.
  function dessinerFond(ctx, W, H, G, cam, idTheme, idTeinte, classique, t) {
    t = t || 0;
    var th = theme(idTheme), p = palette(idTeinte, classique), i;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.ciel1); g.addColorStop(0.55, c(p.h, 70, 86)); g.addColorStop(G / H, p.ciel2); g.addColorStop(1, p.ciel2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var s = th.soleil, sc = s[3] || p.soleil, halo = ctx.createRadialGradient(s[0], s[1], s[2] * 0.6, s[0], s[1], s[2] * 4.2);
    halo.addColorStop(0, 'rgb(255 255 255 / .55)'); halo.addColorStop(1, 'rgb(255 255 255 / 0)');
    ctx.fillStyle = halo; ctx.fillRect(s[0] - s[2] * 4.2, s[1] - s[2] * 4.2, s[2] * 8.4, s[2] * 8.4);
    ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(t * 0.05);
    for (i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(s[2] * 1.2, -2); ctx.lineTo(s[2] * 1.7, 0); ctx.lineTo(s[2] * 1.2, 2); ctx.closePath(); ctx.fillStyle = 'rgb(255 255 255 / .35)'; ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(s[0], s[1], s[2], 0, 7); ctx.fillStyle = deg(ctx, s[0] - s[2], s[1] - s[2], s[0] + s[2], s[1] + s[2], '#fff7b0', sc); ctx.fill(); trait(ctx, 1.8);
    ctx.fillStyle = 'rgb(255 255 255 / .5)'; ctx.beginPath(); ctx.ellipse(s[0] - s[2] * 0.35, s[1] - s[2] * 0.4, s[2] * 0.3, s[2] * 0.18, -0.6, 0, 7); ctx.fill(); // reflet
    // Brume lointaine : montagnes pâles, sans contour
    collines(ctx, W, G, p.brume, c(p.h, 40, 90), cam, 0.05, { haut: 70, amp: 22, per: 50, type: 'pointes' }, 0);
    for (i = 0; i < th.nuages; i++) nuage(ctx, modulo(i * 330 - cam * 0.3 - t * 5, 1200) - 100, 26 + (i % 3) * 20, 0.8 + (i % 2) * 0.3, p);
    if (th.oiseaux) oiseaux(ctx, W, t, cam, th.oiseaux, 44);
    if (th.ciel) th.ciel(ctx, p, W, G, cam, t);
    if (th.loin) th.loin(ctx, p, W, G, cam, th.col.loin, t);
    collines(ctx, W, G, p.loin, p.loinClair, cam, 0.12, th.col.loin, 1.5);
    var h2 = ctx.createLinearGradient(0, G - 70, 0, G); h2.addColorStop(0, c(p.h, 74, 94, 0)); h2.addColorStop(1, c(p.h, 74, 94, 0.5));
    ctx.fillStyle = h2; ctx.fillRect(0, G - 70, W, 70); // brume entre les deux plans
    if (th.pres) th.pres(ctx, p, W, G, cam, th.col.pres, t);
    collines(ctx, W, G, p.pres, p.presClair, cam, 0.25, th.col.pres, 1.6);
    if (th.avant) th.avant(ctx, p, W, G, cam, t);
  }

  racine.MJAventureThemes = {
    THEMES: THEMES.map(function (t) { return { id: t.id, nom: t.nom }; }),
    TEINTES: TEINTES,
    palette: palette,
    dessinerFond: dessinerFond,
    // Tirage d'un niveau : parmi les thèmes et les teintes autorisés, en évitant de refaire le même thème que le niveau précédent.
    tirer: function (themes, teintes, avant) {
      var ts = (themes && themes.length ? themes : THEMES.map(function (t) { return t.id; })), cs = (teintes && teintes.length ? teintes : TEINTES.map(function (t) { return t.id; }));
      var possibles = ts.filter(function (id) { return !avant || id !== avant.theme; });
      if (!possibles.length) possibles = ts;
      return { theme: possibles[Math.floor(Math.random() * possibles.length)], teinte: cs[Math.floor(Math.random() * cs.length)] };
    }
  };
})(window);
