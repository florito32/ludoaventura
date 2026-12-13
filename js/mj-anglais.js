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

  racine.MJAnglais = { mots: mots, tirer: tirer, indice: indice, dire: dire, taire: taire, choixNiveau: choixNiveau, melanger: melanger, esc: esc, premierSens: premierSens, sansReponse: sansReponse, NOMS: NOMS };
})(typeof window !== 'undefined' ? window : globalThis);
