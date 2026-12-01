// Mini-jeu « Les syllabes » (v10.89, demande du 30/11/2026, backlog ligne 579 ; reprend l'exercice « Les syllabes » de Baby jeux).
// La voix (Voix.lire) dit « Touche la syllabe. ba. ba. » (la syllabe seule, deux fois, comme dans Baby jeux) ; l'enfant touche la syllabe parmi 4 choix ;
// un gros bouton 🔊 permet de réécouter. Sans synthèse vocale sur l'appareil, la syllabe est écrite à la place (le jeu reste jouable).
// 1 point par bonne réponse, puis une nouvelle question aussitôt ; 3 cœurs : une mauvaise réponse en coûte un (la question reste), plus de cœur = fin.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; syllabes en minuscules (ba, di…) comme dans Baby jeux ; consonnes B D F L M N P R S T V + voyelles A I O U ; 4 choix (la bonne, une autre voyelle,
// une autre consonne, puis une syllabe au hasard) ; jamais la même syllabe deux fois d'affilée ;
// un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil.
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJSyllabes.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Styles : ceux de « J'entends le chiffre » (.mje-*), du pavé de « La lettre qui manque » (4 touches, .mj-syllabes) et de la Chasse aux lettres (.rep-*).
(function (racine) {
  'use strict';

  var JEU = 'syllabes';  // identifiant du jeu dans la base
  var CONS = 'BDFLMNPRSTV'; // consonnes qui se lisent bien suivies d'une voyelle (comme Baby jeux)
  var VOY = 'AIOU';
  // Les 44 syllabes possibles, en minuscules : ba, bi, bo, bu, da…
  var SYLL = []; (function () { for (var i = 0; i < CONS.length; i++) for (var j = 0; j < VOY.length; j++) SYLL.push((CONS.charAt(i) + VOY.charAt(j)).toLowerCase()); })();
  var NB = 4;           // 4 lettres proposées (la bonne + 3 autres)
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la bonne réponse et la question suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-syllabes-records-v1';

  function alea(n) { return Math.floor(Math.random() * n); }

  // Question suivante : une syllabe (n = rang dans SYLL) différente de celle d'avant ; 4 choix dans le désordre : la bonne, la même consonne
  // avec une autre voyelle, la même voyelle avec une autre consonne, puis une syllabe au hasard.
  function question(avant) {
    var n, choix, i, j, t, c, v, a, b;
    do { n = alea(SYLL.length); } while (avant && n === avant.n);
    c = SYLL[n].charAt(0); v = SYLL[n].charAt(1);
    do { a = SYLL.indexOf(c + VOY.toLowerCase().charAt(alea(VOY.length))); } while (SYLL[a] === SYLL[n]);
    do { b = SYLL.indexOf(CONS.toLowerCase().charAt(alea(CONS.length)) + v); } while (b === n);
    choix = [n, a, b];
    while (choix.length < NB) { t = alea(SYLL.length); if (choix.indexOf(t) < 0) choix.push(t); }
    for (i = choix.length - 1; i > 0; i--) { j = alea(i + 1); t = choix[i]; choix[i] = choix[j]; choix[j] = t; }
    return { n: n, choix: choix };
  }
  // Ce que dit la voix : la syllabe seule, deux fois (chaque morceau est lu à part, lentement : voir Voix.preparer).
  function oral(n) { var l = SYLL[n]; return 'Touche la syllabe. ' + l + '. ' + l + '.'; }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, SYLL: SYLL, oral: oral, DUREE: DUREE, VIES: VIES, question: question, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_SYLLABES = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_SYLLABES || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bonne' + (r > 1 ? 's' : '') + ' réponse' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-syllabes"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Écoute la syllabe (🔊) et touche-la. Tu peux la réécouter. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Réponds au plus de questions possible !</p>' +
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
      var h = '<div class="rep rep-jeu mj-syllabes"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bonnes réponses">✓ 0</span></div></div>' +
        '<div class="mjc-corps"><div class="rep-aire mje-aire" role="group" aria-label="Question"></div>' +
        '<div class="rep-touches mjc-pave" role="group" aria-label="Quelle syllabe as-tu entendue ?"></div></div>';
      hote.innerHTML = h + '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mje-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]'); jeu.corps = hote.querySelector('.mjc-corps');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) { // un court décompte laisse l'enfant se préparer
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // Le jeu (zone d'écoute + choix) prend la place restante de l'écran, sans jamais faire défiler la page ; la zone des objets prend ce que le pavé laisse.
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
    // Une question : la voix dit la syllabe ; le bouton 🔊 la redit ; 4 syllabes à toucher.
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      var pave = '';
      jeu.q.choix.forEach(function (c) { pave += '<button type="button" class="rep-touche rep-police-imp" data-c="' + c + '">' + SYLL[c] + '</button>'; });
      hote.querySelector('.mjc-pave').innerHTML = pave;
      var phrase = oral(jeu.q.n), voix = racine.Voix && racine.Voix.disponible();
      // Avec la voix : seulement le bouton 🔊 (la réponse n'est pas écrite). Sans voix : la phrase écrite remplace le son.
      jeu.aire.innerHTML = '<div class="mje-scene">' + (voix ? '<p class="mje-phrase">Quelle syllabe entends-tu ?</p><button type="button" class="mje-ecoute" data-ecoute="1" aria-label="Écouter la syllabe">🔊</button>' : '<p class="mje-phrase">Touche la syllabe ' + SYLL[jeu.q.n] + '.</p>') + '</div>';
      if (voix) racine.Voix.lire(phrase);
    }
    function repondre(c) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q) return;
      var bouton = hote.querySelector('.mjc-pave [data-c="' + c + '"]');
      if (c === jeu.q.n) { // la bonne réponse : 1 point, question suivante
        jeu.bons++; jeu.attente = true;
        if (bouton) bouton.classList.add('mjc-juste');
        setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
      } else { // une mauvaise : un cœur de moins, la syllabe se grise, la question reste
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
      jeu.fini = true; clearInterval(timer); timer = null; if (racine.Voix) racine.Voix.taire();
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
      if (e.target.closest('[data-ecoute]')) { if (jeu && jeu.q && racine.Voix) racine.Voix.lire(oral(jeu.q.n)); return; }
      if (b) { repondre(Number(b.getAttribute('data-c'))); return; }
      if (e.target.closest('[data-jouer]')) lancer();
    }
    hote.addEventListener('click', clic);
    prep();

    return {
      detruire: function () {
        vivant = false; actif = null; if (racine.Voix) racine.Voix.taire();
        if (timer) clearInterval(timer);
        if (depart) clearInterval(depart);
        hote.removeEventListener('click', clic);
      }
    };
  }

  api.monter = monter;
  racine.MJSyllabes = api;
})(window);
