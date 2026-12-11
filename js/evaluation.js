// Évaluation de départ d'une matière (v10.49, refaite en v11.15 : demande de l'utilisateur du 03/12/2026, backlog lignes 685 à 691).
// Bouton « Évaluer » en face de chaque matière du profil d'un joueur : des séries de 5 questions tirées dans les exercices de la
// matière, sans plateau. Chaque série cherche un niveau (1 à 100, l'échelle de js/progression-*.js) par dichotomie :
//  - questions 1 à 3 : niveaux 25, 50 et 75 (quelles que soient les réponses) ;
//  - l'intervalle de réussite = [plus haut niveau réussi sans faute en partant du bas (0 si la 1re est ratée) ; premier niveau raté
//    (100 si les trois sont réussies)] — choix de l'utilisateur : on s'arrête au premier raté ;
//  - questions 4 et 5 : le milieu de l'intervalle (arrondi vers le bas) ; réussie → l'intervalle monte (le niveau devient son bas),
//    ratée → il descend (le niveau devient son haut). Ex. ✓25 ✗50 ✗75 → intervalle 25-50 → Q4 = 37 ; ✓ → 37-50 → Q5 = 43 ;
//    ✓ → 43-50 → niveau trouvé 46 (la « question 6 » qu'on ne pose pas) ;
//  - niveau trouvé de la série = le milieu de l'intervalle après la 5e réponse.
// Séries par matière : Français 3 (orthographe, conjugaison, grammaire), Maths 2 (calcul, problèmes), Histoire 3 (préhistoire +
// Antiquité ; Moyen Âge + Renaissance + Temps modernes ; XIXe + XXe), Géographie 4 (cartes, France, monde, nature), Anglais 2 (vocabulaire et orthographe ; écoute).
// Le niveau d'une série est donné à toutes les sous-matières de la série ; celles qui sont plus basses montent toutes seules,
// celles qui sont plus hautes demandent au joueur s'il garde son niveau ou prend le nouveau.
// Module sans interface : dans la page (window.Evaluation) et dans les tests Node.
(function (racine) {
  'use strict';

  var PAR_SERIE = 5;                    // questions par série
  var DEPART = [25, 50, 75];            // niveaux des trois premières questions de chaque série

  // Séries de chaque matière : { id, nom, subs } (subs = identifiants des sous-matières de js/joueurs.js).
  var SERIES = {
    francais: [
      { id: 'orthographe', nom: 'Orthographe', subs: ['orthographe'] },
      { id: 'conjugaison', nom: 'Conjugaison', subs: ['conjugaison'] },
      { id: 'grammaire', nom: 'Grammaire', subs: ['grammaire'] }],
    maths: [
      { id: 'calcul', nom: 'Calcul', subs: ['calcul'] },
      { id: 'probleme', nom: 'Problèmes', subs: ['probleme'] }],
    histoire: [
      { id: 'anciennes', nom: 'Préhistoire et Antiquité', subs: ['pre', 'ant'] },
      { id: 'moyenne', nom: 'Moyen Âge, Renaissance et Temps modernes', subs: ['mag', 'ren', 'mod'] },
      { id: 'recentes', nom: 'XIXe et XXe siècles', subs: ['xix', 'xx'] }],
    geographie: [
      { id: 'cartes', nom: 'Cartes', subs: ['cartes'] },
      { id: 'france', nom: 'France', subs: ['france'] },
      { id: 'monde', nom: 'Monde', subs: ['monde'] },
      { id: 'nature', nom: 'Nature', subs: ['nature'] }],
    // Anglais (choix du 10/12/2026 : 4 séries à terme, Vocabulaire + Orthographe ; Écoute ; Conjugaison + Temps dans la phrase ;
    // Structure des phrases). v11.31 : série Écoute (son seul format prêt va jusqu'au niveau 40 : au-delà, la question reste
    // au plus près de 40). v11.33 : la première série reçoit l'Orthographe (les deux sous-matières alternent, voir js/plateau.js).
    anglais: [
      { id: 'vocab-ortho', nom: 'Vocabulaire et Orthographe', subs: ['vocab', 'ortho'] },
      { id: 'ecoute', nom: 'Écoute', subs: ['ecoute'] },
      // v11.37 : la 3e série reçoit Les temps dans la phrase (les deux sous-matières alternent, comme Vocabulaire et Orthographe).
      { id: 'conj-temps', nom: 'Conjugaison et temps', subs: ['conj', 'temps'] },
      // v11.40 : 4e série, Structure des phrases (20 questions en tout, comme prévu le 10/12/2026).
      { id: 'phrases', nom: 'Structure des phrases', subs: ['phrases'] }]
  };

  function borne(n) { return Math.max(1, Math.min(100, Math.floor(n))); }
  function milieu(bas, haut) { return Math.floor((bas + haut) / 2); }

  // État d'une évaluation de la matière donnée : niveaux[k] = niveau demandé à la question k+1 (toutes séries à la suite) ;
  // resultats[k] = vrai si elle est réussie.
  function nouvelle(matiere) {
    var s = SERIES[matiere];
    if (!s) throw new Error('Matière sans évaluation : ' + matiere);
    return { matiere: matiere, series: s, niveaux: [], resultats: [] };
  }
  function nbQuestions(e) { return e.series.length * PAR_SERIE; }

  // Intervalle de réussite d'une série (k = rang de la série) d'après les réponses déjà données.
  function intervalle(e, k) {
    var d = k * PAR_SERIE, bas = 0, haut = 100, ferme = false, i;
    // 1. Les trois premières : on s'arrête au premier raté (les réussites d'après ne comptent pas).
    for (i = 0; i < DEPART.length && e.resultats[d + i] !== undefined; i++) {
      if (ferme) continue;
      if (e.resultats[d + i]) bas = DEPART[i]; else { haut = DEPART[i]; ferme = true; }
    }
    // 2. Les suivantes : l'intervalle se resserre autour du niveau posé.
    for (i = DEPART.length; i < PAR_SERIE && e.resultats[d + i] !== undefined; i++) {
      if (e.resultats[d + i]) bas = e.niveaux[d + i]; else haut = e.niveaux[d + i];
    }
    return { bas: bas, haut: haut };
  }

  // Niveau de la prochaine question (sans la poser).
  function niveauSuivant(e) {
    var i = e.niveaux.length, r = i % PAR_SERIE;
    if (r < DEPART.length) return DEPART[r];
    var iv = intervalle(e, Math.floor(i / PAR_SERIE));
    return borne(milieu(iv.bas, iv.haut));
  }
  // Pose la question suivante : renvoie son niveau (et le garde).
  function poser(e) { var n = niveauSuivant(e); e.niveaux.push(n); return n; }
  // Note la réponse à la question posée.
  function repondre(e, juste) { e.resultats[e.niveaux.length - 1] = !!juste; }
  function numero(e) { return e.niveaux.length; } // numéro (1 à nbQuestions) de la question posée
  function terminee(e) { var n = nbQuestions(e); return e.niveaux.length >= n && e.resultats.length >= n; }
  function reussies(e) { return e.resultats.filter(Boolean).length; }
  // Série de la question posée (ou de la prochaine à poser) et rang (1 à 5) dans la série.
  function serieDe(e, numeroQuestion) {
    var i = (numeroQuestion == null ? e.niveaux.length : numeroQuestion) - 1;
    i = Math.max(0, Math.min(nbQuestions(e) - 1, i));
    return e.series[Math.floor(i / PAR_SERIE)];
  }
  function rangDansSerie(e, numeroQuestion) { return ((numeroQuestion == null ? e.niveaux.length : numeroQuestion) - 1) % PAR_SERIE + 1; }

  // Niveau trouvé d'une série terminée (1 à 100) : le milieu de l'intervalle après la 5e réponse.
  function niveauSerie(e, k) { var iv = intervalle(e, k); return borne(milieu(iv.bas, iv.haut)); }
  // Niveaux trouvés : un par série, [{ id, nom, subs, niveau }].
  function resultatsSeries(e) {
    return e.series.map(function (s, k) { return { id: s.id, nom: s.nom, subs: s.subs, niveau: niveauSerie(e, k) }; });
  }

  // Ce que devient chaque sous-matière : actuels = { idSousMatiere: score actuel (0 à 100) }, subs = [{ id, nom }],
  // trouve = niveau trouvé (1 à 100).
  //  'monte' : le niveau actuel est plus bas, il passe tout de suite au niveau trouvé ;
  //  'demande' : le niveau actuel est plus haut, le joueur choisit (garder ou prendre le nouveau) ;
  //  'egal' : rien à changer.
  function plan(actuels, subs, trouve) {
    return subs.map(function (s) {
      var a = Math.max(0, Math.min(100, Math.round(Number(actuels[s.id]) || 0)));
      return { id: s.id, nom: s.nom, actuel: a, propose: trouve, action: a < trouve ? 'monte' : a > trouve ? 'demande' : 'egal' };
    });
  }

  var api = { PAR_SERIE: PAR_SERIE, DEPART: DEPART, SERIES: SERIES, nouvelle: nouvelle, nbQuestions: nbQuestions, intervalle: intervalle,
    niveauSuivant: niveauSuivant, poser: poser, repondre: repondre, numero: numero, terminee: terminee, reussies: reussies,
    serieDe: serieDe, rangDansSerie: rangDansSerie, niveauSerie: niveauSerie, resultatsSeries: resultatsSeries, plan: plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Evaluation = api;
})(this);
