// Mini-jeu « La lettre qui manque » (v10.84, demande du 30/11/2026, backlog ligne 579 : exercices des Lettres de Baby jeux en parties chronométrées).
// Une suite de 4 lettres qui se suivent dans l'alphabet avec un trou : l'enfant touche la lettre qui manque parmi 4 choix. 1 point par bonne
// réponse, puis une nouvelle suite aussitôt ; 3 cœurs : une mauvaise réponse en coûte un (la question reste), plus de cœur = fin de partie.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; MAJUSCULES seulement ; 4 choix (la bonne + 3 au hasard) ; la réponse n'est jamais la même
// deux fois d'affilée ; un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql).
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJLManque.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Styles : ceux du « Chiffre qui manque » (.mjm-*, .mjc-*) et de la Chasse aux lettres (.rep-*).
(function (racine) {
  'use strict';

  var JEU = 'lmanque';   // identifiant du jeu dans la base
  var ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // majuscules (hypothèse : comme l'alphabet dans l'ordre)
  var NB = 4;           // 4 lettres proposées (la bonne + 3 autres)
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la bonne réponse et la question suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-lmanque-records-v1';

  function alea(n) { return Math.floor(Math.random() * n); }

  // Question suivante : 4 lettres consécutives de l'alphabet, un trou à une place au hasard ; la réponse (n = rang de la lettre, 0 = A) change à
  // chaque fois ; 4 choix (la bonne + 3 autres lettres), dans le désordre.
  function question(avant) {
    var d, k, n, choix, i, j, t;
    do { d = alea(ALPHA.length - 3); k = alea(4); n = d + k; } while (avant && n === avant.n);
    choix = [n];
    while (choix.length < NB) { t = alea(ALPHA.length); if (choix.indexOf(t) < 0) choix.push(t); }
    for (i = choix.length - 1; i > 0; i--) { j = alea(i + 1); t = choix[i]; choix[i] = choix[j]; choix[j] = t; }
    return { d: d, k: k, n: n, choix: choix };
  }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, ALPHA: ALPHA, DUREE: DUREE, VIES: VIES, question: question, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_LMANQUE = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_LMANQUE || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bonne' + (r > 1 ? 's' : '') + ' réponse' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-lmanque"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Trouve la lettre qui manque dans la suite, puis touche-le. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Réponds au plus de questions possible !</p>' +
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
      var h = '<div class="rep rep-jeu mj-lmanque"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bonnes réponses">✓ 0</span></div></div>' +
        '<div class="mjc-corps"><div class="rep-aire mjm-aire" role="img" aria-label="Suite de lettres"></div>' +
        '<div class="rep-touches mjc-pave" role="group" aria-label="Quelle lettre manque ?"></div></div>';
      hote.innerHTML = h + '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mjm-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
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
    // Une question : 4 cases qui se suivent, l'une est un « ? ».
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      var pave = '';
      jeu.q.choix.forEach(function (c) { pave += '<button type="button" class="rep-touche rep-police-imp" data-c="' + c + '">' + ALPHA.charAt(c) + '</button>'; });
      hote.querySelector('.mjc-pave').innerHTML = pave;
      var h = '', lu = [];
      for (var i = 0; i < 4; i++) {
        var v = ALPHA.charAt(jeu.q.d + i), trou = i === jeu.q.k;
        h += '<span class="mjm-case rep-police-imp' + (trou ? ' mjm-trou' : '') + (reduit ? '' : ' mjb-entre') + '" aria-hidden="true">' + (trou ? '?' : v) + '</span>';
        lu.push(trou ? 'une lettre qui manque' : v);
      }
      jeu.aire.innerHTML = '<div class="mjm-suite">' + h + '</div>';
      jeu.aire.setAttribute('aria-label', lu.join(', ')); // lu par les lecteurs d'écran
    }
    function repondre(c) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q) return;
      var bouton = hote.querySelector('.mjc-pave [data-c="' + c + '"]');
      if (c === jeu.q.n) { // la bonne réponse : 1 point, question suivante
        jeu.bons++; jeu.attente = true;
        if (bouton) bouton.classList.add('mjc-juste');
        setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
      } else { // une mauvaise : un cœur de moins, la lettre se grise, la question reste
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
  racine.MJLManque = api;
})(window);
