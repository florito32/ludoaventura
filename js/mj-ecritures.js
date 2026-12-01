// Mini-jeu « Un son, des écritures » (v10.90, demande du 30/11/2026, backlog ligne 579 ; reprend l'exercice « Un son, des écritures » de Baby jeux).
// La voix (Voix.lire) dit « Touche une façon d'écrire le son. in. Comme dans lapin. » ; l'enfant touche, parmi 4 choix, une écriture de ce son (IN, AIN, UN…) ;
// un gros bouton 🔊 permet de réécouter. Sans synthèse vocale sur l'appareil, le son est écrit à la place (le jeu reste jouable).
// 1 point par bonne réponse, puis une nouvelle question aussitôt ; 3 cœurs : une mauvaise réponse en coûte un (la question reste), plus de cœur = fin.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; écritures en minuscules ; sons et écritures de Baby jeux (in, an, o, è, é, on) ; une seule bonne réponse parmi 4
// (les 3 autres sont des écritures d'autres sons, jamais valables pour le son demandé) ; jamais le même son deux fois d'affilée ;
// un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil.
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJEcritures.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var JEU = 'ecritures';  // identifiant du jeu dans la base
  // Les sons de Baby jeux (js/baby.js) : { son, ex, ecritures[] }. Copie de secours si Baby jeux n'est pas chargé (tests isolés).
  var SONS = (racine.Baby && racine.Baby.SONS) || [
    { son: 'in', ex: 'lapin', ecritures: ['IN', 'AIN', 'EIN', 'IM', 'UN'] }, { son: 'an', ex: 'maman', ecritures: ['AN', 'EN', 'AM', 'EM'] },
    { son: 'o', ex: 'vélo', ecritures: ['O', 'AU', 'EAU'] }, { son: 'è', ex: 'fraise', ecritures: ['È', 'AI', 'EI', 'Ê'] },
    { son: 'é', ex: 'bébé', ecritures: ['É', 'ER', 'EZ'] }, { son: 'on', ex: 'ballon', ecritures: ['ON', 'OM'] }];
  var NB = 4;           // 4 écritures proposées (une bonne + 3 autres)
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la bonne réponse et la question suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-ecritures-records-v1';

  function alea(n) { return Math.floor(Math.random() * n); }
  function min(x) { return String(x).toLowerCase(); }

  // Question suivante : un son (s = rang dans SONS) différent de celui d'avant ; 4 choix dans le désordre : une écriture du son (b = la bonne)
  // et 3 écritures d'autres sons (jamais une écriture valable pour ce son). Les choix sont des textes en minuscules.
  function question(avant) {
    var s, b, choix, autres = [], i, j, t;
    do { s = alea(SONS.length); } while (avant && s === avant.s && SONS.length > 1);
    b = min(SONS[s].ecritures[alea(SONS[s].ecritures.length)]);
    SONS.forEach(function (g, k) { if (k !== s) g.ecritures.forEach(function (e) { e = min(e); if (autres.indexOf(e) < 0 && SONS[s].ecritures.map(min).indexOf(e) < 0) autres.push(e); }); });
    choix = [b];
    while (choix.length < NB) { t = autres.splice(alea(autres.length), 1)[0]; choix.push(t); }
    for (i = choix.length - 1; i > 0; i--) { j = alea(i + 1); t = choix[i]; choix[i] = choix[j]; choix[j] = t; }
    return { s: s, b: b, choix: choix };
  }
  // Ce que dit la voix : le son seul, puis repris avec son mot exemple (« in. Comme dans lapin. »), comme dans Baby jeux.
  function oral(s) { return 'Touche une façon d’écrire le son. ' + SONS[s].son + '. Comme dans ' + SONS[s].ex + '.'; }
  function valable(s, e) { return SONS[s].ecritures.map(min).indexOf(e) >= 0; }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, SONS: SONS, valable: valable, oral: oral, DUREE: DUREE, VIES: VIES, question: question, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_ECRITURES = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_ECRITURES || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bonne' + (r > 1 ? 's' : '') + ' réponse' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-ecritures"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Écoute le son (🔊) et touche une façon de l’écrire. Tu peux le réécouter. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Réponds au plus de questions possible !</p>' +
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
      var h = '<div class="rep rep-jeu mj-ecritures"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bonnes réponses">✓ 0</span></div></div>' +
        '<div class="mjc-corps"><div class="rep-aire mje-aire" role="group" aria-label="Question"></div>' +
        '<div class="rep-touches mjc-pave" role="group" aria-label="Quelle écriture a ce son ?"></div></div>';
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
    // Une question : la voix dit le son ; le bouton 🔊 le redit ; 4 écritures à toucher.
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      var pave = '';
      jeu.q.choix.forEach(function (c) { pave += '<button type="button" class="rep-touche rep-police-imp" data-c="' + c + '">' + c + '</button>'; });
      hote.querySelector('.mjc-pave').innerHTML = pave;
      var phrase = oral(jeu.q.s), voix = racine.Voix && racine.Voix.disponible();
      // Avec la voix : seulement le bouton 🔊 (la réponse n'est pas écrite). Sans voix : la phrase écrite remplace le son.
      jeu.aire.innerHTML = '<div class="mje-scene">' + (voix ? '<p class="mje-phrase">Quelle écriture a ce son ?</p><button type="button" class="mje-ecoute" data-ecoute="1" aria-label="Écouter le son">🔊</button>' : '<p class="mje-phrase">Touche une façon d’écrire le son « ' + SONS[jeu.q.s].son + ' », comme dans ' + SONS[jeu.q.s].ex + '.</p>') + '</div>';
      if (voix) racine.Voix.lire(phrase);
    }
    function repondre(e) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q) return;
      var bouton = hote.querySelector('.mjc-pave [data-c="' + e + '"]');
      if (e === jeu.q.b) { // la bonne réponse : 1 point, question suivante
        jeu.bons++; jeu.attente = true;
        if (bouton) bouton.classList.add('mjc-juste');
        setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
      } else { // une mauvaise : un cœur de moins, l'écriture se grise, la question reste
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
      if (e.target.closest('[data-ecoute]')) { if (jeu && jeu.q && racine.Voix) racine.Voix.lire(oral(jeu.q.s)); return; }
      if (b) { repondre(b.getAttribute('data-c')); return; }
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
  racine.MJEcritures = api;
})(window);
