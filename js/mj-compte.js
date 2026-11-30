// Mini-jeu « Compte les objets » (v10.72, demande du 30/11/2026, backlog ligne 596). Une partie d'une minute : des objets identiques (1 à 10) sont
// dessinés, l'enfant les compte et touche le bon chiffre sur un pavé de 1 à 10. 1 point par bonne réponse, puis une nouvelle question aussitôt ;
// 3 cœurs : une mauvaise réponse en coûte un (la question reste), plus de cœur = fin de partie. Choix de l'utilisateur (30/11/2026) : réponse au
// pavé de chiffres, de 1 à 10 objets seulement (pas de niveaux).
// Hypothèses à valider : durée 60 s ; décompte de 3 s avant le départ ; l'objet change à chaque question (10 dessins), la quantité aussi (jamais deux
// fois la même d'affilée) ; un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql),
// recopié sur l'appareil. Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJCompte.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Styles : ceux de la Chasse aux lettres (.rep-*) et des bulles (.mjb-regle) ; les objets et le pavé ont les leurs (.mjc-*).
(function (racine) {
  'use strict';

  var JEU = 'compte';   // identifiant du jeu dans la base
  var MAX = 10;         // on compte de 1 à 10 objets
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la bonne réponse et la question suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-compte-records-v1';
  var OBJETS = [['🍎', 'pommes'], ['⭐', 'étoiles'], ['🐟', 'poissons'], ['🚗', 'voitures'], ['🎈', 'ballons'], ['🐞', 'coccinelles'], ['🍓', 'fraises'], ['🧸', 'ours en peluche'], ['🌸', 'fleurs'], ['⚽', 'ballons de foot']];

  function alea(n) { return Math.floor(Math.random() * n); }

  // Question suivante : une quantité de 1 à 10 et un dessin, différents de la question d'avant.
  function question(avant) {
    var n, o;
    do { n = 1 + alea(MAX); } while (avant && n === avant.n);
    do { o = alea(OBJETS.length); } while (avant && o === avant.o);
    return { n: n, o: o };
  }

  // Place les bulles sans qu'elles se touchent dans une zone W × H : la plus grosse d'abord, des essais au hasard ; l'écart minimum diminue
  // si la place manque. Rend les centres en fractions de la largeur et de la hauteur, dans l'ordre des diamètres reçus.
  function placer(diams, W, H) {
    var ordre = diams.map(function (d, i) { return { d: d, i: i }; }).sort(function (a, b) { return b.d - a.d; });
    for (var ecart = 12; ecart >= -4; ecart -= 4) {
      var pris = [], res = [], ok = true;
      for (var k = 0; k < ordre.length && ok; k++) {
        var r = ordre[k].d / 2, place = null;
        for (var essai = 0; essai < 300 && !place; essai++) {
          var x = r + 4 + Math.random() * Math.max(0, W - ordre[k].d - 8), y = r + 4 + Math.random() * Math.max(0, H - ordre[k].d - 8);
          if (pris.every(function (p) { return Math.hypot(p.x - x, p.y - y) >= p.r + r + ecart; })) place = { x: x, y: y, r: r };
        }
        if (place) { pris.push(place); res[ordre[k].i] = { x: place.x / W, y: place.y / H }; } else ok = false;
      }
      if (ok) return res;
    }
    // Secours (zone vraiment trop petite) : une grille, les bulles peuvent se toucher.
    var c = Math.ceil(Math.sqrt(diams.length * W / H)), l = Math.ceil(diams.length / c);
    return diams.map(function (d, i) { return { x: ((i % c) + 0.5) / c, y: (Math.floor(i / c) + 0.5) / l }; });
  }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  function niveauGarde(profil) { try { var v = JSON.parse(localStorage.getItem(CLE_NIVEAU)); return niveauValide(v && v[profil || 'invite']); } catch (e) { return 1; } }
  function garderNiveau(profil, n) { try { var v = JSON.parse(localStorage.getItem(CLE_NIVEAU)) || {}; v[profil || 'invite'] = n; localStorage.setItem(CLE_NIVEAU, JSON.stringify(v)); } catch (e) { /* sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, MAX: MAX, DUREE: DUREE, VIES: VIES, OBJETS: OBJETS, question: question, placer: placer, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_COMPTE = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_COMPTE || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bonne' + (r > 1 ? 's' : '') + ' réponse' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-compte"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Compte les objets, puis touche le bon chiffre. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Réponds au plus de questions possible !</p>' +
        '<button type="button" class="btn btn-principal rep-jouer" data-jouer="1">Jouer ! (' + duree + ' s)</button></div>';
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

    // ---------- Partie ----------
    function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
    function coeurs() {
      var s = '';
      for (var i = 0; i < VIES; i++) s += i < jeu.vies ? '♥' : '<span class="perdu">♥</span>';
      return s;
    }
    function lancer() {
      jeu = { bons: 0, vies: VIES, fini: false, debut: 0, q: null, attente: false };
      actif = jeu;
      var h = '<div class="rep rep-jeu mj-compte"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bonnes réponses">✓ 0</span></div></div>' +
        '<div class="mjc-corps"><div class="rep-aire mjc-aire" role="img" aria-label="Objets à compter"></div>' +
        '<div class="rep-touches mjc-pave" role="group" aria-label="Combien y en a-t-il ?">';
      for (var c = 1; c <= MAX; c++) h += '<button type="button" class="rep-touche rep-police-imp" data-c="' + c + '">' + c + '</button>';
      hote.innerHTML = h + '</div></div><p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mjc-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]'); jeu.corps = hote.querySelector('.mjc-corps');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) { // un court décompte laisse l'enfant se préparer
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // Le jeu (objets + pavé) prend la place restante de l'écran, sans jamais faire défiler la page ; la zone des objets prend ce que le pavé laisse.
    function ajusterHauteur() {
      if (!jeu || !jeu.corps) return;
      var cadre = jeu.corps.closest('.page-corps'), bas = cadre ? cadre.getBoundingClientRect().bottom : racine.innerHeight,
          top = jeu.corps.getBoundingClientRect().top, h = Math.max(200, Math.floor(bas - top - 2));
      jeu.corps.style.height = h + 'px';
    }
    function commencer() {
      if (!vivant || !jeu) return;
      jeu.debut = performance.now();
      timer = setInterval(tic, 100);
      nouvelle();
    }
    // Une question : N objets identiques, placés sans se toucher dans la zone.
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      Array.prototype.forEach.call(jeu.aire.querySelectorAll('.mjc-objet'), function (b) { b.parentNode.removeChild(b); });
      Array.prototype.forEach.call(hote.querySelectorAll('.mjc-pave .rep-touche'), function (b) { b.disabled = false; b.classList.remove('mjc-faux', 'mjc-juste'); });
      var W = jeu.aire.clientWidth || 300, H = jeu.aire.clientHeight || 200;
      var d = Math.max(22, Math.min(64, Math.floor(Math.sqrt(0.3 * W * H / jeu.q.n)))); // grosseur commune, au plus 64 px
      var diams = []; for (var i = 0; i < jeu.q.n; i++) diams.push(d);
      var pos = placer(diams, W, H);
      for (i = 0; i < jeu.q.n; i++) {
        var o = document.createElement('span'); o.className = 'mjc-objet' + (reduit ? '' : ' mjb-entre'); o.setAttribute('aria-hidden', 'true'); o.textContent = OBJETS[jeu.q.o][0];
        o.style.setProperty('--d', d + 'px'); o.style.setProperty('--x', pos[i].x.toFixed(4)); o.style.setProperty('--y', pos[i].y.toFixed(4));
        jeu.aire.appendChild(o);
      }
      jeu.aire.setAttribute('aria-label', jeu.q.n + ' ' + OBJETS[jeu.q.o][1]); // lu par les lecteurs d'écran : l'aide pour compter
    }
    function repondre(c) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q) return;
      var bouton = hote.querySelector('.mjc-pave [data-c="' + c + '"]');
      if (c === jeu.q.n) { // la bonne réponse : 1 point, question suivante
        jeu.bons++; jeu.attente = true;
        if (bouton) bouton.classList.add('mjc-juste');
        setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
      } else { // une mauvaise : un cœur de moins, le chiffre se grise, la question reste
        jeu.vies--;
        if (bouton) { bouton.disabled = true; bouton.classList.add('mjc-faux'); }
        if (jeu.vies <= 0) { majHud((duree * 1000 - (performance.now() - jeu.debut)) / 1000); finir(); return; }
      }
      majHud((duree * 1000 - (performance.now() - jeu.debut)) / 1000);
    }
    function majHud(restant) {
      if (!jeu) return;
      jeu.chrono.textContent = fmt(restant); jeu.barre.style.width = Math.max(0, restant / duree * 100) + '%'; jeu.bonsEl.textContent = '✓ ' + jeu.bons;
      jeu.coeursEl.innerHTML = coeurs(); jeu.coeursEl.setAttribute('aria-label', jeu.vies + (jeu.vies > 1 ? ' vies' : ' vie') + ' sur ' + VIES);
    }
    function tic() {
      if (!jeu || jeu.fini) return;
      var restant = duree - (performance.now() - jeu.debut) / 1000;
      majHud(restant);
      if (restant <= 0) finir();
    }
    function finir() {
      if (!jeu || jeu.fini) return;
      jeu.fini = true; clearInterval(timer); timer = null;
      var j = jeu, n = j.bons, perdus = VIES - Math.max(0, j.vies), avantLocal = record(profil);
      garderRecord(profil, Math.max(avantLocal, n)); // l'appareil garde déjà le record, même si la base ne répond pas
      hote.innerHTML = '<p class="rep-attente" role="status">Calcul de ton score…</p>';
      var C = racine.Compte, envoi;
      if (C && C.rpc) {
        envoi = Promise.race([
          C.rpc('enregistrer_mj', { p_jeu: JEU, p_score: n, p_temps_ms: null, p_erreurs: perdus, p_variante: '', p_joueur: opts.profil || '' }),
          new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })
        ]).catch(function () { return null; });
      } else envoi = Promise.resolve(null);
      envoi.then(function (r) {
        if (!vivant) return;
        var avant = Math.max(avantLocal, r && typeof r.record_avant === 'number' ? r.record_avant : 0), nouveau = n > avant;
        garderRecord(profil, Math.max(avant, n));
        var ligne = '<strong>' + n + '</strong> bonne' + (n > 1 ? 's' : '') + ' réponse' + (n > 1 ? 's' : '') + (j.vies <= 0 ? '<br>Plus de cœur !' : '') +
          '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
        // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme au Quiz et à Attrape le chiffre.
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(n > 0, ligne);
      });
    }

    // ---------- Branchements ----------
    function clic(e) {
      var b = e.target.closest('.mjc-pave [data-c]');
      if (b) { repondre(Number(b.getAttribute('data-c'))); return; }
      if (e.target.closest('[data-jouer]')) lancer();
    }
    hote.addEventListener('click', clic);
    prep();

    return {
      detruire: function () {
        vivant = false; actif = null;
        if (timer) clearInterval(timer);
        if (depart) clearInterval(depart);
        hote.removeEventListener('click', clic);
      }
    };
  }

  api.monter = monter;
  racine.MJCompte = api;
})(window);
