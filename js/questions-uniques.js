// Questions uniques (demande du 03/12/2026) : dans une même partie, la même question n'est jamais posée deux fois.
// Moteur sans interface : donne à chaque carte une « clé » (la question, sans les propositions mélangées) et tient la liste
// des clés déjà posées (`vues`, un simple objet { clé: true } sauvegardé avec la partie).
// Utilisable dans la page (window.QuestionsUniques) et dans les tests Node.
(function (racine) {
  'use strict';

  // Nombre d'essais pour trouver une question encore jamais posée avant d'accepter un doublon : un doublon n'est
  // toléré que si toutes les questions possibles des réglages du joueur ont déjà été posées dans la partie.
  var ESSAIS = 60;

  function txt(x) { return x === undefined || x === null ? '' : String(x); }
  function trier(t) { return (t || []).map(txt).sort().join('/'); }

  // Clé d'une carte de Géographie / Histoire (js/savoirs.js). Le format ne compte pas : une même question posée en Quiz,
  // en question ouverte ou en vrai ou faux est la même question (c.cle, donnée par le moteur, la désigne alors).
  function cleSavoir(c) {
    if (c.cle) return c.cle;
    switch (c.format) {
      case 'R': return ['R', c.consigne, trier(c.gauche)].join('|');
      case 'F': return ['F', c.consigne, trier(c.elements)].join('|');
      case 'K': return ['K', c.consigne, trier(c.elements)].join('|');
      case 'I': return ['I', c.bonne].join('|');
      case 'C': return ['C', c.consigne, c.carte, c.bonne].join('|');
      case 'V': return c.question ? ['q', c.question].join('|') : ['V', c.affirmation].join('|');
      default: // Q, O : la question et sa bonne réponse (pas les mauvaises propositions, mélangées à chaque tirage)
        return ['Q', c.consigne, c.sujet, c.verte, (c.indicesQuiz || []).join('/'), c.bonne].map(txt).join('|');
    }
  }

  // Clé de repli (Baby jeux et cartes inconnues) : les champs simples de la carte, dans l'ordre alphabétique, listes triées.
  function cleGenerique(c) {
    return Object.keys(c).sort().map(function (k) {
      var v = c[k];
      if (v === null || v === undefined || typeof v === 'function') return '';
      if (Array.isArray(v)) return v.every(function (y) { return typeof y !== 'object'; }) ? k + '=' + trier(v) : '';
      if (typeof v === 'object') return '';
      return k + '=' + v;
    }).filter(Boolean).join('|');
  }

  // Clé d'une carte quelconque de la partie : une chaîne, ou '' si la carte n'a pas de clé (jamais comptée comme doublon).
  function cle(c) {
    if (!c) return '';
    if (c.type === 'savoir') return 'S|' + cleSavoir(c);
    if (c.type === 'calcul') return 'C|' + txt(c.probleme || c.formule);
    if (c.type === 'conjugaison') return ['J', c.verbe, c.temps, c.personne].map(txt).join('|');
    if (c.type === 'grammaire') {
      if (c.cle) return 'G|' + c.cle;
      return ['G', c.pack, c.mot, c.question && c.question.id ? c.question.id : c.question].map(txt).join('|');
    }
    if (c.mot !== undefined) { // orthographe : le mot, la question posée et ses réglages (lettre cachée…)
      var q = c.question && typeof c.question === 'object' ? c.question.id : c.question;
      return ['O', c.pack, c.mot, q, c.params ? JSON.stringify(c.params) : ''].map(txt).join('|');
    }
    return 'B|' + cleGenerique(c);
  }

  function dejaPosee(vues, carte) { var k = cle(carte); return !!k && !!vues && vues[k] === true; }
  function noter(vues, carte) { var k = cle(carte); if (k && vues) vues[k] = true; }

  // Pioche une carte jamais posée dans la partie : appelle `piocher()` jusqu'à ESSAIS fois. `avant()` (facultatif) prend un
  // instantané de ce que la pioche modifie (tas, compteurs) et renvoie la fonction qui le rétablit : une carte refusée
  // ne doit rien changer. Renvoie la carte (notée comme posée).
  function piocherUnique(vues, piocher, avant) {
    var carte = null;
    for (var essai = 0; essai < ESSAIS; essai++) {
      var retablir = avant ? avant() : null;
      carte = piocher();
      if (!carte || !dejaPosee(vues, carte)) break;
      if (retablir && essai < ESSAIS - 1) retablir(); // doublon : on rend le tas et les compteurs, on réessaie
    }
    noter(vues, carte);
    return carte;
  }

  var api = { ESSAIS: ESSAIS, cle: cle, dejaPosee: dejaPosee, noter: noter, piocherUnique: piocherUnique };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.QuestionsUniques = api;
})(this);
