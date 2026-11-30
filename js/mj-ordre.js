// Mini-jeu « Du plus petit au plus grand » (demande du 30/11/2026, backlog ligne 579 : exercices des Chiffres de Baby jeux en parties chronométrées).
// 4 chiffres différents (de 1 à 10) en désordre : l'enfant les touche du plus petit au plus grand. Chaque bon chiffre se range (vert) ;
// les 4 rangés = 1 point, puis 4 autres chiffres aussitôt. 3 cœurs : un chiffre touché trop tôt en coûte un (il tremble, la suite reste),
// plus de cœur = fin de partie.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; 1 point par suite rangée (et non par chiffre) ; jamais deux fois les mêmes 4 chiffres
// d'affilée ; un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil.
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJOrdre.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Styles : ceux de la Chasse aux lettres (.rep-*), des bulles (.mjb-regle, .mjb-secoue), du « Chiffre qui manque » (.mjm-*) ; les siens (.mjo-*).
(function (racine) {
  'use strict';

  var JEU = 'ordre';    // identifiant du jeu dans la base
  var MAX = 10;         // chiffres de 1 à 10
  var NB = 4;           // chiffres à ranger par question
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la suite rangée et la suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-ordre-records-v1';

  function alea(n) { return Math.floor(Math.random() * n); }

  // Question suivante : NB chiffres différents entre 1 et MAX, montrés en désordre (jamais déjà rangés) ; jamais les mêmes que la fois d'avant.
  function question(avant) {
    var nb, cle;
    do {
      var tous = []; for (var i = 1; i <= MAX; i++) tous.push(i);
      for (var j = tous.length - 1; j > 0; j--) { var k = alea(j + 1), t = tous[j]; tous[j] = tous[k]; tous[k] = t; }
      nb = tous.slice(0, NB);
      cle = nb.slice().sort(function (a, b) { return a - b; }).join('-');
    } while ((avant && cle === avant.cle) || estRange(nb));
    return { montres: nb, bon: nb.slice().sort(function (a, b) { return a - b; }), cle: cle, fait: 0 };
  }
  function estRange(nb) { for (var i = 1; i < nb.length; i++) if (nb[i] < nb[i - 1]) return false; return true; }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, MAX: MAX, NB: NB, DUREE: DUREE, VIES: VIES, question: question, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_ORDRE = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_ORDRE || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' suite' + (r > 1 ? 's' : '') + ' rangée' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-ordre"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Touche les ' + NB + ' chiffres du plus petit au plus grand, puis d’autres arrivent. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Range le plus de suites possible !</p>' +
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
      hote.innerHTML = '<div class="rep rep-jeu mj-ordre"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Suites rangées">✓ 0</span></div></div>' +
        '<div class="mjo-corps"><div class="rep-aire mjo-aire" role="group" aria-label="Chiffres à ranger, du plus petit au plus grand"></div></div>' +
        '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mjo-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]'); jeu.corps = hote.querySelector('.mjo-corps');
      jeu.statut = hote.querySelector('#rep-statut');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) { // un court décompte laisse l'enfant se préparer
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // Le jeu prend la place restante de l'écran, sans jamais faire défiler la page.
    function ajusterHauteur() {
      if (!jeu || !jeu.corps) return;
      var cadre = jeu.corps.closest('.page-corps'), bas = cadre ? cadre.getBoundingClientRect().bottom : racine.innerHeight,
          top = jeu.corps.getBoundingClientRect().top, h = Math.max(160, Math.floor(bas - top - 2));
      jeu.corps.style.height = h + 'px';
    }
    function commencer() {
      if (!vivant || !jeu) return;
      jeu.debut = performance.now();
      timer = setInterval(tic, 100);
      nouvelle();
    }
    // Une question : 4 tuiles-boutons en désordre.
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      var h = '';
      jeu.q.montres.forEach(function (v) {
        h += '<button type="button" class="mjm-case mjo-tuile rep-police-imp' + (reduit ? '' : ' mjo-entre') + '" data-n="' + v + '">' + v + '</button>';
      });
      jeu.aire.innerHTML = '<div class="mjm-suite">' + h + '</div>';
    }
    function toucher(b) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q || b.disabled) return;
      var v = Number(b.getAttribute('data-n')), attendu = jeu.q.bon[jeu.q.fait];
      if (v === attendu) { // le bon chiffre : il se range (vert, avec son rang)
        jeu.q.fait++;
        b.disabled = true; b.classList.add('mjo-range'); b.setAttribute('data-rang', String(jeu.q.fait));
        if (jeu.q.fait >= NB) { // la suite est rangée : 1 point, suite suivante
          jeu.bons++; jeu.attente = true;
          if (jeu.statut) jeu.statut.textContent = 'Bravo, c’est rangé !';
          setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
        }
      } else { // trop tôt : un cœur de moins, le chiffre tremble, la suite reste
        jeu.vies--;
        if (jeu.statut) jeu.statut.textContent = 'Pas encore : cherche le plus petit chiffre qui reste.';
        if (!reduit) { b.classList.remove('mjb-secoue'); void b.offsetWidth; b.classList.add('mjb-secoue'); }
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
        var ligne = '<strong>' + n + '</strong> suite' + (n > 1 ? 's' : '') + ' rangée' + (n > 1 ? 's' : '') + (j.vies <= 0 ? '<br>Plus de cœur !' : '') +
          '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
        // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme au Quiz et à Attrape le chiffre.
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(n > 0, ligne);
      });
    }

    // ---------- Branchements ----------
    function clic(e) {
      var b = e.target.closest('.mjo-tuile');
      if (b) { toucher(b); return; }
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
  racine.MJOrdre = api;
})(window);
