// Mini-jeu « Où y en a-t-il le plus ? » (v10.78, demande du 30/11/2026, backlog ligne 579). Une partie d'une minute : deux paniers montrent chacun
// 1 à 10 objets identiques (deux quantités différentes) ; l'enfant touche celui qui en contient le plus. 1 point par bonne réponse, puis une nouvelle
// question aussitôt ; 3 cœurs : une erreur en coûte un (la question reste, le panier se grise), plus de cœur = fin de partie.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; l'objet change à chaque question ; un seul record par profil (points), dans la table commune
// des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil. Lancé par js/minijeux.js : window.MJPlus.monter(hote, { profil, fini(gagne, ligneHtml) }).
// Styles : ceux de la Chasse aux lettres (.rep-*) et des bulles (.mjb-regle) ; les paniers ont les leurs (.mjp-*).
(function (racine) {
  'use strict';

  var JEU = 'plus';
  var MAX = 10;
  var DUREE = 60, VIES = 3, COMPTE = 3, PAUSE = 450, DELAI_BASE = 4000;
  var CLE_RECORDS = 'ludoaventura-mj-plus-records-v1';
  var OBJETS = [['🍎', 'pommes'], ['⭐', 'étoiles'], ['🐟', 'poissons'], ['🚗', 'voitures'], ['🎈', 'ballons'], ['🐞', 'coccinelles'], ['🍓', 'fraises'], ['🧸', 'ours en peluche'], ['🌸', 'fleurs'], ['⚽', 'ballons de foot']];

  function alea(n) { return Math.floor(Math.random() * n); }

  // Question suivante : deux quantités différentes de 1 à 10 (une seule est la plus grande), côté au hasard, objet différent de la question d'avant.
  function question(avant) {
    var a = 1 + alea(MAX), b, o;
    do { b = 1 + alea(MAX); } while (b === a);
    do { o = alea(OBJETS.length); } while (avant && o === avant.o);
    var paniers = alea(2) ? [a, b] : [b, a];
    return { paniers: paniers, bonne: paniers[0] > paniers[1] ? 0 : 1, o: o };
  }

  // Grille régulière de n places dans un panier (colonnes × rangées) : les objets sont faciles à compter, sans se toucher.
  function grille(n) {
    var c = n <= 2 ? n : (n <= 6 ? 3 : (n <= 8 ? 4 : 5));
    return { c: c, l: Math.ceil(n / c) };
  }

  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null;
  var api = { JEU: JEU, MAX: MAX, DUREE: DUREE, VIES: VIES, OBJETS: OBJETS, question: question, grille: grille, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_PLUS = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_PLUS || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;

    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bonne' + (r > 1 ? 's' : '') + ' réponse' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-plus"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Deux paniers : touche celui qui contient le plus d’objets. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Réponds au plus de questions possible !</p>' +
        '<button type="button" class="btn btn-principal rep-jouer" data-jouer="1">Jouer ! (' + duree + ' s)</button></div>';
      chargerRecord();
    }
    function chargerRecord() {
      var C = racine.Compte; if (!C || !C.rpc) return;
      Promise.race([C.rpc('record_mj', { p_jeu: JEU, p_joueur: opts.profil || '' }), new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })]).then(function (r) {
        var n = r && typeof r.score === 'number' ? r.score : -1;
        if (!vivant || n < 0) return;
        if (n > record(profil)) garderRecord(profil, n);
        var el = hote.querySelector('.rep-record'); if (el) el.innerHTML = '🏅 ' + texteRecord();
      }).catch(function () { /* hors connexion : le record de l'appareil suffit */ });
    }

    function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
    function coeurs() { var s = ''; for (var i = 0; i < VIES; i++) s += i < jeu.vies ? '♥' : '<span class="perdu">♥</span>'; return s; }
    function lancer() {
      jeu = { bons: 0, vies: VIES, fini: false, debut: 0, q: null, attente: false };
      actif = jeu;
      hote.innerHTML = '<div class="rep rep-jeu mj-plus"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bonnes réponses">✓ 0</span></div></div>' +
        '<div class="mjp-corps"><div class="rep-aire mjp-aire" role="group" aria-label="Où y en a-t-il le plus ?"></div></div>' +
        '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mjp-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]'); jeu.corps = hote.querySelector('.mjp-corps');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) {
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // Les deux paniers prennent toute la place restante de l'écran, sans jamais faire défiler la page.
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
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false;
      var h = '', emoji = OBJETS[jeu.q.o][0];
      for (var k = 0; k < 2; k++) {
        var n = jeu.q.paniers[k], g = grille(n), cases = '';
        for (var i = 0; i < n; i++) cases += '<span class="mjp-objet" aria-hidden="true">' + emoji + '</span>';
        h += '<button type="button" class="mjp-panier" data-p="' + k + '" aria-label="' + (k ? 'Panier de droite' : 'Panier de gauche') + ' : ' + n + ' ' + OBJETS[jeu.q.o][1] + '">' +
          '<span class="mjp-grille" data-css="--c:' + g.c + ';--l:' + g.l + '">' + cases + '</span></button>';
      }
      jeu.aire.innerHTML = h;
    }
    function repondre(k) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q) return;
      var bouton = hote.querySelector('.mjp-panier[data-p="' + k + '"]');
      if (k === jeu.q.bonne) {
        jeu.bons++; jeu.attente = true;
        if (bouton) bouton.classList.add('mjp-juste');
        setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
      } else {
        jeu.vies--;
        if (bouton) { bouton.disabled = true; bouton.classList.add('mjp-faux'); }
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
      garderRecord(profil, Math.max(avantLocal, n));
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
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(n > 0, ligne);
      });
    }

    function clic(e) {
      var b = e.target.closest('.mjp-panier');
      if (b) { repondre(Number(b.getAttribute('data-p'))); return; }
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
  racine.MJPlus = api;
})(window);
