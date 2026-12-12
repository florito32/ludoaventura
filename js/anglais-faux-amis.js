// Anglais, sous-matière « Vocabulaire », format « Relier les paires » : faux amis aux niveaux experts (choix de l'utilisateur du
// 10/12/2026 ; liste écrite par Claude le 12/12/2026, HYPOTHÈSE à relire par l'utilisateur). Module sans interface : dans la page
// (window.AnglaisFauxAmis) et dans les tests Node.
// Entrée : [mot anglais, vraie traduction, niveau, mot français qui ressemble (le piège)].
// Niveaux : 66-80 les faux amis les plus connus, 81-100 les plus fins. Les traductions de la liste sont toutes différentes.
(function (racine) {
  'use strict';

  var FAUX_AMIS = [
    // ---- 66-80 : les plus connus ----
    ['actually', 'en fait', 66, 'actuellement'],
    ['eventually', 'finalement', 66, 'éventuellement'],
    ['sensible', 'raisonnable', 66, 'sensible'],
    ['library', 'bibliothèque', 66, 'librairie'],
    ['location', 'emplacement', 68, 'location'],
    ['lecture', 'cours (exposé)', 68, 'lecture'],
    ['journey', 'voyage', 68, 'journée'],
    ['pretend', 'faire semblant', 68, 'prétendre'],
    ['large', 'grand', 70, 'large'],
    ['travel', 'voyager', 70, 'travailler'],
    ['store', 'magasin', 70, 'store'],
    ['sale', 'vente', 70, 'sale'],
    ['rent', 'louer', 72, 'rente'],
    ['dress', 'robe', 72, 'adresse'],
    ['coin', 'pièce de monnaie', 72, 'coin'],
    ['cave', 'grotte', 74, 'cave'],
    ['magazine', 'revue', 74, 'magasin'],
    ['novel', 'roman', 74, 'nouvelle'],
    ['pain', 'douleur', 76, 'pain'],
    ['demand', 'exiger', 76, 'demander'],
    ['assist', 'aider', 78, 'assister'],
    ['attend', 'assister à', 78, 'attendre'],
    ['issue', 'question', 80, 'issue'],
    // ---- 81-100 : les plus fins ----
    ['sympathetic', 'compatissant', 82, 'sympathique'],
    ['comprehensive', 'complet', 82, 'compréhensif'],
    ['deceive', 'tromper', 84, 'décevoir'],
    ['fabric', 'tissu', 84, 'fabrique'],
    ['resume', 'reprendre', 86, 'résumer'],
    ['avert', 'éviter', 86, 'avertir'],
    ['injure', 'blesser', 86, 'injurier'],
    ['preservative', 'conservateur', 88, 'préservatif'],
    ['patron', 'client fidèle', 88, 'patron'],
    ['physician', 'médecin', 88, 'physicien'],
    ['evidence', 'preuve', 90, 'évidence'],
    ['editor', 'rédacteur', 90, 'éditeur'],
    ['agenda', 'ordre du jour', 92, 'agenda'],
    ['terrific', 'formidable', 92, 'terrifiant'],
    ['figure', 'chiffre', 94, 'figure'],
    ['habit', 'habitude', 94, 'habit'],
    ['introduce', 'présenter', 96, 'introduire'],
    ['gentle', 'doux', 96, 'gentil'],
    ['nervous', 'anxieux', 98, 'nerveux']
  ];

  // Quatre faux amis distincts dont le niveau est dans [bas, haut] (élargi si besoin) ; null s'il n'y en a pas assez.
  // alea : générateur de hasard (0 ≤ x < 1), fourni par js/anglais.js ; melanger : mélange d'un tableau.
  function quatre(bas, haut, melanger) {
    var ecarts = [0, 4, 10, 20];
    for (var e = 0; e < ecarts.length; e++) {
      var t = FAUX_AMIS.filter(function (x) { return x[2] >= bas - ecarts[e] && x[2] <= haut + ecarts[e]; });
      if (t.length >= 4) return melanger(t).slice(0, 4);
    }
    return null;
  }

  var api = { FAUX_AMIS: FAUX_AMIS, NIVEAU_MIN: 66, quatre: quatre };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisFauxAmis = api;
})(typeof window !== 'undefined' ? window : this);
