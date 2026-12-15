// Joueurs d'un compte et leurs niveaux (demande de l'utilisateur du 23/11/2026, backlog lignes 438 à 449).
// Un compte fait jouer plusieurs joueurs (pas de limite). Chaque joueur a un nom, un personnage et des niveaux.
// Règles (choix de l'utilisateur) :
//  - chaque sous-matière est notée de 0 à 100, et tout joueur démarre à 0 partout ;
//  - la matière est la MOYENNE de ses sous-matières, aussi sur 100 ;
//  - le niveau se lit par tranches de 10 : 0 à 9 → niveau 1, 10 à 19 → niveau 2… 100 → niveau 10 (le maximum) ;
//  - une réussite ajoute +1 point à la sous-matière jouée (vérifié le 23/11 : « +1 point sur 100 »).
// Les joueurs sont rangés dans la progression du compte (champ « joueurs » de js/etoiles.js), donc sauvegardés sur
// Supabase avec elle (table progression) et fusionnés à la connexion (js/compte.js) : mêmes joueurs sur tous les appareils.
// Module sans interface : utilisable dans la page (window.Joueurs) et dans les tests Node.
(function (racine) {
  'use strict';

  // Matières avec jauge, et leurs sous-matières. Histoire : une période ; Géographie : une famille de jeux.
  var MATIERES = [
    { id: 'francais', nom: 'Français', subs: [
      { id: 'orthographe', nom: 'Orthographe' }, { id: 'conjugaison', nom: 'Conjugaison' },
      { id: 'grammaire', nom: 'Grammaire' }] },
    { id: 'maths', nom: 'Maths', subs: [{ id: 'calcul', nom: 'Calcul mental' }, { id: 'probleme', nom: 'Problèmes' }] },
    { id: 'histoire', nom: 'Histoire', subs: [
      { id: 'pre', nom: 'Préhistoire' }, { id: 'ant', nom: 'Antiquité' }, { id: 'mag', nom: 'Moyen Âge' },
      { id: 'ren', nom: 'Renaissance' }, { id: 'mod', nom: 'Temps modernes' }, { id: 'xix', nom: 'XIXe siècle' }, { id: 'xx', nom: 'XXe siècle' }] },
    { id: 'geographie', nom: 'Géographie', subs: [
      { id: 'cartes', nom: 'Cartes' }, { id: 'france', nom: 'France' }, { id: 'monde', nom: 'Monde' }, { id: 'nature', nom: 'Nature' }] },
    // v11.24 (demande du 10/12/2026) : Anglais. Seules les sous-matières prêtes sont ici (choix de l'utilisateur : la jauge et la
    // moyenne ne portent que sur elles) ; Écoute, Orthographe, Conjugaison, Les temps dans la phrase et Structure des phrases
    // s'ajouteront au fur et à mesure (identifiants prévus dans js/anglais.js : ecoute, ortho, conj, temps, phrases).
    // Choix du 10/12/2026 : l'Anglais compte tout de suite dans le niveau moyen du joueur.
    // v11.31 : l'Écoute rejoint le Vocabulaire dès son premier format prêt (hypothèse à valider, backlog) ; v11.33 : l'Orthographe.
    { id: 'anglais', nom: 'Anglais', subs: [{ id: 'vocab', nom: 'Vocabulaire' }, { id: 'ecoute', nom: 'Écoute' }, { id: 'ortho', nom: 'Orthographe' }, { id: 'conj', nom: 'Conjugaison' },
      { id: 'temps', nom: 'Les temps dans la phrase' }, { id: 'phrases', nom: 'Structure des phrases' }] } // temps : v11.37 ; phrases : v11.40
  ];
  var NOM_MAX = 20;
  var PERSO_DEFAUT = 'lea';
  var ID_PREMIER = 'j-1'; // identifiant fixe du 1er joueur : deux appareils qui le créent chacun de leur côté n'en font qu'un à la fusion

  function cle(matiere, sous) { return matiere + '.' + sous; }
  function toutesLesCles() {
    var r = [];
    MATIERES.forEach(function (m) { m.subs.forEach(function (s) { r.push(cle(m.id, s.id)); }); });
    return r;
  }
  function matiere(id) { for (var i = 0; i < MATIERES.length; i++) if (MATIERES[i].id === id) return MATIERES[i]; return null; }
  function borne(n) { n = Math.round(Number(n)); return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; }

  // ---------- Niveaux ----------
  function score(j, matiereId, sousId) { return borne(j && j.niv && j.niv[cle(matiereId, sousId)]); }
  // Moyenne des sous-matières, sur 100 (non arrondie : 41,5 reste 41,5).
  function scoreMatiere(j, matiereId) {
    var m = matiere(matiereId), t = 0;
    m.subs.forEach(function (s) { t += score(j, matiereId, s.id); });
    return t / m.subs.length;
  }
  // 0 à 9 → 1, 10 à 19 → 2 … 90 à 100 → 10.
  function niveauDe(s) { return Math.min(10, Math.floor(Math.max(0, s) / 10) + 1); }
  function niveauMatiere(j, matiereId) { return niveauDe(scoreMatiere(j, matiereId)); }
  function scoreGlobal(j) { var t = 0; MATIERES.forEach(function (m) { t += scoreMatiere(j, m.id); }); return t / MATIERES.length; }
  function niveauGlobal(j) { return niveauDe(scoreGlobal(j)); }

  // ---------- Création et modification ----------
  function maintenantISO(d) { return (d || new Date()).toISOString(); }
  function nouvelId() { return 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function lister(etat) { return etat && Array.isArray(etat.joueurs) ? etat.joueurs : []; }
  function sansAccent(t) { return String(t).normalize ? String(t).normalize('NFD').replace(/[̀-ͯ]/g, '') : String(t); }

  // Renvoie '' si le nom convient, sinon la raison : 'vide', 'long', 'interdit', 'pris'.
  // Un nom est unique dans le compte (majuscules et accents ignorés) : on ne confond pas deux joueurs.
  function verifierNom(nom, liste, idIgnore) {
    var n = String(nom == null ? '' : nom).replace(/\s+/g, ' ').trim();
    if (!n) return 'vide';
    if (n.length > NOM_MAX) return 'long';
    if (/[<>&"]/.test(n)) return 'interdit';
    var cleNom = sansAccent(n).toLowerCase();
    for (var i = 0; i < (liste || []).length; i++) {
      if (liste[i].id !== idIgnore && sansAccent(liste[i].nom).toLowerCase() === cleNom) return 'pris';
    }
    return '';
  }
  function nettoyerNom(nom) { return String(nom).replace(/\s+/g, ' ').trim(); }
  var MESSAGES = {
    vide: 'Écris un nom pour ce joueur.',
    long: 'Ce nom est trop long (' + NOM_MAX + ' caractères au plus).',
    interdit: 'Ce nom contient un signe qui n’est pas permis (< > & ").',
    pris: 'Un autre joueur de ce compte porte déjà ce nom.'
  };

  // Ajoute un joueur à l'état (progression du compte). Renvoie { joueur } ou { erreur }.
  function creer(etat, nom, perso, maintenant, id) {
    var liste = etat.joueurs = lister(etat), erreur = verifierNom(nom, liste);
    if (erreur) return { erreur: erreur };
    var quand = maintenantISO(maintenant);
    var j = { id: id || nouvelId(), nom: nettoyerNom(nom), perso: perso || PERSO_DEFAUT, cree: quand, maj: quand, niv: {} };
    liste.push(j);
    return { joueur: j };
  }
  // Garantit au moins un joueur : « Joueur 1 », qui reçoit la progression déjà acquise sur le compte.
  function assurerPremier(etat, maintenant) {
    if (lister(etat).length) return false;
    // Si l'ancien « Joueur 1 » a été supprimé (v10.32), son identifiant est « enterré » : le nouveau en prend un autre.
    var enterre = (etat.supprimes || []).indexOf(ID_PREMIER) >= 0;
    creer(etat, 'Joueur 1', PERSO_DEFAUT, maintenant, enterre ? undefined : ID_PREMIER);
    return true;
  }
  function trouver(etat, id) { var l = lister(etat); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function renommer(etat, id, nom, maintenant) {
    var j = trouver(etat, id); if (!j) return { erreur: 'inconnu' };
    var erreur = verifierNom(nom, lister(etat), id); if (erreur) return { erreur: erreur };
    j.nom = nettoyerNom(nom); j.maj = maintenantISO(maintenant);
    return { joueur: j };
  }
  function changerPerso(etat, id, perso, maintenant) {
    var j = trouver(etat, id); if (!j || !perso) return { erreur: 'inconnu' };
    j.perso = perso; j.maj = maintenantISO(maintenant);
    return { joueur: j };
  }
  // +n point(s) à une sous-matière (100 au plus). Renvoie le nouveau score, ou -1 si la sous-matière n'existe pas.
  function ajouterPoints(etat, id, matiereId, sousId, n, maintenant) {
    var j = trouver(etat, id), m = matiere(matiereId);
    if (!j || !m || !m.subs.some(function (s) { return s.id === sousId; })) return -1;
    j.niv = j.niv || {};
    j.niv[cle(matiereId, sousId)] = borne(score(j, matiereId, sousId) + (n === undefined ? 1 : n));
    j.maj = maintenantISO(maintenant);
    return j.niv[cle(matiereId, sousId)];
  }

  // Fixe le niveau d'une sous-matière à une valeur (évaluation, v10.49). Contrairement à +1 point, il peut BAISSER : la date de
  // cette décision est gardée (nivT), pour que la fusion avec un autre appareil ne remette pas l'ancien niveau plus haut.
  // Renvoie le nouveau score, ou -1 si la sous-matière n'existe pas.
  function fixerScore(etat, id, matiereId, sousId, valeur, maintenant) {
    var j = trouver(etat, id), m = matiere(matiereId);
    if (!j || !m || !m.subs.some(function (s) { return s.id === sousId; })) return -1;
    var quand = maintenantISO(maintenant), k = cle(matiereId, sousId);
    j.niv = j.niv || {};
    j.nivT = j.nivT || {};
    j.niv[k] = borne(valeur);
    j.nivT[k] = quand;
    j.maj = quand;
    return j.niv[k];
  }

  // ---------- Joueur principal (v11.74, demande du 15/12/2026) ----------
  // Le joueur principal n'est pas forcément le premier créé : c'est celui qui apparaît par défaut en solo (« Commencer l'aventure »),
  // en mini-jeu, en partie rapide et en défi, et en place n° 1 en Multijoueur (choix de l'utilisateur : « partout »). On peut le
  // changer au début de la partie. Rangé dans la progression du compte : etat.principal (identifiant) et etat.principalT (instant
  // du choix, pour que la fusion avec un autre appareil garde le choix le plus récent). Sans choix (ou si le joueur choisi est
  // supprimé) : « Joueur 1 », sinon le premier joueur de la liste.
  function principal(etat) {
    var l = lister(etat);
    return trouver(etat, etat && etat.principal) || trouver(etat, ID_PREMIER) || l[0] || null;
  }
  function estPrincipal(etat, id) { var p = principal(etat); return !!p && p.id === id; }
  // Renvoie le joueur devenu principal, ou null si l'identifiant est inconnu.
  function definirPrincipal(etat, id, maintenant) {
    var j = trouver(etat, id); if (!j) return null;
    etat.principal = j.id; etat.principalT = maintenantISO(maintenant);
    return j;
  }
  // Fusion de deux appareils : le choix le plus récent l'emporte.
  function fusionnerPrincipal(a, b) {
    a = a || {}; b = b || {};
    var ta = String(a.principalT || ''), tb = String(b.principalT || '');
    var gagnant = tb > ta ? b : a;
    return gagnant.principal ? { principal: gagnant.principal, principalT: String(gagnant.principalT || '') } : { principal: null, principalT: '' };
  }

  // ---------- Suppression (v10.32, demande du 23/11/2026) ----------
  // Détruit le joueur, sa progression et ses gains (niveaux, étoiles, pierres, coffres, statistiques). Son identifiant est
  // gardé dans « supprimes » : à la fusion avec un autre appareil, il ne revient pas. Le total du compte (classements) ne baisse pas.
  function supprimer(etat, id) {
    var l = lister(etat), i = -1;
    for (var k = 0; k < l.length; k++) if (l[k].id === id) i = k;
    if (i < 0) return false;
    l.splice(i, 1);
    if (etat.principal === id) { etat.principal = null; etat.principalT = ''; } // le joueur principal supprimé : retour au repli (Joueur 1)
    etat.supprimes = etat.supprimes || [];
    if (etat.supprimes.indexOf(id) < 0) etat.supprimes.push(id);
    return true;
  }

  // ---------- Statistiques par matière (v10.32) ----------
  // j.st[matière] = [parties jouées, parties réussies, réussies d'affilée en ce moment, record de réussies d'affilée].
  // « Réussie » = le joueur a récolté sa part de l'objectif (même règle que le point de niveau, ligne 446 du backlog).
  function statDe(j, matiereId) {
    var v = j && j.st && j.st[matiereId];
    function n(x) { x = Math.floor(Number(x)); return isFinite(x) && x > 0 ? x : 0; }
    return { jouees: n(v && v[0]), reussies: n(v && v[1]), serie: n(v && v[2]), record: n(v && v[3]) };
  }
  function enregistrerPartie(etat, id, matiereId, reussie, maintenant) {
    var j = trouver(etat, id);
    if (!j || !matiere(matiereId)) return false;
    var s = statDe(j, matiereId);
    s.jouees += 1;
    if (reussie) { s.reussies += 1; s.serie += 1; if (s.serie > s.record) s.record = s.serie; } else s.serie = 0;
    j.st = j.st || {};
    j.st[matiereId] = [s.jouees, s.reussies, s.serie, s.record];
    j.maj = maintenantISO(maintenant);
    return true;
  }
  function statTotal(j) {
    var t = { jouees: 0, reussies: 0, record: 0 };
    MATIERES.forEach(function (m) { var s = statDe(j, m.id); t.jouees += s.jouees; t.reussies += s.reussies; t.record = Math.max(t.record, s.record); });
    return t;
  }

  function libEtoiles() {
    if (racine && racine.Etoiles) return racine.Etoiles;
    if (typeof require === 'function') { try { return require('./etoiles.js'); } catch (e) { return null; } }
    return null;
  }
  // Niveaux d'un même joueur vus de deux côtés : le plus haut des deux (on ne perd jamais un niveau gagné), sauf pour une
  // sous-matière fixée par une évaluation (nivT, v10.49) : la décision la plus récente l'emporte, même si elle baisse le niveau.
  function fusionnerNiveaux(x, j) {
    var tx = x.nivT && typeof x.nivT === 'object' ? x.nivT : {}, tj = j.nivT && typeof j.nivT === 'object' ? j.nivT : {};
    Object.keys(j.niv || {}).forEach(function (k) {
      var a = String(tx[k] || ''), b = String(tj[k] || '');
      if (a === b) x.niv[k] = Math.max(borne(x.niv[k]), borne(j.niv[k]));
      else if (b > a) { x.niv[k] = borne(j.niv[k]); tx[k] = b; }
    });
    Object.keys(tj).forEach(function (k) { if (String(tj[k]) > String(tx[k] || '')) tx[k] = tj[k]; });
    if (Object.keys(tx).length) x.nivT = tx; else delete x.nivT;
  }
  // ---------- Fusion (compte ↔ appareil) ----------
  // Même joueur (même id) : nom et personnage les plus récents, niveaux = le plus haut des deux (on ne perd jamais un
  // niveau gagné). Joueurs présents d'un seul côté : gardés. Les noms identiques de deux joueurs différents (créés chacun
  // sur un appareil) sont départagés par « (2) ».
  function fusionner(a, b, supprimes) {
    var res = [], parId = {}, enterres = Array.isArray(supprimes) ? supprimes : [];
    function copie(j) { return JSON.parse(JSON.stringify(j)); }
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach(function (j) {
      if (!j || typeof j.id !== 'string' || enterres.indexOf(j.id) >= 0) return; // joueur supprimé : il ne revient pas
      var x = parId[j.id];
      if (!x) { x = parId[j.id] = copie(j); x.niv = x.niv && typeof x.niv === 'object' ? x.niv : {}; res.push(x); return; }
      var plusRecent = String(j.maj || '') > String(x.maj || ''); // j est le côté le plus récent ?
      if (plusRecent) { x.nom = j.nom; x.perso = j.perso; }
      x.maj = String(j.maj || '') > String(x.maj || '') ? j.maj : x.maj;
      x.cree = String(j.cree || '') && String(j.cree) < String(x.cree || '9') ? j.cree : x.cree;
      fusionnerNiveaux(x, j);
      // Statistiques (v10.32) : le plus grand de chaque compteur ; la série en cours vient du côté le plus récent.
      MATIERES.forEach(function (m) {
        var sx = statDe(x, m.id), sj = statDe(j, m.id);
        if (!sx.jouees && !sj.jouees) return;
        var serie = plusRecent ? sj.serie : sx.serie;
        var rec = Math.max(sx.record, sj.record, serie);
        x.st = x.st || {};
        x.st[m.id] = [Math.max(sx.jouees, sj.jouees), Math.max(sx.reussies, sj.reussies), serie, rec];
      });
      // Trésor du joueur (v10.30 : étoiles, pierres, coffres) : le meilleur des deux (js/etoiles.js → fusionnerRec).
      if (x.rec || j.rec) { var E = libEtoiles(); if (E) x.rec = E.fusionnerRec(x.rec, j.rec); else x.rec = x.rec || j.rec; }
    });
    var vus = {};
    res.forEach(function (j) {
      var n = j.nom, k = 2;
      while (vus[sansAccent(n).toLowerCase()]) n = j.nom + ' (' + (k++) + ')';
      j.nom = n; vus[sansAccent(n).toLowerCase()] = true;
    });
    return res;
  }

  // ---------- Accès au compte de la page (navigateur seulement) ----------
  // Les joueurs sont rangés dans la progression du compte (window.Recompenses.compte). « Joueur 1 » est créé sur place s'il
  // manque, et écrit sans lancer d'envoi au compte (identifiant fixe : deux appareils le créent de la même façon).
  function compteDeLaPage() { return racine.Recompenses && racine.Recompenses.compte; }
  function duCompte() {
    var c = compteDeLaPage();
    if (!c) return [];
    if (assurerPremier(c.etat)) {
      try { racine.localStorage.setItem(racine.Etoiles.CLE, JSON.stringify(c.etat)); } catch (e) { /* stockage plein ou interdit : le joueur reste en mémoire */ }
    }
    return lister(c.etat);
  }
  // Identifiant du joueur principal du compte de la page (null si aucun joueur).
  function principalDuCompte() { var c = compteDeLaPage(); if (!c) return null; duCompte(); var p = principal(c.etat); return p ? p.id : null; }
  // Enregistre un changement fait sur les joueurs (écriture + envoi au compte).
  function enregistrer() { var c = compteDeLaPage(); if (c) c.ecrire(); }

  var api = {
    MATIERES: MATIERES, NOM_MAX: NOM_MAX, PERSO_DEFAUT: PERSO_DEFAUT, ID_PREMIER: ID_PREMIER, MESSAGES: MESSAGES,
    cle: cle, toutesLesCles: toutesLesCles, matiere: matiere,
    score: score, scoreMatiere: scoreMatiere, niveauDe: niveauDe, niveauMatiere: niveauMatiere, scoreGlobal: scoreGlobal, niveauGlobal: niveauGlobal,
    lister: lister, trouver: trouver, verifierNom: verifierNom, creer: creer, assurerPremier: assurerPremier,
    renommer: renommer, changerPerso: changerPerso, ajouterPoints: ajouterPoints, fixerScore: fixerScore, fusionner: fusionner,
    supprimer: supprimer, statDe: statDe, enregistrerPartie: enregistrerPartie, statTotal: statTotal,
    principal: principal, estPrincipal: estPrincipal, definirPrincipal: definirPrincipal, fusionnerPrincipal: fusionnerPrincipal,
    duCompte: duCompte, principalDuCompte: principalDuCompte, enregistrer: enregistrer, compteDeLaPage: compteDeLaPage
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Joueurs = api;
})(this);
