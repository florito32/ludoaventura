// Mini-jeu « Relier dés et chiffres » (demande du 30/11/2026, backlog ligne 579 : exercices des Chiffres de Baby jeux en parties chronométrées ; reprend « Relier dés et chiffres », ligne 414).
// 4 dés (de 1 à 6 points) à gauche, les 4 chiffres correspondants en désordre à droite : l'enfant touche un dé puis son chiffre (ou l'inverse).
// Une paire juste devient verte (1 point) ; les 4 paires faites, 4 autres dés arrivent aussitôt. 3 cœurs : une paire fausse en coûte un (la sélection s'efface), plus de cœur = fin.
// Hypothèses à valider : durée 60 s ; décompte de 3 s ; dés de 1 à 6 (un seul dé, comme le vrai dé du jeu) ; 1 point par paire ; jamais les mêmes 4 nombres deux fois d'affilée ;
// un seul record par profil (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil.
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJRelier.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Styles : ceux de la Chasse aux lettres (.rep-*), des bulles (.mjb-regle, .mjb-secoue) et du « Chiffre qui manque » (.mjm-case) ; les siens (.mjr-*).
(function (racine) {
  'use strict';

  var JEU = 'relier';    // identifiant du jeu dans la base
  var MAX = 6;          // dés de 1 à 6 points
  var NB = 4;           // paires par question
  var DUREE = 60;       // secondes
  var VIES = 3;
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE = 450;      // ms entre la dernière paire et les dés suivants
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-relier-records-v1';

  function alea(n) { return Math.floor(Math.random() * n); }

  function melanger(t) {
    t = t.slice();
    for (var j = t.length - 1; j > 0; j--) { var k = alea(j + 1), x = t[j]; t[j] = t[k]; t[k] = x; }
    return t;
  }
  // Question suivante : NB points de dé différents (de 1 à MAX), jamais les mêmes que la fois d'avant ; les dés (gauche) et les chiffres (droite) sont mélangés chacun de leur côté.
  function question(avant) {
    var nb, cle;
    do {
      var tous = []; for (var i = 1; i <= MAX; i++) tous.push(i);
      nb = melanger(tous).slice(0, NB);
      cle = nb.slice().sort(function (a, b) { return a - b; }).join('-');
    } while (avant && cle === avant.cle);
    return { des: melanger(nb), chiffres: melanger(nb), cle: cle, fait: 0, trouves: [] };
  }

  // ---------- Records (un par profil, sur l'appareil) ----------
  function charger() { try { var v = JSON.parse(localStorage.getItem(CLE_RECORDS)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function record(profil) { return Number(charger()[profil || 'invite']) || 0; }
  function garderRecord(profil, n) { var r = charger(); r[profil || 'invite'] = n; try { localStorage.setItem(CLE_RECORDS, JSON.stringify(r)); } catch (e) { /* stockage bloqué : sans importance */ } }

  var actif = null; // partie en cours (pour les tests)
  var api = { JEU: JEU, MAX: MAX, NB: NB, DUREE: DUREE, VIES: VIES, question: question, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_RELIER = { duree (s), compte (s), compteMs, pause (ms) } raccourcit la partie.
    var cfg = racine.AVENTURA_RELIER || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', vivant = true, jeu = null, timer = null, depart = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' paire' + (r > 1 ? 's' : '') + ' reliée' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      hote.innerHTML = '<div class="rep rep-prep mj-relier"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Touche un dé, puis le chiffre qui dit combien il a de points. Tu as ' + VIES + ' cœurs : une erreur en coûte un. Relie le plus de paires possible !</p>' +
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
      hote.innerHTML = '<div class="rep rep-jeu mj-relier"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Paires reliées">✓ 0</span></div></div>' +
        '<div class="mjr-corps"><div class="rep-aire mjr-aire" role="group" aria-label="Relie chaque dé à son chiffre"></div></div>' +
        '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.mjr-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]'); jeu.corps = hote.querySelector('.mjr-corps');
      jeu.statut = hote.querySelector('#rep-statut');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) { // un court décompte laisse l'enfant se préparer
        var d = document.createElement('div'); d.className = 'rep-depart'; d.textContent = String(compte); jeu.aire.appendChild(d);
        var n = compte;
        depart = setInterval(function () { n--; if (n > 0) { d.textContent = String(n); return; } clearInterval(depart); depart = null; if (d.parentNode) d.parentNode.removeChild(d); commencer(); }, cfg.compteMs > 0 ? cfg.compteMs : 700);
      } else commencer();
    }
    // Le jeu (dés + chiffres) prend la place restante de l'écran, sans jamais faire défiler la page.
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
    // Une question : une colonne de 4 dés (à gauche) et une de 4 chiffres (à droite), en désordre.
    function nouvelle() {
      if (!jeu || jeu.fini) return;
      jeu.q = question(jeu.q); jeu.attente = false; jeu.choisi = null;
      var g = '', d = '';
      jeu.q.des.forEach(function (v) {
        g += '<button type="button" class="mjr-tuile mjr-de' + (reduit ? '' : ' mjo-entre') + '" data-cote="de" data-n="' + v + '" aria-label="dé à ' + v + ' point' + (v > 1 ? 's' : '') + '">' + racine.BabyCarte.des(v).replace(' role="img" aria-label="' + v + ' point' + (v > 1 ? 's' : '') + '"', ' aria-hidden="true"') + '</button>';
      });
      jeu.q.chiffres.forEach(function (v) {
        d += '<button type="button" class="mjr-tuile mjr-chiffre rep-police-imp' + (reduit ? '' : ' mjo-entre') + '" data-cote="chiffre" data-n="' + v + '">' + v + '</button>';
      });
      jeu.aire.innerHTML = '<div class="mjr-col" data-col="de">' + g + '</div><div class="mjr-col" data-col="chiffre">' + d + '</div>';
    }
    function choisir(b, oui) { b.classList.toggle('mjr-choisi', oui); b.setAttribute('aria-pressed', oui ? 'true' : 'false'); }
    function toucher(b) {
      if (!jeu || jeu.fini || jeu.attente || !jeu.q || b.disabled) return;
      var cote = b.getAttribute('data-cote'), v = Number(b.getAttribute('data-n'));
      if (!jeu.choisi) { jeu.choisi = b; choisir(b, true); return; }         // 1er toucher : on choisit (dé ou chiffre)
      if (jeu.choisi === b) { choisir(b, false); jeu.choisi = null; return; } // retoucher : on annule
      var premier = jeu.choisi;
      if (premier.getAttribute('data-cote') === cote) { choisir(premier, false); jeu.choisi = b; choisir(b, true); return; } // même colonne : on change de choix
      choisir(premier, false); jeu.choisi = null;
      if (Number(premier.getAttribute('data-n')) === v) { // la bonne paire : les deux deviennent verts
        [premier, b].forEach(function (x) { x.disabled = true; x.classList.add('mjr-relie'); });
        jeu.q.fait++; jeu.bons++;
        if (jeu.statut) jeu.statut.textContent = 'Bravo, ' + v + ' point' + (v > 1 ? 's' : '') + ' !';
        if (jeu.q.fait >= NB) { // les 4 paires sont faites : 4 autres dés
          jeu.attente = true;
          setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelle(); }, cfg.pause >= 0 ? cfg.pause : PAUSE);
        }
      } else { // paire fausse : un cœur de moins, les deux tuiles tremblent, la sélection s'efface
        jeu.vies--;
        if (jeu.statut) jeu.statut.textContent = 'Ce n’est pas la bonne paire : compte les points du dé.';
        if (!reduit) [premier, b].forEach(function (x) { x.classList.remove('mjb-secoue'); void x.offsetWidth; x.classList.add('mjb-secoue'); });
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
        var ligne = '<strong>' + n + '</strong> paire' + (n > 1 ? 's' : '') + ' reliée' + (n > 1 ? 's' : '') + (j.vies <= 0 ? '<br>Plus de cœur !' : '') +
          '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
        // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme au Quiz et à Attrape le chiffre.
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(n > 0, ligne);
      });
    }

    // ---------- Branchements ----------
    function clic(e) {
      var b = e.target.closest('.mjr-tuile');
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
  racine.MJRelier = api;
})(window);
