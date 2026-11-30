// Mini-jeu « Attrape le chiffre » (v10.63, demande du 30/11/2026, backlog lignes 579 et 580).
// Calqué sur la « Chasse aux lettres » (js/mj-reperes.js) : entraîne le repérage visuel des chiffres qui se ressemblent (6/9, 2/5, 3/8, 1/7…).
// Un écran de préparation (profil, record, chiffre à chercher ou « au hasard »), puis une partie d'une minute : en haut, le chiffre demandé,
// le chronomètre et le nombre de chiffres trouvés ; en dessous, des chiffres immobiles (13) dont environ un tiers sont le chiffre demandé.
// Toucher un chiffre (bon ou mauvais) le fait disparaître, un autre chiffre non demandé disparaît aussi, et deux nouveaux apparaissent ailleurs ;
// toutes les 2 secondes, un chiffre non demandé change aussi. Pas de limite d'erreurs ni de quantité (comme la Chasse aux lettres).
// Hypothèses à valider (30/11/2026) : mêmes réglages que la Chasse aux lettres (13 chiffres, 1/3 demandés, 60 s, décompte de 3 s) ; chiffres
// en imprimerie seulement (ni cursive ni majuscule/minuscule pour des chiffres) ; record = un seul par profil, tous chiffres confondus.
// Record : table commune des nouveaux mini-jeux (outils/supabase/20261130_mj_parties.sql : enregistrer_mj, record_mj), recopié sur l'appareil,
// qui sert seul hors connexion. Le mode Mini-jeux (js/minijeux.js) lance ce module :
// window.MJChiffres.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }. Les styles sont ceux de la Chasse aux lettres (.rep-*).
(function (racine) {
  'use strict';

  var JEU = 'chiffres'; // identifiant du jeu dans la base
  var NB = 13;          // chiffres à l'écran
  var DELAI = 2;        // un chiffre non demandé change toutes les 2 secondes
  var DUREE = 60;       // secondes
  var PART = 33;        // part (%) de chiffres demandés à l'écran
  var TAILLE = 0.7;     // taille des chiffres par rapport à leur emplacement
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base (record à l'écran de préparation, enregistrement à la fin)
  var CLE_RECORDS = 'ludoaventura-mj-chiffres-records-v1';

  var CHIFFRES = '0123456789'.split('');
  // Chiffres qui se ressemblent (l'un en miroir ou retourné de l'autre, ou de forme proche), par chiffre de base.
  var SOSIES = { 0: '68', 1: '74', 2: '57', 3: '85', 4: '91', 5: '62', 6: '950', 7: '12', 8: '360', 9: '64' };
  var CLASSIQUES = '69253817'.split(''); // les plus confondus : le « hasard » les préfère (7 fois sur 10)

  function alea(n) { return Math.floor(Math.random() * n); }
  function tirer(t) { return t[alea(t.length)]; }
  function melanger(t) { for (var i = t.length - 1; i > 0; i--) { var j = alea(i + 1), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Les « sosies » d'un chiffre (sans lui-même).
  function sosies(base) { return (SOSIES[base] || '').split('').filter(function (c) { return c !== base; }); }
  // Chiffre au hasard : plutôt un des plus confondus.
  function chiffreHasard() { return Math.random() < 0.7 ? tirer(CLASSIQUES) : tirer(CHIFFRES); }

  // Un chiffre à afficher. Demandé : le chiffre de base. Sinon un « sosie » 2 fois sur 3, un autre chiffre au hasard le reste du temps.
  function nouvelle(base, cible) {
    var c;
    if (cible) c = base;
    else if (Math.random() < 0.67) c = tirer(sosies(base));
    else { do { c = tirer(CHIFFRES); } while (c === base); }
    return { l: c, cible: !!cible };
  }

  // Disposition : des emplacements fixes en grille (un peu décalés au hasard), plus nombreux que les chiffres pour qu'un chiffre qui
  // apparaît « ailleurs » prenne un emplacement libre. Rend { c, r, cases:[{cx, cy}] } (centres en fractions de la largeur / hauteur).
  function disposition(nb, W, H) {
    var S = nb + Math.max(4, Math.round(nb * 0.35)), best = null, c, r, m;
    for (c = 2; c <= 8; c++) { r = Math.ceil(S / c); m = Math.min(W / c, H / r); if (!best || m > best.m) best = { c: c, r: r, m: m }; }
    var cells = [], x, y;
    for (y = 0; y < best.r; y++) for (x = 0; x < best.c; x++) cells.push({ cx: (x + 0.5) / best.c, cy: (y + 0.5) / best.r });
    return { c: best.c, r: best.r, cases: melanger(cells).slice(0, S) };
  }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var api = { JEU: JEU, NB: NB, DELAI: DELAI, DUREE: DUREE, PART: PART, CHIFFRES: CHIFFRES, sosies: sosies, nouvelle: nouvelle, disposition: disposition, record: record, garderRecord: garderRecord, courant: function () { return actif; } };
  var actif = null; // partie en cours (pour les tests)
  var dernier = { chiffre: null }; // choix gardé pour « Rejouer » (null = au hasard)

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_CHIFFRES = { duree (s), delai (s), compte (s) } raccourcit la partie.
    var cfg = racine.AVENTURA_CHIFFRES || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, delai = cfg.delai > 0 ? cfg.delai : DELAI, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' chiffre' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      var h = '<div class="rep rep-prep mj-chiffres"><p class="rep-record">🏅 ' + texteRecord() + '</p><div class="rep-corps"><div class="rep-col-lettres">' +
        '<p class="rep-q" id="rep-q">Quel chiffre cherches-tu ?</p><div class="rep-touches" role="group" aria-labelledby="rep-q">';
      CHIFFRES.forEach(function (c) { h += '<button type="button" class="rep-touche rep-police-imp" data-c="' + c + '" aria-pressed="false">' + c + '</button>'; });
      h += '<button type="button" class="rep-touche rep-hasard" data-c="?" aria-pressed="false">🎲 Au hasard</button></div></div>' +
        '<button type="button" class="btn btn-principal rep-jouer" data-jouer="1">Jouer ! (' + duree + ' s)</button></div></div>';
      hote.innerHTML = h;
      majPrep();
      chargerRecord();
    }
    // Le record du profil est lu dans Supabase (si le joueur est connecté) ; le plus haut de la base et de l'appareil est gardé.
    function chargerRecord() {
      var C = racine.Compte; if (!C || !C.rpc) return;
      Promise.race([C.rpc('record_mj', { p_jeu: JEU, p_joueur: opts.profil || '' }), new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })]).then(function (r) {
        var n = r && typeof r.score === 'number' ? r.score : -1;
        if (!vivant || n < 0) return;
        if (n > record(profil)) garderRecord(profil, n);
        var el = hote.querySelector('.rep-record'); if (el) el.innerHTML = '🏅 ' + texteRecord();
      }).catch(function () { /* hors connexion : le record de l'appareil suffit */ });
    }
    function majPrep() {
      Array.prototype.forEach.call(hote.querySelectorAll('[data-c]'), function (b) {
        var c = b.getAttribute('data-c');
        b.setAttribute('aria-pressed', String(c === '?' ? dernier.chiffre === null : dernier.chiffre === c));
      });
    }

    // ---------- Partie ----------
    function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
    function lancer() {
      var base = dernier.chiffre === null ? chiffreHasard() : dernier.chiffre;
      jeu = { base: base, bons: 0, mauvais: 0, apparues: 0, slots: [], fini: false, debut: 0, prochain: 0 };
      actif = jeu;
      hote.innerHTML = '<div class="rep rep-jeu mj-chiffres"><div class="rep-hud"><div class="rep-cible"><small>Trouve<br>les</small><span class="rep-lettre-cible rep-police-imp">' + esc(base) + '</span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Chiffres trouvés">✓ 0</span></div></div>' +
        '<div class="rep-aire rep-police-imp" role="group" aria-label="Chiffres à toucher"></div>' +
        '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.rep-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span'); jeu.bonsEl = hote.querySelector('.rep-bons');
      ajusterHauteur();
      bati();
      var statut = hote.querySelector('#rep-statut'); if (statut) statut.textContent = 'Trouve les ' + base + '.';
      if (compte > 0) { // un court décompte laisse l'enfant regarder le chiffre demandé
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // La zone de jeu prend la place restante de l'écran (au moins 240 px de haut).
    function ajusterHauteur() {
      if (!jeu || !jeu.aire) return;
      // v10.63 : la place restante s'arrête au bas de la zone de l'écran (#minijeu-corps), pas au bas de la fenêtre : le pied de page
      // ne doit pas pousser la page (aucun défilement). Plancher abaissé à 120 px pour les très petits écrans.
      var cadre = jeu.aire.closest('.page-corps'), bas = cadre ? cadre.getBoundingClientRect().bottom : racine.innerHeight,
          top = jeu.aire.getBoundingClientRect().top, h = Math.max(120, Math.floor(bas - top - 2));
      jeu.aire.style.height = h + 'px';
    }
    function bati() {
      var aire = jeu.aire, W = aire.clientWidth || 300, H = aire.clientHeight || 300, disp = disposition(NB, W, H);
      jeu.c = disp.c; jeu.r = disp.r;
      disp.cases.forEach(function (cl) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'rep-let rep-vide';
        aire.appendChild(b);
        var slot = { el: b, cx: cl.cx, cy: cl.cy, jx: Math.random() - 0.5, jy: Math.random() - 0.5, occ: false, data: null };
        b.addEventListener('click', function () { toucher(slot); });
        jeu.slots.push(slot);
      });
      redim();
    }
    function redim() {
      if (!jeu || !jeu.slots.length) return;
      ajusterHauteur();
      var W = jeu.aire.clientWidth, H = jeu.aire.clientHeight; if (!W || !H) return;
      var cell = Math.min(W / jeu.c, H / jeu.r);
      var L = Math.min(Math.max(44, cell * 0.84 * TAILLE), cell * 0.9); // 70 % de l'emplacement, jamais moins de 44 px (zone de toucher)
      jeu.aire.style.setProperty('--L', L.toFixed(1) + 'px');
      jeu.slots.forEach(function (sl) {
        var ex = Math.max(0, W / jeu.c - L) * 0.8 / W, ey = Math.max(0, H / jeu.r - L) * 0.8 / H; // place libre autour du chiffre
        sl.el.style.setProperty('--x', (sl.cx + sl.jx * ex).toFixed(4)); sl.el.style.setProperty('--y', (sl.cy + sl.jy * ey).toFixed(4));
      });
    }
    function cibles() { return jeu.slots.filter(function (s) { return s.occ && s.data.cible; }).length; }
    // Le nouveau chiffre est-il demandé ? On garde à peu près le même nombre de chiffres demandés à l'écran.
    function veutCible() {
      var vis = cibles(), voulu = Math.round(NB * PART / 100);
      if (vis < Math.max(2, voulu - 1)) return true;
      if (vis > voulu) return false;
      return Math.random() < PART / 100;
    }
    function poser(slot, cible) {
      slot.data = nouvelle(jeu.base, cible); slot.occ = true;
      if (cible) jeu.apparues++;
      slot.el.textContent = slot.data.l; slot.el.setAttribute('aria-label', 'Chiffre ' + slot.data.l);
      slot.el.className = 'rep-let';
      if (!reduit) { void slot.el.offsetWidth; slot.el.className = 'rep-let rep-entre'; }
    }
    function vides(sauf) { return jeu.slots.filter(function (s) { return !s.occ && s !== sauf; }); }
    function retirer(slot) { slot.occ = false; slot.el.className = 'rep-let rep-vide'; }
    function commencer() {
      if (!vivant || !jeu) return;
      var voulu = Math.round(NB * PART / 100), libres = melanger(jeu.slots.slice()), i;
      for (i = 0; i < NB; i++) poser(libres[i], i < voulu);
      jeu.debut = performance.now(); jeu.prochain = jeu.debut + delai * 1000;
      timer = setInterval(tic, 100);
    }
    // Toucher un chiffre : il disparaît, et un AUTRE chiffre non demandé disparaît aussi ; deux nouveaux apparaissent ailleurs : un demandé
    // + un non demandé si le chiffre touché était bon, deux non demandés s'il était mauvais. Le nombre de chiffres à l'écran (13) et de
    // chiffres demandés ne change donc pas.
    function toucher(slot) {
      if (!jeu || jeu.fini || !slot.occ) return;
      var bon = slot.data.cible;
      if (bon) jeu.bons++; else jeu.mauvais++;
      retour(slot, bon);
      retirer(slot);
      var non = jeu.slots.filter(function (s) { return s !== slot && s.occ && !s.data.cible; }), autre = non.length ? tirer(non) : null;
      if (autre) retirer(autre);
      // Les nouveaux chiffres apparaissent ailleurs, jamais à la place de ceux qui viennent de disparaître.
      var ou = jeu.slots.filter(function (s) { return !s.occ && s !== slot && s !== autre; });
      var nouvelles = bon ? [true, false] : [false, false], k;
      for (k = 0; k < nouvelles.length && ou.length; k++) { var cas = tirer(ou); ou.splice(ou.indexOf(cas), 1); poser(cas, nouvelles[k]); }
      majHud((duree * 1000 - (performance.now() - jeu.debut)) / 1000);
    }
    // ✓ +1 (vert) ou ✗ (rouge) qui monte au-dessus du chiffre touché ; le signe s'ajoute à la couleur.
    function retour(slot, bon) {
      var p = document.createElement('div'); p.className = 'rep-fb ' + (bon ? 'rep-fb-bon' : 'rep-fb-mauvais'); p.textContent = bon ? '✓ +1' : '✗';
      p.style.left = (parseFloat(slot.el.style.getPropertyValue('--x')) * 100) + '%'; p.style.top = (parseFloat(slot.el.style.getPropertyValue('--y')) * 100) + '%';
      jeu.aire.appendChild(p); setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 700);
    }
    function majHud(restant) {
      if (!jeu) return;
      jeu.chrono.textContent = fmt(restant); jeu.barre.style.width = Math.max(0, restant / duree * 100) + '%'; jeu.bonsEl.textContent = '✓ ' + jeu.bons;
    }
    // Toutes les 2 secondes : un chiffre non demandé disparaît, un autre apparaît ailleurs (parfois un chiffre demandé).
    function tic() {
      if (!jeu || jeu.fini) return;
      var now = performance.now(), restant = duree - (now - jeu.debut) / 1000;
      if (now >= jeu.prochain) {
        jeu.prochain += delai * 1000;
        var non = jeu.slots.filter(function (s) { return s.occ && !s.data.cible; });
        if (non.length) { var vieux = tirer(non); retirer(vieux); var ou = vides(vieux); if (ou.length) poser(tirer(ou), veutCible()); }
      }
      majHud(restant);
      if (restant <= 0) finir();
    }
    function finir() {
      if (!jeu || jeu.fini) return;
      jeu.fini = true; clearInterval(timer); timer = null;
      var j = jeu, n = j.bons, m = j.mauvais, avantLocal = record(profil);
      garderRecord(profil, Math.max(avantLocal, n)); // l'appareil garde déjà le record, même si la base ne répond pas
      hote.innerHTML = '<p class="rep-attente" role="status">Calcul de ton score…</p>';
      var C = racine.Compte, envoi;
      if (C && C.rpc) {
        envoi = Promise.race([
          C.rpc('enregistrer_mj', { p_jeu: JEU, p_score: n, p_temps_ms: null, p_erreurs: m, p_variante: j.base, p_joueur: opts.profil || '' }),
          new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })
        ]).catch(function () { return null; });
      } else envoi = Promise.resolve(null);
      envoi.then(function (r) {
        if (!vivant) return;
        var avant = Math.max(avantLocal, r && typeof r.record_avant === 'number' ? r.record_avant : 0), nouveau = n > avant;
        garderRecord(profil, Math.max(avant, n));
        var ligne = '<strong>' + n + '</strong> chiffre' + (n > 1 ? 's' : '') + ' « ' + esc(j.base) + ' » trouvé' + (n > 1 ? 's' : '') +
          '<br>' + m + ' erreur' + (m > 1 ? 's' : '') + '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
        // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme au Quiz (hypothèse à valider).
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(true, ligne);
      });
    }

    // ---------- Branchements ----------
    function clic(e) {
      var b;
      if ((b = e.target.closest('[data-c]'))) { dernier.chiffre = b.getAttribute('data-c') === '?' ? null : b.getAttribute('data-c'); majPrep(); return; }
      if (e.target.closest('[data-jouer]')) lancer();
    }
    hote.addEventListener('click', clic);
    racine.addEventListener('resize', redim);
    prep();

    return {
      detruire: function () {
        vivant = false; actif = null;
        if (timer) clearInterval(timer);
        if (depart) clearInterval(depart);
        hote.removeEventListener('click', clic); racine.removeEventListener('resize', redim);
      }
    };
  }

  api.monter = monter;
  racine.MJChiffres = api;
})(window);
