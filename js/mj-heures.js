// Mini-jeu « Lire l'heure » (v11.19, demande du 10/12/2026, backlog lignes 699 à 701).
// Un cadran d'horloge (le cadran « Classique » choisi par l'utilisateur le 10/12/2026 : fond blanc, graduations, aiguille des heures
// bleue, aiguille des minutes sombre, épaisseur 2) et 10 niveaux de difficulté croissante. À chaque niveau : 10 questions à 4 réponses,
// une seule bonne ; selon le niveau, les réponses sont des heures écrites, des cadrans ou des durées.
//   1 heures pile · 2 demi-heures · 3 quarts d'heure · 4 minutes de 5 en 5 · 5 minute exacte · 6 ajouter des minutes ·
//   7 avancer et reculer · 8 durées entre deux cadrans · 9 heures et minutes · 10 expert (minutes exactes, heures sur 24 h, tout mélangé).
// Pas de chronomètre (on apprend à lire l'heure, pas à aller vite) : la bonne réponse passe en vert, une mauvaise en rouge, une courte
// explication s'affiche et le joueur touche « Suivant » quand il veut. Fin de partie : score sur 10 ; le mode Mini-jeux (js/minijeux.js)
// donne ses 10 étoiles et propose « Rejouer ». Aucun score n'est enregistré dans la base.
// Le mode Mini-jeux lance ce module : window.MJHeures.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var NB = 10; // questions par partie
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[rnd(0, a.length - 1)]; }
  function melanger(l) { var a = l.slice(), j, t; for (var i = a.length - 1; i > 0; i--) { j = rnd(0, i); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- Écriture des heures et des durées ----------
  // t = minutes depuis minuit (0 à 1439). Sur 12 h : « 3 h », « 3 h 05 » ; sur 24 h (niveau 10) : « 15 h 05 ».
  function heure(t, h24) { var h = Math.floor(t / 60) % 24, m = t % 60; if (!h24) { h %= 12; if (h === 0) h = 12; } return m === 0 ? h + ' h' : h + ' h ' + pad(m); }
  function duree(d) { if (d < 60) return d + ' min'; var h = Math.floor(d / 60), m = d % 60; return m ? h + ' h ' + pad(m) : h + ' h'; }

  // ---------- Le cadran « Classique » (SVG, viewBox -100 à 100) ----------
  function cadran(t) {
    var s = '<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false"><circle r="94" fill="#fff" stroke="#1d2433" stroke-width="3"/>', i, a;
    for (i = 0; i < 60; i++) {
      var gros = i % 5 === 0, r1 = gros ? 80 : 84;
      a = i * Math.PI / 30;
      s += '<line x1="' + (Math.sin(a) * r1).toFixed(2) + '" y1="' + (-Math.cos(a) * r1).toFixed(2) + '" x2="' + (Math.sin(a) * 88).toFixed(2) + '" y2="' + (-Math.cos(a) * 88).toFixed(2) +
        '" stroke="#1d2433" stroke-width="' + (gros ? 2.2 : 0.9) + '" stroke-linecap="round" opacity="' + (gros ? 1 : 0.7) + '"/>';
    }
    for (i = 1; i <= 12; i++) {
      a = i * Math.PI / 6;
      s += '<text x="' + (Math.sin(a) * 68).toFixed(2) + '" y="' + (-Math.cos(a) * 68).toFixed(2) + '" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="700" fill="#1d2433" font-family="system-ui,sans-serif">' + i + '</text>';
    }
    var m = t % 60, h = Math.floor(t / 60) % 12, ha = (h * 30 + m * 0.5) * Math.PI / 180, ma = m * 6 * Math.PI / 180;
    function aiguille(an, long, arriere, ep, c) {
      return '<line x1="' + (-Math.sin(an) * arriere).toFixed(2) + '" y1="' + (Math.cos(an) * arriere).toFixed(2) + '" x2="' + (Math.sin(an) * long).toFixed(2) + '" y2="' + (-Math.cos(an) * long).toFixed(2) + '" stroke="' + c + '" stroke-width="' + ep + '" stroke-linecap="round"/>';
    }
    return s + aiguille(ha, 44, 8, 7.4, '#3b6cf6') + aiguille(ma, 76, 10, 4.7, '#1d2433') + '<circle r="6" fill="#1d2433"/><circle r="1.6" fill="#fff"/></svg>';
  }

  // ---------- Les 10 niveaux ----------
  // step : pas des heures lues ; bstep : pas de l'heure de départ ; dmax / dstep : plus grande durée et pas des durées ;
  // clocks : part des questions dont les réponses sont des cadrans (au lieu d'heures écrites) ; h24 : heures écrites sur 24 h.
  var NIVEAUX = [null,
    { nom: 'Heures pile', desc: '3 h, 8 h, 12 h…', step: 60, types: ['read', 'set'] },
    { nom: 'Demi-heures', desc: '3 h 30, 8 h 30…', step: 30, types: ['read', 'set'] },
    { nom: 'Quarts d’heure', desc: 'et quart, moins le quart', step: 15, types: ['read', 'set'] },
    { nom: 'Minutes de 5 en 5', desc: 'Compter les minutes sur le cadran', step: 5, types: ['read', 'set'] },
    { nom: 'Minute exacte', desc: 'Toutes les minutes de 1 à 59', step: 1, types: ['read', 'set'] },
    { nom: 'Ajouter des minutes', desc: 'Dans 10 min, dans 25 min…', step: 5, bstep: 15, types: ['add'], dmax: 30, dstep: 5, clocks: 0 },
    { nom: 'Avancer, reculer', desc: 'Plus ou moins des minutes', step: 5, bstep: 5, types: ['add', 'sub'], dmax: 55, dstep: 5, clocks: 0.5 },
    { nom: 'Durées', desc: 'Combien de temps entre deux heures ?', step: 5, bstep: 5, types: ['dur', 'dur', 'end'], dmax: 175, dstep: 5, clocks: 0.4 },
    { nom: 'Heures et minutes', desc: 'Ajouter 1 h 20, retirer 45 min…', step: 5, bstep: 5, types: ['add', 'sub', 'end', 'dur'], dmax: 240, dstep: 5, clocks: 0.5 },
    { nom: 'Expert', desc: 'Minutes exactes, heures sur 24 h', step: 1, bstep: 1, types: ['read', 'set', 'add', 'sub', 'end', 'dur'], dmax: 300, dstep: 1, clocks: 0.4, h24: true }
  ];

  // Choisit 3 mauvaises réponses plausibles, toutes différentes de la bonne et entre elles (kf : clé d'unicité).
  function choisir(bonne, prio, cands, kf, remplir, valide) {
    var res = [bonne], vu = {}, liste = prio.concat(melanger(cands)), i, c, g = 0;
    vu[kf(bonne)] = 1;
    for (i = 0; i < liste.length && res.length < 4; i++) { c = liste[i]; if (valide(c) && !vu[kf(c)]) { vu[kf(c)] = 1; res.push(c); } }
    while (res.length < 4 && g++ < 300) { c = remplir(); if (valide(c) && !vu[kf(c)]) { vu[kf(c)] = 1; res.push(c); } }
    return res;
  }
  function decalages(pas) { return pas === 1 ? [1, 2, 5, 10, 60] : pas === 5 ? [5, 10, 15, 30, 60] : pas === 15 ? [15, 30, 45, 60] : pas === 30 ? [30, 60, 90] : [60, 120, 180]; }
  function voisines(t, pas) { var c = []; decalages(pas).forEach(function (x) { c.push(mod(t + x, 1440), mod(t - x, 1440)); }); return c; }
  // Erreur classique : lire l'aiguille des minutes comme celle des heures (3 h 25 → 5 h 15).
  function inversee(t, pas) {
    var h = Math.floor(t / 60) % 12, m = t % 60;
    if (m % 5 !== 0) return [];
    var nh = m / 5, nm = h * 5; if (nh === 0) nh = 12;
    var v = nh * 60 + nm;
    return (v % pas === 0 && v !== t % 720) ? [mod(v, 1440)] : [];
  }
  function cle12(t) { return mod(t, 720); } // un cadran ne distingue pas le matin de l'après-midi

  // Une question : { type, html, shown:[{t, l}], answers:[{k:'t'|'c'|'d', v}], ok (rang de la bonne), expl }.
  function question(niveau) {
    var c = NIVEAUX[niveau], type = pick(c.types), pas = c.step, h24 = !!c.h24, q = { type: type, shown: [], answers: [] }, t, d, ds = c.dstep, bs = c.bstep || pas;
    function avant(b) { return h24 ? 'Il est <b>' + heure(b, true) + '</b>. ' : ''; }
    if (type === 'read' || type === 'set') {
      t = rnd(0, Math.floor(1439 / pas)) * pas;
      var ts = choisir(t, inversee(t, pas), voisines(t, pas), cle12, function () { return rnd(0, Math.floor(1439 / pas)) * pas; }, function () { return true; });
      q.answers = melanger(ts).map(function (v) { return { k: type === 'read' ? 't' : 'c', v: v }; });
      if (type === 'read') { q.html = 'Quelle heure est-il ?'; q.shown = [{ t: t }]; q.expl = 'Il est ' + heure(t, h24) + '.'; }
      else { q.html = 'Quel cadran indique <b>' + heure(t, h24) + '</b> ?'; q.expl = 'Le bon cadran indique ' + heure(t, h24) + '.'; }
      q.ok = q.answers.findIndex(function (a) { return a.v === t; });
      return q;
    }
    if (type === 'dur') {
      var b = rnd(0, Math.floor(1439 / bs)) * bs, fin;
      d = rnd(1, Math.floor(c.dmax / ds)) * ds;
      fin = mod(b + d, 1440);
      q.shown = [{ t: b, l: 'Début' }, { t: fin, l: 'Fin' }];
      q.html = h24 ? 'Combien de temps s’est-il écoulé entre ces deux heures ? <small>(début : ' + heure(b, true) + ')</small>' : 'Combien de temps s’est-il écoulé entre ces deux heures ?';
      var cd = [];
      decalages(ds === 1 ? 1 : 5).forEach(function (x) { cd.push(d + x, d - x); });
      if (d > 60) cd.push(d - 60, d + 60);
      var rd = choisir(d, [], cd, function (x) { return x; }, function () { return rnd(1, Math.floor(c.dmax / ds) + 2) * ds; }, function (x) { return x > 0 && x % ds === 0; });
      q.answers = melanger(rd).map(function (v) { return { k: 'd', v: v }; });
      q.ok = q.answers.findIndex(function (a) { return a.v === d; });
      q.expl = 'De ' + heure(b, h24) + ' à ' + heure(fin, h24) + ', il s’est écoulé ' + duree(d) + '.';
      return q;
    }
    // add / sub / end : on part de l'heure d'un cadran
    var base = rnd(0, Math.floor(1439 / bs)) * bs, sens = type === 'sub' ? -1 : 1, bonne, dtxt;
    d = rnd(1, Math.floor(c.dmax / ds)) * ds;
    bonne = mod(base + sens * d, 1440);
    dtxt = duree(d);
    q.shown = [{ t: base }];
    if (type === 'add') q.html = avant(base) + 'Quelle heure sera-t-il dans <b>' + dtxt + '</b> ?';
    else if (type === 'sub') q.html = avant(base) + 'Quelle heure était-il il y a <b>' + dtxt + '</b> ?';
    else q.html = 'Un film commence à l’heure du cadran' + (h24 ? ' (' + heure(base, true) + ')' : '') + '. Il dure <b>' + dtxt + '</b>. À quelle heure finit-il ?';
    var cd2 = [];
    decalages(ds === 1 ? 1 : 5).forEach(function (x) { cd2.push(mod(bonne + x, 1440), mod(bonne - x, 1440)); });
    if (d >= 60) cd2.push(mod(base + sens * (d % 60), 1440), mod(base + sens * (d - 60), 1440)); // oubli des heures
    var as = choisir(bonne, [mod(base - sens * d, 1440)], cd2, cle12, function () { return rnd(0, Math.floor(1439 / bs)) * bs; }, function () { return true; }); // sens inverse en premier
    var genre = Math.random() < c.clocks ? 'c' : 't';
    q.answers = melanger(as).map(function (v) { return { k: genre, v: v }; });
    q.ok = q.answers.findIndex(function (a) { return a.v === bonne; });
    q.expl = heure(base, h24) + (sens > 0 ? ' + ' : ' − ') + dtxt + ' = ' + heure(bonne, h24) + '.';
    return q;
  }
  // Une partie : NB questions de ce niveau, sans doublon.
  function partie(niveau) {
    var l = [], g, q, sig;
    for (var k = 0; k < NB; k++) {
      g = 0;
      do {
        q = question(niveau);
        sig = q.type + JSON.stringify(q.answers.map(function (a) { return a.v; })) + JSON.stringify(q.shown.map(function (s) { return s.t; }));
      } while (g++ < 20 && l.some(function (p) { return p.sig === sig; }));
      q.sig = sig; l.push(q);
    }
    return l;
  }

  // ---------- Interface ----------
  var dernier = 1; // niveau gardé pour « Rejouer »
  var courant = null; // partie en cours (tests)

  function monter(hote, opts) {
    opts = opts || {};
    var vivant = true, p = null;

    function choix() {
      var h = '<section class="mjh mjh-choix"><fieldset class="defi-choix"><legend>Niveau (1 à 10)</legend><div class="packs quiz-niveaux">';
      for (var n = 1; n <= 10; n++) h += '<label class="pack"><input type="radio" name="mjh-niveau" value="' + n + '"' + (n === dernier ? ' checked' : '') + '><span>' + n + '</span></label>';
      h += '</div></fieldset><p class="quiz-info" id="mjh-info" role="status"></p><button type="button" class="btn btn-principal" id="mjh-lancer">Valider</button></section>';
      hote.innerHTML = h;
      info();
    }
    function info() { var e = hote.querySelector('#mjh-info'); if (e) e.textContent = 'Niveau ' + dernier + ' : ' + NIVEAUX[dernier].nom + ' · ' + NIVEAUX[dernier].desc + ' · ' + NB + ' questions'; }
    hote.addEventListener('change', function (e) {
      if (p || e.target.name !== 'mjh-niveau') return;
      dernier = Number(e.target.value) || 1; info();
    });
    hote.addEventListener('click', function (e) {
      if (!p && e.target.closest('#mjh-lancer')) demarrer();
      else if (p && e.target.closest('.mjh-rep .mjh-bouton')) repondre(Number(e.target.closest('.mjh-bouton').dataset.i));
      else if (p && e.target.closest('#mjh-suite')) suite();
    });

    function demarrer() {
      var r = hote.querySelector('input[name="mjh-niveau"]:checked'); dernier = r ? Number(r.value) : dernier;
      p = { niveau: dernier, qs: partie(dernier), k: 0, score: 0, verrou: false };
      courant = p;
      afficher();
    }
    function afficher() {
      var q = p.qs[p.k], h = '<section class="mjh mjh-jeu"><div class="mjh-haut"><span class="mjh-num">Question ' + (p.k + 1) + ' / ' + NB + '</span><span class="mjh-niv">Niveau ' + p.niveau + '</span></div>' +
        '<p class="mjh-consigne">' + q.html + '</p><div class="mjh-vus' + (q.shown.length > 1 ? ' deux' : '') + '">';
      q.shown.forEach(function (s) { h += '<figure class="mjh-cadran">' + cadran(s.t) + (s.l ? '<figcaption>' + s.l + '</figcaption>' : '') + '</figure>'; });
      h += '</div><div class="mjh-rep' + (q.answers[0].k === 'c' ? ' cadrans' : '') + '" role="group" aria-label="Réponses proposées">';
      q.answers.forEach(function (a, i) {
        h += '<button type="button" class="mjh-bouton" data-i="' + i + '"' + (a.k === 'c' ? ' aria-label="Cadran ' + (i + 1) + '"' : '') + '>' +
          (a.k === 'c' ? cadran(a.v) : esc(a.k === 't' ? heure(a.v, !!NIVEAUX[p.niveau].h24) : duree(a.v))) + '</button>';
      });
      h += '</div><p class="mjh-retour" id="mjh-retour" role="status"></p><button type="button" class="btn btn-principal mjh-suite" id="mjh-suite" hidden>' + (p.k === NB - 1 ? 'Voir mon score' : 'Suivant') + '</button></section>';
      hote.innerHTML = h;
      p.verrou = false;
      var b = hote.querySelector('.mjh-bouton'); if (b) b.focus({ preventScroll: true });
    }
    function repondre(i) {
      if (!p || p.verrou || !vivant) return;
      p.verrou = true;
      var q = p.qs[p.k], juste = i === q.ok;
      if (juste) p.score++;
      hote.querySelectorAll('.mjh-bouton').forEach(function (b, j) {
        b.disabled = true;
        if (j === q.ok) b.classList.add('bonne'); else if (j === i) b.classList.add('fausse');
      });
      var r = hote.querySelector('#mjh-retour');
      r.className = 'mjh-retour ' + (juste ? 'juste' : 'faux');
      r.textContent = (juste ? 'Bravo ! ' : 'Pas tout à fait. ') + q.expl;
      var s = hote.querySelector('#mjh-suite'); s.hidden = false; s.focus({ preventScroll: true });
    }
    function suite() {
      if (!p || !vivant) return;
      p.k++;
      if (p.k < NB) { afficher(); return; }
      var fin = p; p = null; courant = null;
      var ligne = '<span class="quiz-contexte">Lire l’heure › niveau ' + fin.niveau + ' : ' + esc(NIVEAUX[fin.niveau].nom) + '</span><br>Ton score : <strong class="quiz-score">' + fin.score + ' / ' + NB + '</strong>';
      if (opts.fini) opts.fini(fin.score * 2 >= NB, ligne);
    }
    choix();
    return { detruire: function () { vivant = false; p = null; courant = null; } };
  }

  racine.MJHeures = { monter: monter, question: question, partie: partie, NIVEAUX: NIVEAUX, NB: NB, heure: heure, duree: duree, courant: function () { return courant; } }; // courant() : pour les tests
})(typeof window !== 'undefined' ? window : globalThis);
