// Mini-jeu « Aventure des multiplications » (v10.44, repris du dépôt florito32/minijeux) : jeu de plateforme 2D. Le personnage court
// et saute ; on casse les caisses en les frappant par en dessous.
// v11.74 (demande du 15/12/2026) : plus de caisse ni de marche près d'un trou, un 2e étage de caisses (rare) et des étoiles en hauteur.
// v10.72 (demande du 30/11/2026) : aventure SANS FIN. Chaque « manche » propose un nombre à trouver et une rangée de caisses : une seule
// donne ce nombre. Tant qu'elle n'est pas cassée, une barrière (4 caisses plus loin) empêche d'avancer. Dès qu'elle est cassée, un nouveau
// nombre apparaît, de nouvelles caisses surgissent sur la droite et l'aventure continue. Après 5 manches le niveau est fini : un rond noir
// se referme sur le personnage puis se rouvre sur le niveau suivant (nouveau décor : un thème × une teinte, tirés au hasard). On gagne un
// cœur par niveau (3 au plus) ; la partie s'arrête à 0 cœur. Niveaux 1 à 5 : chiffre × 1 à 10 ; 6 à 10 : chiffre × 1 à 20 ; 11 et plus :
// chiffre × 20 à 30. Score = nombre de bonnes caisses cassées. Chaque niveau cache 2 étoiles à ramasser (en plus des 10 étoiles de la partie).
// Décors : js/mj-aventure-themes.js ; dessins (sol, trou, caisses, personnage…) : js/mj-aventure-dessin.js.
// Classement (backlog ligne 582) : un record par profil (meilleur score, toutes tables confondues), dans la table commune des mini-jeux
// (jeu « aventure », outils/supabase/20261130_mj_parties.sql : enregistrer_mj / record_mj), recopié sur l'appareil pour le hors connexion.
// Les tables jouées sont gardées en « variante » ; erreurs = cœurs perdus. Hypothèse à valider : un seul record, quelles que soient les tables.
(function () {
  'use strict';

  /* ---------- Réglages ---------- */
  var W = 400, H = 240;            // taille logique de l'écran de jeu (mise à l'échelle ensuite)
  var GROUND = 200;                // hauteur du sol
  var GRAVITY = 1500, JUMP_V = 540, RUN_MAX = 170;
  var ACCEL_GROUND = 1400, ACCEL_AIR = 900, FRICTION = 1600;
  var COEURS = 3, BOX_W = 52, BOX_H = 30;   // BOX_W et ESPACE : réglés par le mode au montage (caisses plus larges pour les mots)
  var TROU_W = 40;                 // largeur d'un trou (80 avant la v10.72)
  var MARGE_TROU = 70;             // v11.74 : espace libre (sans caisse ni marche) avant et après chaque trou : élan, puis réception
  var ETAGE2_PROBA = 0.22;         // v11.74 : chance, par manche, d'avoir une caisse au 2e étage (au-dessus d'une caisse du sol)
  var ETOILE_HAUTE_PROBA = 0.3;    // v11.74 : chance, par manche, d'une étoile en hauteur au-dessus d'une caisse du sol
  var ESPACE = 130;                // distance entre deux caisses
  var MANCHES = 5;                 // manches (= nombres à trouver) par niveau
  var BARRIERE_W = 16, BARRIERE_H = 130; // trop haute pour être sautée (saut ≈ 97)
  var ETOILES_PAR_NIVEAU = 2;
  var CLE_TABLES = 'ludoaventura-mj-aventure-tables-v1';   // v11.81 : les trois clés ci-dessous sont celles du mode joué (js/mj-aventure-modes.js)
  var CLE_RECORDS = 'ludoaventura-mj-aventure-records-v1';
  var JEU = 'aventure', DELAI_BASE = 4000;   // au plus 4 s d'attente de la base (record au choix des tables, enregistrement à la fin)
  var T = window.MJAventureThemes, D = window.MJAventureDessin, MODES = window.MJAventureModes, M = MODES.mult;

  function charger() {
    try { var s = JSON.parse(localStorage.getItem(CLE_TABLES)); if (Array.isArray(s)) return M.normaliser(s); } catch (e) { /* stockage bloqué */ }
    return [];
  }
  function garder(t) { try { localStorage.setItem(CLE_TABLES, JSON.stringify(t)); } catch (e) { /* sans importance */ } }
  // Records de l'appareil, par profil : { "j-1": 12, "invite": 4 }.
  function records() { try { var r = JSON.parse(localStorage.getItem(CLE_RECORDS)); if (r && typeof r === 'object') return r; } catch (e) { /* stockage bloqué */ } return {}; }
  function record(profil) { return Number(records()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = records(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* sans importance */ } }
  function melanger(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function entier(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function reduit() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  // Palier de difficulté : on ne redescend jamais. Niveaux 1-5 → 0, 6-10 → 1, 11 et plus → 2.
  function palierDe(niveau) { return Math.min(2, Math.floor((niveau - 1) / 5)); }
  // v11.81 : le choix des caisses (multiplications, additions, sons, capitales) est dans js/mj-aventure-modes.js.

  // hote : l'élément qui reçoit le jeu ; opts.fini(gagne, ligneHtml, etoilesBonus) est appelé une seule fois, à la fin d'une partie.
  function monter(hote, opts) {
    // v11.81 : le mode (multiplications par défaut, additions, sons, capitales) décide du choix de départ, des caisses et des textes.
    M = MODES[(opts && opts.mode) || 'mult'] || MODES.mult;
    CLE_TABLES = M.cle; CLE_RECORDS = M.cleRecords; JEU = M.jeu; BOX_W = M.boxW; ESPACE = M.espace;
    var TOUT = typeof M.tout === 'function' ? M.tout() : M.tout.slice();
    var groupes = M.groupes(), gros = groupes.reduce(function (n, g) { return n + g.puces.length; }, 0) > 12;
    var h = '<section class="mj-jeu mj-aventure mj-mode-' + M.id + '">' +
      '<div data-ecran="choix">' +
        '<div class="mj-col-g"><h3>' + M.titre + '</h3>' +
        '<p class="mj-regle">' + M.regle + '</p>' +
        '<p class="petit" data-record></p>' +
        '</div><div class="mj-col-d"><div class="mj-puces-zone' + (gros ? ' mj-puces-defile' : '') + '">';
    groupes.forEach(function (g) {
      if (g.titre) h += '<p class="mj-groupe">' + g.titre + '</p>';
      h += '<div class="mj-puces' + (gros ? ' mj-puces-sons' : '') + '" role="group" aria-label="' + (g.titre || M.ariaPuces) + '">';
      g.puces.forEach(function (c) { h += '<button type="button" class="mj-puce" data-table="' + c.v + '" aria-label="' + c.aria + '" aria-pressed="false">' + c.l + '</button>'; });
      h += '</div>';
    });
    h += '</div><button type="button" class="mj-lien" data-toutes>Toutes</button>' +
        '<p class="petit" data-aide role="status"></p>' +
        '<button type="button" class="btn btn-principal" data-jouer disabled>Jouer</button>' +
      '</div></div>' +
      '<div data-ecran="jeu" hidden>' +
        '<div class="mj-hud"><p class="mj-coeurs" data-coeurs></p><p class="mj-stats"><span class="mj-stat">Niveau <strong data-mj-niveau>1</strong></span><span class="mj-sep"> · </span><span class="mj-stat">Score <strong data-score>0</strong></span><span class="mj-sep"> · </span><span class="mj-stat">★ <strong data-etoiles>0</strong></span></p></div>' +
        '<div class="mj-ecran"><canvas class="mj-canvas" data-canvas width="400" height="240" tabindex="0" role="img" ' +
          'aria-label="' + M.aria + '">Ce jeu a besoin d’un navigateur récent.</canvas></div>' +
        '<p class="mj-cible">' + M.intro + '<img class="mj-drapeau" data-drapeau alt="" width="28" height="21" hidden><strong data-cible>?</strong>' +
          (M.ecoute ? '<button type="button" class="mj-ecoute" data-ecoute aria-label="Écouter le son">🔊</button>' : '') + '</p>' +
        '<div class="mj-manette">' +
          '<div class="mj-manette-dir"><button type="button" class="btn btn-secondaire" data-pad="left" aria-label="Aller à gauche">◀</button>' +
          '<button type="button" class="btn btn-secondaire" data-pad="right" aria-label="Aller à droite">▶</button></div>' +
          '<button type="button" class="btn btn-principal" data-pad="jump">Sauter</button></div>' +
        '<p class="petit mj-clavier">Clavier : ← → pour courir, Espace ou ↑ pour sauter.</p>' +
        '<p class="visually-hidden" data-live aria-live="polite"></p>' +
        '<button type="button" class="mj-lien" data-arreter>Arrêter la partie</button>' +
      '</div></section>';
    hote.innerHTML = h;

    function $(s) { return hote.querySelector(s); }
    var ecrans = { choix: $('[data-ecran="choix"]'), jeu: $('[data-ecran="jeu"]') };
    var canvas = $('[data-canvas]'), ctx = canvas.getContext('2d');
    var puces = Array.prototype.slice.call(hote.querySelectorAll('[data-table]'));
    var btnJouer = $('[data-jouer]'), btnToutes = $('[data-toutes]'), aide = $('[data-aide]');

    /* ---------- État ---------- */
    var tables = charger(), statut = 'choix', cibleInfo = null;   // cibleInfo : le but du moment (texte, barrière, drapeau, son…) fourni par le mode
    var valeurs = {}; groupes.forEach(function (g) { g.puces.forEach(function (c) { valeurs[c.v] = c.v; }); });   // « 3 » (attribut) → 3 (valeur)   // choix | playing | iris | lost
    var niveau = 1, score = 0, etoilesPrises = 0, coeurs = COEURS, cible = 0, pertes = 0;   // pertes : cœurs perdus dans la partie
    var monde = null, joueur, camX = 0, ambiance = null, pal = null, iris = null, banniere = null;
    var particules = [], flottants = [], dernierSur = { x: 60, y: GROUND - 30 };
    var entree = { left: false, right: false, jump: false }, tampon = 0, coyote = 0;
    var actif = true, raf = 0, dernier = 0, temps = 0, attente = [], fini = false, observateur = null;

    var profil = (opts && opts.profil) || '';
    function texteRecord() { var r = record(profil); return r ? 'Ton record : ' + r + ' bonne' + (r > 1 ? 's' : '') + ' caisse' + (r > 1 ? 's' : '') : 'Record : à battre !'; }
    function majRecord() { var el = $('[data-record]'); if (el) el.textContent = '🏅 ' + texteRecord(); }
    // Le record du profil est lu dans Supabase (joueur connecté) ; on garde le plus haut de la base et de l'appareil.
    function chargerRecord() {
      majRecord();
      var C = window.Compte; if (!C || !C.rpc) return;
      Promise.race([C.rpc('record_mj', { p_jeu: JEU, p_joueur: profil }), new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })]).then(function (r) {
        if (!actif) return;
        var n = r && typeof r.score === 'number' ? r.score : 0;
        if (n > record(profil)) garderRecord(profil, n);
        majRecord();
      }).catch(function () { /* hors connexion : le record de l'appareil suffit */ });
    }
    function annoncer(t) { $('[data-live]').textContent = t; }
    function apres(fn, ms) { var t = setTimeout(fn, ms); attente.push(t); }
    function majHud() {
      var s = ''; for (var i = 0; i < COEURS; i++) s += '<span' + (i >= coeurs ? ' class="perdu"' : '') + '>♥</span>';
      var c = $('[data-coeurs]'); c.innerHTML = s; c.setAttribute('aria-label', 'Vies : ' + coeurs + ' sur ' + COEURS);
      $('[data-mj-niveau]').textContent = niveau; $('[data-score]').textContent = score; $('[data-etoiles]').textContent = etoilesPrises;
      $('[data-cible]').textContent = cibleInfo ? cibleInfo.texte : '?';
      var fl = $('[data-drapeau]'); if (fl) { if (cibleInfo && cibleInfo.drapeau) { fl.src = 'img/drapeaux/' + cibleInfo.drapeau + '.svg'; fl.hidden = false; } else fl.hidden = true; }
    }
    function tablesActives() { return tables.length ? tables : TOUT; }
    // Dire le son à trouver (modes avec écoute) : la voix du jeu, une fois par manche, et au bouton 🔊.
    var dernierDit = 0;
    function ecouter() { var t = Date.now(); if (!M.parler || !cibleInfo || t - dernierDit < 700) return; dernierDit = t; M.parler(cibleInfo); }   // 700 ms : jamais deux fois de suite pour la même manche

    /* ---------- Fabrication du niveau, manche après manche ---------- */
    function construireNiveau() {
      ambiance = T.tirer(null, null, ambiance); pal = T.palette(ambiance.teinte, false);   // sol de la couleur de la teinte
      var manchesEtoile = melanger([0, 1, 2, 3, 4]).slice(0, ETOILES_PAR_NIVEAU);
      monde = { trous: [], marches: [], caisses: [], barrieres: [], etoiles: [], manche: 0, prochainX: 240, manchesEtoile: manchesEtoile };
      joueur = { x: 60, y: GROUND - 30, w: 20, h: 30, vx: 0, vy: 0, onGround: true, face: 1, anim: 0, hurt: 0 };
      dernierSur = { x: 60, y: GROUND - 30 };
      camX = 0; particules = []; flottants = [];
      nouvelleManche();
    }
    // Une manche : un nombre à trouver, c + 5 caisses (une bonne à l'indice c, puis 4 autres), la barrière derrière la 4e.
    // v11.74 : un trou n'a jamais de caisse ni de marche à moins de MARGE_TROU (avant : la caisse suivante démarrait à 2 px du trou) ;
    // rarement, une caisse de plus au 2e étage (il faut monter sur la caisse du dessous pour la frapper) ; parfois une étoile en hauteur.
    function nouvelleManche() {
      var pool = M.pool(tablesActives(), palierDe(niveau)), bonne = entier(2, 5), nb = bonne + 5, x0 = monde.prochainX;
      cibleInfo = M.cible(pool, cible); cible = cibleInfo.val;
      var genre = [], k, etage = -1, candidats = [];
      for (k = 0; k < nb; k++) genre.push(k > 0 && !genre[k - 1] && Math.random() < 0.3);   // true = sur une marche
      for (k = 1; k < nb; k++) if (!genre[k] && k !== bonne) candidats.push(k);
      if (candidats.length && Math.random() < ETAGE2_PROBA) etage = candidats[Math.floor(Math.random() * candidats.length)];
      var tirage = M.tirer(pool, cibleInfo, nb + (etage >= 0 ? 1 : 0), bonne, etage >= 0 ? nb : -1), x = x0, hautes = [], locales = [];
      for (k = 0; k < nb; k++) {
        var base = genre[k] ? 160 : GROUND, y1 = base - 30 - 24 - BOX_H;
        if (genre[k]) monde.marches.push({ x: x - 24, y: 160, w: BOX_W + 48, h: 40 });
        var cs = { a: tirage[k].a, b: tirage[k].b, label: tirage[k].label, sens: tirage[k].sens, ok: tirage[k].ok, mot: tirage[k].mot, broken: false, x: x, y: y1, w: BOX_W, h: BOX_H, age: 0, apparue: false };
        monde.caisses.push(cs); locales.push(cs);
        if (!genre[k] && k !== etage) hautes.push({ x: x + BOX_W / 2, y: y1 - 56 });
        var droite = genre[k] ? x + BOX_W + 24 : x + BOX_W;   // bord droit de ce qui est posé là (la marche dépasse de la caisse)
        if (k >= 1 && k < nb - 1 && Math.random() < 0.32) {
          monde.trous.push({ x: droite + MARGE_TROU, w: TROU_W });
          x = droite + MARGE_TROU + TROU_W + MARGE_TROU + (genre[k + 1] ? 24 : 0);   // la caisse suivante (ou sa marche) est loin du trou
        } else x += ESPACE;
      }
      if (etage >= 0) {   // 2e étage : 80 px au-dessus de la caisse du sol ; on ne l'atteint pas du sol (saut ≈ 97), seulement depuis cette caisse
        var c1 = locales[etage];
        monde.caisses.push({ a: tirage[nb].a, b: tirage[nb].b, label: tirage[nb].label, sens: tirage[nb].sens, ok: tirage[nb].ok, mot: tirage[nb].mot, broken: false, x: c1.x, y: c1.y - 80, w: BOX_W, h: BOX_H, age: 0, apparue: false, etage: 2 });
      }
      if (hautes.length && Math.random() < ETOILE_HAUTE_PROBA) { var h = hautes[Math.floor(Math.random() * hautes.length)]; monde.etoiles.push({ x: h.x, y: h.y, prise: false, haute: true }); }
      var bx = locales[nb - 1].x + BOX_W + 34;
      monde.barrieres.push({ x: bx, w: BARRIERE_W, actif: true, ouverture: 0, cible: cibleInfo.court });
      if (monde.manchesEtoile.indexOf(monde.manche) >= 0) monde.etoiles.push({ x: x0 + 65, y: GROUND - 62, prise: false });
      monde.prochainX = bx + BARRIERE_W + 150;
      majHud();
      if (statut === 'playing') { banniere = { texte: M.nouveau + cibleInfo.court.replace(/^= /, ''), t: 1.8 }; annoncer(M.annonceBut + cibleInfo.texte + '.'); if (M.ecoute) ecouter(); }
    }

    /* ---------- Choix des tables ---------- */
    function majPuces() {
      puces.forEach(function (p) { p.setAttribute('aria-pressed', tables.indexOf(valeurs[p.dataset.table]) >= 0 ? 'true' : 'false'); });
      btnJouer.disabled = !tables.length;
      btnToutes.textContent = tables.length === TOUT.length ? 'Aucune' : 'Toutes';
      aide.textContent = tables.length ? '' : M.vide;
    }
    puces.forEach(function (p) {
      p.addEventListener('click', function () {
        var k = valeurs[p.dataset.table], i = tables.indexOf(k);
        if (tables.length === TOUT.length) tables = [k]; else if (i >= 0) tables.splice(i, 1); else tables.push(k);
        tables.sort(function (a, b) { return TOUT.indexOf(a) - TOUT.indexOf(b); });
        garder(tables); majPuces();
      });
    });
    btnToutes.addEventListener('click', function () { tables = tables.length === TOUT.length ? [] : TOUT.slice(); garder(tables); majPuces(); });

    function montrer(nom) { Object.keys(ecrans).forEach(function (k) { ecrans[k].hidden = k !== nom; }); }
    function redimensionner() {
      // v11.66 : la grille du dessin garde TOUJOURS les proportions du jeu (W × H) : l'image n'est jamais étirée (le soleil reste rond),
      // même si la boîte à l'écran est un peu plus large ou plus haute (CSS : object-fit: contain).
      var dpr = Math.min(window.devicePixelRatio || 1, 2), largeur = canvas.clientWidth || canvas.getBoundingClientRect().width;
      canvas.width = Math.max(1, Math.round(largeur * dpr)); canvas.height = Math.max(1, Math.round(canvas.width * H / W));
    }

    function jouer() {
      if (!tables.length) return;
      fini = false; niveau = 1; score = 0; etoilesPrises = 0; coeurs = COEURS; pertes = 0; iris = null; ambiance = null; cible = 0;
      statut = 'playing'; construireNiveau();
      banniere = { texte: 'Niveau 1', t: 1.8 };
      majHud(); montrer('jeu'); redimensionner(); canvas.focus({ preventScroll: true });
      annoncer('Niveau 1. ' + M.annonceBut + cibleInfo.texte + '.'); if (M.ecoute) ecouter();
    }
    function terminer() {
      statut = 'lost'; iris = null;
      entree.left = entree.right = entree.jump = false;
      annoncer('Plus de cœurs. Score : ' + score + '.');
      apres(function () {
        if (fini) return; fini = true;
        var n = score, bonus = etoilesPrises, avantLocal = record(profil), C = window.Compte, envoi;
        var ligne = 'Tu as cassé <strong>' + n + '</strong> bonne' + (n > 1 ? 's' : '') + ' caisse' + (n > 1 ? 's' : '') + ' et atteint le niveau <strong>' + niveau + '</strong>.' +
          (bonus ? ' Tu as ramassé <strong>' + bonus + '</strong> étoile' + (bonus > 1 ? 's' : '') + ' en plus.' : '');
        garderRecord(profil, Math.max(avantLocal, n));
        if (C && C.rpc) {
          envoi = Promise.race([
            C.rpc('enregistrer_mj', { p_jeu: JEU, p_score: n, p_temps_ms: null, p_erreurs: pertes, p_variante: M.variante(tablesActives()), p_joueur: profil }),
            new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })
          ]).catch(function () { return null; });
        } else envoi = Promise.resolve(null);
        envoi.then(function (r) {
          if (!actif) return;
          var avant = Math.max(avantLocal, r && typeof r.record_avant === 'number' ? r.record_avant : 0), nouveau = n > avant;
          garderRecord(profil, Math.max(avant, n));
          ligne += '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
          // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme les autres mini-jeux.
          if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
          opts.fini(n > 0, ligne, bonus);
        });
      }, 900);
    }
    function perdreCoeur() { pertes++; coeurs--; joueur.hurt = 1; majHud(); if (coeurs <= 0) terminer(); }

    // Fin du niveau : rond noir qui se referme sur le personnage, puis nouveau niveau qui s'ouvre en rond (sans animation si l'on préfère moins de mouvement).
    function finNiveau() {
      entree.left = entree.right = entree.jump = false;
      annoncer('Niveau ' + niveau + ' terminé !');
      if (reduit()) { changerNiveau(); return; }
      statut = 'iris'; iris = { phase: 'ferme', t: 0 };
    }
    function changerNiveau() {
      coeurs = Math.min(COEURS, coeurs + 1); niveau++;
      var ancien = palierDe(niveau - 1);
      construireNiveau();
      var plusDur = palierDe(niveau) > ancien;
      banniere = { texte: 'Niveau ' + niveau, sous: plusDur ? M.plusDur : '', t: 2.2 };
      majHud(); annoncer('Niveau ' + niveau + '. ' + M.annonceBut + cibleInfo.texte + '.' + (plusDur ? ' ' + M.plusDur : '')); if (M.ecoute) ecouter();
    }

    /* ---------- Physique et collisions ---------- */
    function solides() {
      var l = [], x = -200, tr = monde.trous.slice().sort(function (a, b) { return a.x - b.x; });
      tr.forEach(function (t) { l.push({ x: x, y: GROUND, w: t.x - x, h: 200 }); x = t.x + t.w; });
      l.push({ x: x, y: GROUND, w: 1e6, h: 200 });
      monde.marches.forEach(function (b) { l.push(b); });
      monde.barrieres.forEach(function (b) { if (b.actif) l.push({ x: b.x, y: GROUND - BARRIERE_H, w: b.w, h: BARRIERE_H }); });
      monde.caisses.forEach(function (b) { if (!b.broken) l.push({ x: b.x, y: b.y, w: b.w, h: b.h, box: b }); });
      return l;
    }
    function chevauche(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
    function gerbe(x, y, n, couleurs, etincelles) {
      for (var i = 0; i < n; i++) {
        var etin = etincelles && i % 2;
        particules.push({ x: x, y: y, vx: (Math.random() - .5) * 260, vy: -Math.random() * 300 - 60, vie: 0.9, vie0: 0.9, couleur: couleurs[i % couleurs.length], t: etin ? 2.5 + Math.random() * 2 : 3 + Math.random() * 4, type: etin ? 'etincelle' : 'carre' });
      }
    }
    // v11.87 : une caisse est juste ou fausse par rapport au but AFFICHÉ quand on la casse. Avant, « ok » était figé à la création de la manche :
    // une fois la bonne caisse cassée, le but change aussitôt et les caisses de l'ancienne série (encore devant la barrière) étaient jugées sur l'ancien but.
    function juge(b) { return M.juger && cibleInfo ? !!M.juger(b, cibleInfo) : !!b.ok; }
    function frapper(b) {
      b.broken = true;
      var cx = b.x + b.w / 2, cy = b.y + b.h / 2, bonne = juge(b), calc = (b.sens && (bonne === !!b.ok || M.id === 'mult' || M.id === 'add')) ? b.sens : b.label;   // juste par rapport au but du moment (le « ✓ » de sens vaut pour l'ancien but des sons et capitales)
      if (M.ecoute && b.mot && window.Voix && window.Voix.disponible && window.Voix.disponible()) window.Voix.lire(b.mot);   // le mot cassé est dit (bon ou mauvais)
      if (bonne) {
        gerbe(cx, cy, 22, ['#ffe600', '#fff7b0', '#ffc400', '#ffffff'], true);
        score++; flottants.push({ x: cx, y: b.y, texte: '✓ ' + calc, couleur: '#1f7a3a', t: 1.4 });
        annoncer('Bravo ! ' + calc + '. Score : ' + score + '.');
        monde.barrieres.forEach(function (br) { br.actif = false; });
        if (monde.manche + 1 < MANCHES) { monde.manche++; nouvelleManche(); } else { majHud(); finNiveau(); }
        majHud();
      } else {
        gerbe(cx, cy, 10, ['#d8c7a0', '#b8814a'], false);
        flottants.push({ x: cx, y: b.y, texte: '✗ ' + calc, couleur: '#a8161b', t: 1.4 });
        annoncer('Raté : ' + calc + ', pas ' + cibleInfo.texte + '. Tu perds un cœur.'); perdreCoeur();
      }
    }
    function surSolSur(p) {   // point de reprise : jamais au bord d'un trou
      return monde.trous.every(function (t) { return p.x + p.w + 6 < t.x || p.x - 6 > t.x + t.w; });
    }

    function pas(dt) {
      var p = joueur, dir = (entree.right ? 1 : 0) - (entree.left ? 1 : 0), acc = p.onGround ? ACCEL_GROUND : ACCEL_AIR;
      if (dir) { p.vx += dir * acc * dt; p.vx = Math.max(-RUN_MAX, Math.min(RUN_MAX, p.vx)); p.face = dir; }
      else if (p.onGround) { var f = FRICTION * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
      // Saut : petite tolérance avant / après le sol pour que le saut « réponde » toujours.
      coyote = p.onGround ? 0.08 : Math.max(0, coyote - dt);
      tampon = Math.max(0, tampon - dt);
      if (tampon > 0 && coyote > 0) { p.vy = -JUMP_V; tampon = 0; coyote = 0; p.onGround = false; }
      if (!entree.jump && p.vy < -220) p.vy = -220;  // relâcher tôt = saut plus court
      p.vy = Math.min(p.vy + GRAVITY * dt, 900);

      var liste = solides();
      p.x += p.vx * dt; p.x = Math.max(0, p.x);
      liste.forEach(function (s) { if (!chevauche(p, s)) return; if (p.vx > 0) p.x = s.x - p.w; else if (p.vx < 0) p.x = s.x + s.w; p.vx = 0; });
      p.y += p.vy * dt; p.onGround = false;
      var tetes = [];
      liste.forEach(function (s) {
        if (!chevauche(p, s)) return;
        if (p.vy > 0) { p.y = s.y - p.h; p.vy = 0; p.onGround = true; }
        else if (p.vy < 0) { if (s.box) tetes.push(s); else { p.y = s.y + s.h; p.vy = 0; } }
      });
      if (tetes.length) {
        // On casse la caisse la plus au-dessus de la tête (plus grand recouvrement).
        tetes.sort(function (a, b) { return (Math.min(p.x + p.w, b.x + b.w) - Math.max(p.x, b.x)) - (Math.min(p.x + p.w, a.x + a.w) - Math.max(p.x, a.x)); });
        p.y = tetes[0].y + tetes[0].h; p.vy = 60;
        frapper(tetes[0].box);
        if (statut !== 'playing' || p !== joueur) return;   // partie finie ou niveau changé d'un coup
      }
      if (p.onGround && surSolSur(p)) dernierSur = { x: p.x, y: p.y };
      p.anim += Math.abs(p.vx) * dt; p.hurt = Math.max(0, p.hurt - dt);
      // Étoiles à ramasser
      monde.etoiles.forEach(function (e) {
        if (e.prise || Math.abs(e.x - (p.x + p.w / 2)) > p.w / 2 + 9 || e.y < p.y - 9 || e.y > p.y + p.h + 9) return;
        e.prise = true; etoilesPrises++; majHud();
        gerbe(e.x, e.y, 14, ['#ffe600', '#fff7b0', '#ffffff'], true);
        flottants.push({ x: e.x, y: e.y - 8, texte: '+1 ★', couleur: '#b07a00', t: 1.4 }); annoncer('Étoile ramassée : ' + etoilesPrises + '.');
      });
      // Chute dans un trou : un cœur en moins, retour au dernier endroit sûr.
      if (p.y > H + 40) {
        annoncer('Tu es tombé ! Tu perds un cœur.'); perdreCoeur();
        p.x = dernierSur.x; p.y = dernierSur.y - 2; p.vx = 0; p.vy = 0;
        if (statut !== 'playing') return;
      }
      camX = Math.max(0, p.x - W * 0.4);
    }
    function effets(dt) {
      particules.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += GRAVITY * dt; q.vie -= dt; });
      particules = particules.filter(function (q) { return q.vie > 0; });
      flottants.forEach(function (f) { f.t -= dt; f.y -= 22 * dt; });
      flottants = flottants.filter(function (f) { return f.t > 0; });
      if (banniere) { banniere.t -= dt; if (banniere.t <= 0) banniere = null; }
      if (!monde) return;
      monde.caisses.forEach(function (b) { if (b.x < camX + W + 30) { b.apparue = true; } if (b.apparue) b.age += dt; });   // la caisse « pop » quand elle entre dans l'écran
      monde.barrieres.forEach(function (b) { if (!b.actif && b.ouverture < 1) b.ouverture = Math.min(1, b.ouverture + dt / 0.6); });
    }

    /* ---------- Dessin ---------- */
    function dessiner() {
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      T.dessinerFond(ctx, W, H, GROUND, camX, ambiance.theme, ambiance.teinte, false, temps);
      ctx.save(); ctx.translate(-Math.round(camX), 0);
      var xa = camX - 12, xb = camX + W + 12, x = xa, i;
      monde.trous.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (t) {   // sol en tronçons entre les trous
        if (t.x + t.w < xa || t.x > xb) return;
        if (t.x > x) segment(x, t.x);
        x = Math.max(x, t.x + t.w);
      });
      if (x < xb) segment(x, xb);
      monde.trous.forEach(function (t) { if (t.x + t.w >= xa && t.x <= xb) D.trou(ctx, pal, t, GROUND, H, temps); });
      monde.marches.forEach(function (m) { if (m.x + m.w >= xa && m.x <= xb) D.marche(ctx, pal, m, temps); });
      monde.barrieres.forEach(function (b) { if (b.x + 40 >= xa && b.x - 40 <= xb) D.barriere(ctx, pal, b, b.cible, GROUND, temps); });
      monde.etoiles.forEach(function (e) { if (!e.prise) D.etoile(ctx, e, temps); });
      monde.caisses.forEach(function (b) { if (!b.broken && b.x + b.w >= xa && b.x <= xb) D.caisse(ctx, pal, b, temps); });
      D.joueur(ctx, pal, joueur, temps, joueur.y < H ? GROUND : 0);
      for (i = 0; i < particules.length; i++) D.particule(ctx, particules[i]);
      ctx.textAlign = 'center'; ctx.font = '800 13px ' + D.POLICE; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      flottants.forEach(function (f) { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.strokeStyle = '#ffffff'; ctx.strokeText(f.texte, f.x, f.y); ctx.fillStyle = f.couleur; ctx.fillText(f.texte, f.x, f.y); });
      ctx.globalAlpha = 1; ctx.restore();
      D.poussieres(ctx, pal, W, H, camX, temps);
      D.vignette(ctx, W, H);
      if (banniere) {
        var a = Math.min(1, banniere.t * 2), dy = (1 - Math.min(1, (2.2 - banniere.t) * 6)) * -10;
        ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#3b2a1e'; ctx.fillStyle = '#fff7b0';
        ctx.font = '800 24px ' + D.POLICE; ctx.strokeText(banniere.texte, W / 2, 62 + dy); ctx.fillText(banniere.texte, W / 2, 62 + dy);
        if (banniere.sous) { ctx.font = '800 13px ' + D.POLICE; ctx.lineWidth = 4; ctx.strokeText(banniere.sous, W / 2, 82 + dy); ctx.fillStyle = '#ffffff'; ctx.fillText(banniere.sous, W / 2, 82 + dy); }
        ctx.globalAlpha = 1;
      }
      if (iris) dessinerIris();
    }
    function segment(a, b) {
      ctx.save(); ctx.beginPath(); ctx.rect(a, GROUND - 14, b - a, H - GROUND + 16); ctx.clip();
      D.sol(ctx, pal, a - 8, b + 8, GROUND, H, temps); ctx.restore();
    }
    // Rond noir centré sur le personnage : il rétrécit jusqu'à lui (phase « ferme »), puis s'agrandit sur le nouveau niveau (« ouvre »).
    function dessinerIris() {
      var cx = joueur.x - camX + joueur.w / 2, cy = joueur.y + joueur.h / 2, rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
      var prog = Math.min(1, iris.t / 0.8), r = iris.phase === 'ferme' ? rmax * Math.pow(1 - prog, 1.6) : rmax * (1 - Math.pow(1 - prog, 2));
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.beginPath(); ctx.rect(0, 0, W, H); if (r > 0.5) ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fillStyle = '#000'; ctx.fill('evenodd');
    }

    /* ---------- Boucle de jeu ---------- */
    function image(t) {
      if (!actif) return;
      var dt = Math.min(0.05, (t - dernier) / 1000 || 0); dernier = t;
      if (!reduit()) temps += dt;   // décor figé si l'on préfère moins de mouvement
      sonderManette();
      if (statut === 'playing') { var k = Math.ceil(dt / (1 / 120)); for (var i = 0; i < k && statut === 'playing'; i++) pas(dt / k); }
      if (statut === 'iris') {
        iris.t += dt;
        if (iris.phase === 'ferme' && iris.t >= 0.8) { changerNiveau(); iris = { phase: 'ouvre', t: 0 }; }
        else if (iris.phase === 'ouvre' && iris.t >= 0.8) { iris = null; if (statut === 'iris') statut = 'playing'; }
      }
      if (statut !== 'choix' && monde) { effets(dt); dessiner(); }
      raf = requestAnimationFrame(image);
    }

    /* ---------- Commandes ---------- */
    var TOUCHES = { ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', Space: 'jump', KeyW: 'jump', KeyZ: 'jump' };
    function appuyer(action, bas) { if (action === 'jump' && bas && !entree.jump) tampon = 0.12; entree[action] = bas; }
    function surBas(e) { var a = TOUCHES[e.code]; if (!a || statut !== 'playing') return; e.preventDefault(); if (!e.repeat) appuyer(a, true); }
    function surHaut(e) { var a = TOUCHES[e.code]; if (a) appuyer(a, false); }
    function surFlou() { entree.left = entree.right = entree.jump = false; }
    window.addEventListener('keydown', surBas); window.addEventListener('keyup', surHaut); window.addEventListener('blur', surFlou);
    // v11.66 (« comme sur console ») : la croix directionnelle se glisse du doigt : on pose le pouce, puis on le fait glisser de ◀ à ▶ sans le lever.
    var croix = $('.mj-manette-dir'), gauche = $('[data-pad="left"]'), droite = $('[data-pad="right"]'), doigtCroix = null;
    function viserCroix(e) {
      var milieu = (gauche.getBoundingClientRect().right + droite.getBoundingClientRect().left) / 2, versG = e.clientX < milieu;
      appuyer('left', versG); appuyer('right', !versG);
      gauche.classList.toggle('appuye', versG); droite.classList.toggle('appuye', !versG);
    }
    function lacherCroix() {
      doigtCroix = null; appuyer('left', false); appuyer('right', false); gauche.classList.remove('appuye'); droite.classList.remove('appuye');
    }
    croix.addEventListener('pointerdown', function (e) { e.preventDefault(); doigtCroix = e.pointerId; if (croix.setPointerCapture) croix.setPointerCapture(e.pointerId); viserCroix(e); });
    croix.addEventListener('pointermove', function (e) { if (e.pointerId === doigtCroix) viserCroix(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { croix.addEventListener(n, function (e) { if (e.pointerId === doigtCroix) lacherCroix(); }); });
    croix.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // Vraie manette (Gamepad API) : croix ou bâton gauche pour courir, A ou B pour sauter.
    var etatManette = { left: false, right: false, jump: false };
    function sonderManette() {
      var liste = navigator.getGamepads ? navigator.getGamepads() : null, g = null, i;
      if (liste) for (i = 0; i < liste.length && !g; i++) if (liste[i] && liste[i].connected) g = liste[i];
      var nouveau = { left: false, right: false, jump: false };
      if (g) {
        var x = g.axes && g.axes.length ? g.axes[0] : 0, b = g.buttons || [];
        nouveau.left = x < -0.5 || !!(b[14] && b[14].pressed); nouveau.right = x > 0.5 || !!(b[15] && b[15].pressed);
        nouveau.jump = !!((b[0] && b[0].pressed) || (b[1] && b[1].pressed) || (b[12] && b[12].pressed));
      }
      ['left', 'right', 'jump'].forEach(function (a) { if (nouveau[a] !== etatManette[a]) { etatManette[a] = nouveau[a]; appuyer(a, nouveau[a]); } });
    }
    Array.prototype.forEach.call(hote.querySelectorAll('[data-pad="jump"]'), function (btn) {
      var action = btn.getAttribute('data-pad');
      function bas(e) { e.preventDefault(); if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId); appuyer(action, true); btn.classList.add('appuye'); }
      function haut() { appuyer(action, false); btn.classList.remove('appuye'); }
      btn.addEventListener('pointerdown', bas); btn.addEventListener('pointerup', haut);
      btn.addEventListener('pointercancel', haut); btn.addEventListener('lostpointercapture', haut);
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    btnJouer.addEventListener('click', jouer);
    var btnEcoute = $('[data-ecoute]');
    if (btnEcoute) btnEcoute.addEventListener('click', function () { dernierDit = 0; ecouter(); canvas.focus({ preventScroll: true }); });
    $('[data-arreter]').addEventListener('click', function () {
      statut = 'choix'; iris = null; entree.left = entree.right = entree.jump = false; attente.forEach(clearTimeout); attente = [];
      montrer('choix'); majPuces(); btnJouer.focus({ preventScroll: true });
    });
    if ('ResizeObserver' in window) { observateur = new ResizeObserver(redimensionner); observateur.observe(canvas); }
    window.addEventListener('resize', redimensionner);

    majPuces(); chargerRecord(); montrer('choix');
    construireNiveau(); cible = 0; cibleInfo = null; majHud();   // un niveau déjà prêt derrière l'écran de choix ; le nombre est révélé au lancement

    raf = requestAnimationFrame(image);

    // Accès pour les tests automatiques.
    window.__mjAventure = {
      etat: function () {
        var bar = monde.barrieres.filter(function (b) { return b.actif; })[0];
        return { statut: statut, iris: iris ? iris.phase : null, niveau: niveau, palier: palierDe(niveau), score: score, etoiles: etoilesPrises, cible: cible, tables: tables.slice(), coeurs: coeurs,
          manche: monde.manche, trouW: TROU_W, trous: monde.trous.map(function (t) { return { x: t.x, w: t.w }; }),
          barriere: bar ? { x: bar.x, w: bar.w } : null, theme: ambiance && ambiance.theme, teinte: ambiance && ambiance.teinte,
          joueur: { x: joueur.x, y: joueur.y, onGround: joueur.onGround },
          caisses: monde.caisses.map(function (b) { return { a: b.a, b: b.b, label: b.label, x: b.x, y: b.y, w: b.w, correct: juge(b), broken: b.broken, etage: b.etage || 1 }; }),
          marches: monde.marches.map(function (m) { return { x: m.x, w: m.w }; }),
          etoilesNiveau: monde.etoiles.map(function (e) { return { x: e.x, y: e.y, prise: e.prise, haute: !!e.haute }; }) };
      },
      placerSous: function (i) { var b = monde.caisses[i]; joueur.x = b.x + b.w / 2 - joueur.w / 2; joueur.y = b.y + b.h + 2; joueur.vx = 0; joueur.vy = 0; },
      donnerCaisse: function (i, champs) { Object.keys(champs).forEach(function (k) { monde.caisses[i][k] = champs[k]; }); },   // tests : change une caisse (v11.87)
      allerAuNiveau: function (n) { niveau = n; construireNiveau(); majHud(); },
      placerA: function (x, y) { joueur.x = x; joueur.y = y == null ? GROUND - 30 : y; joueur.vx = 0; joueur.vy = 0; }
    };
    return {
      detruire: function () {
        actif = false; fini = true; cancelAnimationFrame(raf); attente.forEach(clearTimeout); attente = [];
        window.removeEventListener('keydown', surBas); window.removeEventListener('keyup', surHaut);
        window.removeEventListener('blur', surFlou); window.removeEventListener('resize', redimensionner);
        if (observateur) observateur.disconnect();
        if (window.__mjAventure) delete window.__mjAventure;
      }
    };
  }

  window.MJAventure = { monter: monter };
})();
