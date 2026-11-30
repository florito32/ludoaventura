// Mini-jeu « Les bulles » (v10.66, demande du 30/11/2026, backlog ligne 584), tiré du jeu « Les bulles » de Baby jeux (js/baby.js, meca « bulles »).
// Une partie d'une minute : 10 bulles numérotées sont à l'écran, à éclater dans l'ordre, du plus petit chiffre au plus grand. Quand les 10 sont
// éclatées, 10 autres bulles apparaissent aussitôt (une « vague »), à éclater dans l'ordre aussi, et ainsi de suite jusqu'à la fin du temps.
// v10.70 (demande du 30/11/2026) : 10 NIVEAUX au choix à la préparation : niveau 1 = chiffres de 1 à 10, niveau 2 = de 1 à 20, … niveau 10 = de 1 à 100 ;
// le niveau choisi reste le même à chaque vague (10 chiffres distincts tirés dans la plage, toujours 10 bulles par écran) ; 1 point par bulle éclatée ; 3 cœurs : toucher une mauvaise bulle en coûte un, plus de cœur = fin de partie.
// Hypothèses à valider : durée 60 s ; un seul record par profil (tous niveaux confondus, le niveau joué est envoyé en « variante ») ; la taille et la couleur suivent le RANG de la bulle
// dans la vague (la plus petite = la plus petite bulle), comme dans Baby jeux où elles suivent le chiffre ; bulles immobiles ; record
// (points), dans la table commune des mini-jeux (outils/supabase/20261130_mj_parties.sql), recopié sur l'appareil.
// Le mode Mini-jeux (js/minijeux.js) lance ce module : window.MJBulles.monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
// Les styles de l'écran (bandeau, zone de jeu, préparation) sont ceux de la Chasse aux lettres (.rep-*), les bulles ont les leurs (.mjb-*).
(function (racine) {
  'use strict';

  var JEU = 'bulles';   // identifiant du jeu dans la base
  var NB = 10;          // bulles par écran
  var DUREE = 60;       // secondes
  var VIES = 3;
  var NIVEAUX = 10;     // niveau k : chiffres de 1 à 10 × k (niveau 10 : 1 à 100)
  var COMPTE = 3;       // décompte avant le départ (secondes, non compté dans la minute)
  var PAUSE_VAGUE = 350; // ms entre la dernière bulle éclatée et la vague suivante
  var DELAI_BASE = 4000; // au plus 4 s d'attente de la base
  var CLE_RECORDS = 'ludoaventura-mj-bulles-records-v1';
  var CLE_NIVEAU = 'ludoaventura-mj-bulles-niveau-v1'; // dernier niveau joué, par profil
  var TEINTES = [210, 0, 130, 45, 280, 20, 175, 320, 80, 240]; // une couleur par rang (comme Baby jeux)

  function alea(n) { return Math.floor(Math.random() * n); }
  function melanger(t) { for (var i = t.length - 1; i > 0; i--) { var j = alea(i + 1), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function diametre(rang) { return Math.round(40 + 3.6 * Math.min(10, Math.max(1, rang))); } // rang 1 à 10 : 44 à 76 px

  function niveauValide(n) { n = Math.round(Number(n)); return n >= 1 && n <= NIVEAUX ? n : 1; }
  // Les 10 chiffres d'une vague au niveau choisi (1 à 10) : 10 chiffres distincts tirés entre 1 et 10 × niveau, rangés du plus petit au plus grand.
  function chiffresVague(niveau) {
    var max = NB * niveauValide(niveau), tous = [], i;
    for (i = 1; i <= max; i++) tous.push(i);
    return melanger(tous).slice(0, NB).sort(function (a, b) { return a - b; });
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
  var api = { JEU: JEU, NB: NB, NIVEAUX: NIVEAUX, DUREE: DUREE, VIES: VIES, chiffresVague: chiffresVague, niveauValide: niveauValide, placer: placer, diametre: diametre, record: record, garderRecord: garderRecord, courant: function () { return actif; } };

  function monter(hote, opts) {
    opts = opts || {};
    // Tests : window.AVENTURA_BULLES = { duree (s), compte (s), compteMs } raccourcit la partie.
    var cfg = racine.AVENTURA_BULLES || {};
    var duree = cfg.duree > 0 ? cfg.duree : DUREE, compte = cfg.compte >= 0 ? cfg.compte : COMPTE;
    var profil = opts.profil || 'invite', niveau = niveauGarde(opts.profil || 'invite'), vivant = true, jeu = null, timer = null, depart = null, vague = null;
    var reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Préparation ----------
    function texteRecord() { var r = record(profil); return r ? 'Record : <strong>' + r + ' bulle' + (r > 1 ? 's' : '') + '</strong>' : 'Record : <strong>à battre !</strong>'; }
    function prep() {
      var h = '<div class="rep rep-prep mj-bulles"><p class="rep-record">🏅 ' + texteRecord() + '</p>' +
        '<p class="mjb-regle">Éclate les bulles dans l’ordre, du plus petit chiffre au plus grand. Quand tu as tout éclaté, d’autres bulles arrivent. Tu as ' + VIES + ' cœurs : une erreur en coûte un.</p>' +
        '<div class="mjb-niveaux" role="group" aria-label="Niveau : les chiffres vont de 1 à…">';
      for (var k = 1; k <= NIVEAUX; k++) h += '<button type="button" class="rep-touche mjb-niveau" data-niveau="' + k + '" aria-pressed="false" aria-label="Niveau ' + k + ', chiffres de 1 à ' + NB * k + '"><span class="mjb-niv-n">Niveau ' + k + '</span><span class="mjb-niv-p">1 à ' + NB * k + '</span></button>';
      hote.innerHTML = h + '</div><button type="button" class="btn btn-principal rep-jouer" data-jouer="1">Jouer ! (' + duree + ' s)</button></div>';
      majNiveaux();
      chargerRecord();
    }
    function majNiveaux() {
      Array.prototype.forEach.call(hote.querySelectorAll('[data-niveau]'), function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-niveau')) === niveau)); });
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
      jeu = { niveau: niveau, bons: 0, vagues: 0, vies: VIES, bulles: [], suivant: 0, fini: false, debut: 0, enVague: false };
      actif = jeu;
      hote.innerHTML = '<div class="rep rep-jeu mj-bulles"><div class="rep-hud"><div class="rep-cible"><span class="mj-coeurs" data-coeurs></span></div>' +
        '<div class="rep-temps" role="timer" aria-live="off"><span class="rep-chrono">' + fmt(duree) + '</span><div class="rep-barre" aria-hidden="true"><span></span></div></div>' +
        '<div class="rep-compte"><span class="rep-bons" aria-label="Bulles éclatées">✓ 0</span></div></div>' +
        '<div class="rep-aire mjb-aire" role="group" aria-label="Bulles à éclater dans l’ordre, du plus petit chiffre au plus grand"></div>' +
        '<p class="visually-hidden" role="status" id="rep-statut"></p></div>';
      jeu.aire = hote.querySelector('.rep-aire'); jeu.chrono = hote.querySelector('.rep-chrono'); jeu.barre = hote.querySelector('.rep-barre span');
      jeu.bonsEl = hote.querySelector('.rep-bons'); jeu.coeursEl = hote.querySelector('[data-coeurs]');
      majHud(duree);
      ajusterHauteur();
      if (compte > 0) { // un court décompte laisse l'enfant se préparer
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
    function commencer() {
      if (!vivant || !jeu) return;
      jeu.debut = performance.now();
      timer = setInterval(tic, 100);
      nouvelleVague();
    }
    // Une vague : 10 bulles, rangées du plus petit chiffre (rang 0) au plus grand (rang 9) ; la plus petite bulle porte le plus petit chiffre.
    function nouvelleVague() {
      if (!jeu || jeu.fini) return;
      jeu.vagues++; jeu.suivant = 0; jeu.enVague = true;
      Array.prototype.forEach.call(jeu.aire.querySelectorAll('.mjb-bulle'), function (b) { b.parentNode.removeChild(b); });
      var nums = chiffresVague(jeu.niveau), diams = nums.map(function (n, i) { return diametre(i + 1); });
      var W = jeu.aire.clientWidth || 300, H = jeu.aire.clientHeight || 300;
      // v10.63 (aucun défilement) : sur un écran court la zone est plus petite ; les bulles rétrécissent ensemble (même proportions)
      // pour occuper au plus ~40 % de la zone et rester sans se toucher. Jamais plus grosses que d'habitude, au plus petit 28 px.
      var somme = diams.reduce(function (t, d) { return t + d * d; }, 0), k = Math.min(1, Math.sqrt(0.4 * W * H / somme));
      if (k < 1) diams = diams.map(function (d) { return Math.max(28, Math.round(d * k)); });
      var pos = placer(diams, W, H);
      jeu.bulles = nums.map(function (n, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mjb-bulle' + (reduit ? '' : ' mjb-entre');
        b.textContent = String(n); b.setAttribute('aria-label', 'Bulle ' + n);
        b.style.setProperty('--d', diams[i] + 'px'); b.style.setProperty('--teinte', String(TEINTES[i % TEINTES.length]));
        b.style.setProperty('--x', pos[i].x.toFixed(4)); b.style.setProperty('--y', pos[i].y.toFixed(4));
        var bulle = { n: n, rang: i, el: b, pris: false };
        b.addEventListener('click', function () { toucher(bulle); });
        jeu.aire.appendChild(b);
        return bulle;
      });
      var statut = hote.querySelector('#rep-statut'); if (statut) statut.textContent = 'Nouvelles bulles : de ' + nums[0] + ' à ' + nums[nums.length - 1] + '.';
    }
    function toucher(bulle) {
      if (!jeu || jeu.fini || !jeu.enVague || bulle.pris) return;
      if (bulle.rang === jeu.suivant) { // la bonne : elle éclate, 1 point
        bulle.pris = true; jeu.bons++; jeu.suivant++;
        bulle.el.className = 'mjb-bulle ' + (reduit ? 'mjb-eclate-vite' : 'mjb-eclate'); bulle.el.disabled = true;
        setTimeout(function () { if (bulle.el.parentNode) bulle.el.parentNode.removeChild(bulle.el); }, reduit ? 0 : 220);
        if (jeu.suivant >= NB) { // vague terminée : les 10 suivantes arrivent
          jeu.enVague = false;
          setTimeout(function () { if (vivant && jeu && !jeu.fini) nouvelleVague(); }, cfg.pauseVague >= 0 ? cfg.pauseVague : PAUSE_VAGUE);
        }
      } else { // une mauvaise : elle tremble, un cœur de moins
        jeu.vies--;
        if (!reduit) { bulle.el.classList.remove('mjb-secoue'); void bulle.el.offsetWidth; bulle.el.classList.add('mjb-secoue'); }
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
          C.rpc('enregistrer_mj', { p_jeu: JEU, p_score: n, p_temps_ms: null, p_erreurs: perdus, p_variante: 'niveau-' + j.niveau, p_joueur: opts.profil || '' }),
          new Promise(function (ok) { setTimeout(function () { ok(null); }, DELAI_BASE); })
        ]).catch(function () { return null; });
      } else envoi = Promise.resolve(null);
      envoi.then(function (r) {
        if (!vivant) return;
        var avant = Math.max(avantLocal, r && typeof r.record_avant === 'number' ? r.record_avant : 0), nouveau = n > avant;
        garderRecord(profil, Math.max(avant, n));
        var ligne = '<strong>' + n + '</strong> bulle' + (n > 1 ? 's' : '') + ' éclatée' + (n > 1 ? 's' : '') + (j.vies <= 0 ? '<br>Plus de cœur !' : '') +
          '<br>' + (nouveau ? '<strong>🏅 Nouveau record !</strong>' : 'Ton record : <strong>' + avant + '</strong>');
        // « Tu fais mieux que X % des joueurs » à partir de 50 %, comme au Quiz et à Attrape le chiffre.
        if (r && typeof r.pourcentage === 'number' && r.pourcentage >= 50) ligne += '<br>Félicitations, tu fais mieux que <strong>' + r.pourcentage + ' %</strong> des joueurs !';
        jeu = null; actif = null;
        if (opts.fini) opts.fini(n > 0, ligne);
      });
    }

    // ---------- Branchements ----------
    function clic(e) {
      var b = e.target.closest('[data-niveau]');
      if (b) { niveau = niveauValide(b.getAttribute('data-niveau')); garderNiveau(profil, niveau); majNiveaux(); return; }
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
  racine.MJBulles = api;
})(window);
