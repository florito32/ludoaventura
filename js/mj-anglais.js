// Mini-jeux d'anglais : outils communs (v11.46, demande du 12/12/2026, backlog lignes 716 et 760 à 767).
// Choix de l'utilisateur sur la page de test « Mini-jeux d'anglais » (v1.0, 12/12/2026) : Memory, Pendu, Spelling Bee, Vrai ou faux
// express et Mots mêlés, dans une nouvelle ligne « Anglais » des Mini-jeux. Chaque jeu a 10 niveaux au choix : le niveau N prend les
// mots des niveaux 10 × (N − 1) + 1 à 10 × N de la banque (js/anglais-vocabulaire.js). Image quand le mot a un pictogramme (Twemoji),
// sinon le mot français (choix du 12/12/2026).
// Ce fichier ne fait que fournir : les mots d'un niveau, le pictogramme, la voix anglaise et l'écran « choisis ton niveau ».
(function (racine) {
  'use strict';

  var NOMS = ['', 'Premiers mots', 'Mots de tous les jours', 'La maison et l’école', 'Le monde autour de moi', 'Mots plus riches',
    'Pour bien raconter', 'Mots de collège', 'Mots de lycée', 'Mots avancés', 'Expert'];

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function melanger(l) { var a = l.slice(), j, t; for (var i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Le premier sens seulement (« la chauve-souris, la batte » → « la chauve-souris »).
  function premierSens(fr) { return String(fr).split(/\s*[,;]\s*/)[0]; }
  // Indice sans la réponse (v11.55, demande du 13/12/2026) : la traduction contient parfois un exemple en anglais
  // (« dans le mauvais chemin (go astray = s'égarer) ») qui donnerait le mot à deviner. On retire les parenthèses qui
  // contiennent le mot ou un « = » ; s'il reste le mot dans l'indice (mots de grammaire : to, will, shall…), on renvoie ''.
  function sansReponse(fr, en) {
    var mot = new RegExp('(^|[^a-zà-ÿ])' + String(en).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zà-ÿ]|$)', 'i');
    var t = String(fr).replace(/\s*\([^)]*\)/g, function (g) { return (g.indexOf('=') >= 0 || mot.test(g)) ? '' : g; }).trim();
    if (mot.test(t) && t.indexOf(' : ') > 0) t = t.slice(0, t.indexOf(' : ')).trim();
    // Mot identique en français (orange, zoo…) : légitime. Mais si la traduction contenait un exemple anglais (« = » ou « : ») et que le mot y reste, on l'écarte.
    if (!t || (/[=:]/.test(fr) && mot.test(t))) return '';
    return t;
  }

  // Les mots d'un niveau (1 à 10), sans doublon anglais ni français. filtre(m) facultatif (ex. : lettres seulement, longueur).
  // Mot : { en, fr, niv, picto } ; picto = chemin de l'image Twemoji, ou '' si le mot n'en a pas.
  var cache = {};
  function mots(niveau, filtre) {
    var V = racine.AnglaisVocabulaire;
    if (!V) return [];
    niveau = Math.min(10, Math.max(1, Math.round(niveau) || 1));
    if (!cache[niveau]) {
      var min = 10 * (niveau - 1) + 1, max = 10 * niveau, vusEn = {}, vusFr = {}, l = [];
      V.MOTS.forEach(function (m) {
        if (m[3] < min || m[3] > max) return;
        var en = m[1], fr = premierSens(sansReponse(m[4], en)), k = en.toLowerCase();
        if (!fr) return; // indice impossible sans donner la réponse : mot laissé de côté
        if (vusEn[k] || vusFr[fr.toLowerCase()]) return;
        vusEn[k] = vusFr[fr.toLowerCase()] = true;
        l.push({ en: en, fr: fr, niv: m[3], picto: V.PICTOS && V.PICTOS[en] ? 'img/twemoji/' + V.PICTOS[en] + '.svg' : '' });
      });
      cache[niveau] = l;
    }
    return filtre ? cache[niveau].filter(filtre) : cache[niveau];
  }
  // n mots tirés au hasard dans un niveau (moins si le niveau n'en a pas assez).
  function tirer(niveau, n, filtre) { return melanger(mots(niveau, filtre)).slice(0, n); }
  // v11.55 (demande du 13/12/2026, backlog ligne 774) : niveaux « traduction » pour le pendu. Le niveau ne suit plus la banque
  // (ordre d'apprentissage) mais la difficulté à écrire le mot anglais quand on part du français :
  //   écart = 1 − ressemblance avec le français (distance d'édition, sans accents ni article : « recite » / « réciter » = 0,14) ;
  //   rareté = place du mot dans la banque (niveau CECRL 1 à 100, ramené entre 0 et 1) ;
  //   orthographe = longueur et pièges anglais (gh, ough, kn, wr, w, y, k, lettres doublées…).
  // note = 0,45 × écart + 0,40 × rareté + 0,15 × orthographe ; les mots sont rangés par note puis coupés en 10 parts égales.
  // Plafonds : un mot presque identique au français (ressemblance ≥ 0,8) ne dépasse pas le niveau 2, un mot proche (≥ 0,6) le niveau 4.
  // Réglages par défaut (hypothèses à valider sur la page de test « Pendu : niveaux de traduction »).
  var TRAD = { poids: [0.45, 0.40, 0.15], plafonds: [[0.8, 2], [0.6, 4]] };
  var PIEGES = /ough|augh|eigh|tch|dge|gh|ph|wh|wr|kn|mb$|^ps|ea|ee|oo|ie|ei|ay|ey|ow|aw|ew|sch|sc|[kwyqxzj]|(.)\1/g;
  function sansAccent(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae'); }
  // Les formes françaises à comparer : chaque sens réduit à ses lettres, chacun de ses mots de 4 lettres ou plus (« avec opulence »
  // → « opulence »), et la même forme avec les terminaisons anglaises habituelles (-ement → -ly, -eux → -ous, -ique → -ic, -ité → -ity…).
  var SUFFIXES = [[/e?ment$/, 'ly'], [/eux$/, 'ous'], [/euse$/, 'ous'], [/ique$/, 'ic'], [/ite$/, 'ity'], [/iser$/, 'ise'], [/eur$/, 'or'], [/er$/, 'e'], [/er$/, ''], [/ie$/, 'y'], [/if$/, 'ive'], [/aire$/, 'ary']];
  function sensFr(fr) {
    var l = [];
    String(fr).replace(/\([^)]*\)/g, ' ').split(/\s*[,;\/]\s*/).forEach(function (x) {
      x = sansAccent(x.toLowerCase().trim()).replace(/^(le|la|les|un|une|des|du|de|se)\s+/, '').replace(/^(l|s|d)'/, '');
      var formes = [x.replace(/[^a-z]/g, '')];
      x.split(/[^a-z]+/).forEach(function (w) { if (w.length >= 4) formes.push(w); });
      formes.forEach(function (f) {
        if (!f) return;
        l.push(f);
        SUFFIXES.forEach(function (s) { if (s[0].test(f)) l.push(f.replace(s[0], s[1])); });
      });
    });
    return l;
  }
  function distance(a, b) { // distance d'édition (Levenshtein)
    var l = [], i, j, c, p;
    for (j = 0; j <= b.length; j++) l[j] = j;
    for (i = 1; i <= a.length; i++) {
      p = l[0]; l[0] = i;
      for (j = 1; j <= b.length; j++) { c = l[j]; l[j] = Math.min(l[j] + 1, l[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    }
    return l[b.length];
  }
  // Ressemblance entre le mot anglais et le plus proche de ses sens français (1 = identique, 0 = rien de commun).
  function ressemblance(en, fr) {
    var r = 0; en = en.toLowerCase();
    sensFr(fr).forEach(function (f) { r = Math.max(r, 1 - distance(en, f) / Math.max(en.length, f.length)); });
    return r;
  }
  function orthographe(en) { return Math.min(1, 0.15 * (en.match(PIEGES) || []).length + 0.4 * Math.max(0, en.length - 3) / 7); }
  // Range une liste de mots { en, fr (sens complets), niv } en 10 niveaux ; reglages facultatifs (page de test). Ajoute ress, note, nivTrad.
  function repartirTraduction(liste, reglages) {
    var r = reglages || TRAD, w = r.poids, n = liste.length;
    liste.forEach(function (m) {
      m.ress = ressemblance(m.en, m.frTout || m.fr);
      m.note = w[0] * (1 - m.ress) + w[1] * (m.niv - 1) / 99 + w[2] * orthographe(m.en);
    });
    var triee = liste.slice().sort(function (a, b) { return a.note - b.note || a.niv - b.niv; });
    triee.forEach(function (m, i) {
      var niv = 1 + Math.floor(i * 10 / n);
      r.plafonds.forEach(function (pl) { if (m.ress >= pl[0]) niv = Math.min(niv, pl[1]); });
      m.nivTrad = niv;
    });
    return triee;
  }
  // Les mots d'un niveau « traduction » (1 à 10) parmi tous ceux de la banque qui passent le filtre ; cle = nom du cache (un par jeu).
  var cacheTrad = {};
  function motsTraduction(niveau, filtre, cle) {
    var V = racine.AnglaisVocabulaire;
    if (!V) return [];
    niveau = Math.min(10, Math.max(1, Math.round(niveau) || 1));
    cle = cle || 'tous';
    if (!cacheTrad[cle]) {
      var vusEn = {}, vusFr = {}, l = [];
      V.MOTS.forEach(function (m) {
        var en = m[1], fr = premierSens(m[4]), k = en.toLowerCase(), f = fr.toLowerCase();
        if (vusEn[k] || vusFr[f]) return;
        var mot = { en: en, fr: fr, frTout: m[4], niv: m[3], picto: V.PICTOS && V.PICTOS[en] ? 'img/twemoji/' + V.PICTOS[en] + '.svg' : '' };
        if (filtre && !filtre(mot)) return;
        vusEn[k] = vusFr[f] = true;
        l.push(mot);
      });
      repartirTraduction(l);
      cacheTrad[cle] = l;
    }
    return cacheTrad[cle].filter(function (m) { return m.nivTrad === niveau; });
  }
  function tirerTraduction(niveau, n, filtre, cle) { return melanger(motsTraduction(niveau, filtre, cle)).slice(0, n); }
  // Image du mot, ou son mot français s'il n'a pas de pictogramme.
  function indice(m, classe) {
    return m.picto ? '<img class="' + (classe || 'mja-picto') + '" src="' + m.picto + '" alt="' + esc(m.fr) + '" width="72" height="72" decoding="async">'
      : '<span class="mja-fr">' + esc(m.fr) + '</span>';
  }
  function dire(en) { var V = racine.Voix; return !!(V && V.direAnglais && V.direAnglais(en)); }
  function taire() { var V = racine.Voix; if (V && V.taire) V.taire(); }

  // Écran « Niveau (1 à 10) » commun à tous les mini-jeux d'anglais (mêmes classes que « Lire l'heure »).
  // opts : { id (préfixe des champs), dernier, detail(n) → texte sous les niveaux, lancer(n) }.
  function choixNiveau(hote, opts) {
    var h = '<section class="mjh mjh-choix mja-choix"><fieldset class="defi-choix"><legend>Niveau (1 à 10)</legend><div class="packs quiz-niveaux">';
    for (var n = 1; n <= 10; n++) h += '<label class="pack"><input type="radio" name="' + opts.id + '-niveau" value="' + n + '"' + (n === opts.dernier ? ' checked' : '') + '><span>' + n + '</span></label>';
    h += '</div></fieldset><p class="quiz-info" id="' + opts.id + '-info" role="status"></p><button type="button" class="btn btn-principal" id="' + opts.id + '-lancer">Valider</button></section>';
    hote.innerHTML = h;
    var niveau = opts.dernier;
    function info() { var e = hote.querySelector('#' + opts.id + '-info'); if (e) e.textContent = 'Niveau ' + niveau + ' : ' + NOMS[niveau] + (opts.detail ? ' · ' + opts.detail(niveau) : ''); }
    info();
    hote.querySelectorAll('input[name="' + opts.id + '-niveau"]').forEach(function (r) { r.addEventListener('change', function () { niveau = Number(r.value) || 1; info(); }); });
    hote.querySelector('#' + opts.id + '-lancer').addEventListener('click', function () { opts.lancer(niveau); });
  }

  racine.MJAnglais = { mots: mots, tirer: tirer, indice: indice, dire: dire, taire: taire, choixNiveau: choixNiveau, melanger: melanger, esc: esc, premierSens: premierSens, sansReponse: sansReponse, NOMS: NOMS,
    motsTraduction: motsTraduction, tirerTraduction: tirerTraduction, repartirTraduction: repartirTraduction, ressemblance: ressemblance, TRAD: TRAD };
})(typeof window !== 'undefined' ? window : globalThis);
