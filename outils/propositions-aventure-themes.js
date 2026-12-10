// Script de outils/propositions-aventure-themes.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function () {
  'use strict';
  var T = window.MJAventureThemes, W = 400, H = 240, G = 200;
  var $ = function (id) { return document.getElementById(id); };
  var themes = T.THEMES, teintes = T.TEINTES;
  var gardeT = {}, gardeC = {}, apercuTheme = 'chevalier', apercuTeinte = 'bleu', cam = 0, temps = 0, anim = null, derniere = 0;
  themes.forEach(function (t) { gardeT[t.id] = true; });
  teintes.forEach(function (t) { gardeC[t.id] = true; });
  var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit) $('animer').checked = false;

  // Construit les cartes (un canvas + une case à cocher chacune).
  function carte(conteneur, id, nom, garde, surChoix, surCoche) {
    var d = document.createElement('div'); d.className = 'carte'; d.dataset.id = id;
    d.innerHTML = '<canvas width="' + W * 2 + '" height="' + H * 2 + '" role="button" tabindex="0" aria-label="Aperçu : ' + nom + '"></canvas>' +
      '<label><input type="checkbox" checked> ' + nom + '</label>';
    var cv = d.querySelector('canvas'), cb = d.querySelector('input');
    cv.addEventListener('click', function () { surChoix(id); });
    cv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); surChoix(id); } });
    cb.addEventListener('change', function () { surCoche(id, cb.checked); });
    conteneur.appendChild(d);
    return d;
  }
  themes.forEach(function (t) {
    carte($('themes'), t.id, t.nom, true, function (id) { apercuTheme = id; maj(); }, function (id, v) { gardeT[id] = v; maj(); });
  });
  teintes.forEach(function (c) {
    carte($('teintes'), c.id, c.nom, true, function (id) { apercuTeinte = id; maj(); }, function (id, v) { gardeC[id] = v; maj(); });
  });

  // Un petit personnage et une caisse pour juger la lisibilité sur le décor.
  function scene(ctx, p) {
    ctx.fillStyle = p.terre; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = p.terreFonce; for (var dx = 10; dx < W - 6; dx += 26) ctx.fillRect(dx, G + 22 + (dx % 3) * 5, 5, 4);
    ctx.fillStyle = p.herbe; ctx.fillRect(0, G, W, 11);
    ctx.lineWidth = 2.25; ctx.strokeStyle = '#3b2a1e'; ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(W, G); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, G + 11); ctx.lineTo(W, G + 11); ctx.stroke();
    // caisse parchemin
    ctx.fillStyle = '#f6eedb'; ctx.beginPath(); ctx.rect(250, G - 84, 52, 30); ctx.fill(); ctx.lineWidth = 2.25; ctx.stroke();
    ctx.fillStyle = '#3b2a1e'; ctx.font = '800 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('7×8', 276, G - 68);
    // personnage
    var x = 70, y = G - 30;
    ctx.fillStyle = '#1d2433'; ctx.fillRect(x + 3, y + 24, 6, 6); ctx.fillRect(x + 11, y + 24, 6, 6);
    ctx.fillStyle = '#2f9e5b'; ctx.beginPath(); ctx.rect(x - 1, y + 10, 22, 15); ctx.fill(); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#f1c9a0'; ctx.beginPath(); ctx.arc(x + 10, y + 7, 8, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e3262a'; ctx.beginPath(); ctx.ellipse(x + 10, y + 2, 10, 5, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  }
  function dessiner(canvas, idTheme, idTeinte) {
    var ctx = canvas.getContext('2d'), classique = $('classique').checked;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    T.dessinerFond(ctx, W, H, G, cam, idTheme, idTeinte, classique, temps);
    scene(ctx, T.palette(idTeinte, classique));
  }
  function tout() {
    Array.prototype.forEach.call($('themes').children, function (d) { dessiner(d.querySelector('canvas'), d.dataset.id, apercuTeinte); });
    Array.prototype.forEach.call($('teintes').children, function (d) { dessiner(d.querySelector('canvas'), apercuTheme, d.dataset.id); });
  }
  function nom(liste, id) { return liste.filter(function (x) { return x.id === id; })[0].nom; }
  function texte() {
    var kt = themes.filter(function (t) { return gardeT[t.id]; }).map(function (t) { return t.nom; });
    var kc = teintes.filter(function (t) { return gardeC[t.id]; }).map(function (t) { return t.nom; });
    var c = $('commentaire').value.trim();
    return 'Aventure des multiplications — thèmes et teintes\nThèmes gardés (' + kt.length + ') : ' + (kt.join(', ') || 'aucun') +
      '\nThèmes écartés : ' + (themes.filter(function (t) { return !gardeT[t.id]; }).map(function (t) { return t.nom; }).join(', ') || 'aucun') +
      '\nTeintes gardées (' + kc.length + ') : ' + (kc.join(', ') || 'aucune') +
      '\nTeintes écartées : ' + (teintes.filter(function (t) { return !gardeC[t.id]; }).map(function (t) { return t.nom; }).join(', ') || 'aucune') +
      '\nSol : ' + ($('classique').checked ? 'vert classique' : 'de la couleur de la teinte') + (c ? '\nCommentaire : ' + c : '');
  }
  function maj() {
    Array.prototype.forEach.call($('themes').children, function (d) { d.classList.toggle('apercu', d.dataset.id === apercuTheme); });
    Array.prototype.forEach.call($('teintes').children, function (d) { d.classList.toggle('apercu', d.dataset.id === apercuTeinte); });
    $('n-themes').textContent = themes.filter(function (t) { return gardeT[t.id]; }).length;
    $('n-teintes').textContent = teintes.filter(function (t) { return gardeC[t.id]; }).length;
    $('nom-apercu-theme').textContent = nom(themes, apercuTheme);
    $('sortie').textContent = texte();
    tout();
  }
  function boucle(t) {
    if (!$('animer').checked) { anim = null; return; }
    var dt = Math.min(50, t - derniere); cam += dt * 0.06; temps += dt / 1000; derniere = t; tout(); anim = requestAnimationFrame(boucle);
  }
  function relancer() { if (anim) cancelAnimationFrame(anim); anim = null; derniere = performance.now(); if ($('animer').checked) anim = requestAnimationFrame(boucle); else tout(); }
  $('animer').addEventListener('change', relancer);
  $('classique').addEventListener('change', maj);
  $('commentaire').addEventListener('input', function () { $('sortie').textContent = texte(); });
  $('copier').addEventListener('click', function () {
    var txt = texte(), msg = $('copie-msg');
    function secours() { msg.textContent = 'Sélectionne le texte ci-dessous et copie-le.'; var r = document.createRange(); r.selectNodeContents($('sortie')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    try { navigator.clipboard.writeText(txt).then(function () { msg.textContent = 'Copié ! Colle-le dans la discussion.'; }, secours); } catch (e) { secours(); }
  });
  $('version').addEventListener('click', function () { $('dlg').showModal(); });
  $('dlg-fermer').addEventListener('click', function () { $('dlg').close(); });
  maj(); relancer();
})();
