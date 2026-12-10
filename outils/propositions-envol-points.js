// Script de outils/propositions-envol-points.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function () {
  'use strict';
  var VERSION = '1.0';
  var P0 = 6, OBJECTIF = 24; // démo : 6 points avant le tour, objectif 24

  // ---------- Aventures : une forme par aventure (flamme et pierre demandées ; les autres, hypothèses à valider) ----------
  var AVENTURES = [
    { id: 'prehistoire', nom: 'Préhistoire', titre: 'Silex trouvés', forme: 'f-flamme', label: 'Flamme' },
    { id: 'mayas', nom: 'Mayas', titre: 'Pierres taillées', forme: 'f-pierre-maya', label: 'Pierre taillée' },
    { id: 'viking', nom: 'Viking', titre: 'Troncs coupés', forme: 'f-tronc', label: 'Tronc' },
    { id: 'chevalier', nom: 'Chevalier', titre: 'Épées forgées', forme: 'f-epee', label: 'Épée' },
    { id: 'savane', nom: 'Savane', titre: 'Gazelles chassées', forme: 'f-gazelle', label: 'Gazelle' },
    { id: 'egypte', nom: 'Égypte', titre: 'Blocs hissés', forme: 'f-bloc-egypte', label: 'Bloc de grès' },
    { id: 'chine', nom: 'Chine', titre: 'Briques posées', forme: 'f-brique', label: 'Brique' },
    { id: 'far-west', nom: 'Far West', titre: 'Rails posés', forme: 'f-rail', label: 'Rail' },
    { id: 'druides', nom: 'Druides', titre: 'Menhirs dressés', forme: 'f-menhir', label: 'Menhir' },
    { id: 'incas', nom: 'Incas', titre: 'Pierres ajustées', forme: 'f-pierre-inca', label: 'Pierre ajustée' }
  ];

  // ---------- Réglages : valeurs proposées, puis valeurs de départ de A et B ----------
  var REGLAGES = [
    { id: 'layout', nom: 'Disposition au centre', options: [['tas', 'En tas'], ['ligne', 'En ligne'], ['cercle', 'En cercle']] },
    { id: 'taille', nom: 'Taille au centre (% du plateau)', options: [['12', '12 %'], ['16', '16 %'], ['20', '20 %'], ['26', '26 %'], ['32', '32 %']] },
    { id: 'fin', nom: 'Taille à l’arrivée (% de l’image)', options: [['14', '14 %'], ['22', '22 %'], ['30', '30 %'], ['40', '40 %']] },
    { id: 'pause', nom: 'Pause au centre', options: [['0', 'Aucune'], ['200', '0,2 s'], ['450', '0,45 s'], ['800', '0,8 s']] },
    { id: 'ecart', nom: 'Écart entre deux formes', options: [['0', 'Toutes ensemble'], ['60', '0,06 s'], ['130', '0,13 s'], ['250', '0,25 s'], ['400', '0,4 s']] },
    { id: 'duree', nom: 'Durée du vol d’une forme', options: [['600', '0,6 s'], ['800', '0,8 s'], ['1000', '1 s'], ['1300', '1,3 s'], ['2000', '2 s']] },
    { id: 'courbe', nom: 'Courbe du trajet', options: [['0', 'Droit'], ['8', 'Légère'], ['15', 'Moyenne'], ['25', 'Forte']] },
    { id: 'spirale', nom: 'Spirale autour de l’image', options: [['0', 'Aucune'], ['0.25', '¼ de tour'], ['0.5', '½ tour'], ['0.75', '¾ de tour'], ['1', '1 tour']] },
    { id: 'rotation', nom: 'Rotation de la forme en vol', options: [['0', 'Aucune'], ['0.5', '½ tour'], ['1', '1 tour'], ['2', '2 tours']] },
    { id: 'ease', nom: 'Rythme du vol', options: [['in', 'Part doucement, finit vite'], ['inout', 'Doux au départ et à l’arrivée'], ['out', 'Part vite, finit doucement'], ['lin', 'Régulier']] },
    { id: 'arrivee', nom: 'À l’arrivée dans l’image', options: [['fond', 'Se fond dans l’image'], ['eclat', 'Se fond avec un éclat'], ['reste', 'Reste un instant dans l’image']] },
    { id: 'compteur', nom: 'Le comptage des points', options: [['chaque', 'Monte à chaque arrivée'], ['fin', 'Monte d’un coup à la dernière']] }
  ];
  var DEPART = {
    A: { layout: 'tas', taille: '20', fin: '22', pause: '200', ecart: '130', duree: '1000', courbe: '15', spirale: '0', rotation: '0.5', ease: 'inout', arrivee: 'eclat', compteur: 'chaque' },
    B: { layout: 'cercle', taille: '16', fin: '30', pause: '450', ecart: '0', duree: '1000', courbe: '0', spirale: '0.5', rotation: '1', ease: 'in', arrivee: 'reste', compteur: 'fin' }
  };
  var NOMS = { A: 'Cascade (une par une, comme les étoiles)', B: 'Tourbillon (toutes ensemble, en spirale)' };
  var DEVISES = {
    A: 'Les formes se posent en tas au centre, puis partent l’une après l’autre en arc et se fondent dans l’image avec un éclat ; le comptage monte à chaque arrivée.',
    B: 'Les formes se posent en cercle, attendent un peu, puis foncent toutes ensemble en spirale et restent un instant dans l’image ; le comptage monte d’un coup.'
  };

  // ---------- Rythmes ----------
  var EASE = {
    in: function (t) { return Math.pow(t, 2.2); },
    out: function (t) { return 1 - Math.pow(1 - t, 2.2); },
    inout: function (t) { return t * t * (3 - 2 * t); },
    lin: function (t) { return t; }
  };

  // ---------- État des deux côtés ----------
  var cotes = {};
  ['A', 'B'].forEach(function (k) { cotes[k] = { r: Object.assign({}, DEPART[k]), anims: [], timers: [], els: [], vues: 0, debounce: 0 }; });
  var reduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function el(id) { return document.getElementById(id); }
  function aventure() { return AVENTURES[+el('aventure').value]; }
  function nbPoints() { return +el('points').value; }
  function lib(g, v) { var o = g.options.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }

  // ---------- Construction de la page ----------
  function construireCote(k) {
    var s = el('cote-' + k);
    // Ordre : titre, plateau (toujours en vue), bouton Rejouer, puis les réglages juste dessous.
    var h = '<h2 id="titre-' + k + '"><span class="pastille" aria-hidden="true">' + k + '</span> ' + NOMS[k] + '</h2><p class="devise">' + DEVISES[k] + '</p>' +
      '<div class="cadre"><div class="plateau" role="img" aria-label="Plateau de jeu miniature">' +
      '<div class="points-plateau"><div class="construction" role="img"></div><div class="points-textes">' +
      '<p class="points-titre"></p><p class="points-valeur"><span class="pts">0</span><span class="points-sur"> / ' + OBJECTIF + '</span></p>' +
      '<div class="jauge"><span></span></div></div></div><div class="couche"></div></div></div>' +
      '<div class="barre"><button type="button" class="action principal" data-rejouer>▶ Rejouer ' + k + '</button><p class="info" role="status"></p></div>' +
      '<h3 class="titre-reglages">Réglages de ' + k + '</h3><div class="reglages">';
    REGLAGES.forEach(function (g) {
      h += '<label>' + g.nom + '<select data-reglage="' + g.id + '">';
      g.options.forEach(function (o) { h += '<option value="' + o[0] + '"' + (cotes[k].r[g.id] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; });
      h += '</select></label>';
    });
    h += '</div>';
    s.innerHTML = h;
    s.addEventListener('change', function (e) {
      var id = e.target.getAttribute('data-reglage');
      if (!id) return;
      cotes[k].r[id] = e.target.value;
      clearTimeout(cotes[k].debounce);
      cotes[k].debounce = setTimeout(function () { jouer(k); }, 250);
    });
    s.addEventListener('click', function (e) { if (e.target.closest('[data-rejouer]')) jouer(k); });
  }

  function remplirAventure(k) {
    var s = el('cote-' + k), av = aventure();
    s.querySelector('.construction').innerHTML = window.Constructions.svg(av.id);
    s.querySelector('.points-titre').textContent = av.titre;
    cotes[k].vues = window.Constructions.etapesVisibles(av.id, P0, OBJECTIF);
    afficher(k, P0, false);
  }

  // Compteur, jauge et construction pour p points. Les étapes nouvelles sont posées avec leur petite animation.
  function afficher(k, p, anime) {
    var s = el('cote-' + k), c = cotes[k], av = aventure();
    s.querySelector('.pts').textContent = p;
    s.querySelector('.jauge span').style.width = Math.min(100, p / OBJECTIF * 100) + '%';
    var vues = window.Constructions.etapesVisibles(av.id, p, OBJECTIF);
    s.querySelectorAll('.construction .etape').forEach(function (g, i) {
      var vis = i < vues;
      g.classList.toggle('vue', vis);
      if (!vis) g.classList.remove('nouvelle');
      else if (anime && i >= c.vues && !reduit.matches) g.classList.add('nouvelle');
    });
    c.vues = vues;
    s.querySelector('.construction').setAttribute('aria-label', 'Construction : ' + vues + ' étape' + (vues > 1 ? 's' : ''));
  }

  function impulsion(k) {
    var s = el('cote-' + k), cons = s.querySelector('.construction'), pv = s.querySelector('.points-valeur');
    if (reduit.matches) return;
    cons.classList.remove('recoit'); pv.classList.remove('gagne'); void cons.offsetWidth;
    cons.classList.add('recoit'); pv.classList.add('gagne');
  }

  function nettoyer(k) {
    var c = cotes[k], s = el('cote-' + k);
    c.timers.forEach(clearTimeout); c.timers = [];
    c.anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* déjà finie */ } }); c.anims = [];
    c.els.forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); }); c.els = [];
    s.querySelector('.couche').innerHTML = '';
    s.querySelector('.construction').classList.remove('recoit');
    s.querySelector('.points-valeur').classList.remove('gagne');
    s.querySelectorAll('.construction .etape').forEach(function (g) { g.classList.remove('nouvelle'); });
  }

  // ---------- Disposition des formes au centre ----------
  // Renvoie la taille (réduite si besoin pour tenir dans le plateau) et les positions relatives au centre.
  function disposer(mode, N, taille, bw, bh) {
    var P = [], i, a, R;
    if (N === 1) P = [{ x: 0, y: 0 }];
    else if (mode === 'ligne') { for (i = 0; i < N; i++) P.push({ x: (i - (N - 1) / 2) * taille * 1.05, y: 0 }); }
    else if (mode === 'cercle') {
      R = Math.max(taille * 0.62, taille * N / (2 * Math.PI));
      for (i = 0; i < N; i++) { a = -Math.PI / 2 + i * 2 * Math.PI / N; P.push({ x: R * Math.cos(a), y: R * Math.sin(a) }); }
    } else { for (i = 0; i < N; i++) { a = i * 2.39996; R = taille * 0.34 * Math.sqrt(i); P.push({ x: R * Math.cos(a), y: R * Math.sin(a) }); } }
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    P.forEach(function (p) { x0 = Math.min(x0, p.x - taille / 2); x1 = Math.max(x1, p.x + taille / 2); y0 = Math.min(y0, p.y - taille / 2); y1 = Math.max(y1, p.y + taille / 2); });
    var f = Math.min(1, bw * 0.9 / (x1 - x0), bh * 0.8 / (y1 - y0));
    P.forEach(function (p) { p.x *= f; p.y *= f; });
    return { taille: taille * f, pos: P };
  }

  function secondes(ms) { return (ms / 1000).toFixed(1).replace('.', ','); }

  // ---------- L'animation ----------
  function jouer(k) {
    var c = cotes[k], r = c.r, s = el('cote-' + k);
    nettoyer(k);
    var av = aventure(), N = nbPoints();
    remplirAventure(k);
    var plateau = s.querySelector('.plateau'), couche = s.querySelector('.couche');
    var pb = plateau.getBoundingClientRect(), cb = s.querySelector('.construction').getBoundingClientRect();
    if (!pb.width || !cb.width) return;
    // Les mesures du plateau sont faites sans la bordure : la couche des formes est dans la zone intérieure.
    var cl = couche.getBoundingClientRect();
    var bw = cl.width, bh = cl.height, cx = bw / 2, cy = bh / 2;
    var tx = cb.left + cb.width / 2 - cl.left, ty = cb.top + cb.height / 2 - cl.top;
    var fin = +r.fin / 100 * cb.width;
    var dis = disposer(r.layout, N, +r.taille / 100 * bw, bw, bh);
    var dur = +r.duree, pause = +r.pause, ecart = +r.ecart, POP = 80, POPD = 260;
    var debutVol = POP * (N - 1) + POPD + pause;
    var total = debutVol + (N - 1) * ecart + dur;
    s.querySelector('.info').textContent = 'De la pose au dernier arrivé : ' + secondes(total) + ' s (vol d’une forme : ' + secondes(dur) + ' s).';
    var dessous = r.layout === 'tas'; // en tas, la forme du dessus part la première
    var pts = P0, arrivees = 0;
    var ease = EASE[r.ease], arc = +r.courbe / 100 * bw, spir = +r.spirale, rot = +r.rotation;
    var espace = Math.min(fin * 0.8, cb.width * 0.8 / N);

    // Fondu puis retrait de l'élément (rien ne reste dans la page une fois l'animation finie).
    function fondre(x, ms) {
      var a = x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
      a.onfinish = function () { if (x.parentNode) x.parentNode.removeChild(x); };
      c.anims.push(a);
    }
    function terminer() {
      if (r.arrivee === 'reste') {
        c.timers.push(setTimeout(function () {
          c.els.forEach(function (x) { fondre(x, 220); });
        }, 450));
      }
    }
    function arrive(i, x, bx, by) {
      arrivees++;
      if (r.compteur === 'chaque') { pts++; afficher(k, pts, true); impulsion(k); }
      else if (arrivees === N) { pts = P0 + N; afficher(k, pts, true); impulsion(k); }
      else if (arrivees === 1) impulsion(k);
      if (x && r.arrivee !== 'reste') fondre(x, 180);
      if (x && r.arrivee === 'eclat') {
        var e = document.createElement('div');
        e.className = 'eclat'; e.style.cssText = 'left:' + (bx - fin * 0.6) + 'px;top:' + (by - fin * 0.6) + 'px;width:' + fin * 1.2 + 'px;height:' + fin * 1.2 + 'px';
        couche.appendChild(e); c.els.push(e);
        var ae = e.animate([{ transform: 'scale(.3)', opacity: .95 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
        ae.onfinish = function () { if (e.parentNode) e.parentNode.removeChild(e); };
        c.anims.push(ae);
      }
      if (arrivees === N) terminer();
    }

    for (var i = 0; i < N; i++) (function (i) {
      var rang = dessous ? N - 1 - i : i; // ordre de départ
      var cible = { x: tx + (r.arrivee === 'reste' ? (rang - (N - 1) / 2) * espace : 0), y: ty };
      if (reduit.matches) { c.timers.push(setTimeout(function () { arrive(i, null, cible.x, cible.y); }, 200 + rang * ecart)); return; }
      var tailleF = dis.taille, sx = cx + dis.pos[i].x, sy = cy + dis.pos[i].y;
      var x = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      x.setAttribute('class', 'forme'); x.setAttribute('aria-hidden', 'true');
      x.setAttribute('viewBox', '0 0 48 48');
      x.innerHTML = '<use href="#' + av.forme + '"/>';
      x.style.cssText = 'left:' + (sx - tailleF / 2) + 'px;top:' + (sy - tailleF / 2) + 'px;width:' + tailleF + 'px;height:' + tailleF + 'px;z-index:' + (dessous ? i : N - i);
      couche.appendChild(x); c.els.push(x);
      // 1. la forme se pose au centre (petit rebond)
      c.anims.push(x.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: POPD, delay: i * POP, easing: 'ease-out', fill: 'both' }));
      // 2. elle vole vers l'image en rétrécissant (courbe, spirale et rotation selon les réglages)
      var v0x = sx - cible.x, v0y = sy - cible.y, len = Math.hypot(v0x, v0y) || 1, nx = -v0y / len, ny = v0x / len;
      var finScale = fin / tailleF, kf = [], n = 32, j;
      for (j = 0; j <= n; j++) {
        var u = j / n, e = ease(u), px = v0x * (1 - e), py = v0y * (1 - e);
        if (spir) { var an = spir * 2 * Math.PI * e, co = Math.cos(an), si = Math.sin(an), qx = px * co - py * si; py = px * si + py * co; px = qx; }
        var h = arc * Math.sin(Math.PI * e); px += nx * h; py += ny * h;
        // La forme reste toujours dans le plateau (la spirale autour d'une image située dans un coin sortirait sinon).
        var demi = tailleF * (1 + (finScale - 1) * e) / 2;
        px = Math.max(demi - cible.x, Math.min(bw - demi - cible.x, px)); py = Math.max(demi - cible.y, Math.min(bh - demi - cible.y, py));
        kf.push({ transform: 'translate(' + (cible.x + px - sx).toFixed(1) + 'px,' + (cible.y + py - sy).toFixed(1) + 'px) rotate(' + (rot * 360 * e).toFixed(1) + 'deg) scale(' + (1 + (finScale - 1) * e).toFixed(4) + ')', offset: u });
      }
      var vol = x.animate(kf, { duration: dur, delay: debutVol + rang * ecart, easing: 'linear', fill: 'forwards' });
      vol.onfinish = function () { arrive(i, x, cible.x, cible.y); };
      c.anims.push(vol);
    })(i);
    if (reduit.matches) s.querySelector('.info').textContent += ' (Mouvement réduit demandé par l’appareil : seuls les points montent.)';
  }

  // ---------- Les 10 formes ----------
  function construireFormes() {
    el('grille-formes').innerHTML = AVENTURES.map(function (a, i) {
      return '<div class="carte-forme"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#' + a.forme + '"/></svg><strong>' + a.nom + '</strong><span>' + a.label + '</span>' +
        '<label><input type="checkbox" data-forme="' + i + '"> À refaire</label></div>';
    }).join('');
  }

  // ---------- Copier mes choix ----------
  function resume(k) {
    return REGLAGES.map(function (g) { return '  - ' + g.nom + ' : ' + lib(g, cotes[k].r[g.id]); }).join('\n');
  }
  el('copier').addEventListener('click', function () {
    var garde = document.querySelector('input[name=garde]:checked').value;
    var refaire = Array.prototype.map.call(document.querySelectorAll('[data-forme]:checked'), function (b) { var a = AVENTURES[+b.getAttribute('data-forme')]; return a.nom + ' (' + a.label + ')'; });
    var txt = 'Envol des points — mes choix (page v' + VERSION + ')\nJe garde : ' + garde +
      '\n\nProposition A — ' + NOMS.A + ' :\n' + resume('A') + '\n\nProposition B — ' + NOMS.B + ' :\n' + resume('B') +
      '\n\nFormes à refaire : ' + (refaire.length ? refaire.join(', ') : 'aucune') +
      '\n\nRemarques : ' + (el('remarques').value.trim() || '(aucune)');
    var etat = el('copie-etat');
    function secours() {
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      etat.textContent = ok ? 'Copié ! Colle-le dans la discussion.' : 'Copie impossible ici : le texte est dans la case ci-dessus, copie-le à la main.';
      if (!ok) el('remarques').value = txt;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { etat.textContent = 'Copié ! Colle-le dans la discussion.'; }, secours);
    else secours();
  });

  // ---------- Version ----------
  el('version').addEventListener('click', function () { el('historique').showModal(); });

  // ---------- Démarrage ----------
  AVENTURES.forEach(function (a, i) { var o = document.createElement('option'); o.value = i; o.textContent = a.nom + ' — ' + a.label.toLowerCase(); el('aventure').appendChild(o); });
  function tout() { ['A', 'B'].forEach(jouer); }
  el('aventure').addEventListener('change', tout);
  el('points').addEventListener('change', tout);
  el('ecran').addEventListener('change', function () {
    document.querySelectorAll('.cadre').forEach(function (c) { c.style.setProperty('--lp', el('ecran').value + 'px'); });
    tout();
  });
  el('rejouer-tout').addEventListener('click', tout);
  ['A', 'B'].forEach(construireCote);
  construireFormes();
  ['A', 'B'].forEach(remplirAventure);
  window.addEventListener('load', function () { setTimeout(tout, 300); });
  var attente; window.addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(function () { ['A', 'B'].forEach(function (k) { nettoyer(k); remplirAventure(k); }); }, 200); });
  window.AnimationPoints = { cotes: cotes, jouer: jouer }; // pour les tests automatiques
})();
