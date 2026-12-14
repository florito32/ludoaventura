// Sons et vibrations du jeu (v10.61, demande du 26/11/2026, backlog lignes 565 à 571).
//  - dé : son + vibration de 0,1 s au lancer ; raté : son pendant l'animation du pion après la réponse ;
//  - bonne réponse (v11.61, demande du 14/12/2026) : plus d'applaudissements ; 2 vibrations (0,3 s en tout) + 2 sons d'étoile ;
//    étoile : un son toutes les 0,1 s (avec une petite vibration) pendant l'envol des étoiles gagnées.
//  - Réglages dans Paramètres › Sons : volume des sons de l'animation, volume de la voix, vibration (désactivée, légère,
//    normale, forte). Gardés sur l'appareil (localStorage).
//  - Tout s'arrête quand le joueur quitte l'écran en cours, ferme la page ou la met en arrière-plan.
// Les sons passent par l'API Web Audio : les petits sons rapprochés (étoiles) se superposent sans retard.
// Vibration : navigator.vibrate (Android) ; Safari sur iPhone ne la propose pas, le jeu reste silencieux côté vibration.
(function (racine) {
  'use strict';

  var CLE = 'ludoaventura-sons';
  var FICHIERS = { de: 'sons/de.mp3', rate: 'sons/rate.mp3', etoile: 'sons/etoile.mp3' };
  // Vibration : multiplicateur de la durée (« normale » = la durée demandée, 0,1 s pour le dé).
  var NIVEAUX = { aucune: 0, legere: 0.5, normale: 1, forte: 2 };
  var DEFAUT = { anim: 1, voix: 1, vib: 'normale' };

  var prefs = lire();
  var ctx = null, gain = null, tampons = {}, chargement = {}, actifs = [];
  var contenu = {}; // début et fin (s) de la partie audible de chaque son, mesurés au décodage (v11.19)
  var historique = []; // derniers sons / vibrations demandés (utile aux tests)

  function lire() {
    var p = {};
    try { p = JSON.parse(racine.localStorage.getItem(CLE) || '{}') || {}; } catch (e) { p = {}; }
    return {
      anim: nombre(p.anim, DEFAUT.anim),
      voix: nombre(p.voix, DEFAUT.voix),
      vib: NIVEAUX.hasOwnProperty(p.vib) ? p.vib : DEFAUT.vib
    };
  }
  function nombre(v, defaut) { v = Number(v); return isFinite(v) && v >= 0 && v <= 1 ? v : defaut; }
  function garder() { try { racine.localStorage.setItem(CLE, JSON.stringify(prefs)); } catch (e) { /* stockage bloqué : sans importance */ } }

  // ---------- Réglages ----------
  function reglages() { return { anim: prefs.anim, voix: prefs.voix, vib: prefs.vib }; }
  function regler(nom, valeur) {
    if (nom === 'anim' || nom === 'voix') prefs[nom] = nombre(valeur, prefs[nom]);
    else if (nom === 'vib' && NIVEAUX.hasOwnProperty(valeur)) prefs.vib = valeur;
    else return;
    if (nom === 'anim' && gain) gain.gain.value = prefs.anim;
    if (nom === 'vib' && valeur === 'aucune') coupeVibration();
    garder();
  }
  function volumeVoix() { return prefs.voix; }

  // ---------- Sons ----------
  // Le contexte audio ne démarre qu'après un geste du joueur (règle des navigateurs) : on le réveille au premier toucher.
  function contexte() {
    if (ctx) return ctx;
    var C = racine.AudioContext || racine.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); gain = ctx.createGain(); gain.gain.value = prefs.anim; gain.connect(ctx.destination); } catch (e) { ctx = null; }
    return ctx;
  }
  function reveiller() {
    var c = contexte();
    if (c && c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) { /* tant pis */ } }
    Object.keys(FICHIERS).forEach(charger);
  }
  function charger(nom) {
    var c = contexte();
    if (!c || tampons[nom] || chargement[nom] || !racine.fetch) return;
    chargement[nom] = true;
    racine.fetch(FICHIERS[nom]).then(function (r) { return r.arrayBuffer(); }).then(function (octets) {
      return new Promise(function (ok, ko) { c.decodeAudioData(octets, ok, ko); });
    }).then(function (t) { tampons[nom] = t; contenu[nom] = mesurer(t); }).catch(function () { chargement[nom] = false; });
  }

  // v11.19 : le son du dé a ~1 s de silence avant le bruit, puis ~2 s de silence après. On mesure où le son est audible
  // (fenêtres de 20 ms, seuil = 25 % du pic (un léger tic vers 0,5 s est ignoré)) pour pouvoir le caler sur la fin d'une animation.
  function mesurer(t) {
    var d = t.getChannelData(0), fen = Math.max(1, Math.round(t.sampleRate * 0.02)), e = [], max = 0, i, k, s, n;
    for (i = 0; i + fen <= d.length; i += fen) {
      for (s = 0, k = i; k < i + fen; k++) s += d[k] * d[k];
      n = Math.sqrt(s / fen); e.push(n); if (n > max) max = n;
    }
    var premier = -1, dernier = -1;
    e.forEach(function (v, j) { if (v > max * 0.25) { if (premier < 0) premier = j; dernier = j; } });
    if (premier < 0) return { debut: 0, fin: t.duration };
    return { debut: premier * 0.02, fin: (dernier + 1) * 0.02 };
  }
  // Quand lancer un son pour que sa partie audible se termine dans finDansMs : { delai, decalage } en secondes.
  // Trop court pour attendre : on démarre tout de suite en sautant le silence du début (jamais plus que ce silence).
  function caler(finDansMs, debut, fin) {
    var d = finDansMs / 1000 - fin;
    return d >= 0 ? { delai: d, decalage: 0 } : { delai: 0, decalage: Math.min(-d, debut) };
  }
  function pret(nom) { return !!tampons[nom]; }

  // Joue un son (de, rate, etoile) au volume réglé ; sans effet si le volume est à 0 ou si le son n'est pas prêt.
  // options.finDans (ms) : le son se termine avec l'animation qui finit dans ce délai (le dé tombe à la fin du roulé).
  function jouer(nom, options) {
    var trace = { son: nom, t: Date.now() };
    historique.push(trace); if (historique.length > 200) historique.shift();
    var fin = options && typeof options.finDans === 'number' ? options.finDans : null;
    if (fin !== null) trace.finDans = fin;
    if (!prefs.anim) return;
    var c = contexte();
    if (!c || !FICHIERS[nom]) return;
    if (!tampons[nom]) { charger(nom); return; }
    if (c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) { /* tant pis */ } }
    try {
      var s = c.createBufferSource();
      var plan = fin !== null && contenu[nom] ? caler(fin, contenu[nom].debut, contenu[nom].fin) : { delai: 0, decalage: 0 };
      trace.delai = plan.delai; trace.decalage = plan.decalage;
      s.buffer = tampons[nom]; s.connect(gain);
      s.onended = function () { var i = actifs.indexOf(s); if (i >= 0) actifs.splice(i, 1); };
      actifs.push(s); s.start(c.currentTime + plan.delai, plan.decalage);
    } catch (e) { /* son impossible : sans importance */ }
  }

  // ---------- Vibration ----------
  function coupeVibration() { try { if (racine.navigator && racine.navigator.vibrate) racine.navigator.vibrate(0); } catch (e) { /* rien */ } }
  // Vibre ms millisecondes (multipliées par le niveau choisi) ; « aucune » ne vibre pas.
  function vibrer(ms) {
    var k = NIVEAUX[prefs.vib];
    historique.push({ vibration: ms, t: Date.now() }); if (historique.length > 200) historique.shift();
    if (!k || !racine.navigator || !racine.navigator.vibrate) return;
    try { racine.navigator.vibrate(Math.max(1, Math.round(ms * k))); } catch (e) { /* appareil sans vibreur */ }
  }

  // Vibre selon un motif [vibre, pause, vibre…] en ms ; seules les vibrations sont multipliées par le niveau choisi.
  function vibrerMotif(motif) {
    var k = NIVEAUX[prefs.vib];
    historique.push({ vibration: motif.slice(), t: Date.now() }); if (historique.length > 200) historique.shift();
    if (!k || !racine.navigator || !racine.navigator.vibrate) return;
    try { racine.navigator.vibrate(motif.map(function (ms, i) { return i % 2 === 0 ? Math.max(1, Math.round(ms * k)) : ms; })); } catch (e) { /* appareil sans vibreur */ }
  }

  // Bonne réponse (v11.61) : 2 vibrations de 125 ms séparées de 50 ms (0,3 s en tout), chacune avec le son d'un gain d'étoile.
  var MOTIF_BONNE = [125, 50, 125], minuteurBonne = null;
  function bonneReponse() {
    clearTimeout(minuteurBonne);
    jouer('etoile');
    vibrerMotif(MOTIF_BONNE);
    minuteurBonne = setTimeout(function () { minuteurBonne = null; jouer('etoile'); }, MOTIF_BONNE[0] + MOTIF_BONNE[1]);
  }

  // ---------- Arrêt ----------
  // Coupe les sons en cours, les vibrations et la voix.
  function arreter() {
    actifs.slice().forEach(function (s) { try { s.stop(0); } catch (e) { /* déjà fini */ } });
    actifs = [];
    clearTimeout(minuteurBonne); minuteurBonne = null;
    coupeVibration();
    if (racine.Voix && racine.Voix.taire) racine.Voix.taire();
  }

  // Le joueur change d'écran, ferme la page ou la met en arrière-plan : tout s'arrête.
  var ecranVu = 'ecran-accueil'; // le jeu s'ouvre sur l'accueil (pas toujours d'événement au chargement)
  document.addEventListener('aventura-ecran', function (e) { if (e.detail !== ecranVu) arreter(); ecranVu = e.detail; });
  racine.addEventListener('pagehide', arreter);
  document.addEventListener('visibilitychange', function () { if (document.hidden) arreter(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { document.addEventListener(t, reveiller, { once: true, passive: true }); });

  racine.Sons = { jouer: jouer, vibrer: vibrer, vibrerMotif: vibrerMotif, bonneReponse: bonneReponse, MOTIF_BONNE: MOTIF_BONNE, arreter: arreter, pret: pret, caler: caler, contenu: function (n) { return contenu[n]; }, reglages: reglages, regler: regler, volumeVoix: volumeVoix,
    NIVEAUX: NIVEAUX, historique: historique };
})(this);
