// Dessins de l'« Aventure des multiplications » (v10.72, demande du 30/11/2026 : « des graphismes beaucoup plus élaborés ») :
// sol herbeux avec cailloux et brins qui bougent, trou en forme de grotte (stalactites, cristaux qui brillent, chauve-souris),
// caisses de bois cerclées avec panneau parchemin, petit aventurier animé (jambes, bras, écharpe, clignement), barrière à torches,
// étoiles à ramasser, étincelles et poussières lumineuses. Tout est dessiné en code (canvas), aux couleurs de la teinte du niveau.
// Chaque fonction reçoit le contexte « ctx », la palette « p » (MJAventureThemes.palette) et le temps « t » (secondes).
(function (racine) {
  'use strict';

  var ENC = '#3b2a1e', PARCHEMIN = '#f6eedb';
  var POLICE = '"Rockwell", "Roboto Slab", Georgia, serif';

  function c(h, s, l, a) { h = ((h % 360) + 360) % 360; return a == null ? 'hsl(' + h + ',' + s + '%,' + l + '%)' : 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')'; }
  function alea(i) { var x = Math.sin(i * 12.9898 + 7.7) * 43758.5453; return x - Math.floor(x); }
  function rect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function trait(ctx, lw, col) { ctx.lineWidth = lw || 2; ctx.strokeStyle = col || ENC; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function deg(ctx, x0, y0, x1, y1, a, b) { var g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

  /* ---------- Sol : terre en dégradé, cailloux, bande d'herbe, brins qui bougent, fleurs ---------- */
  // De xa à xb (coordonnées du monde), le sol sur la ligne G jusqu'en bas de l'écran H.
  function sol(ctx, p, xa, xb, G, H, t) {
    var i, x;
    ctx.fillStyle = deg(ctx, 0, G, 0, H, p.terreClair, p.terreFonce); ctx.fillRect(xa, G, xb - xa, H - G + 1);
    // couches de terre : deux lignes ondulées plus sombres
    [[G + 22, 0.18], [G + 34, 0.12]].forEach(function (l, k) {
      ctx.beginPath(); ctx.moveTo(xa, l[0]);
      for (x = xa; x <= xb; x += 8) ctx.lineTo(x, l[0] + 2.5 * Math.sin(x / 17 + k * 2));
      ctx.lineTo(xb, l[0] + 3); ctx.lineTo(xb, H + 1); ctx.lineTo(xa, H + 1); ctx.closePath();
      ctx.fillStyle = 'rgb(0 0 0 / ' + l[1] + ')'; ctx.fill();
    });
    // cailloux
    for (i = Math.floor(xa / 26); i * 26 < xb; i++) {
      x = i * 26 + alea(i) * 18; var y = G + 15 + alea(i + 9) * 20, r = 2.2 + alea(i + 3) * 2.6;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, 0, 0, 7); ctx.fillStyle = alea(i + 5) > 0.5 ? p.terreFonce : p.terreClair; ctx.fill(); trait(ctx, 0.9, 'rgb(59 42 30 / .6)');
    }
    // bande d'herbe : dégradé, bord en festons, trait brun dessus
    var g = deg(ctx, 0, G, 0, G + 11, p.herbeClair, p.herbe);
    ctx.beginPath(); ctx.moveTo(xa, G);
    ctx.lineTo(xb, G);
    for (x = xb; x >= xa; x -= 6) ctx.lineTo(x, G + 8 + 3 * alea(Math.floor(x / 6)));
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.moveTo(xa, G); ctx.lineTo(xb, G); trait(ctx, 2);
    ctx.beginPath(); for (x = xa; x <= xb; x += 6) ctx.lineTo(x, G + 8 + 3 * alea(Math.floor(x / 6))); trait(ctx, 1.1, 'rgb(59 42 30 / .7)');
    ctx.beginPath(); ctx.moveTo(xa, G + 2); ctx.lineTo(xb, G + 2); trait(ctx, 1, 'rgb(255 255 255 / .35)'); // lisière éclairée
    // brins d'herbe qui se balancent
    for (i = Math.floor(xa / 11); i * 11 < xb; i++) {
      x = i * 11 + alea(i + 20) * 8; var hh = 3 + alea(i + 30) * 4, sw = Math.sin(t * 2 + i) * 1.4;
      ctx.beginPath(); ctx.moveTo(x - 1.6, G); ctx.quadraticCurveTo(x + sw * 0.5, G - hh * 0.6, x + sw, G - hh); ctx.lineTo(x + 1.6, G); ctx.closePath();
      ctx.fillStyle = i % 3 ? p.herbeClair : p.herbe; ctx.fill();
    }
    // quelques fleurs
    for (i = Math.floor(xa / 97); i * 97 < xb; i++) {
      if (alea(i + 50) < 0.45) continue;
      x = i * 97 + alea(i + 60) * 70; ctx.fillStyle = ENC; ctx.fillRect(x - 0.5, G - 6, 1, 6);
      ctx.beginPath(); ctx.arc(x, G - 7, 2.6, 0, 7); ctx.fillStyle = alea(i + 70) > 0.5 ? p.accentClair : '#fff7b0'; ctx.fill(); trait(ctx, 0.8);
    }
  }

  /* ---------- Trou : une grotte (stalactites, cristaux, chauve-souris) ---------- */
  function trou(ctx, p, tr, G, H, t) {
    var x = tr.x, w = tr.w, h = p.h, i;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, G - 1, w, H - G + 2); ctx.clip();
    ctx.fillStyle = deg(ctx, 0, G, 0, H, c(h, 38, 26), c(h + 20, 46, 8)); ctx.fillRect(x, G - 1, w, H - G + 2);
    // parois rocheuses
    ctx.fillStyle = c(h, 30, 16);
    ctx.beginPath(); ctx.moveTo(x, G);
    for (i = 0; i <= 6; i++) ctx.lineTo(x + 5 + 3 * alea(tr.x + i), G + 8 + i * 5.5);
    ctx.lineTo(x, H); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + w, G);
    for (i = 0; i <= 6; i++) ctx.lineTo(x + w - 5 - 3 * alea(tr.x + i + 9), G + 8 + i * 5.5);
    ctx.lineTo(x + w, H); ctx.closePath(); ctx.fill();
    // stalactites
    [[0.18, 13], [0.42, 9], [0.62, 15], [0.82, 8]].forEach(function (s, k) {
      var sx = x + w * s[0];
      ctx.beginPath(); ctx.moveTo(sx - 3.2, G + 4); ctx.lineTo(sx, G + 4 + s[1] + 2 * alea(tr.x + k)); ctx.lineTo(sx + 3.2, G + 4); ctx.closePath();
      ctx.fillStyle = c(h, 28, 30); ctx.fill(); trait(ctx, 0.8, 'rgb(0 0 0 / .5)');
    });
    // cristaux lumineux au fond (la lueur pulse)
    [[0.3, 0.9, 9], [0.62, 0.85, 12], [0.5, 1, 7]].forEach(function (s, k) {
      var cx = x + w * s[0], cy = H - 4 - (k === 2 ? 0 : 2), tall = s[2], pulse = 0.65 + 0.35 * Math.sin(t * 2.2 + k * 2);
      var lueur = ctx.createRadialGradient(cx, cy - tall / 2, 1, cx, cy - tall / 2, 22);
      lueur.addColorStop(0, c(h + 175, 90, 70, 0.55 * pulse)); lueur.addColorStop(1, c(h + 175, 90, 70, 0));
      ctx.fillStyle = lueur; ctx.fillRect(cx - 24, cy - 40, 48, 44);
      ctx.beginPath(); ctx.moveTo(cx - 4, cy); ctx.lineTo(cx - 2.5, cy - tall * 0.8); ctx.lineTo(cx, cy - tall); ctx.lineTo(cx + 2.5, cy - tall * 0.7); ctx.lineTo(cx + 4.5, cy); ctx.closePath();
      ctx.fillStyle = c(h + 175, 80, 62 + 10 * pulse); ctx.fill(); trait(ctx, 0.9, c(h + 175, 60, 22));
      ctx.beginPath(); ctx.moveTo(cx - 1.5, cy - 1); ctx.lineTo(cx - 1.2, cy - tall * 0.7); trait(ctx, 0.9, 'rgb(255 255 255 / .7)');
    });
    // étincelles qui flottent
    for (i = 0; i < 5; i++) {
      var fx = x + 6 + alea(i + tr.x) * (w - 12), fy = G + 12 + ((alea(i + 3) * 60 + t * (6 + i * 2)) % (H - G - 16));
      ctx.fillStyle = c(h + 175, 90, 80, 0.6 + 0.4 * Math.sin(t * 3 + i)); ctx.fillRect(fx, fy, 1.6, 1.6);
    }
    // chauve-souris qui va et vient
    var bx = x + w / 2 + Math.sin(t * 1.3 + tr.x) * (w / 2 - 9), by = G + 22 + Math.sin(t * 2.6) * 5, ail = Math.sin(t * 14) * 3.5;
    ctx.fillStyle = '#1b1426';
    ctx.beginPath(); ctx.ellipse(bx, by, 2.8, 3.6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 2, by - 1); ctx.quadraticCurveTo(bx - 7, by - 4 - ail, bx - 9, by + 1 + ail * 0.4); ctx.quadraticCurveTo(bx - 5, by + 1, bx - 2, by + 2);
    ctx.moveTo(bx + 2, by - 1); ctx.quadraticCurveTo(bx + 7, by - 4 - ail, bx + 9, by + 1 + ail * 0.4); ctx.quadraticCurveTo(bx + 5, by + 1, bx + 2, by + 2); ctx.fill();
    ctx.fillStyle = '#ffe600'; ctx.fillRect(bx - 1.6, by - 1, 1, 1); ctx.fillRect(bx + 0.8, by - 1, 1, 1);
    // ombre portée en haut : le trou s'enfonce
    var o = ctx.createLinearGradient(0, G, 0, G + 18); o.addColorStop(0, 'rgb(0 0 0 / .55)'); o.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = o; ctx.fillRect(x, G, w, 18);
    ctx.restore();
    // bords : lèvres d'herbe arrondies et traits bruns
    [x, x + w].forEach(function (ex, k) {
      ctx.beginPath(); ctx.moveTo(ex, G); ctx.lineTo(ex, H); trait(ctx, 2);
      ctx.beginPath(); ctx.arc(ex + (k ? 2 : -2), G + 4, 4.5, 0, 7); ctx.fillStyle = p.herbe; ctx.fill(); trait(ctx, 1.4);
    });
  }

  /* ---------- Marches en pierre ---------- */
  function marche(ctx, p, b, t) {
    ctx.fillStyle = deg(ctx, 0, b.y, 0, b.y + b.h, p.pierre, p.ombre); ctx.fillRect(b.x, b.y, b.w, b.h);
    var rangs = Math.ceil(b.h / 10), row, cx;
    ctx.beginPath();
    for (row = 0; row < rangs; row++) {
      ctx.moveTo(b.x, b.y + row * 10); ctx.lineTo(b.x + b.w, b.y + row * 10);
      for (cx = b.x + (row % 2 ? 10 : 0); cx < b.x + b.w; cx += 20) { ctx.moveTo(cx, b.y + row * 10); ctx.lineTo(cx, b.y + row * 10 + 10); }
    }
    trait(ctx, 1.1, 'rgb(59 42 30 / .75)');
    ctx.fillStyle = p.herbe; ctx.fillRect(b.x, b.y, b.w, 5); ctx.fillStyle = p.herbeClair; ctx.fillRect(b.x, b.y, b.w, 2); // dessus herbeux
    ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); trait(ctx, 2);
  }

  /* ---------- Caisse : cadre de bois cerclé, panneau parchemin, reflet ---------- */
  // b.age : temps écoulé depuis l'apparition (la caisse « pop » en grandissant).
  function caisse(ctx, p, b, t) {
    var a = Math.min(1, (b.age == null ? 1 : b.age) / 0.35), ech = a < 1 ? 1 + 0.25 * Math.sin(a * Math.PI) - (1 - a) * 0.9 : 1;
    if (ech <= 0.02) return;
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2, flotte = Math.sin(t * 2 + b.x * 0.05) * 0.8;
    ctx.save(); ctx.translate(cx, cy + flotte); ctx.scale(ech, ech);
    var x = -b.w / 2, y = -b.h / 2, w = b.w, h = b.h;
    ctx.fillStyle = 'rgb(0 0 0 / .18)'; rect(ctx, x + 1.5, y + 3, w, h, 5); ctx.fill();           // ombre
    rect(ctx, x, y, w, h, 5); ctx.fillStyle = deg(ctx, 0, y, 0, y + h, '#b8814a', '#7a4d26'); ctx.fill(); trait(ctx, 2); // bois
    ctx.beginPath(); ctx.moveTo(x + 3, y + h * 0.5); ctx.lineTo(x + w - 3, y + h * 0.5); trait(ctx, 0.7, 'rgb(59 42 30 / .35)'); // veine
    rect(ctx, x + 4, y + 4, w - 8, h - 8, 3); ctx.fillStyle = deg(ctx, 0, y + 4, 0, y + h - 4, '#fff8e6', PARCHEMIN); ctx.fill(); trait(ctx, 1.2, 'rgb(59 42 30 / .8)'); // panneau
    [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]].forEach(function (r) { // rivets
      ctx.beginPath(); ctx.arc(r[0], r[1], 1.5, 0, 7); ctx.fillStyle = '#d9d2c0'; ctx.fill(); trait(ctx, 0.7);
    });
    var txt = b.label != null ? b.label : b.a + '×' + b.b, taille = 15;   // v11.81 : « label » = ce qui est écrit sur la caisse (calcul, mot, capitale)
    ctx.fillStyle = ENC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    do { ctx.font = '800 ' + taille + 'px ' + POLICE; taille--; } while (ctx.measureText(txt).width > w - 14 && taille > 8);
    ctx.fillText(txt, 0, 1); ctx.textBaseline = 'alphabetic';
    // reflet qui passe de temps en temps
    var br = ((t * 0.4 + b.x * 0.013) % 3);
    if (br < 1) { ctx.save(); rect(ctx, x + 4, y + 4, w - 8, h - 8, 3); ctx.clip(); ctx.fillStyle = 'rgb(255 255 255 / .55)';
      ctx.beginPath(); var sx = x + (w + 20) * br - 10; ctx.moveTo(sx, y); ctx.lineTo(sx + 7, y); ctx.lineTo(sx - 3, y + h); ctx.lineTo(sx - 10, y + h); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }

  /* ---------- Barrière : deux poteaux à torches, planches, panneau du nombre à trouver ---------- */
  // bar : {x, w, ouverture 0..1}
  function barriere(ctx, p, bar, cible, G, t) {
    var o = bar.ouverture || 0; if (o >= 1) return;
    var x = bar.x, w = bar.w, haut = 130, top = G - haut;
    ctx.save(); ctx.globalAlpha = 1 - o; ctx.translate(0, -o * 40);
    // poteau de pierre
    ctx.fillStyle = deg(ctx, x, 0, x + w, 0, p.pierre, p.ombre); ctx.fillRect(x, top, w, haut + 40); // dépasse sous le sol, caché par la terre
    ctx.beginPath(); ctx.rect(x, top, w, haut); trait(ctx, 2);
    for (var r = 0; r < 6; r++) { ctx.beginPath(); ctx.moveTo(x, top + 16 + r * 20); ctx.lineTo(x + w, top + 16 + r * 20); trait(ctx, 1, 'rgb(59 42 30 / .5)'); }
    // planches horizontales en bois devant
    for (var k = 0; k < 3; k++) {
      var py = G - 112 + k * 30;
      ctx.fillStyle = deg(ctx, 0, py, 0, py + 14, '#b8814a', '#7a4d26'); ctx.fillRect(x - 5, py, w + 10, 14);
      ctx.beginPath(); ctx.rect(x - 5, py, w + 10, 14); trait(ctx, 1.6);
      ctx.fillStyle = '#d9d2c0'; ctx.fillRect(x + 1, py + 6, 2, 2); ctx.fillRect(x + w - 3, py + 6, 2, 2);
    }
    // torche : flamme qui vacille + halo
    var fx = x + w / 2, fy = top - 8, vac = Math.sin(t * 9) * 1.6 + Math.sin(t * 13.3) * 0.8;
    var halo = ctx.createRadialGradient(fx, fy, 2, fx, fy, 34); halo.addColorStop(0, 'rgb(255 214 90 / .5)'); halo.addColorStop(1, 'rgb(255 214 90 / 0)');
    ctx.fillStyle = halo; ctx.fillRect(fx - 36, fy - 36, 72, 72);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(fx - 2, top - 6, 4, 8); ctx.beginPath(); ctx.rect(fx - 2, top - 6, 4, 8); trait(ctx, 1);
    ctx.beginPath(); ctx.moveTo(fx - 4, fy + 1); ctx.quadraticCurveTo(fx - 4 + vac * 0.4, fy - 8, fx + vac, fy - 15); ctx.quadraticCurveTo(fx + 5, fy - 6, fx + 4, fy + 1); ctx.closePath();
    ctx.fillStyle = '#ff9a1f'; ctx.fill(); trait(ctx, 1);
    ctx.beginPath(); ctx.moveTo(fx - 2, fy + 1); ctx.quadraticCurveTo(fx + vac * 0.3, fy - 5, fx + vac * 0.6, fy - 9); ctx.quadraticCurveTo(fx + 2.5, fy - 3, fx + 2, fy + 1); ctx.closePath();
    ctx.fillStyle = '#ffe600'; ctx.fill();
    // panneau suspendu : le nombre à trouver
    var txtC = typeof cible === 'number' ? '= ' + cible : String(cible);   // v11.81 : le mode donne le texte du panneau (« = 12 », « [ʃ] », « Italie »)
    ctx.font = '800 13px ' + POLICE; var sy = top + 26, pw = Math.max(44, Math.ceil(ctx.measureText(txtC).width) + 16), ph = 22, sw = Math.sin(t * 1.6) * 0.04;
    ctx.save(); ctx.translate(fx, sy - 8); ctx.rotate(sw);
    ctx.beginPath(); ctx.moveTo(-pw / 2 + 6, 0); ctx.lineTo(-pw / 2 + 6, 8); ctx.moveTo(pw / 2 - 6, 0); ctx.lineTo(pw / 2 - 6, 8); trait(ctx, 1.3);
    rect(ctx, -pw / 2, 8, pw, ph, 4); ctx.fillStyle = PARCHEMIN; ctx.fill(); trait(ctx, 1.8);
    ctx.fillStyle = ENC; ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txtC, 0, 8 + ph / 2 + 1);
    ctx.textBaseline = 'alphabetic'; ctx.restore();
    ctx.restore();
  }

  /* ---------- Étoile à ramasser ---------- */
  function etoile(ctx, e, t) {
    var y = e.y + Math.sin(t * 2.4 + e.x) * 3, pulse = 0.8 + 0.2 * Math.sin(t * 4 + e.x);
    var lueur = ctx.createRadialGradient(e.x, y, 2, e.x, y, 20); lueur.addColorStop(0, 'rgb(255 230 80 / ' + (0.6 * pulse) + ')'); lueur.addColorStop(1, 'rgb(255 230 80 / 0)');
    ctx.fillStyle = lueur; ctx.fillRect(e.x - 22, y - 22, 44, 44);
    ctx.save(); ctx.translate(e.x, y); ctx.scale(0.88 + 0.12 * Math.sin(t * 3 + e.x), 1); // petit effet de rotation
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? 4.6 : 10, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fillStyle = deg(ctx, -8, -8, 8, 8, '#fff7b0', '#ffc400'); ctx.fill(); trait(ctx, 1.8);
    ctx.fillStyle = 'rgb(255 255 255 / .8)'; ctx.fillRect(-3, -5, 2, 2);
    ctx.restore();
  }

  /* ---------- Personnage : aventurier à chapeau rouge, tunique, écharpe qui flotte ---------- */
  // j : {x, y, w, h, vx, vy, onGround, face, anim, hurt} ; sol : ordonnée du sol pour l'ombre (0 = pas d'ombre)
  function joueur(ctx, p, j, t, sol) {
    if (j.hurt > 0 && Math.floor(j.hurt * 12) % 2) return;
    var cx = j.x + j.w / 2, bas = j.y + j.h, marche = j.onGround && Math.abs(j.vx) > 5, cycle = j.anim / 6, jambe = marche ? Math.sin(cycle) * 4 : 0;
    var air = !j.onGround, etire = air ? Math.max(-0.12, Math.min(0.12, -j.vy / 4500)) : 0;
    if (sol) { var d = Math.max(0, Math.min(1, 1 - (sol - bas) / 90)); ctx.fillStyle = 'rgb(0 0 0 / ' + (0.22 * d) + ')'; ctx.beginPath(); ctx.ellipse(cx, sol + 1, 10 * (0.5 + d / 2), 2.6, 0, 0, 7); ctx.fill(); }
    ctx.save(); ctx.translate(cx, bas); ctx.scale(j.face * (1 - etire), 1 + etire);
    var bob = marche ? Math.abs(Math.sin(cycle)) * -1.2 : Math.sin(t * 2.5) * 0.4; // respiration / pas
    // écharpe qui flotte derrière
    var vent = (air ? 3 : marche ? 2 : 0.8), ey = -22 + bob;
    ctx.beginPath(); ctx.moveTo(-3, ey); ctx.quadraticCurveTo(-9, ey + Math.sin(t * 9) * vent, -15 - vent, ey + 3 + Math.sin(t * 9 + 1) * vent * 1.5);
    ctx.lineTo(-14 - vent, ey + 7 + Math.sin(t * 9 + 1) * vent * 1.5); ctx.quadraticCurveTo(-8, ey + 5 + Math.sin(t * 9) * vent, -3, ey + 4); ctx.closePath();
    ctx.fillStyle = '#ffe600'; ctx.fill(); trait(ctx, 1.4);
    // jambes et bottes
    ctx.fillStyle = '#1d2433';
    ctx.fillRect(-6 + jambe, -7 + bob * 0.3, 5, 7 - (air ? 2 : 0)); ctx.fillRect(1 - jambe, -7 + bob * 0.3, 5, 7 - (air ? 2 : 0));
    ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-7 + jambe, -3, 7, 3); ctx.fillRect(1 - jambe, -3, 7, 3);
    // bras arrière
    var br = marche ? Math.sin(cycle + Math.PI) * 4 : air ? -4 : 0;
    ctx.fillStyle = '#237a47'; ctx.fillRect(-9, -19 + bob + br * 0.3, 4, 9); ctx.fillStyle = '#f1c9a0'; ctx.fillRect(-9, -11 + bob + br * 0.3, 4, 3);
    // tunique
    rect(ctx, -9, -21 + bob, 18, 16, 5); ctx.fillStyle = deg(ctx, 0, -21, 0, -5, '#38b86c', '#237a47'); ctx.fill(); trait(ctx, 1.8);
    ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-9, -11 + bob, 18, 3); ctx.fillStyle = '#ffe600'; ctx.fillRect(-1.5, -11 + bob, 3, 3); // ceinture et boucle
    // bras avant
    var bf = marche ? Math.sin(cycle) * 4 : air ? -5 : 0;
    ctx.fillStyle = '#2f9e5b'; ctx.fillRect(5, -19 + bob + bf * 0.3, 4, 9); trait(ctx, 0.8); ctx.fillStyle = '#f1c9a0'; ctx.fillRect(5, -11 + bob + bf * 0.3, 4, 3);
    // tête
    ctx.beginPath(); ctx.arc(0, -25 + bob, 8, 0, 7); ctx.fillStyle = '#f1c9a0'; ctx.fill(); trait(ctx, 1.8);
    var clin = (t * 0.9 + j.x * 0.01) % 3.2 < 0.12;
    ctx.fillStyle = ENC; if (clin) ctx.fillRect(2, -25 + bob, 3.5, 1); else { ctx.fillRect(3, -27 + bob, 2, 3.2); ctx.fillStyle = '#fff'; ctx.fillRect(3.3, -27 + bob, 0.8, 1); }
    ctx.beginPath(); ctx.arc(4.5, -22 + bob, 1.2, 0.2, 2.9); trait(ctx, 0.9); // sourire
    ctx.fillStyle = 'rgb(255 120 120 / .45)'; ctx.beginPath(); ctx.arc(-1, -22 + bob, 1.8, 0, 7); ctx.fill(); // joue
    // chapeau rouge à plume
    ctx.beginPath(); ctx.ellipse(0, -30 + bob, 10.5, 3, 0, 0, 7); ctx.fillStyle = '#c91c20'; ctx.fill(); trait(ctx, 1.5);
    ctx.beginPath(); ctx.moveTo(-7, -30 + bob); ctx.quadraticCurveTo(-6, -38 + bob, 1, -38 + bob); ctx.quadraticCurveTo(7, -37 + bob, 7, -30 + bob); ctx.closePath();
    ctx.fillStyle = '#e3262a'; ctx.fill(); trait(ctx, 1.6);
    ctx.beginPath(); ctx.moveTo(-3, -36 + bob); ctx.quadraticCurveTo(-8, -43 + bob + Math.sin(t * 5), -13, -40 + bob + Math.sin(t * 5 + 1)); ctx.quadraticCurveTo(-8, -38 + bob, -3, -35 + bob);
    ctx.fillStyle = '#fff'; ctx.fill(); trait(ctx, 0.9); // plume
    ctx.restore();
  }

  /* ---------- Effets ---------- */
  // q : {x,y,vx,vy,vie,vie0,couleur,t,type:'carre'|'etincelle'}
  function particule(ctx, q) {
    var a = Math.max(0, Math.min(1, q.vie / (q.vie0 || 0.9)));
    ctx.globalAlpha = a;
    if (q.type === 'etincelle') {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q.couleur;
      ctx.beginPath(); ctx.moveTo(q.x, q.y - q.t * 1.6); ctx.lineTo(q.x + q.t * 0.4, q.y); ctx.lineTo(q.x, q.y + q.t * 1.6); ctx.lineTo(q.x - q.t * 0.4, q.y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(q.x - q.t * 1.6, q.y); ctx.lineTo(q.x, q.y + q.t * 0.4); ctx.lineTo(q.x + q.t * 1.6, q.y); ctx.lineTo(q.x, q.y - q.t * 0.4); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else { ctx.fillStyle = q.couleur; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.vie * 6); ctx.fillRect(-q.t / 2, -q.t / 2, q.t, q.t); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  // Poussières lumineuses qui flottent devant le décor (coordonnées de l'écran, parallaxe légère).
  function poussieres(ctx, p, W, H, cam, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 16; i++) {
      var x = ((alea(i) * W * 1.4 - cam * 0.6 + Math.sin(t * 0.6 + i) * 8) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
      var y = (alea(i + 40) * H * 0.8 + Math.sin(t * 0.5 + i * 2) * 10 + H * 0.05);
      ctx.fillStyle = c(p.h, 80, 85, 0.25 + 0.2 * Math.sin(t * 2 + i)); ctx.beginPath(); ctx.arc(x, y, 1 + alea(i + 70) * 1.2, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Coins sombres : donne de la profondeur à l'image entière.
  function vignette(ctx, W, H) {
    var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.75); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(20 10 30 / .28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  racine.MJAventureDessin = { sol: sol, trou: trou, marche: marche, caisse: caisse, barriere: barriere, etoile: etoile, joueur: joueur, particule: particule, poussieres: poussieres, vignette: vignette, POLICE: POLICE, ENC: ENC };
})(window);
