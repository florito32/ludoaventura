// Aventura — écrans du jeu : accueil → préparation (joueurs, aventuriers, aventure) → plateau (tours de jeu).
// Dépend de js/des.js, js/aventures.js, js/aventuriers.js et js/regles.js (déroulement d'une partie).
(function () {
  'use strict';

  // Cases du parcours, dans l'ordre, en % de l'image du plateau (img/plateaux/*.webp, 1200 × 896).
  // v11.17 (demande du 03/12/2026) : un plateau par aventure. Les 10 illustrations partagent le même parcours
  // (relevé sur les croix rouges, à moins de 1 % près d'un plateau à l'autre) : DÉPART puis 5 croix, la dernière en bas à droite.
  var CASES = [
    { nom: 'DÉPART', x: 9.6, y: 79.5, depart: true },
    { nom: 'Croix 1', x: 13.9, y: 51.8 },
    { nom: 'Croix 2 — le pont', x: 44.2, y: 31.1 },
    { nom: 'Croix 3', x: 85, y: 23.2 },
    { nom: 'Croix 4', x: 67.5, y: 49.2 },
    { nom: 'ARRIVÉE', x: 73.3, y: 82.2, arrivee: true }
  ];

  // Destination de chaque manche, annoncée à la fin d'un tour (« Au tour de Léa, en route vers le lac. »).
  // La croix 2 est le pont sur le lac (sur les 10 plateaux) ; les autres lieux changent d'un plateau à l'autre : on nomme la croix.
  // La manche 1 n'est jamais annoncée : c'est le départ.
  var DESTINATIONS = { 2: 'le lac', 3: 'la croix 3', 4: 'la croix 4', 5: 'l’arrivée' };

  // Tracé de la route entre deux cases (points intermédiaires, en % de l'image), relevé sur l'illustration.
  // ROUTE[i] mène de CASES[i - 1] à CASES[i]. Les pions suivent ces points au lieu d'aller en ligne droite.
  var ROUTE = [
    null,
    // DÉPART → croix 1 : la flèche, puis le chemin pavé qui serpente vers le haut.
    [[12.5, 77.8], [16.25, 76], [20.8, 75.8], [23.3, 75.2], [25.8, 73.5], [27.9, 71.3], [29, 68.5], [28.3, 65.7], [25.8, 63.4], [22.5, 61.8], [18.75, 59.5], [16.7, 57.8], [14.6, 55.6]],
    // Croix 1 → croix 2 (le pont) : le chemin pavé monte vers le lac.
    [[17, 48.7], [20.3, 46.6], [24.4, 45.9], [28.1, 45.3], [31.4, 43.5], [33.7, 41.6], [35.6, 39.7], [37.4, 37.9], [39.3, 36], [41.6, 33.8]],
    // Croix 2 → croix 3 : on traverse le pont puis le sentier file vers la droite, jusqu'au village.
    [[49, 29.2], [52.4, 28.7], [56.2, 28.9], [59, 28.1], [62.4, 27.3], [65.7, 25.7], [68.6, 24.6], [70.95, 24.1], [76.2, 25], [81, 26], [83.3, 25.2]],
    // Croix 3 → croix 4 : le sentier fait demi-tour et redescend vers le centre.
    [[87.1, 25.8], [89.5, 28.7], [89.5, 31.3], [87.6, 34.1], [84.8, 36.4], [81.4, 38.3], [78.1, 39.9], [74.3, 41.2], [71.9, 42.8], [69.8, 45], [68.1, 47.5]],
    // Croix 4 → ARRIVÉE : la descente sinueuse jusqu'à la dernière croix.
    [[69.3, 52.8], [70.7, 55.3], [72.9, 57.1], [75, 59.1], [76.4, 62], [77.1, 64.6], [75.5, 66.5], [73.3, 68.7], [72.2, 71.9], [73.1, 75.1], [74, 77.7], [73.8, 79.9]]
  ];
  // v11.97 (demande du 02/01/2027) : le plateau Savane n'a plus de croix (empreintes de patte, animaux). Mêmes étapes, sauf
  // la 3e et l'ARRIVÉE, décalées pour que les pions ne couvrent ni les autruches ni une hyène (aucune empreinte ajoutée).
  var PARCOURS = { savane: (function () {
    var cases = CASES.map(function (c) { return { nom: c.nom.replace(/^Croix (\d)( — le pont)?$/, function (t, n, lac) { return 'Étape ' + n + (lac ? ' — le lac' : ''); }), x: c.x, y: c.y, depart: c.depart, arrivee: c.arrivee }; });
    cases[3].x = 76.2; cases[3].y = 25;
    cases[5].x = 73.4; cases[5].y = 76.8;
    var route = ROUTE.slice();
    route[3] = ROUTE[3].slice(0, -3); // le sentier s'arrête avant les autruches…
    route[4] = [[81, 26], [83.3, 25.2], [85, 23.2]].concat(ROUTE[4]); // …et repart de là
    route[5] = ROUTE[5].slice(0, -2);
    return { cases: cases, route: route, destinations: { 2: 'le lac', 3: 'l’étape 3', 4: 'l’étape 4', 5: 'l’arrivée' } };
  })() };
  var PARCOURS_COMMUN = { cases: CASES, route: ROUTE, destinations: DESTINATIONS };
  // Parcours du plateau de l'aventure en cours.
  function parcours() { return PARCOURS[partie.aventure && partie.aventure.id] || PARCOURS_COMMUN; }
  // Durée d'un déplacement d'une case à la suivante (ms). Les tests la règlent avec window.AVENTURA_MARCHE.
  var DUREE_MARCHE = typeof window.AVENTURA_MARCHE === 'number' ? window.AVENTURA_MARCHE : 1500;

  // Couleur de chaque joueur : son pion et son tas de cartes (1 à 4 joueurs, le 4e a des cartes vertes).
  var COULEURS = ['rouge', 'jaune', 'bleu', 'vert'];
  // Décalage des personnages posés sur une même case (en % de la largeur du plateau) :
  // deux devant, deux derrière, pour qu'ils restent tous visibles sans trop s'écarter de la croix.
  var DECALAGES = [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1], [1.8, 1]];
  var plateauxGardes = []; // images de plateau gardées en mémoire (voir garderPlateau)
  var RAPPORT = 1200 / 896; // largeur / hauteur du plateau (v11.17 ; 1600 / 1071 avant)

  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var A = window.Aventures;
  var P = window.Aventuriers;
  var C = window.Cartes;
  // Thèmes proposés aux joueurs (« packs » jusqu'à la v6.38), dans l'ordre de leurs familles (C.FAMILLES, v6.39).
  // « Lettres » (03/11/2026), « Mots simples » et « Mots compliqués » (10/11/2026) ne sont plus proposés :
  // leurs cartes restent dans js/cartes.js (généré depuis l'Excel) mais ne sont jamais piochées.
  function trouverPack(id) { return C.PACKS.filter(function (p) { return p.id === id; })[0]; }
  var PACKS = [].concat.apply([], C.FAMILLES.map(function (f) { return f.themes; })).map(trouverPack);
  var TOUS_PACKS = PACKS.map(function (p) { return p.id; });
  var Q = window.Questions;
  // « Épeler à l'oral » n'existe plus (demande du 10/11/2026) : toutes les questions s'écrivent.
  // v6.54 : « Le ou la ? » et « Au pluriel » passent en grammaire (choix de l'utilisateur) : les questions
  // d'orthographe sont celles des familles de l'écran des questions (js/questions.js → FAMILLES).
  var TOUS_TYPES = [].concat.apply([], Q.FAMILLES.map(function (f) { return f.types; }));
  var G = window.Grammaire;
  var TOUS_JEUX = G.JEUX.map(function (j) { return j.id; });
  // Phonèmes (v7.3) : catégories de sons, sons et petits jeux (js/phonemes.js).
  var PH = window.Phonemes;
  var TOUS_JEUX_PH = PH.JEUX.map(function (j) { return j.id; });
  var K = window.Calcul;
  var V = window.Conjugaison;
  var MATIERES = ['maths', 'orthographe', 'conjugaison', 'grammaire', 'phonemes', 'geographie', 'histoire', 'anglais', 'lettres', 'chiffres']; // matières jouables (Français → Orthographe, Conjugaison ou Grammaire ; Géographie, Histoire)
  // Géographie et Histoire (v7.0) : jeux et niveau de chaque joueur, pour chacune des deux matières (js/savoirs.js).
  var SV = window.Savoirs;
  var CL = window.ClavierLettres; // v9.3 : clavier à lettres (js/clavier-lettres.js)
  // v11.24 : l'Anglais passe par le même moteur (js/anglais.js : un jeu par format, une famille par sous-matière).
  var MATIERES_SAVOIR = ['geographie', 'histoire', 'anglais'];
  function estSavoir(m) { return MATIERES_SAVOIR.indexOf(m) >= 0; }
  // Lettres et Chiffres (v10.41, demande du 24/11/2026) : matières comme les autres, mais sans niveau ni progression (js/baby.js,
  // réglages : js/baby-reglages.js). Les baby jeux sont les cartes de ces deux matières ; « La fabrique à mots » est un mini-jeu.
  var BB = window.Baby;
  var MATIERES_BABY = ['lettres', 'chiffres'];
  function estBaby(m) { return MATIERES_BABY.indexOf(m) >= 0; }
  function babyVide() { return BB.reglagesMatiere(); }
  // v8.0 : mode « quiz » (4 choix) ou « normal » (tout sauf le QCM) ; Quiz présélectionné (hypothèse à valider).
  function savoirVide() { return { geographie: { jeux: [], niveau: 'facile', mode: 'quiz' }, histoire: { jeux: [], niveau: 'facile', mode: 'quiz' }, anglais: { jeux: [], niveau: 'facile', mode: 'quiz' } }; }
  // Partie sauvegardée avant l'Anglais (v11.24) : on ajoute ses réglages vides.
  function savoirComplet(x) {
    if (!x || !x.geographie) return savoirVide();
    var v = savoirVide();
    Object.keys(v).forEach(function (m) { if (!x[m]) x[m] = v[m]; });
    return x;
  }
  // Jeux proposés : ceux qui ont du contenu à chaque niveau (la carte à toucher attend ses cartes, js/cartes-geo.js).
  // Jeux proposés : jouables à tous les niveaux dans ce mode (sans mode : dans au moins un des deux modes).
  function jeuxProposes(m, mode) {
    return SV.jeuxDe(m).filter(function (j) {
      if (j.gen) return true; // Anglais (v11.24) : le jeu fabrique ses cartes à tous les niveaux, sans mode
      return (mode ? [mode] : ['quiz', 'normal']).some(function (md) {
        return SV.NIVEAUX.every(function (n) { return j.series.some(function (s) { return SV.utilisable(s, n.id, md); }); });
      });
    });
  }
  // Séries de mots piochées à chaque niveau d'orthographe (v6.50) : les mêmes que la partie rapide et les défis.
  function motsDuNiveau(niveau) { return (window.Defis.ORTHO[niveau] || window.Defis.ORTHO.facile).mots.slice(); }
  // type (v9.0) : 'calcul' (calcul mental) ou 'probleme' (le calcul raconté comme un problème, js/problemes.js).
  function mathsVides() { return { type: 'calcul', signes: [], nbSignes: [1], nombres: [], dizaines: [], centaines: [], milliers: [], niveau: 'facile' }; }
  function conjVide() { return { modes: [], temps: [], groupes: [], niveau: 'facile' }; }
  // Grammaire (v6.54) : niveau et petits jeux, tous cochés au départ (hypothèse à valider).
  function gramVide() { return { niveau: 'facile', jeux: TOUS_JEUX.slice() }; }
  // Phonèmes (v7.3) : pas de niveau ; catégories et sons à choisir (rien au départ, comme les temps),
  // jeux tous cochés au départ (comme la grammaire).
  function phonVide() { return { categories: [], sons: [], jeux: TOUS_JEUX_PH.slice() }; }
  // Écran de l'étape 3 où se règle chaque chose qui manque.
  // Conjugaison (v6.49) : modes, groupes et temps sur le même écran ('modes'), le niveau sur l'écran de la matière.
  function ecranDe(m) {
    if (m === 'matiere' || m === 'francais') return 'matiere';
    if (m === 'mode' || m === 'temps' || m === 'tempsMode' || m === 'groupe') return 'modes';
    if (m === 'pack') return 'packs'; // orthographe : écran des packs (v6.16)
    if (m === 'categorie' || m === 'son' || m === 'sonCat') return 'sons'; // phonèmes (v7.3)
    return 'reglages';
  }

  // État de la partie. Il est sauvegardé dans le stockage de session (sessionStorage) :
  // il survit aux rechargements, aux changements de page et à la mise en veille,
  // et n'est effacé qu'à la fermeture de l'onglet (la partie repart alors de l'accueil).
  // choix[i] = aventurier du joueur i (par défaut : les 4 premiers de la liste) ;
  // packs[i] = packs où le joueur i pioche (tous niveaux mêlés : plus de choix du niveau depuis la v4.8).
  // Packs et types de questions sont décochés au départ : c'est au joueur de les cocher (demande du 02/11/2026).
  var partie = {
    eval: null, // évaluation en cours (v10.49) : { etat, matiere, nomMatiere, profil, nomJoueur, niveau } ; null en partie normale
    nbJoueurs: 1, aventure: A.LISTE[0], joueurs: [], choix: ['lea', 'tom', 'nour', 'malo'], actif: 0, regles: null,
    // profils[i] = joueur du compte (js/joueurs.js) qui joue à la place i ; choix[i] = son personnage (v10.29, 23/11/2026).
    profils: [],
    // v10.36 (demande du 24/11/2026) : préparation de chaque joueur depuis l'étape 1, par l'un des deux boutons.
    //  parcours[i] = 'suivre' (« Suivre ma progression » : seulement la matière) ou 'perso' (« Personnaliser » : l'étape 2 actuelle,
    //  avec un niveau de 1 à 10) ; pret[i] = vrai quand le joueur a fini ; suivi[i] = matière suivie ('maths', 'francais',
    //  'geographie' ou 'histoire') ; niveauProg[i] = niveau 1 à 10 de « Personnaliser » (dizaine de la progression 1-100).
    parcours: [null, null, null, null], pret: [false, false, false, false], suivi: [null, null, null, null], niveauProg: [null, null, null, null],
    etapePrepa: 1, // écran de la préparation affiché (1 à 3), voir montrerEtape
    // v11.5 (demande du 03/12/2026) : 'solo' = un seul joueur (après sa préparation, on va directement au choix de l'aventure) ;
    // 'multi' = jusqu'à 4 joueurs (on revient à l'étape 1 pour le joueur suivant). Choisi sur l'écran « Comment veux-tu jouer ? ».
    mode: 'multi',
    // Étape 3 en deux écrans par joueur (v5.8, choix de l'utilisateur) : 'matiere' puis 'reglages'.
    // Conjugaison (v6.0) : 'matiere' (avec le niveau) → 'modes' (modes, groupes et temps, un seul écran depuis la v6.49).
    sousEtape: 'matiere',
    packs: [[], [], [], []], carte: null,
    vues: {}, // questions déjà posées dans cette partie, { clé: true } (js/questions-uniques.js, 03/12/2026) : jamais deux fois la même
    types: [[], [], [], []], // types de questions cochés par chaque joueur
    // Matière de chaque joueur (v5.7) : null (pas encore choisie), 'maths' ou 'orthographe' ;
    // francais[i] = vrai si le joueur a touché « Français » (il choisit alors Orthographe…).
    matiere: [null, null, null, null], francais: [false, false, false, false],
    // Réglages de calcul de chaque joueur : signes, nombres (1 à 10), niveau (rien de choisi au départ, niveau Facile).
    maths: [mathsVides(), mathsVides(), mathsVides(), mathsVides()],
    // Réglages de conjugaison de chaque joueur (v5.8) : temps (« mode.temps »), groupes 1 à 3, niveau.
    conj: [conjVide(), conjVide(), conjVide(), conjVide()],
    // Réglages de grammaire de chaque joueur (v6.54) : { niveau, jeux }.
    gram: [gramVide(), gramVide(), gramVide(), gramVide()],
    // Réglages de phonèmes de chaque joueur (v7.3) : { categories, sons, jeux }.
    phon: [phonVide(), phonVide(), phonVide(), phonVide()],
    // Orthographe : séries de mots imposées par un défi du jour (v6.37) ou une partie rapide ; null = partie libre,
    // où les séries viennent du niveau choisi par le joueur (orthoNiveau, v6.50).
    mots: [null, null, null, null],
    // Niveau d'orthographe de chaque joueur (v6.50) : 'facile', 'moyen', 'difficile' ou 'expert'.
    orthoNiveau: ['facile', 'facile', 'facile', 'facile'],
    // Défi du jour en cours (v6.37, js/defis.js) : { type: 'solo' | 'equipe', jour, niveau, … } ou null pour une partie libre.
    defi: null,
    // Partie rapide en cours (v6.43, js/rapide.js) : { matieres: ['maths', 'francais'], niveau: 'facile'… } ou null.
    rapide: null,
    // Géographie et Histoire (v7.0) : { geographie: { jeux, niveau }, histoire: { jeux, niveau } } par joueur.
    savoirs: [savoirVide(), savoirVide(), savoirVide(), savoirVide()],
    // Lettres et Chiffres (v10.41) : réglages de chaque joueur { ecriture, lettres, chiffres, jeux } (js/baby.js → reglagesMatiere).
    baby: [babyVide(), babyVide(), babyVide(), babyVide()]
  };

  // État du départ (v11.78), pour remettre la partie à zéro sans recharger la page (accueilSansRecharger).
  var PARTIE_DEPART = JSON.stringify(partie, function (k, v) { return k === 'aventure' ? undefined : v; });

  function afficher(id) {
    partie.ecran = id;
    sauver();
    if (id !== 'ecran-accueil') quitter = false;
    if (id !== 'ecran-accueil') armerRetour(navigator.userActivation ? navigator.userActivation.isActive : true);
    document.querySelectorAll('.ecran').forEach(function (s) { s.hidden = s.id !== id; });
    if (id !== 'ecran-plateau') document.body.classList.remove('question-plein'); // v9.0
    // Écran affiché : js/recompenses.js remplit les écrans des étoiles et met l'accueil à jour (v6.36).
    document.dispatchEvent(new CustomEvent('aventura-ecran', { detail: id }));
    var titre = $(id).querySelector('h1, h2');
    if (titre) { titre.setAttribute('tabindex', '-1'); titre.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  function libelleObjectif(av, nb) {
    return A.objectif(av, nb) + ' ' + av.unite;
  }

  // ---------- Préparation ----------
  var DIFF = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };

  // v11.61 (demande du 14/12/2026) : liste verticale à gauche (miniature, nom, difficulté) ; le résumé est à droite (majDetail).
  var lectureAventure = false; // vrai si « Écouter l'histoire » a lancé la voix (pour la couper au bon moment, sans toucher à celle de Ludo)
  function arreterLectureAventure() { if (lectureAventure) { lectureAventure = false; window.Voix.taire(); } }
  function construireAventures() {
    var box = $('liste-aventures');
    A.LISTE.forEach(function (av, i) {
      var label = document.createElement('label');
      label.className = 'aventure';
      label.innerHTML =
        '<input type="radio" name="aventure" value="' + av.id + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<img src="' + av.image + '" alt="" width="233" height="274" loading="lazy">' +
        '<span class="aventure-texte">' +
          '<span class="aventure-nom">' + av.nom + '</span>' +
          '<span class="aventure-diff diff-' + av.difficulte + '">' + DIFF[av.difficulte] + '</span>' +
        '</span>';
      box.appendChild(label);
    });
    $('form-preparation').addEventListener('change', function (e) {
      if (e.target && e.target.name === 'aventure') arreterLectureAventure(); // une autre aventure : on coupe la voix
      majDetail(); majAventuriers();
    });
    // « Écouter l'histoire » : la voix lit le nom, l'histoire et l'objectif ; un deuxième toucher l'arrête.
    var ecouter = $('btn-ecouter-aventure');
    if (!window.Voix.disponible()) {
      ecouter.disabled = true;
      ecouter.title = 'La lecture à voix haute n’est pas disponible sur cet appareil';
    }
    ecouter.addEventListener('click', function () {
      if (lectureAventure && window.speechSynthesis && window.speechSynthesis.speaking) { arreterLectureAventure(); return; }
      var av = partie.aventure, hist = A.histoire(av, partie.nbJoueurs);
      if (!hist) return;
      lectureAventure = true;
      window.Voix.lire(av.nom + '. ' + hist + ' Objectif de l’équipe : ' + libelleObjectif(av, partie.nbJoueurs) + '.');
    });
    // Quitter l'étape (retour, lancement de la partie, autre écran) : la voix de l'aventure s'arrête.
    document.addEventListener('aventura-ecran', arreterLectureAventure);
    majDetail();
  }

  // ---------- Choix des joueurs (étape 1) ----------
  // v10.29 (demande du 23/11/2026) : plus de « Combien de joueurs ? » ni de choix d'aventurier. On choisit, parmi les joueurs
  // créés dans le compte (js/joueurs.js), ceux qui jouent : 1 à 4 (js/choix-joueurs.js, proposition A). Le personnage de
  // chaque joueur vient de son profil ; deux joueurs peuvent avoir le même personnage (pion de couleur différente).
  var choixJ = null; // contrôleur de js/choix-joueurs.js
  function profilsDuCompte() { return window.Joueurs.duCompte(); }
  // Joueur principal du compte (v11.74) : celui qui est proposé d'abord (solo, mini-jeux, partie rapide, défi, place n° 1 en multijoueur).
  function principalId() { return window.Joueurs.principalDuCompte(); }
  // Liste de départ de n places : le joueur principal d'abord, puis (s'il y a de la place) les joueurs de la dernière partie.
  function departAvecPrincipal(ids, n) {
    var p = principalId(), r = p ? [p] : [];
    ids.forEach(function (id) { if (r.indexOf(id) < 0) r.push(id); });
    return r.slice(0, n);
  }
  function profil(id) { var l = profilsDuCompte(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  // Nom affiché du joueur à la place i (nom de son profil, sinon celui de son personnage).
  function nomDe(i) { var j = partie.profils[i] && profil(partie.profils[i]); return j ? j.nom : P.trouver(partie.choix[i]).nom; }
  // Joueurs de la place i pour la partie : { nom, aventurier, profil }.
  function joueurDePlace(i) {
    var j = partie.profils[i] && profil(partie.profils[i]);
    var perso = P.trouver(j ? j.perso : partie.choix[i]) || P.LISTE[0];
    return { nom: j ? j.nom : perso.nom, aventurier: perso, profil: j ? j.id : null };
  }
  // Appelé à chaque changement de la liste : profils, personnages (choix) et bouton « Valider ».
  function surChoixJoueurs(slots) {
    var avant = partie.profils.slice();
    partie.profils = slots.slice();
    for (var i = 0; i < slots.length; i++) {
      var j = slots[i] && profil(slots[i]);
      if (j && P.trouver(j.perso)) partie.choix[i] = j.perso;
      // Une place qui change de joueur (changé, retiré, ajouté) repart de zéro : c'est à ce joueur de se préparer (v10.36).
      if (avant[i] !== slots[i]) reinitialiserPlace(i);
    }
    majBasEtape1();
    sauver();
  }
  // Remet à zéro la préparation de la place i (matière, réglages, parcours choisi).
  function reinitialiserPlace(i) {
    partie.parcours[i] = null; partie.pret[i] = false; partie.suivi[i] = null; partie.niveauProg[i] = null;
    partie.matiere[i] = null; partie.francais[i] = false;
    partie.maths[i] = mathsVides(); partie.conj[i] = conjVide(); partie.gram[i] = gramVide(); partie.phon[i] = phonVide();
    partie.savoirs[i] = savoirVide(); partie.orthoNiveau[i] = 'facile'; partie.baby[i] = babyVide();
    partie.packs[i] = []; partie.types[i] = [];
  }
  // Étape 1 : le bouton « Choisir l'aventure » n'apparaît que lorsque tous les joueurs ont fini de se préparer (v10.36).
  function tousPrets() {
    var n = partie.profils.length;
    return n > 0 && partie.profils.every(Boolean) && partie.profils.every(function (id, i) { return partie.pret[i]; });
  }
  function majBasEtape1() {
    var bouton = $('btn-valider-joueurs'), aide = $('prepa-aide'), ok = tousPrets();
    if (bouton) bouton.hidden = !ok;
    if (aide) {
      var attend = partie.profils.map(function (id, i) { return id && !partie.pret[i] ? nomDe(i) : null; }).filter(Boolean);
      aide.hidden = ok;
      aide.textContent = !partie.profils.every(Boolean) ? 'Choisis un joueur pour chaque place.'
        : attend.length === 1 ? attend[0] + ' doit choisir « Suivre ma progression » ou « Personnaliser ».'
        : 'Chaque joueur choisit « Suivre ma progression » ou « Personnaliser » (encore à faire : ' + attend.join(', ') + ').';
    }
  }
  // Ce que la ligne d'un joueur affiche à l'étape 1 : son parcours et ce qui est prêt.
  var NOMS_MATIERES_COURTS = { maths: 'Maths', francais: 'Français', geographie: 'Géographie', histoire: 'Histoire', anglais: 'Anglais', orthographe: 'Orthographe', conjugaison: 'Conjugaison', grammaire: 'Grammaire', phonemes: 'Phonèmes', lettres: 'Lettres', chiffres: 'Chiffres' };
  function etatParcours(i) {
    var p = partie.parcours[i], pret = !!(p && partie.pret[i]), resume = '';
    if (pret && p === 'suivre') resume = (NOMS_MATIERES_COURTS[partie.suivi[i]] || '') + (estBaby(partie.suivi[i]) ? ' · sans niveau' : ' · suit sa progression');
    if (pret && p === 'perso') resume = (NOMS_MATIERES_COURTS[partie.matiere[i]] || '') + (estBaby(partie.matiere[i]) ? ' · sans niveau (personnalisé)' : ' · niveau ' + (partie.niveauProg[i] || '?') + ' (personnalisé)');
    // v10.45 : la ligne du joueur dit la matière qu'il a choisie (à la place de ses niveaux), une fois sa préparation faite.
    var mat = pret ? (p === 'suivre' ? partie.suivi[i] : partie.matiere[i]) : null;
    return { parcours: p, pret: pret, resume: resume, matiere: (mat && NOMS_MATIERES_COURTS[mat]) || '' };
  }
  // Un des deux boutons de l'étape 1 : on passe à l'étape 2 pour ce joueur (matière seule, ou étape complète).
  function choisirParcours(i, type) {
    partie.actif = i;
    partie.parcours[i] = type;
    partie.pret[i] = false;
    partie.sousEtape = 'matiere';
    if (type === 'perso') niveauParDefaut(i);
    montrerEtape(2);
  }
  // Remplit la liste : les places sauvegardées si elles existent encore, sinon « Joueur 1 » du compte.
  function construireJoueurs() {
    var l = profilsDuCompte(), ids = l.map(function (j) { return j.id; });
    var slots = partie.profils.filter(function (id) { return ids.indexOf(id) >= 0; });
    if (!slots.length) slots = l.length ? [principalId() || l[0].id] : [null];
    choixJ = window.ChoixJoueurs.creer($('choix-joueurs'), {
      idBase: 'prepa', slots: slots, surChangement: surChoixJoueurs,
      surCreer: function () { afficher('ecran-compte'); },
      parcours: { etat: etatParcours, choisir: choisirParcours }
    });
    surChoixJoueurs(choixJ.places());
    construireReglages();
  }
  // « Modifier les choix » ou retour à l'écran : la liste reprend les places de la partie.
  function majChoixJoueurs() { if (choixJ) { choixJ.definir(partie.profils.length ? partie.profils : [null]); surChoixJoueurs(choixJ.places()); } }

  // ---------- Niveau 1 à 10 de « Personnaliser » et matière de « Suivre ma progression » (v10.36, demande du 24/11/2026) ----------
  // Chaque sous-matière d'un joueur est notée de 0 à 100 (js/joueurs.js) ; le niveau 1 à 10 en est la dizaine :
  // niveau 2 = progression 11 à 20. Les questions sont encore tirées avec les 4 niveaux Facile…Expert des générateurs :
  // chaque niveau 1 à 10 est traduit en l'un d'eux (provisoire : le tirage direct par niveau de progression suit, backlog ligne 485).
  var NIVEAU_DE_PROG = ['facile', 'facile', 'facile', 'moyen', 'moyen', 'difficile', 'difficile', 'difficile', 'expert', 'expert'];
  function niveauId(n) { return NIVEAU_DE_PROG[Math.max(1, Math.min(10, Number(n) || 1)) - 1]; }
  var MATIERES_SUIVIES = [{ id: 'maths', nom: 'Maths' }, { id: 'francais', nom: 'Français' }, { id: 'geographie', nom: 'Géographie' }, { id: 'histoire', nom: 'Histoire' },
    { id: 'anglais', nom: 'Anglais' }, // v11.24 : sous-matières prêtes seulement (js/anglais.js)
    { id: 'lettres', nom: 'Lettres' }, { id: 'chiffres', nom: 'Chiffres' }]; // v10.41 : Lettres et Chiffres n'ont pas de niveau
  // Matière avec jauge (js/joueurs.js) d'une matière jouable de la préparation.
  function matiereJauge(m) { return m === 'maths' || estSavoir(m) ? m : 'francais'; }
  // Niveau 1 à 10 enregistré dans le profil du joueur de la place i pour la matière m (celle de sa jauge, ou sa sous-matière).
  function niveauEnregistre(i, m) {
    var j = partie.profils[i] && profil(partie.profils[i]), W = window.Joueurs;
    if (!j || !m) return 1;
    if (m === 'orthographe' || m === 'conjugaison' || m === 'grammaire' || m === 'phonemes') return W.niveauDe(W.score(j, 'francais', m));
    return W.niveauMatiere(j, matiereJauge(m));
  }
  // « Personnaliser » : le niveau proposé d'abord est celui du profil (le joueur peut le changer).
  function niveauParDefaut(i) {
    if (partie.matiere[i] && !partie.niveauProg[i] && partie.matiere[i] !== 'phonemes' && !estBaby(partie.matiere[i])) { partie.niveauProg[i] = niveauEnregistre(i, partie.matiere[i]); appliquerNiveau(i); }
  }
  // Pose le niveau choisi (1 à 10) dans les réglages de chaque matière du joueur i (ceux que les générateurs lisent).
  function appliquerNiveau(i) {
    var n = partie.niveauProg[i];
    if (!n) return;
    var id = niveauId(n), m = partie.maths[i], avant = m.niveau;
    m.niveau = id;
    // Seuls les nombres de signes permis au niveau restent ; Facile = toujours 1 signe (comme le choix du niveau de maths d'avant).
    var max = K.niveau(id).signes;
    m.nbSignes = (m.nbSignes || []).filter(function (x) { return x <= max; });
    if (id === 'facile' || (avant !== id && !m.nbSignes.length)) m.nbSignes = [1];
    partie.orthoNiveau[i] = id; partie.conj[i].niveau = id; partie.gram[i].niveau = id;
    MATIERES_SAVOIR.forEach(function (sv) { if (partie.savoirs[i] && partie.savoirs[i][sv]) partie.savoirs[i][sv].niveau = id; });
  }
  // « Suivre ma progression » : la liste des matières (sans niveau affiché depuis la v10.45).
  function majSuivre(a, actif) {
    ['choix-matiere', 'conj-temps', 'ortho-packs', 'phon-sons', 'reglages-maths', 'reglages-ortho', 'reglages-gram', 'reglages-phon', 'savoir-jeux'].forEach(function (id) { $(id).hidden = true; });
    if (window.Selecteur) window.Selecteur.maj(); // le sélecteur est caché : il remet le bouton « Valider » du bas
    // v10.45 (demande du 24/11/2026) : aucun niveau sur les boutons, seulement le nom de la matière.
    $('suivre-matieres').innerHTML = MATIERES_SUIVIES.map(function (m) {
      return '<label class="pack pack-suivre"><input type="radio" name="suivre" value="' + m.id + '"' + (partie.suivi[a] === m.id ? ' checked' : '') + '>' +
        '<span><b>' + m.nom + '</b></span></label>';
    }).join('');
    if (window.Selecteur) window.Selecteur.maj(); // v10.92 : boutons illustrés des matières (js/selecteur.js)
    $('reglages-titre').innerHTML = '<img src="' + actif.image + '" alt="" width="200" height="220">' +
      esc(nomDe(a)) + ' (Joueur ' + (a + 1) + ') : quelle matière ?';
    $('btn-memes-reglages').hidden = true;
    $('btn-valider-reglages').disabled = false;
    sauver();
  }

  // ---------- Réussite individuelle (v10.28, backlog ligne 446) ----------
  // À plusieurs, chaque joueur a sa part de l'objectif de l'équipe : objectif ÷ nombre de joueurs (ex. 30 à 2 = 15 chacun).
  // Il la réussit s'il a récolté au moins autant de points que sa part (points notés joueur par joueur dans l'historique).
  // La réussite de l'ÉQUIPE ne change pas : c'est toujours le total par rapport à l'objectif (js/regles.js).
  function pointsParJoueur(r) {
    var t = [];
    for (var i = 0; i < r.nbJoueurs; i++) t.push(0);
    (r.historique || []).forEach(function (h) { if (h.joueur >= 0 && h.joueur < t.length) t[h.joueur] += Number(h.points) || 0; });
    return t;
  }
  function partIndividuelle(r) { return r.objectif / r.nbJoueurs; }
  function montrerFinJoueurs(r) {
    var box = $('fin-joueurs'); if (!box) return;
    if (!r || r.nbJoueurs < 2) { box.hidden = true; box.innerHTML = ''; return; }
    var pts = pointsParJoueur(r), part = partIndividuelle(r);
    box.hidden = false;
    box.innerHTML = '<p class="fin-joueurs-titre">Chacun devait récolter ' + Math.round(part * 10) / 10 + ' ' + partie.aventure.objet.des + ' :</p><ul class="fin-joueurs-liste">' +
      partie.joueurs.map(function (j, i) {
        var ok = pts[i] >= part;
        return '<li class="joueur-' + j.couleur + (ok ? ' reussi' : ' manque') + '"><span class="fj-nom">' + esc(j.nom) + '</span>' +
          '<span class="fj-pts">' + pts[i] + ' / ' + Math.round(part * 10) / 10 + '</span>' +
          '<span class="fj-etat">' + (ok ? '✅ réussi' : '🔸 manqué') + '</span></li>';
      }).join('') + '</ul>';
  }

  // Sous-matière jouée par un siège : celle de son choix à l'étape 3 (js/joueurs.js), ou null si elle n'est pas connue.
  function sousMatiereDe(i) {
    var m = partie.matiere[i];
    if (m === 'maths') return { m: 'maths', s: (partie.maths[i] && partie.maths[i].type) === 'probleme' ? 'probleme' : 'calcul' };
    if (m === 'orthographe' || m === 'conjugaison' || m === 'grammaire' || m === 'phonemes') return { m: 'francais', s: m };
    if (estSavoir(m)) {
      var r = partie.savoirs[i] && partie.savoirs[i][m], jeu = r && r.jeux && SV.trouver(r.jeux[0]);
      return jeu ? { m: m, s: jeu.famille } : null;
    }
    return null;
  }
  // Fin de partie : +1 point sur 100 à la sous-matière jouée de chaque profil qui a réussi sa part (objectif ÷ nombre de
  // joueurs), que l'équipe ait réussi ou non (demande du 23/11/2026) ; une seule fois par partie.
  function noterNiveauxProfils(r) {
    if (r.niveauxNotes || !window.Recompenses || !window.Joueurs) return;
    r.niveauxNotes = true;
    if (partie.defi) return; // v10.36 : le défi du jour ne fait pas progresser les niveaux (étoiles ×3 seulement)
    var c = window.Recompenses.compte, pts = pointsParJoueur(r), part = partIndividuelle(r);
    window.Blasons.surveiller(partie.joueurs.map(function (j) { return j.profil; }), function () { partie.joueurs.forEach(function (j, i) {
      var sm = j.profil && (sousSuivie(j) || j.sousMat); // v10.36 : « Suivre ma progression » = la sous-matière la plus jouée
      if (!sm) return;
      var reussi = pts[i] >= part;
      // v10.52 (demande du 25/11/2026) : en « Suivre ma progression », Maths donne des calculs ET des problèmes : les deux sous-matières
      // gagnent +1. En « Personnaliser » (le joueur choisit calcul ou problèmes) : seulement la sous-matière choisie (v10.53).
      var cibles = sm.m === 'maths' && partie.parcours[i] === 'suivre' ? [{ m: 'maths', s: 'calcul' }, { m: 'maths', s: 'probleme' }] : [sm];
      if (reussi) cibles.forEach(function (t) { window.Joueurs.ajouterPoints(c.etat, j.profil, t.m, t.s, 1); });
      // v10.32 : statistiques du joueur (parties jouées / réussies / d'affilée par matière), pour « Statistiques » dans Mon compte.
      window.Joueurs.enregistrerPartie(c.etat, j.profil, sm.m, reussi);
    }); });
    c.ecrire();
  }

  // Ajoute un choix « entouré » (case à cocher ou bouton radio invisibles, v5.6) dans une boîte.
  function choix(box, type, nom, valeur, texte, etiquette) {
    var l = document.createElement('label');
    l.className = 'pack';
    l.innerHTML = '<input type="' + type + '" name="' + nom + '" value="' + valeur + '"' +
      (etiquette ? ' aria-label="' + etiquette + '"' : '') + '><span>' + texte + '</span>';
    box.appendChild(l);
  }
  function valeursCochees(box) {
    return Array.prototype.filter.call(box.querySelectorAll('input'), function (i) { return i.checked; })
      .map(function (i) { return i.value; });
  }

  // Une famille encadrée de cases à cocher (questions v6.33, thèmes v6.39) : son icône, son nom, son bouton « Tout ».
  // f = { id, nom, icone } ; liste = [{ id, nom, court }] ; nom = nom des cases (« pack » ou « type »).
  // v10.13 : écran des jeux d'Histoire et de Géographie, comme les temps de la conjugaison : les familles visibles sont
  // rangées en colonnes (.colonne), dans leur ordre, par groupes qui font à peu près la même hauteur. Le CSS donne le nombre
  // de colonnes voulu (--c, selon la place) et calcule la hauteur des boutons d'après --col-fam / --col-jeux (le plus chargé).
  function repartir(poids, k) { // groupes contigus de somme maximale la plus petite : tailles des groupes
    var n = poids.length, memo = {};
    function somme(i, j) { var t = 0; for (var q = i; q < j; q++) t += poids[q]; return t; }
    function meilleur(i, g) { // plus petite « plus grande somme » pour poids[i..] en g groupes
      if (g === 1) return { max: somme(i, n), tailles: [n - i] };
      var cle = i + ',' + g;
      if (memo[cle]) return memo[cle];
      var res = null;
      for (var j = i + 1; j <= n - (g - 1); j++) {
        var r = meilleur(j, g - 1), m = Math.max(somme(i, j), r.max);
        if (!res || m < res.max - 1e-9) res = { max: m, tailles: [j - i].concat(r.tailles) };
      }
      memo[cle] = res;
      return res;
    }
    return meilleur(0, k).tailles;
  }
  function rangerSavoir() {
    var liste = $('savoir-liste');
    if (!liste) return;
    var toutes = Array.prototype.slice.call(liste.querySelectorAll('.famille'));
    var vis = toutes.filter(function (f) { return !f.hidden; });
    if (!vis.length) return;
    liste.style.setProperty('--nb-fam', vis.length);
    var c = parseInt(getComputedStyle(liste).getPropertyValue('--c'), 10) || vis.length;
    var nb = Math.max(1, Math.min(c, vis.length));
    var nbJeux = vis.map(function (f) { return f.querySelectorAll('.pack:not([hidden])').length; });
    var tailles = repartir(nbJeux.map(function (n) { return n + 1.7; }), nb); // une famille = ses jeux + son en-tête (≈ 1,7 jeu)
    var cle = vis.map(function (f) { return f.id || f.dataset.famille || f.querySelector('.famille-nom').id; }).join() + '|' + tailles.join();
    var colFam = Math.max.apply(null, tailles), colJeux = 0, k = 0;
    tailles.forEach(function (t) { var n = 0; for (var q = 0; q < t; q++) n += nbJeux[k + q]; colJeux = Math.max(colJeux, n); k += t; });
    liste.style.setProperty('--nc', nb);
    liste.style.setProperty('--col-fam', colFam);
    liste.style.setProperty('--col-jeux', colJeux);
    if (liste.dataset.rangement === cle) return; // même rangement : on ne déplace rien (le focus reste où il est)
    liste.dataset.rangement = cle;
    toutes.forEach(function (f) { liste.appendChild(f); }); // sort les familles des anciennes colonnes
    Array.prototype.slice.call(liste.querySelectorAll('.colonne')).forEach(function (col) { col.remove(); });
    var groupes = [], q = 0;
    tailles.forEach(function (t) { groupes.push(vis.slice(q, q + t)); q += t; });
    for (var g = groupes.length - 1; g >= 0; g--) { // colonnes en tête de liste, de gauche à droite ; familles masquées derrière
      var col = document.createElement('div');
      col.className = 'colonne';
      groupes[g].forEach(function (f) { col.appendChild(f); });
      liste.insertBefore(col, liste.firstChild);
    }
  }
  window.addEventListener('resize', function () { if (!$('savoir-jeux').hidden) { $('savoir-liste').dataset.rangement = ''; rangerSavoir(); } });

  function famille(f, liste, nom) {
    var boite = document.createElement('div');
    boite.className = 'famille';
    boite.setAttribute('role', 'group');
    boite.setAttribute('aria-labelledby', 'famille-' + f.id);
    boite.innerHTML = '<div class="famille-tete"><p class="famille-nom" id="famille-' + f.id + '"><span aria-hidden="true">' + f.icone + '</span> ' + f.nom + '</p>' +
      '<button type="button" class="btn-tout btn-tout-famille" data-famille="' + f.id + '"></button></div><div class="packs"></div>';
    var grille = boite.querySelector('.packs');
    liste.forEach(function (t) {
      var l = document.createElement('label');
      l.className = 'pack';
      l.innerHTML = '<input type="checkbox" name="' + nom + '" value="' + t.id + '" aria-label="' + t.nom + '"><span>' + (t.court || t.nom) + '</span>';
      grille.appendChild(l);
    });
    return boite;
  }

  // Matière, réglages de calcul, thèmes et questions du joueur actif.
  function construireReglages() {
    // Matière : Mathématiques ou Français ; Français → Orthographe.
    $('matieres').addEventListener('change', function () {
      var j = partie.actif, v = valeursCochees($('matieres'))[0], avant = partie.matiere[j];
      $('packs-alerte').textContent = '';
      if (v === 'maths' || estSavoir(v) || estBaby(v)) { partie.matiere[j] = v; partie.francais[j] = false; }
      else { partie.francais[j] = true; partie.matiere[j] = valeursCochees($('francais'))[0] || null; }
      if (partie.matiere[j] !== avant) partie.niveauProg[j] = null; // v10.36 : le niveau 1 à 10 repart de celui du profil dans cette matière
      majAventuriers();
    });
    $('francais').addEventListener('change', function () {
      $('packs-alerte').textContent = '';
      var avant = partie.matiere[partie.actif];
      partie.matiere[partie.actif] = valeursCochees($('francais'))[0] || null;
      if (partie.matiere[partie.actif] !== avant) partie.niveauProg[partie.actif] = null;
      majAventuriers();
    });
    // v10.36 : « Suivre ma progression » : une seule matière à choisir.
    $('suivre-matieres').addEventListener('change', function () {
      partie.suivi[partie.actif] = valeursCochees($('suivre-matieres'))[0] || null;
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    // v10.36 : niveau 1 à 10 de « Personnaliser » (dizaine de la progression 1-100 : niveau 2 = 11 à 20).
    for (var nv = 1; nv <= 10; nv++) {
      choix($('niveau-prog'), 'radio', 'niveau-prog', nv, String(nv), 'Niveau ' + nv + ' : questions de la progression ' + ((nv - 1) * 10 + 1) + ' à ' + nv * 10);
    }
    $('niveau-prog').addEventListener('change', function () {
      partie.niveauProg[partie.actif] = Number(valeursCochees($('niveau-prog'))[0]) || 1;
      appliquerNiveau(partie.actif);
      majAventuriers();
    });
    // Mathématiques : signes (plusieurs), unités 1 à 10, dizaines, centaines (plusieurs), niveau (un seul).
    // v7.0 : le signe seul dans un rond (le mot « Additionner » ne tenait pas), le nom reste lu par les lecteurs d'écran.
    K.SIGNES.forEach(function (sg) {
      choix($('signes'), 'checkbox', 'signe', sg.id, '<b aria-hidden="true">' + sg.symbole + '</b>', sg.nom);
    });
    K.NOMBRES.forEach(function (n) { choix($('nombres'), 'checkbox', 'nombre', n, String(n), 'Nombre ' + n); });
    K.DIZAINES.forEach(function (n) { choix($('dizaines'), 'checkbox', 'dizaine', n, String(n), n >= 100 ? 'Le nombre 100 seul' : 'Dizaine ' + n + ' : nombres de ' + n + ' à ' + (n + 9)); });
    K.CENTAINES.forEach(function (n) { choix($('centaines'), 'checkbox', 'centaine', n, String(n), 'Centaine ' + n + ' : nombres de ' + n + ' à ' + (n + 99)); });
    // Expert (v6.14) : un seul bouton « 1000+ », les nombres de 1000 à 9999.
    choix($('milliers'), 'checkbox', 'millier', 1000, '1000+', 'Mille et plus : nombres de 1000 à 9999');
    // Nombre de signes par calcul (v6.14) : de 1 au maximum du niveau, plusieurs choix possibles.
    [1, 2, 3, 4].forEach(function (n) { choix($('nb-signes'), 'checkbox', 'nb-signes', n, String(n), n + (n > 1 ? ' signes' : ' signe') + ' par calcul'); });
    // « Tout sélectionner » / « Tout désélectionner » pour chaque groupe de nombres.
    document.querySelectorAll('#reglages-maths .btn-tout').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = partie.maths[partie.actif], g = b.dataset.groupe, tous = $(g).querySelectorAll('input');
        var plein = (m[g] || []).length === tous.length;
        m[g] = plein ? [] : Array.prototype.map.call(tous, function (i) { return Number(i.value); });
        $('packs-alerte').textContent = '';
        majAventuriers();
      });
    });
    K.NIVEAUX.forEach(function (nv) { choix($('niveau-maths'), 'radio', 'niveau-maths', nv.id, nv.nom); });
    // v9.0 : « Calcul mental » ou « Problèmes » (l'un ou l'autre, choix de l'utilisateur).
    $('type-maths').addEventListener('change', function () {
      partie.maths[partie.actif].type = valeursCochees($('type-maths'))[0] || 'calcul';
      majAventuriers();
    });
    // Conjugaison : temps rangés par mode (une ligne par mode), groupes de verbes, niveau.
    // Les modes d'abord : seuls les temps des modes choisis apparaissent dessous.
    V.MODES.forEach(function (m) { choix($('modes-conj'), 'checkbox', 'mode-conj', m.id, m.nom); });
    V.MODES.forEach(function (m) {
      var ligne = document.createElement('div');
      ligne.dataset.mode = m.id;
      ligne.className = 'mode-ligne';
      ligne.setAttribute('role', 'group');
      ligne.setAttribute('aria-label', m.nom);
      // Nom du mode, abrégé sur les petits écrans (« Indic. ») ; le nom complet reste celui du groupe.
      var COURTS = { indicatif: 'Indic.', conditionnel: 'Cond.', subjonctif: 'Subj.', imperatif: 'Impér.' };
      ligne.innerHTML = '<span class="mode-nom" aria-hidden="true"><span class="long">' + m.nom + '</span><span class="court">' + COURTS[m.id] + '</span></span>';
      var box = document.createElement('div');
      box.className = 'packs';
      m.temps.forEach(function (t) { choix(box, 'checkbox', 'temps-conj', m.id + '.' + t.id, t.nom, m.nom + ' ' + t.nom.toLowerCase()); });
      ligne.appendChild(box);
      $('temps-conj').appendChild(ligne);
    });
    V.GROUPES.forEach(function (g) { choix($('groupes'), 'checkbox', 'groupe', g.id, g.nom.split(' ')[0], g.nom); }); // « 1er », « 2e », « 3e »
    V.NIVEAUX.forEach(function (nv) { choix($('niveau-conj'), 'radio', 'niveau-conj', nv.id, nv.nom); });
    // Géographie et Histoire (v7.0) : niveau sur l'écran de la matière, jeux en familles sur l'écran suivant.
    SV.NIVEAUX.forEach(function (nv) { choix($('niveau-savoir'), 'radio', 'niveau-savoir', nv.id, nv.nom); });
    $('niveau-savoir').addEventListener('change', function () {
      var r = reglageSavoir(partie.actif);
      if (r) r.niveau = valeursCochees($('niveau-savoir'))[0] || 'facile';
      majAventuriers();
    });
    SV.MODES.forEach(function (md) { choix($('mode-savoir'), 'radio', 'mode-savoir', md.id, md.nom); });
    $('mode-savoir').addEventListener('change', function () {
      var r = reglageSavoir(partie.actif);
      if (!r) return;
      r.mode = valeursCochees($('mode-savoir'))[0] || 'quiz';
      // Les jeux qui ne se jouent pas dans ce mode sont retirés du choix.
      var ok = jeuxProposes(partie.matiere[partie.actif], r.mode).map(function (j) { return j.id; });
      r.jeux = r.jeux.filter(function (id) { return ok.indexOf(id) >= 0; });
      majAventuriers();
    });
    var liste = $('savoir-liste');
    // v11.45 (backlog 752) : la liste est construite au lancement, puis reconstruite quand les données lourdes arrivent
    // (js/donnees-differees.js : cartes de géographie, vocabulaire anglais, questions des périodes d'Histoire).
    function remplirListeSavoir() {
    liste.textContent = '';
    // Histoire : les familles sont les périodes ; « Tout » d'une période = choisir la période.
    // Anglais (v11.24) : une famille par sous-matière prête, un jeu par format ; « Tout » de la famille = « Tout mélangé ».
    [['geographie', window.Geographie.FAMILLES], ['histoire', window.Histoire.FAMILLES], ['anglais', window.Anglais ? window.Anglais.familles() : []]].forEach(function (m) {
      m[1].forEach(function (f) {
        var jeux = jeuxProposes(m[0]).filter(function (j) { return j.famille === f.id; });
        if (!jeux.length) return;
        // v7.2 : tuile = icône + nom court, chacun dans sa propre balise (mise en page en CSS, sans couper les mots).
        var b = famille(f, jeux.map(function (j) {
          return { id: j.id, nom: j.nom, court: '<i class="pack-icone" aria-hidden="true">' + j.icone + '</i><b class="pack-nom">' + (j.court || j.nom) + '</b>' };
        }), 'jeu');
        b.dataset.matiere = m[0];
        liste.appendChild(b);
      });
    });
    }
    remplirListeSavoir();
    if (window.DonneesDifferees && !window.DonneesDifferees.pret()) window.DonneesDifferees.quandPret(remplirListeSavoir);
    liste.addEventListener('change', function () {
      var r = reglageSavoir(partie.actif);
      if (!r) return;
      $('packs-alerte').textContent = '';
      r.jeux = valeursCochees(liste).filter(function (id) { return (SV.trouver(id) || {}).matiere === partie.matiere[partie.actif]; });
      majAventuriers();
    });
    liste.addEventListener('click', function (e) {
      var b = e.target.closest('.btn-tout-famille');
      var r = reglageSavoir(partie.actif);
      if (!b || !r) return;
      var ids = Array.prototype.map.call(b.closest('.famille').querySelectorAll('.pack:not([hidden]) input'), function (i) { return i.value; });
      var plein = ids.every(function (id) { return r.jeux.indexOf(id) >= 0; });
      var reste = r.jeux.filter(function (id) { return ids.indexOf(id) < 0; });
      r.jeux = plein ? reste : reste.concat(ids);
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    $('btn-tout-savoir').addEventListener('click', function () {
      var r = reglageSavoir(partie.actif);
      if (!r) return;
      var tous = jeuxProposes(partie.matiere[partie.actif], r.mode).map(function (j) { return j.id; });
      r.jeux = r.jeux.length === tous.length ? [] : tous;
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    // Niveau d'orthographe (v6.50) : mêmes 4 niveaux, sur l'écran de la matière.
    window.Defis.NIVEAUX.forEach(function (nv) { choix($('niveau-ortho'), 'radio', 'niveau-ortho', nv.id, nv.nom); });
    $('niveau-ortho').addEventListener('change', function () {
      partie.orthoNiveau[partie.actif] = valeursCochees($('niveau-ortho'))[0] || 'facile';
      majAventuriers();
    });
    // Grammaire (v6.54) : niveau sur l'écran de la matière, jeux sur l'écran suivant (bouton « Tout » / « Aucun »).
    G.NIVEAUX.forEach(function (nv) { choix($('niveau-gram'), 'radio', 'niveau-gram', nv.id, nv.nom); });
    $('niveau-gram').addEventListener('change', function () {
      partie.gram[partie.actif].niveau = valeursCochees($('niveau-gram'))[0] || 'facile';
      majAventuriers();
    });
    G.JEUX.forEach(function (jx) { choix($('jeux-gram'), 'checkbox', 'jeu-gram', jx.id, jx.nom, jx.nom); });
    $('jeux-gram').addEventListener('change', function () {
      $('packs-alerte').textContent = '';
      partie.gram[partie.actif].jeux = valeursCochees($('jeux-gram'));
      majAventuriers();
    });
    $('btn-tout-gram').addEventListener('click', function () {
      var g = partie.gram[partie.actif];
      g.jeux = g.jeux.length === TOUS_JEUX.length ? [] : TOUS_JEUX.slice();
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    // Phonèmes (v7.3) : les catégories en haut, puis un cadre par catégorie avec ses sons sur deux colonnes :
    // « [p] pomme », les lettres du son en gras dans le mot d'exemple. Écran des jeux ensuite.
    PH.CATEGORIES.forEach(function (c) { choix($('cats-phon'), 'checkbox', 'cat-phon', c.id, c.nom); });
    PH.CATEGORIES.forEach(function (c) {
      var cadre = document.createElement('div');
      cadre.dataset.cat = c.id;
      cadre.className = 'mode-ligne phon-cadre';
      cadre.setAttribute('role', 'group');
      cadre.setAttribute('aria-labelledby', 'phon-nom-' + c.id);
      cadre.innerHTML = '<div class="phon-tete"><span class="mode-nom" id="phon-nom-' + c.id + '">' + c.nom + '</span>' +
        '<button type="button" class="btn-tout btn-tout-famille" data-cat="' + c.id + '"></button></div>';
      var box = document.createElement('div');
      box.className = 'packs phon-sons';
      c.sons.forEach(function (s) {
        var e = PH.exemple(s.id);
        // Nom lu : « Son p, comme dans pomme » (le symbole seul serait mal lu par les lecteurs d'écran).
        choix(box, 'checkbox', 'son-phon', s.id,
          '<b class="phon-api">[' + s.api + ']</b> <i class="phon-ex">' + e.avant + '<strong>' + e.son + '</strong>' + e.apres + '</i>',
          'Son ' + s.api + ', comme dans ' + s.mot);
      });
      cadre.appendChild(box);
      $('sons-phon').appendChild(cadre);
    });
    PH.JEUX.forEach(function (jx) { choix($('jeux-phon'), 'checkbox', 'jeu-phon', jx.id, jx.nom, jx.nom); });
    ['cats-phon', 'sons-phon', 'jeux-phon'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var ph = partie.phon[partie.actif];
        $('packs-alerte').textContent = '';
        ph.categories = valeursCochees($('cats-phon'));
        // Une catégorie retirée emporte ses sons.
        ph.sons = valeursCochees($('sons-phon')).filter(function (s) { return ph.categories.indexOf(PH.SONS[s].categorie) >= 0; });
        ph.jeux = valeursCochees($('jeux-phon'));
        majAventuriers();
      });
    });
    // « Tout sélectionner » : toutes les catégories et tous les sons (ou rien) ; « Tout » d'un cadre : ses sons.
    $('btn-tout-sons').addEventListener('click', function () {
      var ph = partie.phon[partie.actif], plein = ph.sons.length === PH.TOUS_SONS.length;
      ph.categories = plein ? [] : PH.CATEGORIES.map(function (c) { return c.id; });
      ph.sons = plein ? [] : PH.TOUS_SONS.slice();
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    $('sons-phon').addEventListener('click', function (e) {
      var b = e.target.closest('.btn-tout-famille');
      if (!b) return;
      var ph = partie.phon[partie.actif], ids = PH.CATEGORIES.filter(function (c) { return c.id === b.dataset.cat; })[0].sons.map(function (s) { return s.id; });
      var plein = ids.every(function (id) { return ph.sons.indexOf(id) >= 0; });
      var reste = ph.sons.filter(function (id) { return ids.indexOf(id) < 0; });
      ph.sons = plein ? reste : reste.concat(ids);
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    $('btn-tout-phon').addEventListener('click', function () {
      var ph = partie.phon[partie.actif];
      ph.jeux = ph.jeux.length === TOUS_JEUX_PH.length ? [] : TOUS_JEUX_PH.slice();
      $('packs-alerte').textContent = '';
      majAventuriers();
    });
    ['modes-conj', 'temps-conj', 'groupes', 'niveau-conj'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var c = partie.conj[partie.actif];
        $('packs-alerte').textContent = '';
        c.modes = valeursCochees($('modes-conj'));
        // Un mode retiré emporte ses temps.
        c.temps = valeursCochees($('temps-conj')).filter(function (t) { return c.modes.indexOf(t.split('.')[0]) >= 0; });
        c.groupes = valeursCochees($('groupes')).map(Number);
        c.niveau = valeursCochees($('niveau-conj'))[0] || 'facile';
        majAventuriers();
      });
    });
    ['signes', 'nb-signes', 'nombres', 'dizaines', 'centaines', 'milliers', 'niveau-maths'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var m = partie.maths[partie.actif];
        $('packs-alerte').textContent = '';
        m.signes = valeursCochees($('signes'));
        m.nombres = valeursCochees($('nombres')).map(Number);
        m.dizaines = valeursCochees($('dizaines')).map(Number);
        m.centaines = valeursCochees($('centaines')).map(Number);
        m.milliers = valeursCochees($('milliers')).map(Number);
        var avant = m.niveau;
        m.niveau = valeursCochees($('niveau-maths'))[0] || 'facile';
        // Seuls les nombres de signes permis au niveau restent ; Facile = toujours 1 signe.
        var max = K.niveau(m.niveau).signes;
        m.nbSignes = valeursCochees($('nb-signes')).map(Number).filter(function (n) { return n <= max; });
        if (m.niveau === 'facile' || (avant !== m.niveau && !m.nbSignes.length)) m.nbSignes = [1];
        majAventuriers();
      });
    });

    // Thèmes (v6.39, choix de l'utilisateur du 10/11/2026) : rangés en 4 familles encadrées, comme les questions.
    var box = $('packs');
    C.FAMILLES.forEach(function (f) {
      box.appendChild(famille(f, f.themes.map(trouverPack).map(function (p) { return { id: p.id, nom: p.nom }; }), 'pack'));
    });
    box.addEventListener('change', function () {
      var j = partie.actif;
      var coches = Array.prototype.filter.call(box.querySelectorAll('input'), function (i) { return i.checked; })
        .map(function (i) { return i.value; });
      // Au moins un pack est demandé, mais on ne le vérifie qu'au lancement de la partie.
      $('packs-alerte').textContent = '';
      partie.packs[j] = coches;
      majAventuriers();
    });
    // Types de questions (cases à cocher, au moins un).
    // v6.33 : rangées en 3 familles encadrées (Q.FAMILLES), chacune avec son icône et son bouton « Tout ».
    var types = $('types-questions');
    Q.FAMILLES.forEach(function (f) {
      types.appendChild(famille(f, f.types.map(Q.trouver).map(function (t) { return { id: t.id, nom: t.nom, court: t.court }; }), 'type'));
    });
    // « Tout » d'une famille : coche (ou décoche) tous ses thèmes ou toutes ses questions, sans toucher aux autres familles.
    [[box, 'packs'], [types, 'types']].forEach(function (z) {
      z[0].addEventListener('click', function (e) {
        var b = e.target.closest('.btn-tout-famille');
        if (!b) return;
        var j = partie.actif, cle = z[1], ids = Array.prototype.map.call(b.closest('.famille').querySelectorAll('input'), function (i) { return i.value; });
        var plein = ids.every(function (id) { return partie[cle][j].indexOf(id) >= 0; });
        var reste = partie[cle][j].filter(function (id) { return ids.indexOf(id) < 0; });
        partie[cle][j] = plein ? reste : reste.concat(ids);
        $('packs-alerte').textContent = '';
        majAventuriers();
      });
    });
    types.addEventListener('change', function () {
      var coches = Array.prototype.filter.call(types.querySelectorAll('input'), function (i) { return i.checked; })
        .map(function (i) { return i.value; });
      $('packs-alerte').textContent = '';
      partie.types[partie.actif] = coches;
      majAventuriers();
    });
    // « Tout sélectionner » / « Tout désélectionner » des thèmes et des questions d'orthographe (v6.27, demande du 09/11/2026).
    document.querySelectorAll('.btn-tout[data-liste]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cle = b.dataset.liste === 'packs' ? 'packs' : 'types', j = partie.actif;
        var tous = Array.prototype.map.call($(b.dataset.liste).querySelectorAll('input'), function (i) { return i.value; });
        partie[cle][j] = partie[cle][j].length === tous.length ? [] : tous;
        $('packs-alerte').textContent = '';
        majAventuriers();
      });
    });
    // Copie les packs et les questions du joueur affiché vers tous les joueurs,
    // puis passe directement au choix de l'aventure (tous les joueurs sont réglés).
    $('btn-memes-reglages').addEventListener('click', function () {
      if (!reglagesComplets(partie.actif)) return;
      var a = partie.actif;
      for (var k = 0; k < 4; k++) {
        partie.packs[k] = partie.packs[a].slice();
        partie.types[k] = partie.types[a].slice();
        partie.matiere[k] = partie.matiere[a];
        partie.francais[k] = partie.francais[a];
        partie.maths[k] = JSON.parse(JSON.stringify(partie.maths[a]));
        partie.conj[k] = JSON.parse(JSON.stringify(partie.conj[a]));
        partie.orthoNiveau[k] = partie.orthoNiveau[a];
        partie.gram[k] = JSON.parse(JSON.stringify(partie.gram[a]));
        partie.phon[k] = JSON.parse(JSON.stringify(partie.phon[a]));
        partie.savoirs[k] = JSON.parse(JSON.stringify(partie.savoirs[a]));
        partie.baby[k] = JSON.parse(JSON.stringify(partie.baby[a]));
        // v10.36 : les autres joueurs de la partie sont prêts, avec les mêmes choix « Personnaliser ».
        partie.niveauProg[k] = partie.niveauProg[a];
      }
      for (var q = 0; q < nbChoisi(); q++) { partie.parcours[q] = 'perso'; partie.pret[q] = true; }
      partie.sousEtape = 'matiere';
      montrerEtape(1);
    });
  }

  // Réglages de Géographie ou d'Histoire du joueur i (null pour les autres matières).
  function reglageSavoir(i) {
    var m = partie.matiere[i];
    if (!estSavoir(m)) return null;
    if (!partie.savoirs[i]) partie.savoirs[i] = savoirVide();
    return partie.savoirs[i][m];
  }

  // Ce qui manque au joueur i pour pouvoir jouer (null si tout est coché).
  function manque(i) {
    if (partie.parcours[i] === 'suivre') return partie.suivi[i] ? null : 'matiere'; // v10.36 : seulement la matière
    var m = partie.matiere[i];
    if (!m) return partie.francais[i] ? 'francais' : 'matiere';
    if (estSavoir(m)) return reglageSavoir(i).jeux.length ? null : 'jeu';
    if (estBaby(m)) { var mb = BB.manque(partie.baby[i], m); return mb ? { lettre: 'lettreBaby', chiffre: 'chiffreBaby', jeu: 'jeuBaby' }[mb] : null; } // v10.41
    if (m === 'maths') {
      if (!partie.maths[i].signes.length) return 'signe';
      // Au moins un nombre de signes, et au moins une table (Facile) ou un nombre (dans les groupes du niveau).
      var mi = partie.maths[i];
      if (mi.niveau !== 'facile' && !(mi.nbSignes || []).length) return 'nbSignes';
      if (!K.compter(mi)) return mi.niveau === 'facile' ? 'table' : 'nombre';
      return null;
    }
    if (m === 'conjugaison') {
      if (!partie.conj[i].modes.length) return 'mode';
      if (!partie.conj[i].temps.length) return 'temps';
      // Chaque mode choisi doit avoir au moins un de ses temps (v6.3 : Indicatif + Conditionnel
      // avec seulement « Futur simple » ne bloquait pas).
      if (modeSansTemps(i)) return 'tempsMode';
      if (!partie.conj[i].groupes.length) return 'groupe';
      return null;
    }
    if (m === 'grammaire') return partie.gram[i].jeux.length ? null : 'jeu';
    if (m === 'phonemes') {
      var ph = partie.phon[i];
      if (!ph.categories.length) return 'categorie';
      if (!ph.sons.length) return 'son';
      if (catSansSon(i)) return 'sonCat';
      return ph.jeux.length ? null : 'jeuPh';
    }
    if (!partie.packs[i].length) return 'pack';
    if (!partie.types[i].length) return 'type';
    return null;
  }
  // Premier mode choisi par le joueur i sans aucun de ses temps (ou null).
  function modeSansTemps(i) {
    var c = partie.conj[i];
    var id = c.modes.filter(function (m) {
      return !c.temps.some(function (t) { return t.split('.')[0] === m; });
    })[0];
    return id ? V.MODES.filter(function (m) { return m.id === id; })[0] : null;
  }
  // Première catégorie de sons choisie par le joueur i sans aucun de ses sons (ou null).
  function catSansSon(i) {
    var ph = partie.phon[i];
    return PH.CATEGORIES.filter(function (c) {
      return ph.categories.indexOf(c.id) >= 0 && !c.sons.some(function (s) { return ph.sons.indexOf(s.id) >= 0; });
    })[0] || null;
  }
  // Message et endroit où mettre le focus pour chaque chose qui manque.
  var MANQUES = {
    matiere: ['choisir une matière.', 'matieres'],
    lettreBaby: ['choisir au moins une lettre.', 'reglages-baby'],
    chiffreBaby: ['choisir au moins un chiffre.', 'reglages-baby'],
    jeuBaby: ['choisir au moins un jeu.', 'reglages-baby'],
    francais: ['choisir Orthographe, Conjugaison ou Grammaire.', 'francais'],
    categorie: ['choisir au moins une catégorie de sons.', 'cats-phon'],
    son: ['choisir au moins un son.', 'sons-phon'],
    jeuPh: ['choisir au moins un jeu.', 'jeux-phon'],
    jeu: ['choisir au moins un jeu.', 'jeux-gram'],
    mode: ['choisir au moins un mode.', 'modes-conj'],
    temps: ['choisir au moins un temps.', 'temps-conj'],
    groupe: ['choisir au moins un groupe de verbes.', 'groupes'],
    signe: ['choisir au moins un signe.', 'signes'],
    nombre: ['choisir au moins un nombre.', 'nombres'],
    nbSignes: ['choisir le nombre de signes par calcul.', 'nb-signes'],
    table: ['choisir au moins une table.', 'nombres'],
    pack: ['choisir au moins un thème.', 'packs'],
    type: ['choisir au moins un type de question.', 'types-questions'],
    jeu: ['choisir au moins un jeu.', 'savoir-liste']
  };

  // Le joueur i a-t-il coché ce qu'il faut ? Sinon, message sous ses réglages et focus sur ce qui manque.
  function reglagesComplets(i) {
    var m = manque(i);
    if (!m) return true;
    var nom = nomDe(i);
    var alerte = $('packs-alerte');
    alerte.className = 'reglage-alerte';
    if (m === 'tempsMode') {
      // Un mode choisi sans temps : on le nomme et on va sur ses temps.
      var md = modeSansTemps(i);
      alerte.textContent = nom + ' (Joueur ' + (i + 1) + ') doit choisir au moins un temps ' + md.oral + '.';
      $('temps-conj').querySelector('[data-mode="' + md.id + '"] input').focus({ preventScroll: true });
      return false;
    }
    if (m === 'sonCat') {
      // Une catégorie choisie sans aucun son : on la nomme et on va sur ses sons (v7.3).
      var ct = catSansSon(i);
      alerte.textContent = nom + ' (Joueur ' + (i + 1) + ') doit choisir au moins un son dans « ' + ct.nom + ' ».';
      $('sons-phon').querySelector('[data-cat="' + ct.id + '"] input').focus({ preventScroll: true });
      return false;
    }
    alerte.textContent = nom + ' (Joueur ' + (i + 1) + ') doit ' + MANQUES[m][0];
    var cible = partie.parcours[i] === 'suivre' ? 'suivre-matieres' : MANQUES[m][1];
    $(cible).querySelector('input').focus({ preventScroll: true });
    return false;
  }

  // Avant de lancer la partie : chaque joueur doit avoir coché ses packs et ses questions
  // (sécurité : « Valider » le vérifie déjà). Sinon on revient sur ses réglages.
  function verifierReglages() {
    var nb = nbChoisi();
    for (var i = 0; i < nb; i++) {
      if (manque(i)) {
        partie.actif = i;
        var m = manque(i);
        partie.sousEtape = partie.parcours[i] === 'suivre' ? 'matiere' : ecranDe(m);
        partie.pret[i] = false;
        montrerEtape(2);
        reglagesComplets(i);
        return false;
      }
    }
    return true;
  }

  // Nombre de joueurs de la partie : les places remplies de l'étape 1 (au moins 1).
  function nbChoisi() { return Math.max(1, partie.profils.filter(Boolean).length); }

  // ---------- Écrans de la préparation ----------
  // 1 joueurs de la partie → 2 cartes (un écran par joueur) → 3 aventure (v10.29 : plus de « nombre de joueurs » ni d'aventurier).
  var NB_ETAPES = 3;
  function montrerEtape(n) {
    partie.etapePrepa = n;
    var nb = nbChoisi();
    if (partie.actif >= nb) partie.actif = nb - 1;
    document.querySelectorAll('#form-preparation .etape').forEach(function (f) { f.hidden = Number(f.dataset.etape) !== n; });
    $('packs-alerte').textContent = '';
    if (n === 1) majChoixJoueurs();
    majAventuriers();
    majDetail();
    // Progression : « Étape 2 sur 3 · Joueur 1 sur 3 ».
    $('prepa-progres').textContent = 'Étape ' + n + ' sur ' + NB_ETAPES + (n === 2 && nb > 1 ? ' · Joueur ' + (partie.actif + 1) + ' sur ' + nb : '');
    majBasEtape1(); // v10.36 : bouton « Choisir l'aventure » seulement quand tous les joueurs sont prêts
    // « Modifier les choix » (menu, v6.22) : depuis le premier écran on retourne à la partie, et le dernier bouton la reprend.
    $('prepa-retour-texte').textContent = n === 1 && partie.modif ? 'Partie' : 'Retour';
    $('btn-lancer').textContent = partie.modif ? 'Reprendre la partie' : 'Lancer la partie';
    if (n !== 3) arreterLectureAventure(); // v11.61 : la voix de l'histoire s'arrête quand on quitte l'étape des aventures
    var f = document.querySelector('#form-preparation .etape[data-etape="' + n + '"]');
    if (!$('ecran-preparation').hidden) f.focus({ preventScroll: true });
    sauver();
  }

  // « Valider » de chaque écran (v10.36, demande du 24/11/2026) :
  //  - étape 1 : « Choisir l'aventure », seulement quand tous les joueurs sont prêts ;
  //  - étape 2 : après la matière (« Suivre ma progression »), ou après le dernier écran de « Personnaliser », le joueur est
  //    prêt et on revient à l'étape 1 (pour le joueur suivant) ;
  //  - étape 3 : le choix de l'aventure, « Lancer la partie » (formulaire).
  function valider() {
    var n = partie.etapePrepa;
    if (n === 1) {
      if (!choixJ.complet() || !tousPrets()) return; // un joueur pas encore prêt : le bouton reste caché
      partie.actif = 0; partie.sousEtape = 'matiere'; montrerEtape(3); return;
    }
    if (n === 3) return;
    // « Suivre ma progression » : la matière est choisie, le joueur est prêt.
    if (partie.parcours[partie.actif] === 'suivre') {
      if (!reglagesComplets(partie.actif)) return;
      finirPreparationJoueur(); return;
    }
    // « Personnaliser », premier écran : la matière choisie, on passe à ses réglages.
    if (partie.sousEtape === 'matiere') {
      var m = manque(partie.actif);
      if (ecranDe(m) === 'matiere') { reglagesComplets(partie.actif); return; }
      partie.sousEtape = { conjugaison: 'modes', orthographe: 'packs', phonemes: 'sons' }[partie.matiere[partie.actif]] || 'reglages';
      montrerEtape(2);
      return;
    }
    // Orthographe, deuxième écran : les packs choisis, on passe aux questions.
    // Phonèmes (v7.3) : les sons choisis, on passe aux jeux.
    if (partie.sousEtape === 'packs' || partie.sousEtape === 'sons') {
      if (ecranDe(manque(partie.actif)) === partie.sousEtape) { reglagesComplets(partie.actif); return; }
      partie.sousEtape = 'reglages';
      montrerEtape(2);
      return;
    }
    // Dernier écran de « Personnaliser » (conjugaison : modes, groupes et temps ; sinon les réglages) : le joueur est prêt.
    if (!reglagesComplets(partie.actif)) return;
    finirPreparationJoueur();
  }
  // Le joueur de l'étape 2 a fini : retour à l'étape 1, où le suivant se prépare (ou « Choisir l'aventure » apparaît).
  function finirPreparationJoueur() {
    partie.pret[partie.actif] = true;
    partie.sousEtape = 'matiere';
    // v11.5 : en Solo il n'y a qu'un joueur, prêt : on ne revient pas à sa préparation, on choisit l'aventure.
    if (partie.mode === 'solo' && tousPrets()) { partie.actif = 0; montrerEtape(3); return; }
    montrerEtape(1);
  }

  // « ← Retour » : écran précédent de « Personnaliser », puis l'étape 1 ; de l'étape 3, l'étape 1 aussi (l'accueil depuis l'étape 1).
  function revenir() {
    var n = partie.etapePrepa, nb = nbChoisi();
    if (n === 2 && partie.parcours[partie.actif] !== 'suivre') {
      // Des réglages on revient à la matière ; de la matière, à l'étape 1.
      if (partie.sousEtape === 'reglages') {
        partie.sousEtape = { orthographe: 'packs', phonemes: 'sons' }[partie.matiere[partie.actif]] || 'matiere';
        montrerEtape(2);
        return;
      }
      if (partie.sousEtape === 'modes' || partie.sousEtape === 'packs' || partie.sousEtape === 'sons') { partie.sousEtape = 'matiere'; montrerEtape(2); return; }
    }
    if (n === 2) { partie.sousEtape = 'matiere'; montrerEtape(1); return; }
    if (n === 3) { partie.actif = 0; partie.sousEtape = 'matiere'; montrerEtape(1); return; }
    if (n === 1 && partie.modif) { if (verifierReglages()) reprendreApresModif(); return; }
    if (n === 1) { afficher('ecran-mode'); return; } // v11.5 : retour sur « Comment veux-tu jouer ? »
  }

  // Met à jour l'écran 2 pour le joueur actif (réglages des cartes).
  function majAventuriers() {
    var nb = nbChoisi();
    if (partie.actif >= nb) partie.actif = nb - 1;
    var couleur = COULEURS[partie.actif];
    // Réglages des cartes du joueur actif.
    var actif = P.trouver(partie.choix[partie.actif]);
    $('reglages-joueur').className = 'etape-corps reglages-joueur joueur-' + couleur;
    $('reglages-titre').className = 'legende-joueur joueur-' + couleur;
    // Matière choisie : seuls ses réglages s'affichent.
    var a = partie.actif, mat = partie.matiere[a], fr = partie.francais[a] || mat === 'orthographe' || mat === 'conjugaison' || mat === 'grammaire' || mat === 'phonemes';
    // v10.36 : « Suivre ma progression » = seulement la matière ; tout le reste de l'étape est caché.
    var suivre = partie.parcours[a] === 'suivre';
    $('choix-suivre').hidden = !suivre;
    $('reglages-joueur').classList.toggle('mode-suivre', suivre);
    if (suivre) { majSuivre(a, actif); return; }
    $('matieres').querySelectorAll('input').forEach(function (i) { i.checked = i.value === 'francais' ? !!fr : i.value === mat; });
    $('francais').querySelectorAll('input').forEach(function (i) { i.checked = i.value === mat; });
    $('reglage-francais').hidden = !fr;
    $('reglages-maths').hidden = mat !== 'maths';
    $('reglage-niveau-maths').hidden = true; // v10.36 : Facile…Expert remplacés par le niveau 1 à 10 (reglage-niveau-prog)
    $('reglage-type-maths').hidden = mat !== 'maths';
    $('type-maths').querySelectorAll('input').forEach(function (i) { i.checked = i.value === (partie.maths[a].type || 'calcul'); });
    // Niveau de calcul : une phrase d'aide sous les choix ; au niveau Facile, les nombres deviennent des tables.
    // v10.36 : niveau 1 à 10 (toutes les matières sauf les phonèmes, dont les niveaux viennent après), coché = celui du joueur.
    var avecNiveau = !!mat && mat !== 'phonemes' && !estBaby(mat); // v10.41 : Lettres et Chiffres n'ont pas de niveau
    $('reglage-niveau-prog').hidden = !avecNiveau;
    if (avecNiveau && !partie.niveauProg[a]) { partie.niveauProg[a] = niveauEnregistre(a, mat); appliquerNiveau(a); }
    $('niveau-prog').querySelectorAll('input').forEach(function (i) { i.checked = Number(i.value) === partie.niveauProg[a]; });
    var nvm = partie.maths[a].niveau;
    // v6.14 : le niveau décide des groupes de nombres et des nombres de signes proposés.
    var permis = K.groupes(nvm).map(function (g) { return g.id; });
    ['nombres', 'dizaines', 'centaines', 'milliers'].forEach(function (g) { if (g === 'milliers') $(g).hidden = permis.indexOf(g) < 0; /* v11.64 : « 1000+ » est au bout de la rangée des centaines */ else $(g).closest('.reglage').hidden = permis.indexOf(g) < 0; });
    $('reglages-maths').dataset.niveau = nvm;
    $('nombres-titre').innerHTML = nvm === 'facile' ? 'Tables' : 'Unités';
    var maxS = K.niveau(nvm).signes;
    $('nb-signes').querySelectorAll('.pack').forEach(function (l) { l.hidden = Number(l.querySelector('input').value) > maxS; });
    $('reglage-nb-signes').hidden = mat !== 'maths';
    $('reglages-ortho').hidden = mat !== 'orthographe';
    $('reglages-gram').hidden = mat !== 'grammaire';
    $('reglages-phon').hidden = mat !== 'phonemes';
    // Phonèmes (v7.3) : catégories, cadres des catégories choisies, sons et jeux cochés, boutons « Tout ».
    var ph = partie.phon[a];
    $('cats-phon').querySelectorAll('input').forEach(function (i) { i.checked = ph.categories.indexOf(i.value) >= 0; });
    $('sons-phon').querySelectorAll('.phon-cadre').forEach(function (l) { l.hidden = ph.categories.indexOf(l.dataset.cat) < 0; });
    $('sons-phon').dataset.nb = ph.categories.length;
    $('sons-phon-vide').hidden = ph.categories.length > 0;
    $('sons-phon').querySelectorAll('input').forEach(function (i) { i.checked = ph.sons.indexOf(i.value) >= 0; });
    function libelleTout(b, plein, quoi) {
      b.innerHTML = plein ? '<span class="long">Tout désélectionner</span><span class="court">Aucun</span>'
        : '<span class="long">Tout sélectionner</span><span class="court">Tout</span>';
      b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + quoi);
    }
    libelleTout($('btn-tout-sons'), ph.sons.length === PH.TOUS_SONS.length, 'tous les sons');
    libelleTout($('btn-tout-phon'), ph.jeux.length === TOUS_JEUX_PH.length, 'jeux de phonèmes');
    $('sons-phon').querySelectorAll('.btn-tout-famille').forEach(function (b) {
      var c = PH.CATEGORIES.filter(function (x) { return x.id === b.dataset.cat; })[0];
      var plein = c.sons.every(function (s) { return ph.sons.indexOf(s.id) >= 0; });
      b.textContent = plein ? 'Aucun' : 'Tout';
      b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + c.nom.toLowerCase());
    });
    $('jeux-phon').querySelectorAll('input').forEach(function (i) { i.checked = ph.jeux.indexOf(i.value) >= 0; });
    // Géographie et Histoire (v7.0) : niveau, puis les jeux de la matière (les familles des autres matières sont cachées).
    var rs = reglageSavoir(a);
    $('reglage-niveau-savoir').hidden = true;
    $('reglage-mode-savoir').hidden = !rs || mat === 'anglais'; // v11.24 : l'Anglais n'a pas de mode Quiz / Normal
    $('savoir-jeux').hidden = !rs;
    if (rs) {
      if (!rs.mode) rs.mode = 'quiz'; // parties sauvegardées avant la v8.0
      $('niveau-savoir').querySelectorAll('input').forEach(function (i) { i.checked = i.value === rs.niveau; });
      $('mode-savoir').querySelectorAll('input').forEach(function (i) { i.checked = i.value === rs.mode; });
      // Seuls les jeux de la matière, jouables dans le mode choisi (v8.0) ; une famille vide est cachée.
      var proposes = jeuxProposes(mat, rs.mode).map(function (j) { return j.id; });
      rs.jeux = rs.jeux.filter(function (id) { return proposes.indexOf(id) >= 0; });
      $('savoir-liste').querySelectorAll('.pack').forEach(function (l) { var i = l.querySelector('input'); l.hidden = !!i && proposes.indexOf(i.value) < 0; });
      $('savoir-liste').querySelectorAll('.famille').forEach(function (f) { f.hidden = f.dataset.matiere !== mat || !f.querySelector('.pack:not([hidden])'); });
      $('savoir-liste').querySelectorAll('input').forEach(function (i) { i.checked = rs.jeux.indexOf(i.value) >= 0; });
      rangerSavoir();
      var tousJ = proposes.length, pleinJ = rs.jeux.length === tousJ, bt = $('btn-tout-savoir');
      bt.innerHTML = pleinJ ? '<span class="long">Tout désélectionner</span><span class="court">Aucun</span>'
        : '<span class="long">Tout sélectionner</span><span class="court">Tout</span>';
      bt.setAttribute('aria-label', (pleinJ ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + 'jeux');
      $('savoir-liste').querySelectorAll('.btn-tout-famille').forEach(function (b) {
        var ids = Array.prototype.map.call(b.closest('.famille').querySelectorAll('.pack:not([hidden]) input'), function (i) { return i.value; });
        var plein = ids.every(function (id) { return rs.jeux.indexOf(id) >= 0; });
        b.textContent = plein ? 'Aucun' : 'Tout';
        b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + b.closest('.famille').querySelector('.famille-nom').textContent.replace(/^\S+\s/, ''));
      });
    }
    var cc = partie.conj[a];
    $('reglage-niveau-conj').hidden = true;
    var on = partie.orthoNiveau[a] || 'facile';
    $('reglage-niveau-ortho').hidden = true;
    $('niveau-ortho').querySelectorAll('input').forEach(function (i) { i.checked = i.value === on; });
    // Grammaire (v6.54).
    var gr = partie.gram[a];
    $('reglage-niveau-gram').hidden = true;
    $('niveau-gram').querySelectorAll('input').forEach(function (i) { i.checked = i.value === gr.niveau; });
    $('jeux-gram').querySelectorAll('input').forEach(function (i) { i.checked = gr.jeux.indexOf(i.value) >= 0; });
    var pleinG = gr.jeux.length === TOUS_JEUX.length;
    $('btn-tout-gram').innerHTML = pleinG ? '<span class="long">Tout désélectionner</span><span class="court">Aucun</span>'
      : '<span class="long">Tout sélectionner</span><span class="court">Tout</span>';
    $('btn-tout-gram').setAttribute('aria-label', (pleinG ? 'Tout désélectionner' : 'Tout sélectionner') + ' : jeux de grammaire');
    $('modes-conj').querySelectorAll('input').forEach(function (i) { i.checked = cc.modes.indexOf(i.value) >= 0; });
    $('temps-conj').querySelectorAll('.mode-ligne').forEach(function (l) { l.hidden = cc.modes.indexOf(l.dataset.mode) === -1; });
    $('temps-conj-vide').hidden = cc.modes.length > 0;
    $('temps-conj').querySelectorAll('input').forEach(function (i) { i.checked = cc.temps.indexOf(i.value) >= 0; });
    $('groupes').querySelectorAll('input').forEach(function (i) { i.checked = cc.groupes.indexOf(Number(i.value)) >= 0; });
    $('niveau-conj').querySelectorAll('input').forEach(function (i) { i.checked = i.value === cc.niveau; });
    var mm = partie.maths[a];
    $('signes').querySelectorAll('input').forEach(function (i) { i.checked = mm.signes.indexOf(i.value) >= 0; });
    // Parties sauvegardées avant la v6.14 : nombre de signes = le maximum du niveau.
    if (!mm.nbSignes) mm.nbSignes = [K.niveau(mm.niveau).signes];
    $('nb-signes').querySelectorAll('input').forEach(function (i) { i.checked = mm.nbSignes.indexOf(Number(i.value)) >= 0; });
    mm.milliers = mm.milliers || [];
    $('milliers').querySelectorAll('input').forEach(function (i) { i.checked = mm.milliers.indexOf(Number(i.value)) >= 0; });
    ['nombres', 'dizaines', 'centaines'].forEach(function (g) {
      mm[g] = mm[g] || []; // parties sauvegardées avant la v6.12
      var tous = $(g).querySelectorAll('input');
      tous.forEach(function (i) { i.checked = mm[g].indexOf(Number(i.value)) >= 0; });
      var plein = mm[g].length === tous.length, b = document.querySelector('.btn-tout[data-groupe="' + g + '"]');
      // Texte court sur téléphone (« Tout » / « Aucun »), nom complet pour les lecteurs d'écran.
      b.innerHTML = plein ? '<span class="long">Tout désélectionner</span><span class="court">Aucun</span>'
        : '<span class="long">Tout sélectionner</span><span class="court">Tout</span>';
      b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + { nombres: 'unités', dizaines: 'dizaines', centaines: 'centaines' }[g]);
    });
    $('niveau-maths').querySelectorAll('input').forEach(function (i) { i.checked = i.value === mm.niveau; });
    $('packs').querySelectorAll('input').forEach(function (i) { i.checked = partie.packs[partie.actif].indexOf(i.value) >= 0; });
    $('types-questions').querySelectorAll('input').forEach(function (i) { i.checked = partie.types[partie.actif].indexOf(i.value) >= 0; });
    // Libellé des boutons « Tout » des packs et des questions : « Tout désélectionner » quand tout est coché.
    document.querySelectorAll('.btn-tout[data-liste]').forEach(function (b) {
      var n = $(b.dataset.liste).querySelectorAll('input').length;
      var plein = partie[b.dataset.liste === 'packs' ? 'packs' : 'types'][partie.actif].length === n;
      b.innerHTML = plein ? '<span class="long">Tout désélectionner</span><span class="court">Aucun</span>'
        : '<span class="long">Tout sélectionner</span><span class="court">Tout</span>';
      b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + (b.dataset.liste === 'packs' ? 'thèmes' : 'questions'));
    });
    document.querySelectorAll('#packs .btn-tout-famille, #types-questions .btn-tout-famille').forEach(function (b) {
      var boite = b.closest('.famille'), ids = Array.prototype.map.call(boite.querySelectorAll('input'), function (i) { return i.value; });
      var cle = boite.closest('#packs') ? 'packs' : 'types';
      var plein = ids.every(function (id) { return partie[cle][partie.actif].indexOf(id) >= 0; });
      b.textContent = plein ? 'Aucun' : 'Tout';
      b.setAttribute('aria-label', (plein ? 'Tout désélectionner : ' : 'Tout sélectionner : ') + boite.querySelector('.famille-nom').textContent.replace(/^\S+\s/, ''));
    });
    // Étape 3 : écran de la matière ou écran de ses réglages.
    var ecran = partie.sousEtape, surMatiere = ecran === 'matiere';
    if (ecran === 'modes' && mat !== 'conjugaison') ecran = partie.sousEtape = 'reglages';
    if (ecran === 'reglages' && mat === 'conjugaison') ecran = partie.sousEtape = 'modes'; // plus d'écran « réglages » en conjugaison (v6.49)
    if (ecran === 'packs' && mat !== 'orthographe') ecran = partie.sousEtape = 'reglages';
    if (ecran === 'sons' && mat !== 'phonemes') ecran = partie.sousEtape = 'reglages';
    $('choix-matiere').hidden = !surMatiere;
    if (window.Selecteur) window.Selecteur.maj(); // v10.13 : onglets du choix de la partie (js/selecteur.js), après les rangées
    $('conj-temps').hidden = ecran !== 'modes';
    $('ortho-packs').hidden = ecran !== 'packs';
    $('phon-sons').hidden = ecran !== 'sons';
    if (ecran !== 'reglages') { $('reglages-maths').hidden = $('reglages-ortho').hidden = $('reglages-gram').hidden = $('reglages-phon').hidden = $('savoir-jeux').hidden = true; }
    // Lettres et Chiffres (v10.41) : leurs réglages (écriture, lettres ou chiffres, jeux) ; pas de niveau.
    $('reglages-baby').hidden = !(estBaby(mat) && ecran === 'reglages');
    if (!$('reglages-baby').hidden && window.BabyReglages) {
      window.BabyReglages.rendre($('reglages-baby'), partie.baby[a], mat, a + '|' + mat, function () { $('packs-alerte').textContent = ''; sauver(); });
    }
    var NOMS_MATIERES = { maths: 'Mathématiques', orthographe: 'Orthographe', conjugaison: 'Conjugaison', grammaire: 'Grammaire', phonemes: 'Phonèmes', geographie: 'Géographie', histoire: 'Histoire', anglais: 'Anglais', lettres: 'Lettres', chiffres: 'Chiffres' };
    var sousTitre = surMatiere ? 'quelle matière ?' : NOMS_MATIERES[mat] +
      (mat === 'conjugaison' ? ', les réglages' : '') + (mat === 'grammaire' || estSavoir(mat) ? ', les jeux' : '') + (estBaby(mat) ? ', les réglages' : '') +
      (mat === 'orthographe' ? (ecran === 'packs' ? ', les thèmes' : ', les questions') : '') +
      (mat === 'phonemes' ? (ecran === 'sons' ? ', les sons' : ', les jeux') : '');
    $('reglages-titre').innerHTML = '<img src="' + actif.image + '" alt="" width="200" height="220">' +
      esc(nomDe(partie.actif)) + ' (Joueur ' + (partie.actif + 1) + ') : ' + sousTitre;
    $('btn-memes-reglages').hidden = nb < 2 || (ecran !== 'reglages' && ecran !== 'modes'); // dernier écran du joueur
    sauver();
  }

  // ---------- Paquets de cartes ----------
  function melanger(t) {
    for (var i = t.length - 1; i > 0; i--) {
      var k = Math.floor(Math.random() * (i + 1));
      var x = t[i]; t[i] = t[k]; t[k] = x;
    }
    return t;
  }

  // Toutes les cartes que le joueur i peut piocher : ses thèmes, dans les séries de mots de son niveau
  // (v6.50 : Facile = séries 1 et 2, Moyen = 3, Difficile = 4, Expert = 5 ; défi du jour et partie rapide imposent les leurs).
  // Partie sauvegardée avant la v6.39 avec seulement des thèmes retirés (« Mots simples »…) : tous les thèmes.
  function cartesDuJoueur(i) {
    var liste = [];
    var siens = partie.packs[i].filter(function (id) { return TOUS_PACKS.indexOf(id) >= 0; });
    if (!siens.length) siens = TOUS_PACKS;
    PACKS.forEach(function (p) {
      if (siens.indexOf(p.id) === -1) return;
      var series = partie.mots[i] || motsDuNiveau(partie.orthoNiveau[i]);
      Object.keys(p.niveaux).forEach(function (niveau) {
        if (series.indexOf(Number(niveau)) === -1) return;
        p.niveaux[niveau].forEach(function (mot) {
          liste.push({ pack: p.id, packNom: p.nom, niveau: Number(niveau), mot: mot, lettre: p.id === 'lettres' && mot.length === 1 });
        });
      });
    });
    return liste;
  }

  // ---------- « Suivre ma progression » (v10.36, demande du 24/11/2026) ----------
  // Le joueur ne choisit que la matière. Ses cartes viennent de cette matière, au niveau enregistré dans son profil pour chaque
  // sous-matière (js/joueurs.js) : Maths = calcul mental ou problème (une chance sur deux) ; Français = orthographe, conjugaison,
  // grammaire ou phonèmes (une chance sur quatre) ; Histoire = une période ; Géographie = une famille de jeux (tirées au hasard).
  // Les générateurs lisent encore Facile…Expert : le niveau 1 à 10 du profil y est traduit (provisoire, backlog ligne 485).
  // Hypothèses à valider : sous-matière tirée au hasard à chaque carte ; Géographie et Histoire en mode Quiz.
  function estSuivi(i) { return partie.parcours[i] === 'suivre' && !!partie.suivi[i] && !partie.rapide && !partie.defi; }
  // Niveau de progression (0 à 100) du profil du siège i dans une sous-matière.
  function niveauProfil(i, m, s) {
    var j = partie.profils[i] && profil(partie.profils[i]);
    return j ? window.Joueurs.score(j, m, s) : 0;
  }
  function niveauSousMatiere(i, m, s) {
    var j = partie.profils[i] && profil(partie.profils[i]);
    return niveauId(j ? window.Joueurs.niveauDe(window.Joueurs.score(j, m, s)) : 1);
  }
  // Orthographe du joueur « Suivre » : tous les thèmes, les mots et les questions du niveau de son orthographe (comme la partie rapide).
  function preparerSuivis() {
    for (var i = 0; i < nbChoisi(); i++) {
      if (estSuivi(i)) {
        var o = window.Rapide.ortho(niveauSousMatiere(i, 'francais', 'orthographe'), TOUS_TYPES);
        partie.packs[i] = TOUS_PACKS.slice();
        partie.types[i] = o.types.length ? o.types.slice() : TOUS_TYPES.slice();
        partie.mots[i] = o.mots.slice();
      } else if (!partie.defi && !partie.rapide) partie.mots[i] = null; // plus de séries imposées par un parcours « Suivre » précédent
    }
  }
  // Ce que demande la prochaine carte du joueur i : { matiere, maths | conj | gram | phon | carte, sous: { m, s } }.
  // v10.49 (évaluation) : force = niveau 1 à 100 imposé à la place de celui du profil (null : le niveau du profil, comme avant).
  // v11.15 : permis = sous-matières permises (série de l'évaluation) ; null : toutes celles de la matière.
  function carteSuivie(i, force, permis) {
    var m = partie.suivi[i], W = window.Joueurs;
    function np(mm, ss) { return force != null ? force : niveauProfil(i, mm, ss); }
    // v10.41 : Lettres et Chiffres n'ont ni niveau ni sous-matière : une carte tirée parmi leurs jeux, rien n'est noté dans le profil.
    if (estBaby(m)) return { matiere: m, baby: true, sous: null };
    var subs = W.matiere(m).subs.map(function (x) { return x.id; });
    if (estSavoir(m)) subs = subs.filter(function (f) { return jeuxProposes(m, 'quiz').some(function (x) { return x.famille === f; }); });
    if (permis) { var gardees = subs.filter(function (f) { return permis.indexOf(f) >= 0; }); subs = gardees.length ? gardees : permis.slice(); }
    // v11.33 (choix du 10/12/2026, BACKLOG ligne 714) : en Anglais, la sous-matière la plus faible sort un peu plus souvent.
    var s = m === 'anglais' && force == null && !permis ? sousAnglaisPonderee(i, subs) : subs[Math.floor(Math.random() * subs.length)], niv = force != null ? niveauId(W.niveauDe(force)) : niveauSousMatiere(i, m, s), sous = { m: m, s: s };
    if (m === 'maths') {
      // v10.39 : un calcul dont le niveau de progression (1 à 100) est dans la fenêtre de 5 niveaux du profil (js/progression-calcul.js).
      var fm = window.ProgressionFenetre.fenetre(np(m, s)), calcul = window.ProgressionCalcul.genererDans(fm.bas, fm.haut, Math.random);
      return { matiere: 'maths', calcul: calcul, probleme: s === 'probleme', sous: sous };
    }
    if (m === 'francais') {
      // v10.41 : une carte dont le niveau de progression (1 à 100) est dans la fenêtre de 5 niveaux du profil (js/progression-francais.js).
      var ff = window.ProgressionFenetre.fenetre(np(m, s)), tir = window.ProgressionFrancais.tirer(s, ff.bas, ff.haut, Math.random);
      if (tir) return { matiere: s === 'phonemes' ? 'phonemes' : s, progression: tir, sous: sous };
      return { matiere: 'orthographe', sous: sous };
    }
    // v10.42 : Histoire et Géographie : questions dont le niveau de progression (1 à 100) est dans la fenêtre de 5 niveaux du profil.
    // Si la fenêtre ne donne rien (série trop courte), elle s'élargit peu à peu ; en dernier recours, le niveau Facile…Expert du profil.
    var jeux = jeuxProposes(m, 'quiz').filter(function (x) { return x.famille === s; }).map(function (x) { return x.id; });
    var tous = jeuxProposes(m, 'quiz').map(function (x) { return x.id; }), fs = window.ProgressionFenetre.fenetre(np(m, s)), carte = null;
    [0, 2, 5, 10, 25, 50, 100].forEach(function (ecart) {
      var fenetre = { bas: Math.max(1, fs.bas - ecart), haut: Math.min(100, fs.haut + ecart) };
      if (!carte) carte = SV.generer({ jeux: jeux, mode: 'quiz', fenetre: fenetre }, m);
      if (!carte) carte = SV.generer({ jeux: tous, mode: 'quiz', fenetre: fenetre }, m);
    });
    if (!carte) carte = SV.generer({ jeux: jeux, niveau: niv, mode: 'quiz' }, m) || SV.generer({ jeux: tous, niveau: niv, mode: 'quiz' }, m);
    return { matiere: m, carte: carte, sous: sous };
  }
  // Anglais : chaque sous-matière prête a une chance, la (ou les) plus faible(s) du profil deux fois plus (hypothèse à valider :
  // « un peu plus souvent » = poids 2 contre 1). Sans profil, ou si toutes ont le même niveau : au hasard.
  function sousAnglaisPonderee(i, subs) {
    var j = partie.profils[i] && profil(partie.profils[i]), W = window.Joueurs;
    var notes = subs.map(function (x) { return j ? W.score(j, 'anglais', x) : 0; }), bas = Math.min.apply(null, notes);
    var poids = notes.map(function (n) { return n === bas && notes.some(function (o) { return o !== bas; }) ? 2 : 1; });
    var r = Math.random() * poids.reduce(function (a, b) { return a + b; }, 0);
    for (var k = 0; k < subs.length; k++) { r -= poids[k]; if (r < 0) return subs[k]; }
    return subs[subs.length - 1];
  }
  // Sous-matière la plus jouée par un joueur « Suivre » pendant la partie : c'est elle qui reçoit le point de niveau (ligne 446).
  function sousSuivie(j) {
    var meilleure = null, n = 0;
    Object.keys(j.sous || {}).forEach(function (k) { if (j.sous[k] > n) { n = j.sous[k]; meilleure = k; } });
    return meilleure ? { m: meilleure.split('.')[0], s: meilleure.split('.')[1] } : null;
  }

  // Carte de Français tirée à partir d'une clé de la progression (v10.41) : { cle, niveau }.
  //  orthographe : « mot|type de question » ; conjugaison : « verbe|temps|personne » ; grammaire : « jeu|niveau du jeu|rang » ;
  //  phonèmes : « jeu|son|mot ». Renvoie null si la clé ne donne rien (le tirage habituel prend alors le relais).
  // v10.54 : le niveau n'est plus écrit sur la carte ; il reste dans c.prog (non affiché), pour les tests.
  function carteFrancaisProgression(j, sousId, tir) {
    var c = carteFrancaisProgression0(j, sousId, tir);
    if (c) c.prog = tir.niveau;
    return c;
  }
  function carteFrancaisProgression0(j, sousId, tir) {
    var k = tir.cle.split('|'), nom = ''; // v10.54 : aucun niveau écrit sur la carte (demande du 25/11/2026)
    if (sousId === 'orthographe') {
      var q = Q.trouver(k[1]), info = C.INFOS[k[0]], pack = null, serie = 0;
      C.PACKS.forEach(function (p) { // tous les thèmes, y compris « mots simples » et « mots compliqués » (hors des familles affichées)
        Object.keys(p.niveaux).forEach(function (n) { if (!pack && p.niveaux[n].indexOf(k[0]) >= 0) { pack = p; serie = Number(n); } });
      });
      if (!q || !info || !pack) return null;
      return { pack: pack.id, packNom: 'Orthographe' + nom, niveau: serie, mot: k[0], lettre: false, question: q, params: q.preparer ? q.preparer(k[0], info) : null };
    }
    if (sousId === 'conjugaison') {
      var cj = V.carte(k[0], k[1], Number(k[2]));
      cj.type = 'conjugaison';
      cj.packNom = 'Conjugaison' + nom;
      return cj;
    }
    if (sousId === 'grammaire') {
      var g = G.generer(k[0], k[1], Math.random, [], Number(k[2]));
      g.type = 'grammaire';
      g.packNom = 'Grammaire' + nom + ' · ' + G.jeu(k[0]).nom;
      return g;
    }
    if (sousId === 'phonemes') {
      // Le mot de la clé : on cherche une carte de ce jeu et de ce son (avec ce mot quand la carte en a un seul).
      var c = null;
      for (var essai = 0; essai < 30; essai++) {
        c = PH.generer(k[0], [k[1]], Math.random, []);
        if (!c || !c.mot || c.mot === k[2]) break;
      }
      if (!c) return null;
      c.type = 'grammaire';
      c.packNom = 'Phonèmes' + nom + ' · ' + PH.jeu(c.jeu).nom;
      return c;
    }
    return null;
  }

  // Carte de calcul (ou de problème) déjà tirée au bon niveau de progression (v10.39) : même forme qu'un calcul tiré par K.generer.
  function carteCalculProgression(f, probleme) {
    f.type = 'calcul';
    if (probleme && window.Problemes) {
      window.Problemes.habiller(f);
      f.packNom = 'Problème'; // le niveau n'est pas montré au joueur (25/11/2026)
      return f;
    }
    f.packNom = 'Calcul';
    return f;
  }

  // « Personnaliser » (v10.45, demande du 24/11/2026) : le niveau 1 à 10 choisi est une bande de 10 niveaux de la progression
  // (niveau 2 = 11 à 20) ; les questions sont tirées dans cette bande, parmi ce que le joueur a coché (matière, jeux, temps, thèmes…).
  // Si les réglages ne laissent rien dans la bande, on retombe sur le tirage d'avant (hypothèse à valider).
  function bandePerso(i) {
    var n = partie.niveauProg[i];
    if (partie.parcours[i] !== 'perso' || partie.rapide || partie.defi || !n || window.AVENTURA_SANS_BANDE) return null; // AVENTURA_SANS_BANDE : réservé aux tests des formats de cartes
    return { bas: (n - 1) * 10 + 1, haut: n * 10 };
  }
  // Filtre des clés de la table du Français (js/progression-francais.js) : la clé respecte-t-elle les réglages du joueur i ?
  function filtreDuJoueur(i, sous) {
    if (sous === 'orthographe') {
      var types = partie.types[i], packs = partie.packs[i].filter(function (id) { return TOUS_PACKS.indexOf(id) >= 0; }), mots = {};
      PACKS.forEach(function (p) {
        if (packs.length && packs.indexOf(p.id) < 0) return;
        Object.keys(p.niveaux).forEach(function (n) { p.niveaux[n].forEach(function (m) { mots[m] = true; }); });
      });
      return function (k) { return mots[k[0]] === true && (!types.length || types.indexOf(k[1]) >= 0); };
    }
    if (sous === 'conjugaison') {
      var cr = partie.conj[i];
      return function (k) {
        var verbe = V.VERBES.filter(function (v) { return v.inf === k[0]; })[0];
        return (!cr.temps.length || cr.temps.indexOf(k[1]) >= 0) && (!cr.groupes.length || !verbe || cr.groupes.indexOf(verbe.groupe) >= 0);
      };
    }
    var gr = partie.gram[i];
    return function (k) { return !gr.jeux.length || gr.jeux.indexOf(k[0]) >= 0; };
  }
  // Une carte de la bande parmi les réglages du joueur ; si les réglages n'ont rien dans la bande, la carte la plus proche (±1 niveau de plus à chaque essai).
  function carteFrancaisPerso(j, sous, bande) {
    var P = window.ProgressionFrancais, table = P && P[sous] && P[sous].table();
    if (!table) return null;
    var ok = filtreDuJoueur(j.index, sous), milieu = (bande.bas + bande.haut) / 2, proches = [], ecart = 1e9;
    Object.keys(table).forEach(function (cle) {
      if (!ok(cle.split('|'))) return;
      var niv = table[cle], e = niv >= bande.bas && niv <= bande.haut ? 0 : Math.abs(niv - milieu);
      if (e < ecart) { ecart = e; proches = []; }
      if (e === ecart) proches.push(cle);
    });
    if (!proches.length) return null;
    var cle = proches[Math.floor(Math.random() * proches.length)];
    return carteFrancaisProgression(j, sous, { cle: cle, niveau: table[cle] });
  }

  // Carte de Lettres ou de Chiffres du joueur j (v10.41) : un baby jeu (js/baby.js) tiré parmi ceux qu'il a cochés, pas deux fois le même
  // de suite si possible. « Suivre ma progression » : les réglages de départ (tout coché).
  function carteBaby(j, cat) {
    var reg = partie.parcours[j.index] === 'suivre' ? BB.reglagesMatiere() : partie.baby[j.index];
    var c = BB.carte(BB.pourCarte(reg, cat), Math.random, j.babyDernier);
    j.babyDernier = c.jeu;
    return c;
  }

  // Une question jamais posée dans cette partie (demande du 03/12/2026) : si la carte piochée a déjà été posée (à n'importe quel
  // joueur, dans n'importe quelle matière), on en pioche une autre, après avoir rendu le tas et les compteurs du joueur.
  // Seule exception : toutes les questions possibles des réglages du joueur ont déjà été posées (js/questions-uniques.js).
  function piocherUnique(j) {
    return window.QuestionsUniques.piocherUnique(partie.vues || (partie.vues = {}), function () { return piocherCarte(j); }, function () {
      var tas = j.tas.slice(), sous = j.sous ? JSON.parse(JSON.stringify(j.sous)) : j.sous;
      return function () { j.tas = tas.slice(); j.sous = sous; };
    });
  }

  // Pioche dans le tas du joueur (tas vide → on remélange toutes ses cartes) et tire au hasard
  // une question parmi les types cochés par le joueur qui ont du sens pour ce mot.
  // Si aucun type coché ne convient à la carte, elle repart sous le tas et on en prend une autre.
  function piocherCarte(j) {
    if (partie.eval) { var ce = carteEval(j); if (ce) return ce; } // v10.49 : question de l'évaluation, au niveau demandé
    var mat = partie.matiere[j.index], mr = partie.maths[j.index], cr = partie.conj[j.index], gr = partie.gram[j.index];
    // Partie rapide (v6.43) : chaque carte tire sa matière parmi celles choisies, avec des réglages du niveau
    // choisi (v6.45) tirés pour cette carte (orthographe : thèmes, mots et questions du niveau, déjà dans le tas du joueur).
    // Défi du jour (v10.36) : chaque carte tire sa matière et son niveau pour le joueur qui la joue (carteDefi).
    var t = partie.rapide && window.Rapide ? window.Rapide.carte(partie.rapide.matieres, partie.rapide.niveau, null, partie.rapide.mode)
      : partie.defi && partie.defi.mixte && window.Rapide ? carteDefi(j) : null;
    if (t) {
      mat = t.matiere; if (t.maths) mr = t.maths; if (t.conj) cr = t.conj; if (t.gram) gr = t.gram;
      if (t.phon) return cartePhonemes(j, t.phon); // v10.4 : phonèmes aussi en partie rapide (tous les jeux, tous les sons)
      // v8.5 : Géographie et Histoire en partie rapide : tous les jeux de la matière jouables dans le mode choisi.
      if (t.savoir) return SV.generer({ jeux: jeuxProposes(mat, t.savoir.mode).map(function (x) { return x.id; }), niveau: t.savoir.niveau, mode: t.savoir.mode }, mat);
    }
    // « Suivre ma progression » (v10.36) : matière du joueur, niveau de son profil ; on note la sous-matière jouée.
    if (estSuivi(j.index)) {
      var cs = carteSuivie(j.index);
      if (cs.baby) return carteBaby(j, partie.suivi[j.index]); // v10.41 : Lettres ou Chiffres, sans sous-matière à noter
      j.sous = j.sous || {};
      j.sous[cs.sous.m + '.' + cs.sous.s] = (j.sous[cs.sous.m + '.' + cs.sous.s] || 0) + 1;
      if (cs.carte) return cs.carte;
      if (cs.calcul) return carteCalculProgression(cs.calcul, cs.probleme);
      if (cs.progression) { var cp = carteFrancaisProgression(j, cs.sous.s, cs.progression); if (cp) return cp; }
      mat = cs.matiere; if (cs.maths) mr = cs.maths; if (cs.conj) cr = cs.conj; if (cs.gram) gr = cs.gram;
      if (cs.phon) return cartePhonemes(j, cs.phon);
    }
    // Lettres et Chiffres (v10.41) : un baby jeu parmi ceux cochés par le joueur (« Suivre ma progression » : tous).
    if (estBaby(mat)) return carteBaby(j, mat);
    // Géographie et Histoire (v7.0) : un jeu choisi par le joueur, une série et un format tirés au hasard.
    if (estSavoir(mat)) {
      var rsv = partie.savoirs[j.index][mat], bs = bandePerso(j.index);
      if (bs) { var cb = SV.generer({ jeux: rsv.jeux, mode: rsv.mode, fenetre: bs }, mat); if (cb) return cb; }
      return SV.generer(rsv, mat) || SV.generer({ jeux: jeuxProposes(mat, SV.modeDe(rsv)).map(function (x) { return x.id; }), niveau: rsv.niveau, mode: rsv.mode }, mat);
    }
    // Mathématiques : une formule tirée au hasard selon les réglages du joueur (pas de tas).
    if (mat === 'maths') {
      var m = mr, f = K.generer(m), bm = bandePerso(j.index);
      if (bm && window.ProgressionCalcul) { // v10.45 : un calcul de la bande, avec les signes et les nombres cochés
        var dansBande = false;
        for (var essaiM = 0; essaiM < 300; essaiM++) { var nf = window.ProgressionCalcul.niveau(f); if (nf >= bm.bas && nf <= bm.haut) { dansBande = true; break; } f = K.generer(m); }
        // v10.53 (25/11/2026) : si les réglages cochés ne donnent aucun calcul de la bande (ex. niveau 2 avec seulement la table de 7,
        // dont les calculs vont de 5 à 31), c'était un calcul quelconque (niveau 29) : maintenant un calcul de la bande, avec les signes cochés.
        if (!dansBande) {
          for (var essaiB = 0; essaiB < 400; essaiB++) {
            var g = window.ProgressionCalcul.genererDans(bm.bas, bm.haut);
            if (!g || g.prog < bm.bas || g.prog > bm.haut) continue;
            f = g;
            if (g.operations.every(function (o) { return (m.signes || []).indexOf(o) >= 0; })) break;
          }
        }
      }
      f.type = 'calcul';
      f.niveauJeu = m.niveau; // v10.54 : niveau du générateur (facile…expert), jamais affiché ; sert aux tests
      // v9.0 : problème = le même calcul, raconté sur un thème tiré au hasard (même réponse).
      // v10.53 : le joueur choisit « Calcul mental » ou « Problèmes » (rétabli) ; le niveau n'est jamais écrit sur la carte.
      if (m.type === 'probleme' && window.Problemes) {
        window.Problemes.habiller(f);
        f.packNom = 'Problème';
        return f;
      }
      f.packNom = 'Calcul' + (f.table ? ' · table de ' + f.table : '');
      return f;
    }
    // « Personnaliser » : orthographe, conjugaison, grammaire dans la bande de niveaux choisie (v10.45).
    if (mat === 'orthographe' || mat === 'conjugaison' || mat === 'grammaire') {
      var bf = bandePerso(j.index), cf = bf && carteFrancaisPerso(j, mat, bf);
      if (cf) return cf;
    }
    // Conjugaison : un verbe, un temps et un pronom tirés selon les réglages du joueur.
    if (mat === 'conjugaison') {
      var cj = V.generer(cr);
      cj.type = 'conjugaison';
      cj.packNom = 'Conjugaison';
      return cj;
    }
    if (mat === 'grammaire') return carteGrammaire(j, gr);
    if (mat === 'phonemes') return cartePhonemes(j, partie.phon[j.index]);
    var choisis = partie.types[j.index];
    for (var essai = 0; essai < 400; essai++) {
      if (!j.tas.length) j.tas = melanger(cartesDuJoueur(j.index));
      var c = j.tas.pop();
      if (c.lettre) { c.question = null; return c; }
      var poss = Q.possibles(c.mot, C.INFOS[c.mot], choisis);
      if (poss.length) {
        c.question = poss[Math.floor(Math.random() * poss.length)];
        // Réglages tirés pour cette carte (lettre cachée, lettres mélangées, lettre à compter : v6.17).
        c.params = c.question.preparer ? c.question.preparer(c.mot, C.INFOS[c.mot]) : null;
        return c;
      }
      j.tas.unshift(c);
    }
    c.question = Q.trouver('ecrire'); // filet de sécurité (ne devrait pas servir)
    c.params = null;
    return c;
  }

  // ---------- Grammaire (v6.54) ----------
  // Un jeu tiré au hasard parmi ceux du joueur. « Au pluriel » et « Le ou la ? » sont les questions
  // d'orthographe (js/questions.js) posées sur un mot des séries du niveau, tous thèmes mêlés.
  // Les dernières cartes vues (gramVus) ne reviennent pas tout de suite.
  function niveauNom(n) { return (G.NIVEAUX.filter(function (x) { return x.id === n; })[0] || G.NIVEAUX[0]).nom; }
  function motsGrammaire(niveau, questionId, mots) {
    var series = mots || motsDuNiveau(niveau), q = Q.trouver(questionId), liste = [];
    PACKS.forEach(function (p) {
      Object.keys(p.niveaux).forEach(function (s) {
        if (series.indexOf(Number(s)) === -1) return;
        p.niveaux[s].forEach(function (m) { if (C.INFOS[m] && q.possible(m, C.INFOS[m]) && liste.indexOf(m) < 0) liste.push(m); });
      });
    });
    return liste;
  }
  function carteGrammaire(j, g) {
    var niveau = G.niveauValide(g.niveau);
    var jeux = (g.jeux || []).filter(function (id) { return TOUS_JEUX.indexOf(id) >= 0; });
    if (!jeux.length) jeux = TOUS_JEUX;
    var id = jeux[Math.floor(Math.random() * jeux.length)];
    var vus = j.gramVus || (j.gramVus = []);
    var titre = 'Grammaire';
    if (G.jeu(id).mot) {
      var mots = motsGrammaire(niveau, id, partie.mots[j.index]).filter(function (m) { return vus.indexOf(m) < 0; });
      if (!mots.length) mots = motsGrammaire(niveau, id, partie.mots[j.index]);
      var mot = mots[Math.floor(Math.random() * mots.length)];
      vus.push(mot); if (vus.length > 20) vus.shift();
      return { pack: 'grammaire', packNom: titre, mot: mot, question: Q.trouver(id), params: null };
    }
    var c = G.generer(id, niveau, Math.random, vus);
    vus.push(c.cle); if (vus.length > 20) vus.shift();
    c.type = 'grammaire';
    c.packNom = titre + ' · ' + G.jeu(id).nom;
    return c;
  }

  // ---------- Phonèmes (v7.3) ----------
  // Un jeu tiré au hasard parmi ceux du joueur, sur un de ses sons ; les dernières cartes vues (phonVus)
  // ne reviennent pas tout de suite. Si un jeu ne peut rien faire avec ces sons, un autre est tiré.
  // La carte se joue comme une carte de grammaire (réponse touchée dans la carte, js/grammaire-carte.js).
  function cartePhonemes(j, ph) {
    var jeux = (ph.jeux || []).filter(function (id) { return TOUS_JEUX_PH.indexOf(id) >= 0; });
    if (!jeux.length) jeux = TOUS_JEUX_PH;
    var vus = j.phonVus || (j.phonVus = []);
    var ordre = melanger(jeux.slice()), c = null;
    for (var k = 0; k < ordre.length && !c; k++) c = PH.generer(ordre[k], ph.sons, Math.random, vus);
    if (!c) c = PH.generer(ordre[0], PH.TOUS_SONS, Math.random, vus);
    vus.push(c.cle); if (vus.length > 20) vus.shift();
    c.type = 'grammaire';
    c.packNom = 'Phonèmes · ' + PH.jeu(c.jeu).nom;
    return c;
  }

  function lireChoix() {
    partie.nbJoueurs = nbChoisi();
    partie.aventure = A.trouver(document.querySelector('input[name="aventure"]:checked').value);
  }

  // Résumé de l'aventure choisie : illustration, histoire et objectif pour le nombre de joueurs choisi.
  // v11.61 : panneau de droite ; « Écouter l'histoire » n'apparaît que si l'aventure a son histoire (5 aventures sont encore « à venir »).
  function majDetail() {
    lireChoix();
    var av = partie.aventure, hist = A.histoire(av, partie.nbJoueurs);
    garderPlateau(av.plateau); // v11.17 : le plateau de cette aventure se charge pendant que le joueur lit l'histoire
    // v10.5 : tutoiement seul, « vous » de l'équipe à plusieurs (choix de l'utilisateur du 17/11/2026).
    $('titre-choix-aventure').textContent = partie.nbJoueurs === 1 ? 'Choisis ton aventure' : 'Choisissez votre aventure';
    $('aventure-detail').innerHTML =
      '<img class="detail-image" src="' + av.image + '" alt="" width="233" height="274">' +
      '<div class="detail-texte">' +
        '<h3>' + av.nom + ' <span class="aventure-diff diff-' + av.difficulte + '">' + DIFF[av.difficulte] + '</span></h3>' +
        (hist ? '<p class="aventure-histoire">' + hist + '</p>' : '<p class="a-venir">Histoire à venir.</p>') +
        '<p class="detail-objectif">Objectif de l’équipe (' + partie.nbJoueurs + ' joueur' + (partie.nbJoueurs > 1 ? 's' : '') + ') : <strong>' +
        libelleObjectif(av, partie.nbJoueurs) + '</strong></p>' +
      '</div>';
    $('btn-ecouter-aventure').hidden = !hist;
    sauver();
  }

  // ---------- Plateau ----------
  function construireCases() {
    var ol = $('cases');
    CASES.forEach(function (c, i) {
      var li = document.createElement('li');
      li.className = 'case' + (c.depart ? ' case-depart' : '') + (c.arrivee ? ' case-arrivee' : '');
      li.style.left = c.x + '%';
      li.style.top = c.y + '%';
      li.dataset.index = i;
      li.innerHTML = '<span class="visually-hidden">' + c.nom + '</span>';
      ol.appendChild(li);
    });
  }

  var R = window.Regles;
  // Pause (ms) pendant laquelle on lit le message « +5 points ! Au tour de… » avant de passer au joueur suivant.
  // Les tests automatiques la raccourcissent avec window.AVENTURA_PAUSE.
  var PAUSE = typeof window.AVENTURA_PAUSE === 'number' ? window.AVENTURA_PAUSE : 2200;
  var minuteurs = [];
  function plusTard(fn, ms) { minuteurs.push(setTimeout(fn, ms)); }
  function annulerMinuteurs() { minuteurs.forEach(clearTimeout); minuteurs = []; annulerEnvol(); annulerIntro(); }

  function lancerPartie() {
    annulerMinuteurs();
    partie.modif = false;
    lireChoix();
    preparerSuivis();
    var av = partie.aventure;
    partie.joueurs = [];
    for (var i = 0; i < partie.nbJoueurs; i++) {
      var jp = joueurDePlace(i);
      partie.joueurs.push({ nom: jp.nom, aventurier: jp.aventurier, profil: jp.profil, couleur: COULEURS[i], index: i, tas: melanger(cartesDuJoueur(i)), sousMat: sousMatiereDe(i) });
    }
    partie.objectif = A.objectif(av, partie.nbJoueurs);
    partie.regles = R.nouvellePartie(partie.nbJoueurs, partie.objectif);
    // Identifiant unique : une partie gagnée ne rapporte ses étoiles qu'une fois (js/etoiles.js, v6.36).
    partie.regles.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    // Défi quitté (v6.47) : commencer une partie alors qu'un défi n'était pas fini, c'est quitter ce défi
    // (plus de récompense pour lui aujourd'hui). Puis on note le défi qui commence.
    if (window.Recompenses) {
      window.Recompenses.compte.verifierDefis(null);
      // v10.30 : seuls les joueurs de cette partie perdent la récompense du défi s'ils le quittent.
      if (partie.defi) window.Recompenses.compte.commencerDefi(partie.defi.type, partie.regles.id, partie.joueurs.map(function (j) { return j.profil; }).filter(Boolean));
    }
    partie.carte = null;
    partie.vues = {}; // nouvelle partie : aucune question posée
    partie.etapesVues = 0;
    preparerPlateau(true);
    afficher('ecran-plateau');
    // …puis le premier joueur se déplace de DÉPART jusqu'à la première croix (animation de début de partie).
    rendre({ sansDeplacement: true });
    // Seulement le déplacement du pion : reconstruire les boutons à ce moment-là pouvait faire perdre
    // un toucher sur « Question suivante » (ex-« Piocher une carte ») qui tombait pile au même instant (v6.8).
    // v11.33 (demande du 11/12/2026) : animation de début de partie (js/debut-partie.js) avant que le premier joueur avance ;
    // elle laisse aussi le temps de charger. Sans elle (mouvement réduit, tests rapides) : l'ancienne pause de 450 ms.
    if (introActive()) {
      intro = window.DebutPartie.lancer({
        plateau: $('plateau'), couche: $('envol-couche'), ecran: $('ecran-plateau'), cadre: $('parchemin-cadre'), pastille: $('points-plateau'),
        construction: $('construction'), symbole: window.Envol ? window.Envol.symbole(av.id) : 'f-pierre-maya',
        auFin: function () { intro = null; placerPions(); }
      });
    } else plusTard(function () { placerPions(); }, 450);
  }

  // Animation de début de partie : active comme l'envol des points (pas avec « mouvement réduit », ni dans les tests qui raccourcissent
  // le dé, sauf window.AVENTURA_INTRO = true ; window.AVENTURA_INTRO = false la coupe).
  var intro = null;
  function introActive() {
    if (window.AVENTURA_INTRO === true) return !!window.DebutPartie;
    if (window.AVENTURA_INTRO === false || !window.DebutPartie || DUREE_DE < 100 || !document.body.animate) return false;
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function annulerIntro() { if (!intro) return; var i = intro; intro = null; i.annuler(); }

  // Habille le plateau pour la partie en cours (aventure, points, pions).
  // depart = vrai : tous les pions sur DÉPART (nouvelle partie) ; faux : chacun sur sa case (reprise).
  function preparerPlateau(depart) {
    var av = partie.aventure;
    // Plateau illustré propre à l'aventure choisie (v11.17).
    $('plateau-img').src = av.plateau;
    // Cases propres à ce plateau (Savane) ou communes aux autres.
    var cases = parcours().cases;
    Array.prototype.forEach.call($('cases').children, function (li, i) {
      li.style.left = cases[i].x + '%';
      li.style.top = cases[i].y + '%';
      li.firstChild.textContent = cases[i].nom;
    });
    $('plateau').classList.toggle('soir', av.ambiance === 'soir');

    // Parchemin : plus d'écriture dessus (v11.18) ; le nom de l'aventure reste pour les lecteurs d'écran.
    $('rouleau-nom').textContent = av.nom;
    if (window.Envol) $('points-icone').setAttribute('href', '#' + window.Envol.symbole(av.id)); // forme de l'aventure dans la pastille de comptage
    // Défi du jour (v6.37) : le titre du plateau le rappelle.
    $('titre-plateau').textContent = partie.defi ? (partie.defi.type === 'solo' ? 'Défi solo du jour' : 'Défi en équipe du jour') : partie.rapide ? 'Partie rapide' : 'Le plateau';
    $('titre-points').textContent = av.objet.titre; // « Pierres taillées » plutôt que « Points de l'équipe »
    $('objectif').textContent = partie.objectif;
    $('objectif-texte').textContent = libelleObjectif(av, partie.nbJoueurs);
    $('jauge').setAttribute('aria-valuemax', partie.objectif);
    $('construction').innerHTML = window.Constructions.svg(av.id);
    $('construction').firstChild.setAttribute('preserveAspectRatio', 'xMidYMid slice'); // le dessin remplit le cadre du parchemin
    var vues = partie.etapesVues;
    partie.etapesVues = depart ? 0 : 99; // reprise : pas d'animation « nouvelle étape »
    majConstruction(partie.regles.points);
    partie.etapesVues = depart ? 0 : vues;

    // Pions : sur DÉPART (nouvelle partie) ou sur leur case (reprise).
    var pions = $('pions');
    pions.innerHTML = '';
    partie.joueurs.forEach(function (j, k) {
      var p = document.createElement('span');
      var c = cases[depart ? 0 : partie.regles.positions[k]];
      p.className = 'pion arrive pion-' + j.couleur + (k >= 2 ? ' devant' : '');
      // L'animation d'arrivée ne doit jouer qu'une fois (voir css : .pion.arrive).
      function finArrivee(e) {
        if (e.animationName !== 'poser') return;
        p.classList.remove('arrive');
        p.removeEventListener('animationend', finArrivee);
        p.removeEventListener('animationcancel', finArrivee);
      }
      p.addEventListener('animationend', finArrivee);
      p.addEventListener('animationcancel', finArrivee);
      p.dataset.aventurier = j.aventurier.id;
      // Personnage debout (js/figurines.js) sur un socle à la couleur du joueur.
      p.innerHTML = '<span class="socle"></span><span class="figurine">' + window.Figurines[j.aventurier.id] + '</span>';
      p.style.left = (c.x + DECALAGES[k][0]) + '%';
      p.style.top = (c.y + DECALAGES[k][1] * RAPPORT) + '%';
      p.dataset.case = depart ? '0' : String(partie.regles.positions[k]);
      pions.appendChild(p);
    });

    $('carte-piochee').hidden = true;
    $('bandeau').hidden = true;
    $('de-plateau').hidden = true;
    $('reaction').hidden = true;
    partie.roule = false;
    desarmerDe();
  }

  // Points (en % du plateau) du trajet de la case « de » à la case « a » en suivant la route.
  function trajet(de, a) {
    var cases = parcours().cases, route = parcours().route;
    var pts = [[cases[de].x, cases[de].y]];
    for (var k = de + 1; k <= a; k++) {
      (route[k] || []).forEach(function (q) { pts.push(q); });
      pts.push([cases[k].x, cases[k].y]);
    }
    return pts;
  }

  // Fait marcher le pion i le long de la route, de la case « de » à la case « a », en DUREE_MARCHE ms.
  // La vitesse est constante : chaque point du trajet est atteint à proportion de la distance parcourue.
  function marcher(p, i, de, a) {
    var dx = DECALAGES[i][0], dy = DECALAGES[i][1] * RAPPORT;
    var pts = trajet(de, a);
    var fin = pts[pts.length - 1];
    p.style.left = (fin[0] + dx) + '%';
    p.style.top = (fin[1] + dy) + '%';
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calme || DUREE_MARCHE < 50 || !p.animate || pts.length < 2) return;
    // Distances mesurées en proportions réelles (1 % de hauteur = 1 / RAPPORT % de largeur).
    var cumul = [0];
    for (var k = 1; k < pts.length; k++) {
      var ex = pts[k][0] - pts[k - 1][0], ey = (pts[k][1] - pts[k - 1][1]) / RAPPORT;
      cumul.push(cumul[k - 1] + Math.sqrt(ex * ex + ey * ey));
    }
    var total = cumul[cumul.length - 1] || 1;
    var images = pts.map(function (q, k) {
      return { left: (q[0] + dx) + '%', top: (q[1] + dy) + '%', offset: cumul[k] / total };
    });
    if (p.marche) p.marche.cancel(); // une marche encore en cours est remplacée par la nouvelle
    (p.tournants || []).forEach(clearTimeout);
    p.classList.add('marche');
    var anim = p.animate(images, { duration: DUREE_MARCHE, easing: 'linear' });
    p.marche = anim;
    // Fin de CETTE marche seulement (l'annulation d'une marche remplacée arrive plus tard, sans effet ici).
    anim.onfinish = anim.oncancel = function () {
      if (p.marche !== anim) return;
      p.classList.remove('marche'); p.marche = null;
    };
    // Le personnage regarde dans le sens de la marche : il se retourne quand la route repart vers la gauche.
    p.tournants = [];
    var sens = null;
    for (var s = 1; s < pts.length; s++) {
      var ex2 = pts[s][0] - pts[s - 1][0];
      if (Math.abs(ex2) < 1) continue; // petit écart ou tronçon presque vertical : on garde le sens actuel
      var gauche = ex2 < 0;
      if (gauche === sens) continue;
      if (sens === null) p.classList.toggle('gauche', gauche); // sens de départ : tout de suite
      else p.tournants.push(setTimeout(p.classList.toggle.bind(p.classList, 'gauche', gauche), cumul[s - 1] / total * DUREE_MARCHE));
      sens = gauche;
    }
  }

  // Place les pions ; celui qui change de case y marche en suivant la route.
  // Les pions d'une même case sont décalés pour rester visibles.
  function placerPions() {
    var r = partie.regles;
    document.querySelectorAll('.pion').forEach(function (p, i) {
      var avant = Number(p.dataset.case), apres = r.positions[i];
      if (apres > avant) marcher(p, i, avant, apres);
      else {
        var c = parcours().cases[apres];
        p.style.left = (c.x + DECALAGES[i][0]) + '%';
        p.style.top = (c.y + DECALAGES[i][1] * RAPPORT) + '%';
      }
      p.dataset.case = apres;
      p.classList.toggle('pion-actif', i === r.joueur && r.etape !== 'fin');
    });
  }

  function bouton(texte, classe, action) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + classe;
    b.textContent = texte;
    b.addEventListener('click', action);
    $('tour-actions').appendChild(b);
    return b;
  }

  // Message écrit sur le plateau (et lu par les lecteurs d'écran via la consigne du tour).
  function bandeau(texte) {
    var b = $('bandeau');
    b.textContent = texte;
    b.hidden = false;
    b.classList.remove('montre');
    void b.offsetWidth;
    b.classList.add('montre');
    // Le dé est posé au même moment : on le range une fois le message à sa place (après son apparition).
    var anims = b.getAnimations ? b.getAnimations() : [];
    if (anims.length) Promise.all(anims.map(function (a) { return a.finished; })).then(degagerDe, degagerDe);
    else degagerDe();
  }

  // Le dé et son « +N » ne cachent jamais le message (capture du 09/11/2026) : s'ils le chevauchent,
  // le dé glisse juste au-dessus du message (en dessous s'il n'y a pas la place), sans couvrir l'encadré des points.
  function degagerDe() {
    var de = $('de-plateau'), b = $('bandeau');
    // Mesure à la place d'origine, sans glissement en cours.
    de.style.transition = 'none';
    de.style.top = ''; de.style.left = '';
    if (de.hidden || b.hidden || !de.offsetParent) { de.style.transition = ''; return; }
    var cadre = de.offsetParent.getBoundingClientRect();
    var m = b.getBoundingClientRect();
    var d = de.getBoundingClientRect(), g = $('de-gain').getBoundingClientRect();
    var marge = 6;
    // Emprise du dé : le cube, son ombre dessous (14 %) et le « +N » à droite.
    var e = { top: Math.min(d.top, g.top), bottom: d.bottom + d.height * 0.14, left: d.left, right: Math.max(d.right, g.right) };
    function touche(a, z) { return a.top < z.bottom && a.bottom > z.top && a.left < z.right && a.right > z.left; }
    if (!touche(e, m)) { de.style.transition = ''; return; }
    var haut = m.top - marge - e.bottom;   // décalage vers le haut (négatif)
    var bas = m.bottom + marge - e.top;    // décalage vers le bas
    var dy = e.top + haut >= cadre.top + 2 ? haut : (e.bottom + bas <= cadre.bottom - 2 ? bas : cadre.top + 2 - e.top);
    var dx = 0;
    var pts = document.querySelector('.points-plateau');
    if (pts && pts.offsetParent) {
      var p = pts.getBoundingClientRect();
      var e2 = { top: e.top + dy, bottom: e.bottom + dy, left: e.left, right: e.right };
      // À la hauteur de l'encadré des points : le dé passe à sa droite.
      if (touche(e2, p)) dx = p.right + marge - e.left;
    }
    var cs = getComputedStyle(de);
    var top = parseFloat(cs.top), left = parseFloat(cs.left);
    void de.offsetWidth;
    de.style.transition = '';
    de.style.top = (top + dy) + 'px';
    if (dx) de.style.left = (left + dx) + 'px';
  }


  // Met tout l'écran à jour selon l'état de la partie (js/regles.js).
  function rendre(options) {
    var r = partie.regles;
    var j = partie.joueurs[r.joueur];

    if (!(options && options.sansDeplacement)) placerPions();
    majPoints(pointsAffiches(r));

    $('tour-portrait').src = j.aventurier.image;
    $('tour-portrait').className = 'joueur-' + j.couleur;
    $('tour-nom').textContent = j.nom;
    $('tour').className = 'bloc tour joueur-' + j.couleur;

    var actions = $('tour-actions');
    actions.innerHTML = '';
    var consigne = $('tour-consigne');
    // Texte lu par les lecteurs d'écran seulement (invisible à l'écran).
    // Audit F4 (10/12/2026) : le message contient le nom du joueur : il est posé en texte, jamais en HTML.
    function annoncer(t) { var s = document.createElement('span'); s.className = 'visually-hidden'; s.textContent = t; consigne.textContent = ''; consigne.appendChild(s); }
    if (r.etape === 'piocher') {
      $('carte-piochee').hidden = true;
      // Pas de commentaire visible (v4.3) : seulement pour les lecteurs d'écran.
      annoncer(j.nom + ' pioche une carte dans son tas.');
      // v8.5 (demande du 13/11/2026) : la toute première question de la partie (premier joueur, première croix)
      // s'appelle « Première question ».
      var pioche = function () {
        partie.carte = piocherUnique(j);
        partie.vue = 'cache'; // nouvelle carte : mot caché
        R.piocher(r);
        montrerCarte(j);
        rendre();
        // Calcul : le curseur est mis dans la case de réponse (sans faire défiler la page).
        // v9.0 : avec le pavé numérique sur écran tactile, pas de curseur (aucun clavier ne doit s'ouvrir) ; v9.3 : idem avec le clavier à lettres.
        if (aSaisir(partie.carte) && !(($('pave').hidden === false || $('clavier').hidden === false) && tactile.matches)) $('reponse-joueur').focus({ preventScroll: true });
        // Dictée (v6.31) : le mot est caché, la voix le lit tout de suite (« Écouter » le relit).
        var q = partie.carte.question;
        if (q && q.dictee) window.Voix.lire(window.Voix.texteCarte(partie.carte));
      };
      // Évaluation (v10.49) : pas de plateau ni de bouton, la question suivante vient toute seule.
      if (partie.eval) { enteteEval(); pioche(); }
      else bouton(r.manche === 1 && r.joueur === 0 ? 'Première question' : 'Question suivante', 'btn-principal', pioche);
    } else if (r.etape === 'repondre' && estCarteSavoir(partie.carte) && !aSaisir(partie.carte)) {
      // Géographie et Histoire (v7.0) : le joueur répond dans la carte, le jeu corrige.
      annoncer(j.nom + ' répond dans la carte.');
    } else if ((r.etape === 'suivant' || r.etape === 'fin') && partie.carte && partie.carte.attente) {
      // Qui suis-je ? raté (v7.0) : 1 point est déjà compté ; le joueur lit la réponse, puis « J'ai compris ».
      annoncer(j.nom + ' lit la correction, puis touche « J\u2019ai compris ».');
      bouton('J\u2019ai compris', 'btn-principal', function () {
        partie.carte.attente = false;
        rendre();
        enchainer();
      });
    } else if (r.etape === 'repondre' && aSaisir(partie.carte)) {
      // Calcul : le joueur écrit sa réponse dans la carte, le jeu la corrige (pas de maître du jeu).
      annoncer(j.nom + ' écrit sa réponse puis valide.');
    } else if (r.etape === 'repondre' && estGram(partie.carte)) {
      // Grammaire (v6.54) : le joueur touche sa réponse dans la carte, le jeu la corrige.
      annoncer(j.nom + ' touche sa réponse dans la carte.');
    } else if (r.etape === 'repondre') {
      consigne.textContent = 'La réponse de ' + j.nom + ' est-elle bonne ?';
      bouton('Bonne réponse', 'btn-bonne', function () { R.repondre(r, true); reagir(true); rendre(); lancerApresReaction(); });
      // Mauvaise réponse en orthographe : la réponse s'affiche et le dé attend « J'ai compris » (v6.1).
      bouton('Mauvaise réponse', 'btn-mauvaise', function () {
        R.repondre(r, false);
        partie.carte.attente = true;
        montrerReponse();
        reagir(false);
        rendre();
      });
    } else if (r.etape === 'lancer' && partie.carte && partie.carte.attente) {
      // Réponse fausse : le joueur lit la correction (et le « ? » en conjugaison), puis « J'ai compris » lance le dé.
      annoncer(j.nom + ' lit la correction, puis touche « J\u2019ai compris ».');
      bouton('J\u2019ai compris', 'btn-principal', function () {
        partie.carte.attente = false;
        // Le tableau « ? » se referme : l'encadré redescend et laisse voir le dé.
        $('carte-tableau').hidden = true;
        $('btn-tableau').setAttribute('aria-expanded', 'false');
        rendre();
        // v11.19 : le joueur lance lui-même le dé (sauf évaluation et tests à lancer automatique).
        if (partie.eval || DE_AUTO) lancerDe(r.de); else armerDe();
      });
    } else if (r.etape === 'lancer') {
      // Après « Bonne / Mauvaise réponse » : ni commentaire ni bouton (v4.3), le dé se lance tout seul.
      annoncer(j.nom + ' lance le dé ' + r.de.toUpperCase() + '.');
    } else if (r.etape === 'suivant' || r.etape === 'fin') {
      // Points ajoutés : on l'écrit, puis on passe tout seul au joueur suivant (ou au résultat).
      var av = partie.aventure; // « Léa taille 3 pierres ! » plutôt que « gagne 3 points »
      var gain = j.nom + ' ' + av.objet.verbe + ' ' + A.quantite(av, r.dernierLancer) + ' !';
      var suite;
      if (r.etape === 'suivant') {
        var k = r.joueur + 1 < r.nbJoueurs ? r.joueur + 1 : 0;
        // Nouvelle manche : on dit où l'équipe part (« en route vers le lac »…), demande du 04/11/2026.
        suite = 'Au tour de ' + partie.joueurs[k].nom + (k === 0 ? ', en route vers ' + parcours().destinations[r.manche + 1] : '') + '.';
      } else {
        suite = 'Tout le monde est arrivé !';
      }
      // v10.5 (demande du 17/11/2026) : plus d'encadré de progression sur le plateau à la fin du tour
      // (une autre animation viendra) ; le message reste annoncé aux lecteurs d'écran.
      annoncer(gain + ' ' + suite);
    }
    majPlein(); // v9.0 : question en plein écran sur téléphone et tablette
    ajusterTour();
    sauver();
  }

  // Comptage, jauge et construction pour p points.
  function majPoints(p) {
    var r = partie.regles;
    $('points').textContent = p;
    $('jauge').setAttribute('aria-valuenow', p);
    $('jauge-barre').style.width = Math.min(100, p / r.objectif * 100) + '%';
    $('jauge').classList.toggle('atteint', p >= r.objectif);
    majConstruction(p);
  }

  // ---------- Envol des points (v10.15, demande du 18/11/2026, backlog ligne 429) ----------
  // En fin de tour, les points gagnés prennent la forme de l'aventure et volent du centre du plateau vers l'image des
  // points (js/envol.js). Pendant l'envol, le comptage garde les points d'avant et monte à chaque arrivée ; la suite du
  // jeu (joueur suivant, écran de fin) attend la dernière arrivée. Pas d'envol avec « mouvement réduit », ni dans les
  // tests qui raccourcissent le dé (window.AVENTURA_DUREE_DE < 100), sauf window.AVENTURA_ENVOL = true.
  var envol = null; // envol en cours : { vu (points déjà comptés), h (poignée de js/envol.js), apres (suite à lancer à la fin) }
  function pointsAffiches(r) { return envol ? envol.vu : r.points; }
  function envolActif() {
    if (window.AVENTURA_ENVOL === true) return !!window.Envol;
    if (window.AVENTURA_ENVOL === false || !window.Envol || DUREE_DE < 100 || !document.body.animate) return false;
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  // Petit gonflement du comptage et de l'image à chaque arrivée (ou d'un coup quand il n'y a pas d'envol).
  function impulsion() {
    var cons = $('construction'), pv = document.querySelector('.points-plateau .points-valeur');
    cons.classList.remove('recoit'); pv.classList.remove('gagne'); void cons.offsetWidth;
    cons.classList.add('recoit'); pv.classList.add('gagne');
  }
  // À appeler AVANT rendre() quand r.points vient d'augmenter de gain : le comptage garde les points d'avant.
  // Renvoie false (rien retenu) quand il n'y a pas d'envol : les points s'affichent d'un coup.
  function retenirPoints(avant, gain) {
    if (gain < 1 || !envolActif()) return false;
    envol = { vu: avant, h: null, apres: null };
    return true;
  }
  // À appeler APRÈS rendre() : lance les formes (le plateau est affiché et mis en page).
  function lancerEnvol(gain) {
    var e = envol;
    e.h = window.Envol.lancer({
      couche: $('envol-couche'), cible: $('construction'), n: gain, symbole: window.Envol.symbole(partie.aventure.id),
      auArrivee: function () { e.vu++; majPoints(e.vu); impulsion(); },
      auFin: function () { if (envol === e) envol = null; if (e.apres) e.apres(); }
    });
  }
  // Quitte la partie ou en recommence une : plus d'envol, les points s'affichent tels quels au prochain rendu.
  function annulerEnvol() {
    if (!envol) return;
    var e = envol; envol = null;
    if (e.h) e.h.annuler();
    var c = $('envol-couche'); if (c) c.innerHTML = '';
  }

  // La construction de l'aventure avance avec les points (complète quand l'objectif est atteint).
  function majConstruction(pts) {
    var av = partie.aventure, cst = window.Constructions;
    var n = cst.CONSTRUCTIONS[av.id].etapes.length; // nombre d'étapes (pour l'étiquette d'accessibilité)
    var vues = cst.etapesVisibles(av.id, pts, partie.objectif);
    $('construction').querySelectorAll('.etape').forEach(function (g, k) {
      var visible = k < vues;
      g.classList.toggle('vue', visible);
      if (visible && k >= partie.etapesVues) g.classList.add('nouvelle');
    });
    partie.etapesVues = vues;
    $('construction').classList.toggle('complete', vues === n); // simple repère d'état : plus de contour doré (v11.18)
    $('construction').setAttribute('aria-label', 'Construction de ' + cst.CONSTRUCTIONS[av.id].nom + ' : ' + vues + ' étape' + (vues > 1 ? 's' : '') + ' sur ' + n);
  }

  // Petite animation après la réponse : le pion saute et des confettis éclatent (bonne réponse),
  // ou le pion tremble avec un « Oups ! » (mauvaise réponse).
  var DUREE_REACTION = 1600; // durée de l'animation « Bravo ! » / « Oups ! » (ms)
  var COULEURS_CONFETTIS = ['#e3262a', '#ffe600', '#2e55c9', '#2f9e5b', '#ff8a1f', '#fff'];
  function reagir(bonne) {
    var r = partie.regles;
    var pion = document.querySelectorAll('.pion')[r.joueur];
    var zone = $('reaction');
    zone.hidden = false;
    zone.className = 'reaction ' + (bonne ? 'bonne' : 'mauvaise');
    // La bulle s'affiche au-dessus de la tête du personnage (le point du pion est à ses pieds).
    zone.style.left = pion.style.left;
    zone.style.top = 'calc(' + pion.style.top + ' - ' + Math.round(pion.offsetHeight * 0.85) + 'px)';
    var html = '<span class="reaction-texte">' + (bonne ? 'Bravo !' : 'Oups !') + '</span>';
    if (bonne) {
      for (var i = 0; i < 18; i++) {
        var a = (i / 18) * 2 * Math.PI, d = 40 + Math.random() * 40;
        html += '<i data-css="--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d - 20) + 'px;background:' +
          COULEURS_CONFETTIS[i % COULEURS_CONFETTIS.length] + ';animation-delay:' + Math.round(Math.random() * 120) + 'ms"></i>';
      }
    }
    zone.innerHTML = html;
    pion.classList.remove('saute', 'secoue', 'arrive'); // l'arrivée ne doit pas rejouer après la réaction
    void pion.offsetWidth;
    pion.classList.add(bonne ? 'saute' : 'secoue');
    // v11.61 : bonne réponse = double vibration + sons d'étoile (plus d'applaudissements) ; raté = son « raté ».
    if (window.Sons) { if (bonne) window.Sons.bonneReponse(); else window.Sons.jouer('rate'); }
    plusTard(function () { zone.hidden = true; pion.classList.remove('saute', 'secoue'); }, DUREE_REACTION);
  }

  // Une fois l'animation de réponse terminée, le bon dé (FORT ou FAIBLE) se lance tout seul.
  // Il n'y a plus de bouton (v4.3). Les tests règlent ce délai avec window.AVENTURA_AUTO_DE.
  var DELAI_AUTO_DE = typeof window.AVENTURA_AUTO_DE === 'number' ? window.AVENTURA_AUTO_DE : DUREE_REACTION;
  var minuteurDe = null;
  function lancerApresReaction() {
    var r = partie.regles;
    if (r.etape !== 'lancer') return;
    if (partie.carte && partie.carte.attente) return; // le joueur n'a pas encore touché « J'ai compris »
    var de = r.de;
    clearTimeout(minuteurDe);
    // v11.19 : après « Bravo ! » / « Oups ! », le dé apparaît et c'est le joueur qui le lance au doigt.
    // Lancer automatique seulement pour l'évaluation (pas de dé) et les tests (window.AVENTURA_AUTO_DE).
    if (partie.eval || DE_AUTO) minuteurDe = setTimeout(function () { minuteurDe = null; lancerDe(de); }, DELAI_AUTO_DE);
    else minuteurDe = setTimeout(function () { minuteurDe = null; armerDe(); }, DUREE_REACTION);
    minuteurs.push(minuteurDe);
  }

  // ---------- Dé lancé au doigt (v11.19, demande du 10/12/2026) ----------
  // Le dé attend sur le plateau. Le joueur appuie dessus et, sans lever le doigt, le fait glisser : au-delà d'un petit seuil
  // le dé est lancé dans le sens du glissement. Clavier : Entrée ou Espace sur le dé. Un simple toucher ne lance rien.
  var DE_AUTO = typeof window.AVENTURA_AUTO_DE === 'number';
  var geste = { id: null, x0: 0, y0: 0, dx: 0, dy: 0, pts: [] };
  var INCLINAISON = { x: -26, y: -32 }; // dé au repos : trois faces visibles

  function seuilGeste() { return Math.max(40, $('de-plateau').offsetWidth * 0.8); }
  function inclinaison(ax, ay) { return 'rotateX(' + Math.round(ax) + 'deg) rotateY(' + Math.round(ay) + 'deg)'; }

  function armerDe() {
    var r = partie.regles;
    if (!r || r.etape !== 'lancer' || partie.roule || partie.deArme || partie.eval) return;
    partie.deArme = true;
    majPlein();
    $('tour-actions').innerHTML = '';
    var zone = $('de-plateau'), cube = construireCube(r.de);
    zone.hidden = false;
    zone.classList.remove('pose', 'tenu');
    zone.classList.add('attente');
    zone.dataset.valeur = '';
    zone.style.top = ''; zone.style.left = ''; zone.style.translate = '';
    $('de-gain').textContent = '';
    cube.style.transform = inclinaison(INCLINAISON.x, INCLINAISON.y);
    zone.setAttribute('role', 'button');
    zone.setAttribute('tabindex', '0');
    zone.setAttribute('aria-hidden', 'false');
    zone.setAttribute('aria-label', 'Lancer le dé ' + r.de.toUpperCase() + ' : appuie dessus et glisse ton doigt, ou appuie sur Entrée.');
  }

  function desarmerDe() {
    partie.deArme = false;
    geste.id = null;
    var zone = $('de-plateau');
    if (!zone) return;
    zone.classList.remove('attente', 'tenu');
    zone.style.translate = '';
    ['role', 'tabindex', 'aria-label'].forEach(function (a) { zone.removeAttribute(a); });
    zone.setAttribute('aria-hidden', 'true');
  }

  // Le dé suit le doigt et s'incline dans le sens du glissement.
  function suivreDoigt() {
    $('de-plateau').style.translate = geste.dx + 'px ' + geste.dy + 'px';
    $('de3d').style.transform = inclinaison(INCLINAISON.x - geste.dy * 1.2, INCLINAISON.y + geste.dx * 1.2);
  }
  function relacherDe() {
    geste.id = null;
    var zone = $('de-plateau');
    zone.classList.remove('tenu');
    zone.style.translate = '';
    if (partie.deArme) $('de3d').style.transform = inclinaison(INCLINAISON.x, INCLINAISON.y);
  }
  function lancerAuDoigt() {
    var r = partie.regles, n = Math.hypot(geste.dx, geste.dy) || 1;
    var g = { dx: geste.dx, dy: geste.dy, ux: geste.dx / n, uy: geste.dy / n };
    if (n === 1 && !geste.dx && !geste.dy) { g.ux = 1; g.uy = 0; }
    geste.id = null; // le doigt peut rester appuyé : la suite du glissement est ignorée
    lancerDe(r.de, g);
  }
  (function () {
    var zone = $('de-plateau');
    zone.addEventListener('pointerdown', function (e) {
      if (!partie.deArme || partie.roule || (e.button || 0) > 0) return;
      geste.id = e.pointerId; geste.x0 = e.clientX; geste.y0 = e.clientY; geste.dx = 0; geste.dy = 0;
      try { zone.setPointerCapture(e.pointerId); } catch (x) { /* capture impossible : le glissement reste suivi sur le dé */ }
      zone.classList.add('tenu');
      e.preventDefault();
    });
    zone.addEventListener('pointermove', function (e) {
      if (geste.id !== e.pointerId) return;
      geste.dx = e.clientX - geste.x0; geste.dy = e.clientY - geste.y0;
      suivreDoigt();
      if (Math.hypot(geste.dx, geste.dy) >= seuilGeste()) lancerAuDoigt();
    });
    zone.addEventListener('pointerup', function (e) { if (geste.id === e.pointerId) relacherDe(); });
    zone.addEventListener('pointercancel', function (e) { if (geste.id === e.pointerId) relacherDe(); });
    zone.addEventListener('keydown', function (e) {
      if (!partie.deArme || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      lancerDe(partie.regles.de);
    });
  })();

  // Après le lancer : pause de lecture, puis joueur suivant (ou résultat de la partie).
  function enchainer() {
    var r = partie.regles;
    plusTard(function () {
      $('bandeau').hidden = true;
      $('de-plateau').hidden = true;
      function suite() {
        if (r.etape === 'suivant') { R.suivant(r); rendre(); }
        else if (r.etape === 'fin') montrerFin();
      }
      // v10.15 : si les formes volent encore, on attend la dernière arrivée (+ un court temps pour voir le résultat).
      if (envol) envol.apres = function () { plusTard(suite, 450); };
      else suite();
    }, PAUSE);
  }

  // Cartes où le joueur écrit lui-même sa réponse, corrigée par le jeu (calcul, v5.7).
  // Orthographe (v6.14) : nombre de lettres, de syllabes, consonnes, voyelles, lettres muettes s'écrivent aussi ;
  // « Réécrire le mot » s'écrit aussi depuis la v6.31 (dictée).
  function aSaisir(c) { return !!(c && (c.type === 'calcul' || c.type === 'conjugaison' || (c.type === 'savoir' && c.format === 'O') || (c.question && c.question.saisie))); }
  function estCarteSavoir(c) { return !!(c && c.type === 'savoir'); }
  function orthoSaisie(c) { return !!(c && c.question && c.question.saisie); }
  // Carte de grammaire (v6.54) : réponse touchée dans la carte (js/grammaire-carte.js), corrigée par le jeu.
  function estGram(c) { return !!(c && c.type === 'grammaire'); }
  // Moteur d'une telle carte : la grammaire, ou les phonèmes (v7.3, même affichage, mêmes gestes).
  function moduleGram(c) { return c && c.module === 'phonemes' ? PH : c && c.module === 'baby' ? window.Baby : G; }

  function montrerGram(c) {
    $('carte-titre').textContent = c.packNom;
    $('carte-consigne').textContent = c.consigne;
    $('carte-mot').hidden = true;
    $('carte-boutons').hidden = true;
    $('btn-voir-mot').hidden = true;
    $('btn-tableau').hidden = true;
    $('carte-tableau').hidden = true;
    var boite = $('carte-gram');
    boite.hidden = false;
    window.GrammaireCarte.afficher(c);
    // Baby jeux, réponse donnée (v10.18) : sur téléphone et tablette, le jeu se cache (css) et ne reste que le message.
    $('carte-piochee').classList.toggle('baby-repondue', c.module === 'baby' && c.reponseDonnee != null);
    var rep = $('carte-reponse');
    if (c.reponseDonnee == null) { rep.hidden = true; rep.className = 'carte-reponse'; return; }
    rep.hidden = false;
    rep.className = 'carte-reponse ' + (c.juste ? 'juste' : 'fausse');
    var sol = moduleGram(c).solution(c);
    // Baby jeux (v9.1) : correction courte et douce (jamais « tu as choisi … »).
    if (c.module === 'baby') { rep.textContent = (c.juste ? 'Bravo ! ' : 'Presque ! ') + sol; return; }
    if (c.jeu === 'relier' || c.jeu === 'trier') {
      rep.textContent = c.juste ? 'Bonne réponse ! ' + (c.jeu === 'trier' ? 'Tous les mots sont bien rangés.' : 'Toutes les paires sont justes.')
        : 'Ce n\u2019est pas ça : ' + c.reponseDonnee + '. ' + (c.jeu === 'trier' ? 'Les bonnes colonnes : ' : 'Les bonnes paires : ') + sol;
    } else if (c.jeu === 'phrase') {
      rep.textContent = c.juste ? 'Bonne réponse ! ' + sol : 'Ce n\u2019est pas ça. La bonne phrase : ' + sol;
    } else {
      rep.textContent = c.juste ? 'Bonne réponse ! ' + sol : 'Ce n\u2019est pas ça (tu as choisi « ' + c.reponseDonnee + ' »). ' + sol;
    }
  }
  // Réponse touchée : le jeu corrige, puis le bon dé se lance (après « J'ai compris » si c'est faux).
  function corrigerGram(reponse, texte) {
    var r = partie.regles, c = partie.carte;
    if (!r || r.etape !== 'repondre' || !estGram(c) || c.reponseDonnee != null) return;
    c.reponseDonnee = texte;
    c.juste = moduleGram(c).juste(c, reponse);
    c.attente = !c.juste;
    c.choisi = null;
    montrerGram(c);
    ajusterTour();
    R.repondre(r, c.juste);
    reagir(c.juste);
    rendre();
    lancerApresReaction();
  }

  // Carte d'orthographe à écrire : la consigne, le mot caché (« Voir le mot » l'aide), la case de réponse ;
  // après validation, le mot (lettres muettes surlignées) et la correction.
  function montrerOrthoSaisie(c) {
    var q = c.question, info = C.INFOS[c.mot];
    $('carte-consigne').textContent = Q.consigne(q, c.mot, info, c.params);
    $('carte-boutons').hidden = true; // pas de « Voir la réponse » : c'est le jeu qui corrige
    $('btn-tableau').hidden = true;
    $('carte-tableau').hidden = true;
    var saisie = $('carte-saisie'), champ = $('reponse-joueur'), rep = $('carte-reponse');
    var corrigee = c.reponseDonnee != null;
    saisie.hidden = corrigee;
    champ.setAttribute('inputmode', q.saisie === 'nombre' ? 'numeric' : 'text');
    pave(q.saisie === 'nombre' && !q.lettres); // v9.0 : réponse en nombre → pavé numérique
    champ.value = corrigee ? c.reponseDonnee : '';
    champ.disabled = corrigee;
    $('btn-valider-reponse').disabled = corrigee;
    champ.removeAttribute('aria-invalid');
    clavier(q.saisie === 'nombre' || q.lettres ? null : modeleOrtho(c)); // v9.3 : réponse en lettres → clavier à lettres
    $('carte-lettres').hidden = true;
    $('carte-mot').hidden = false;
    if (!corrigee && q.lettres) {
      // Mot mélangé (v6.52) : pas de case à écrire, des lettres à toucher.
      $('btn-voir-mot').hidden = true;
      saisie.hidden = true;
      rep.hidden = true; rep.className = 'carte-reponse';
      montrerLettres(c);
      return;
    }
    if (!corrigee && q.montrer) {
      // Lettre manquante, mot mélangé : le joueur voit le mot transformé ; « Voir le mot » donnerait la réponse.
      $('btn-voir-mot').hidden = true;
      var vu = $('carte-mot');
      vu.className = 'carte-mot montre';
      vu.textContent = q.montrer(c.mot, info, c.params);
      rep.hidden = true; rep.className = 'carte-reponse';
      return;
    }
    if (!corrigee) {
      $('btn-voir-mot').hidden = !!q.sansVoirMot; // dictée : voir le mot donnerait la réponse
      if (partie.vue === 'mot') montrerMotSeul(); else cacherMot();
      rep.hidden = true; rep.className = 'carte-reponse';
      return;
    }
    $('btn-voir-mot').hidden = true;
    var mot = $('carte-mot');
    mot.className = 'carte-mot';
    if (q.id === 'muettes') {
      mot.innerHTML = c.mot.split('').map(function (ch, i) {
        return info.muettes.indexOf(i) >= 0 ? '<span class="muette">' + ch + '</span>' : ch;
      }).join('');
    } else mot.textContent = c.mot;
    rep.hidden = false;
    rep.className = 'carte-reponse ' + (c.juste ? 'juste' : 'fausse');
    rep.textContent = c.juste ? 'Bonne réponse ! ' + q.reponse(c.mot, info, c.params)
      : 'Ce n\u2019est pas ça (tu as écrit « ' + c.reponseDonnee + ' »). La bonne réponse : ' + q.reponse(c.mot, info, c.params) + '.';
  }

  // Carte de calcul : la formule, la case de réponse ; après validation, la correction.
  function montrerCalcul(c) {
    var conj = c.type === 'conjugaison';
    var mot = $('carte-mot');
    if (conj) {
      // « Conjugue finir à l'indicatif imparfait : » puis le pronom et la case à remplir.
      $('carte-consigne').innerHTML = 'Conjugue <strong>' + c.verbe + '</strong> <span class="temps-carte">' + c.mode + ' · ' + c.tempsNom.toLowerCase() + '</span>';
      mot.className = 'carte-mot conj';
      mot.textContent = c.pronom + ' …';
    } else if (c.probleme) {
      // v9.0 : problème : l'énoncé seul (la formule n'apparaît qu'à la correction).
      $('carte-consigne').innerHTML = '<span class="probleme-theme">' + c.theme + '</span> ' + c.probleme;
      $('carte-consigne').className = 'carte-consigne probleme';
      mot.className = 'carte-mot calcul';
      mot.hidden = true;
      mot.textContent = '';
    } else {
      $('carte-consigne').textContent = 'Combien font :';
      mot.className = 'carte-mot calcul';
      // Une formule longue peut passer à la ligne, mais jamais entre un signe et le nombre qui le suit.
      mot.textContent = c.formule.replace(/ ([+−×÷]) /g, ' $1\u00a0') + '\u00a0= ?';
    }
    $('btn-voir-mot').hidden = true;
    $('carte-boutons').hidden = true;
    var saisie = $('carte-saisie'), champ = $('reponse-joueur');
    // Une fois la réponse corrigée, la case disparaît : la correction rappelle ce qui a été écrit (v6.2, gain de place).
    saisie.hidden = c.reponseDonnee != null;
    champ.setAttribute('inputmode', conj ? 'text' : 'decimal');
    pave(!conj); // v9.0 : pavé numérique pour le calcul et les problèmes
    var corrigee = c.reponseDonnee != null;
    champ.value = corrigee ? c.reponseDonnee : '';
    champ.disabled = corrigee;
    // v9.3 : conjugaison → clavier à lettres ; les cases suivent la forme attendue, sans le pronom (déjà écrit sur la carte).
    clavier(conj ? { modele: CL.tapable(V.formes(c.verbe, c.temps, c.personne)[0]) } : null);
    $('btn-valider-reponse').disabled = corrigee;
    champ.removeAttribute('aria-invalid');
    var rep = $('carte-reponse');
    var aide = $('btn-tableau');
    aide.hidden = true;
    $('carte-tableau').hidden = true;
    aide.setAttribute('aria-expanded', 'false');
    if (corrigee) {
      rep.hidden = false;
      rep.className = 'carte-reponse ' + (c.juste ? 'juste' : 'fausse');
      if (conj) {
        rep.textContent = c.juste ? 'Bonne réponse ! ' + c.bonne
          : 'Ce n\u2019est pas ça (tu as écrit « ' + c.reponseDonnee + ' »). La bonne réponse : ' + c.bonne + '.';
        // Réponse fausse : le « ? » montre la conjugaison complète de ce verbe à ce temps.
        if (!c.juste) {
          aide.hidden = false;
          aide.setAttribute('aria-label', 'Voir toute la conjugaison de ' + c.verbe + ' : ' + c.mode.toLowerCase() + ' ' + c.tempsNom.toLowerCase());
          $('carte-tableau').innerHTML = V.tableau(c.verbe, c.temps).map(function (l) {
            return '<li' + (l.personne === c.personne ? ' class="demande"' : '') + '>' + l.texte + '</li>';
          }).join('');
        }
      } else if (c.probleme) {
        // Problème : la correction donne la réponse et le calcul qui y mène.
        rep.textContent = c.juste ? 'Bonne réponse ! ' + c.resultatTexte + ' (' + c.formule + ' = ' + c.resultatTexte + ')'
          : 'Ce n\u2019est pas ça (tu as écrit « ' + c.reponseDonnee + ' »). La bonne réponse est ' + c.resultatTexte + ' : ' + c.formule + ' = ' + c.resultatTexte + '.';
      } else {
        rep.textContent = c.juste ? 'Bonne réponse ! ' + c.formule + ' = ' + c.resultatTexte
          : 'Ce n\u2019est pas ça (tu as écrit « ' + c.reponseDonnee + ' »). La bonne réponse est ' + c.formule + ' = ' + c.resultatTexte + '.';
      }
    } else { rep.hidden = true; rep.className = 'carte-reponse'; }
  }

  // « ? » : montre ou cache le tableau de conjugaison.
  function basculerTableau() {
    var t = $('carte-tableau'), b = $('btn-tableau');
    t.hidden = !t.hidden;
    b.setAttribute('aria-expanded', String(!t.hidden));
    ajusterTour(); // sur téléphone, l'encadré remonte sur le plateau pour montrer tout le tableau
  }

  // « OK » (ex-« Valider ») : la réponse écrite : le jeu la corrige, puis le bon dé se lance tout seul.
  function validerSaisie(e) {
    e.preventDefault();
    var r = partie.regles, c = partie.carte;
    if (!r || r.etape !== 'repondre' || !aSaisir(c)) return;
    var champ = $('reponse-joueur'), texte = champ.value.trim();
    var rep = $('carte-reponse');
    var conj = c.type === 'conjugaison', ortho = orthoSaisie(c);
    var illisible = estCarteSavoir(c) ? false : ortho ? !Q.lisible(c.question, texte) : (!conj && isNaN(K.lire(texte)));
    if (!texte || illisible) {
      rep.hidden = false;
      rep.className = 'carte-reponse alerte';
      rep.textContent = !texte ? ($('clavier').hidden ? 'Écris ta réponse dans la case.' : 'Touche les lettres de ta réponse.')
        : ortho ? ({ nombre: 'Écris un nombre, par exemple 5.', mot: 'Écris le mot en lettres.',
          article: C.INFOS[c.mot].elision ? 'Écris « un » ou « une ».' : 'Écris « le » ou « la ».' }[c.question.saisie] || 'Écris des lettres, par exemple : a, e.')
        : 'Écris un nombre, par exemple 12 ou 3,5.';
      champ.setAttribute('aria-invalid', 'true');
      champ.focus();
      return;
    }
    champ.blur(); // le clavier se referme : la carte rend la place au plateau et au dé (v6.13)
    corrigerReponse(texte);
  }

  // Corrige la réponse donnée (écrite, ou lettres placées pour le mot mélangé), puis lance le bon dé.
  function corrigerReponse(texte) {
    var r = partie.regles, c = partie.carte;
    if (estCarteSavoir(c)) { c.reponseDonnee = texte; corrigerSavoir(); return; }
    var conj = c.type === 'conjugaison', ortho = orthoSaisie(c);
    c.reponseDonnee = texte;
    c.juste = ortho ? Q.juste(c.question, texte, c.mot, C.INFOS[c.mot], c.params)
      : conj ? V.juste(texte, c.verbe, c.temps, c.personne) : K.juste(texte, c.resultat);
    // Réponse fausse (calcul ou conjugaison) : on attend « J'ai compris » avant de lancer le dé (v6.1).
    c.attente = !c.juste;
    if (ortho) { montrerOrthoSaisie(c); ajusterTour(); } else montrerCalcul(c);
    R.repondre(r, c.juste);
    reagir(c.juste);
    rendre();
    lancerApresReaction();
  }

  // ---------- Géographie et Histoire (v7.0) ----------
  // La carte est dessinée par js/savoirs-carte.js ; la question ouverte utilise la case de réponse commune.
  function montrerSavoir(c) {
    $('carte-consigne').textContent = c.consigne;
    $('carte-mot').hidden = true;
    $('carte-mot').textContent = '';
    $('carte-boutons').hidden = true;
    $('btn-voir-mot').hidden = true;
    $('btn-tableau').hidden = true;
    $('carte-tableau').hidden = true;
    var fait = c.reponseDonnee != null;
    if (c.format === 'O') {
      var champ = $('reponse-joueur');
      $('carte-saisie').hidden = fait;
      champ.setAttribute('inputmode', 'text');
      champ.setAttribute('autocapitalize', 'words');
      pave(attenduNombre(c)); // v9.0 : une année, un nombre → pavé numérique
      champ.value = fait ? c.reponseDonnee : '';
      champ.disabled = fait;
      clavier(attenduNombre(c) ? null : { modele: CL.tapable(SV.affiche(c.attendu)) }); // v9.3 : un nom → clavier à lettres
      $('btn-valider-reponse').disabled = fait;
      champ.removeAttribute('aria-invalid');
      var rep = $('carte-reponse');
      rep.hidden = !fait;
      rep.className = 'carte-reponse' + (fait ? (c.juste ? ' juste' : ' fausse') : '');
      rep.textContent = fait ? (c.juste ? 'Bonne réponse ! ' + c.bonne : 'Ce n\u2019est pas ça (tu as écrit « ' + c.reponseDonnee + ' »). La bonne réponse : ' + c.bonne + '.') : '';
    }
    window.SavoirsCarte.montrer(c, {
      change: sauver,
      repondu: corrigerSavoir,
      taille: ajusterTour
    });
  }
  // Réponse donnée : correction, réaction, puis le bon dé (ou, pour « Qui suis-je ? », les points sans dé).
  function corrigerSavoir() {
    var r = partie.regles, c = partie.carte;
    if (!r || r.etape !== 'repondre' || !estCarteSavoir(c)) return;
    c.juste = SV.juste(c);
    if (c.format === 'I') {
      // Qui suis-je ? (choix de l'utilisateur) : pas de dé ; 6 points au 1er indice… 1 point si c'est raté.
      c.attente = !c.juste;
      var avantQ = r.points, gainQ = SV.pointsIndices(c);
      R.gagner(r, gainQ);
      montrerSavoir(c);
      reagir(c.juste);
      var voleQ = retenirPoints(avantQ, gainQ);
      rendre();
      if (voleQ) lancerEnvol(gainQ);
      if (!c.attente) plusTard(enchainer, DUREE_REACTION);
      ajusterTour();
      return;
    }
    c.attente = !c.juste; // réponse fausse : « J'ai compris » avant le dé, le temps de lire la correction
    montrerSavoir(c);
    R.repondre(r, c.juste);
    reagir(c.juste);
    rendre();
    lancerApresReaction();
    ajusterTour();
  }

  // Affiche la carte piochée : la question tirée et le mot caché (ou la lettre affichée), avec la lecture vocale.
  // « Phrase d'exemple » (v6.40) : seulement après « Écouter », et si la carte a une phrase qui ne donne pas la réponse.
  function majPhrase() {
    var c = partie.carte;
    $('btn-phrase').hidden = !(c && c.ecoutee && window.Voix.disponible() && window.Voix.phraseExemple(c));
  }

  function montrerCarte(j) {
    var c = partie.carte;
    majPhrase();
    var box = $('carte-piochee');
    box.hidden = false;
    box.className = 'carte-piochee joueur-' + j.couleur;
    $('carte-saisie').hidden = true;
    $('carte-lettres').hidden = true;
    $('carte-gram').hidden = true;
    $('carte-mot').hidden = false;
    $('carte-consigne').className = 'carte-consigne';
    pave(false);
    clavier(null);
    $('reponse-joueur').setAttribute('autocapitalize', 'off');
    $('carte-savoir').hidden = true;
    if (estCarteSavoir(c)) { $('carte-titre').textContent = c.packNom; montrerSavoir(c); return; }
    if (estGram(c)) { montrerGram(c); return; }
    if (aSaisir(c) && !orthoSaisie(c)) {
      // Le titre de la carte = son thème seul, écrit gros (v6.27 : plus de « Carte n° … de … »).
      $('carte-titre').textContent = c.packNom;
      montrerCalcul(c);
      return;
    }
    $('carte-reponse').className = 'carte-reponse';
    $('carte-titre').textContent = c.packNom + (c.question ? ' · ' + c.question.nom : '');
    $('carte-consigne').textContent = c.lettre ? 'Quelle est cette lettre ?' : Q.consigne(c.question, c.mot, C.INFOS[c.mot], c.params);
    var mot = $('carte-mot');
    var boutons = $('carte-boutons'), voirMot = $('btn-voir-mot');
    $('carte-reponse').hidden = true;
    if (c.lettre) {
      mot.textContent = c.mot;
      mot.className = 'carte-mot lettre';
      boutons.hidden = true; voirMot.hidden = true;
    } else if (orthoSaisie(c)) {
      montrerOrthoSaisie(c);
    } else {
      cacherMot();
      boutons.hidden = false; voirMot.hidden = false;
    }
  }

  // ---------- Mot mélangé : placer les lettres (v6.52, choix de l'utilisateur sur la maquette A/B) ----------
  // En haut les lettres mélangées, en bas une case par lettre du mot. Toucher une lettre la place dans la
  // première case libre ; toucher une lettre placée la renvoie à sa place d'origine (le trou reste, la
  // prochaine lettre le bouche) ; « Tout remettre » les renvoie toutes. Mot complet → correction automatique.
  // c.placees[i] = numéro de la lettre mélangée posée dans la case i (ou null) : gardé avec la partie.
  var lettresEnCorrection = false;
  function lettresMelangees(c) { return c.params.melange.split(' '); }
  function lettresActives() {
    var c = partie.carte;
    return !!(c && c.question && c.question.lettres && c.reponseDonnee == null && !$('carte-lettres').hidden &&
      partie.regles && partie.regles.etape === 'repondre' && !lettresEnCorrection);
  }
  function montrerLettres(c) {
    var l = lettresMelangees(c);
    if (!Array.isArray(c.placees) || c.placees.length !== l.length) c.placees = l.map(function () { return null; });
    lettresEnCorrection = false;
    $('carte-mot').hidden = true;
    $('carte-lettres').hidden = false;
    dessinerLettres();
  }
  function dessinerLettres() {
    var c = partie.carte, l = lettresMelangees(c), p = c.placees, suivante = p.indexOf(null);
    var haut = $('lettres-melangees'), bas = $('lettres-reponse');
    haut.style.setProperty('--n', l.length);
    bas.style.setProperty('--n', l.length);
    // Lettre partie : une case vide en pointillés garde sa place.
    haut.innerHTML = l.map(function (ch, t) {
      return p.indexOf(t) >= 0 ? '<span class="lettre-trou" data-t="' + t + '" aria-hidden="true"></span>'
        : '<button type="button" class="lettre-tuile" data-t="' + t + '" aria-label="Placer la lettre ' + ch + '">' + ch + '</button>';
    }).join('');
    bas.innerHTML = p.map(function (t, i) {
      return t === null
        ? '<span class="lettre-case' + (i === suivante ? ' suivante' : '') + '" data-e="' + i + '"><span class="visually-hidden">Case ' + (i + 1) + ' vide</span></span>'
        : '<button type="button" class="lettre-case pleine" data-e="' + i + '" aria-label="Lettre ' + l[t] + ' en case ' + (i + 1) + ', toucher pour la retirer">' + l[t] + '</button>';
    }).join('');
    $('btn-remettre').disabled = p.every(function (t) { return t === null; });
  }
  // La lettre glisse de son ancienne place à la nouvelle (sauf si l'appareil demande moins d'animations).
  function glisserLettre(depuis, cible, ch) {
    if (!depuis || !cible || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var b = cible.getBoundingClientRect();
    var v = document.createElement('span');
    v.className = 'lettre-volante'; v.textContent = ch; v.setAttribute('aria-hidden', 'true');
    // Audit M3 : propriétés posées une à une (style.cssText est refusé par la CSP stricte du jeu).
    v.style.left = depuis.left + 'px'; v.style.top = depuis.top + 'px'; v.style.width = depuis.width + 'px'; v.style.height = depuis.height + 'px';
    v.style.fontSize = getComputedStyle(cible).fontSize;
    document.body.appendChild(v);
    cible.style.visibility = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      v.style.left = b.left + 'px'; v.style.top = b.top + 'px'; v.style.width = b.width + 'px'; v.style.height = b.height + 'px';
    }); });
    setTimeout(function () { v.remove(); cible.style.visibility = ''; }, 230);
  }
  function poserLettre(t) {
    if (!lettresActives()) return;
    var c = partie.carte, p = c.placees, i = p.indexOf(null);
    if (i < 0 || p.indexOf(t) >= 0) return;
    var avant = $('lettres-melangees').querySelector('[data-t="' + t + '"]');
    var depuis = avant && avant.getBoundingClientRect();
    p[i] = t;
    dessinerLettres();
    glisserLettre(depuis, $('lettres-reponse').querySelector('[data-e="' + i + '"]'), lettresMelangees(c)[t]);
    sauver();
    if (p.indexOf(null) < 0) {
      // Mot complet : correction automatique, le temps de voir la dernière lettre arriver.
      lettresEnCorrection = true;
      setTimeout(function () {
        lettresEnCorrection = false;
        if (partie.carte !== c || c.reponseDonnee != null) return;
        var l = lettresMelangees(c);
        corrigerReponse(c.placees.map(function (k) { return l[k]; }).join(''));
      }, 380);
    } else {
      var suite = $('lettres-melangees').querySelector('.lettre-tuile');
      if (suite && document.activeElement === document.body) suite.focus();
    }
  }
  function retirerLettre(i) {
    if (!lettresActives()) return;
    var c = partie.carte, t = c.placees[i];
    if (t == null) return;
    var avant = $('lettres-reponse').querySelector('[data-e="' + i + '"]');
    var depuis = avant && avant.getBoundingClientRect();
    c.placees[i] = null;
    dessinerLettres();
    var retour = $('lettres-melangees').querySelector('[data-t="' + t + '"]');
    glisserLettre(depuis, retour, lettresMelangees(c)[t]);
    if (document.activeElement === document.body && retour) retour.focus();
    sauver();
  }
  function toutRemettre() {
    if (!lettresActives()) return;
    var c = partie.carte;
    c.placees = c.placees.map(function () { return null; });
    dessinerLettres();
    var premiere = $('lettres-melangees').querySelector('.lettre-tuile');
    if (premiere) premiere.focus();
    sauver();
  }
  // Clavier d'ordinateur : taper une lettre la place (accents ignorés), Retour arrière retire la dernière.
  function sansAccent(ch) { return ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(); }
  function clavierLettres(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !lettresActives()) return;
    var cible = e.target;
    if (cible && /^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName)) return;
    if (document.querySelector('dialog[open]')) return;
    var c = partie.carte, p = c.placees;
    if (e.key === 'Backspace') {
      for (var i = p.length - 1; i >= 0; i--) if (p[i] !== null) { e.preventDefault(); retirerLettre(i); return; }
      return;
    }
    if (e.key.length !== 1 || !/\p{L}/u.test(e.key)) return;
    var k = sansAccent(e.key), l = lettresMelangees(c);
    for (var t = 0; t < l.length; t++) {
      if (p.indexOf(t) < 0 && sansAccent(l[t]) === k) { e.preventDefault(); poserLettre(t); return; }
    }
  }

  function cacherMot() {
    var mot = $('carte-mot');
    mot.className = 'carte-mot cache';
    mot.innerHTML = '<span aria-hidden="true">' + partie.carte.mot.replace(/[^\s'’-]/g, '•') + '</span><span class="visually-hidden">Mot caché</span>';
    $('carte-reponse').hidden = true;
    partie.vue = 'cache';
    majBoutonsCarte();
    ajusterTour();
  }

  // Textes des deux boutons selon ce qui est affiché : rien, le mot seul (aide) ou la réponse.
  function majBoutonsCarte() {
    var mot = $('btn-voir-mot'), rep = $('btn-voir');
    mot.querySelector('.btn-libelle').textContent = partie.vue === 'mot' ? 'Cacher le mot' : 'Voir le mot'; // garde l'icône d'œil
    mot.setAttribute('aria-expanded', String(partie.vue === 'mot'));
    rep.textContent = partie.vue === 'reponse' ? 'Cacher la réponse' : 'Voir la réponse';
    rep.setAttribute('aria-expanded', String(partie.vue === 'reponse'));
    sauver();
  }

  // Aide : le mot seul, sans la réponse.
  function montrerMotSeul() {
    var mot = $('carte-mot');
    mot.className = 'carte-mot';
    mot.textContent = partie.carte.mot;
    $('carte-reponse').hidden = true;
    partie.vue = 'mot';
    majBoutonsCarte();
    ajusterTour();
  }

  // Montre le mot (lettres muettes surlignées si c'est la question) et la réponse attendue.
  function montrerReponse() {
    var c = partie.carte, info = C.INFOS[c.mot], q = c.question;
    var mot = $('carte-mot');
    mot.className = 'carte-mot';
    if (q.id === 'muettes') {
      mot.innerHTML = c.mot.split('').map(function (ch, i) {
        return info.muettes.indexOf(i) >= 0 ? '<span class="muette">' + ch + '</span>' : ch;
      }).join('');
    } else mot.textContent = c.mot;
    var rep = $('carte-reponse');
    rep.textContent = q.id === 'ecrire' ? 'Compare avec ce qui a été écrit.' : 'Réponse : ' + q.reponse(c.mot, info);
    rep.hidden = false;
    partie.vue = 'reponse';
    majBoutonsCarte();
    ajusterTour();
  }

  function brancherCarte() {
    $('carte-saisie').addEventListener('submit', validerSaisie);
    // v9.0 : pavé numérique (chiffres, virgule, ⌫ dernier chiffre, C tout effacer).
    $('pave').addEventListener('click', function (e) {
      var b = e.target.closest('.touche'), champ = $('reponse-joueur');
      if (!b || champ.disabled) return;
      champ.value = touchePave(champ.value, b.dataset.touche);
      champ.removeAttribute('aria-invalid');
      var rep = $('carte-reponse');
      if (rep.classList.contains('alerte')) rep.hidden = true; // « Écris ta réponse… » disparaît dès qu'on tape
      // Ordinateur : le curseur reste dans la case (le clavier physique marche aussi). Écran tactile : pas de curseur.
      if (!window.matchMedia('(pointer: coarse)').matches) champ.focus({ preventScroll: true });
    });
    // Mot mélangé (v6.52) : lettres à toucher.
    $('lettres-melangees').addEventListener('click', function (e) {
      var b = e.target.closest('.lettre-tuile'); if (b) poserLettre(Number(b.dataset.t));
    });
    $('lettres-reponse').addEventListener('click', function (e) {
      var b = e.target.closest('.lettre-case.pleine'); if (b) retirerLettre(Number(b.dataset.e));
    });
    $('btn-remettre').addEventListener('click', toutRemettre);
    // Grammaire (v6.54) : les gestes sont dans js/grammaire-carte.js.
    window.GrammaireCarte.brancher($('carte-gram'), {
      carte: function () { return partie.carte; },
      actif: function () { return !!(partie.regles && partie.regles.etape === 'repondre'); },
      fini: corrigerGram,
      sauver: sauver
    });
    document.addEventListener('keydown', clavierLettres);
    // v9.3 : clavier à lettres (lettres proposées, é è ê, - ’, ⌫, Tout effacer, espace ; Valider envoie le formulaire).
    $('clavier').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cl]'), champ = $('reponse-joueur');
      if (!b || champ.disabled || !clavierEtat) return;
      changerReponse(CL.toucher(champ.value, b.dataset.cl, clavierEtat.max));
      if (!window.matchMedia('(pointer: coarse)').matches) champ.focus({ preventScroll: true });
    });
    // Ordinateur : le clavier physique écrit dans la case (cachée) ; on garde seulement les signes permis.
    $('reponse-joueur').addEventListener('input', function () {
      if (clavierEtat) changerReponse(this.value);
    });
    document.addEventListener('keydown', clavierPhysique);
    $('btn-tableau').addEventListener('click', basculerTableau);
    $('btn-voir-mot').addEventListener('click', function () { if (partie.vue === 'mot') cacherMot(); else montrerMotSeul(); });
    $('btn-voir').addEventListener('click', function () { if (partie.vue === 'reponse') cacherMot(); else montrerReponse(); });
    var ecouter = $('btn-ecouter');
    if (!window.Voix.disponible()) {
      ecouter.disabled = true;
      ecouter.title = 'La lecture à voix haute n\u2019est pas disponible sur cet appareil';
    }
    ecouter.addEventListener('click', function () {
      // v11.24 : une carte d'anglais fait entendre ses mots anglais avec la voix anglaise (sauf « Image → mot », qui les donnerait).
      var ca = partie.carte;
      if (ca && ca.matiere === 'anglais' && ca.jeuAnglais === 'image') window.Voix.lire(ca.consigne);
      else if (ca && ca.matiere === 'anglais' && ca.dire) window.Voix.direAnglais(ca.dire);
      else window.Voix.lire(estCarteSavoir(ca) ? window.SavoirsCarte.texteOral(ca) : window.Voix.texteCarte(ca));
      // v6.40 : une fois la carte écoutée, « Phrase d'exemple » apparaît à côté (si la carte en a une).
      if (partie.carte && !partie.carte.ecoutee) { partie.carte.ecoutee = true; majPhrase(); sauver(); ajusterTour(); }
    });
    $('btn-phrase').addEventListener('click', function () {
      var ph = window.Voix.phraseExemple(partie.carte);
      if (ph) window.Voix.lire(ph);
    });
  }

  // ---------- Tour de jeu sur téléphone (v6.2) ----------
  // Sur téléphone, la page ne défile pas : si le contenu du tour de jeu (carte, correction, tableau « ? »)
  // ne tient plus sous le plateau, l'encadré remonte sur le plateau. Il redescend dès que le contenu tient
  // (au tour suivant) et pendant que le dé roule, pour qu'on le voie.
  function ajusterTour() {
    var table = document.querySelector('.table'), tour = $('tour');
    if (!table) return;
    var r = partie.regles;
    var deEnCours = r && (r.etape === 'lancer' && !(partie.carte && partie.carte.attente) || r.etape === 'suivant' || r.etape === 'fin');
    table.classList.remove('tour-monte');
    if (deEnCours || $('ecran-plateau').hidden) return; // tous les écrans depuis la v6.8
    if (document.body.classList.contains('saisie-clavier')) return; // la carte occupe déjà tout l'écran visible (v6.13)
    if (document.body.classList.contains('question-plein')) return; // v9.0 : la question occupe déjà tout l'écran
    if (tour.scrollHeight <= tour.clientHeight + 1) return;
    // 13/12/2026 (paysage imposé) : sur écran tactile en paysage, le plateau reste à côté de la question tant que possible :
    // si le contenu tient en le réduisant jusqu'à 60 % (js/ajuste-ecran.js le fait, sauf carte géographique), l'encadré ne s'élargit pas.
    if (paysageTactile.matches && !tour.querySelector('.carte-geo') && tour.clientHeight / tour.scrollHeight >= 0.6) return;
    table.classList.add('tour-monte');
  }
  var paysageTactile = window.matchMedia('(pointer: coarse) and (min-aspect-ratio: 5/4)');
  window.addEventListener('resize', ajusterTour);
  window.addEventListener('resize', degagerDe);

  // Correction jamais coupée en bas (v10.21, demande du 18/11/2026) : quand la phrase de correction apparaît ou change
  // et que l'encadré du tour défile (téléphone bas), il descend jusqu'au bout : on voit la correction en entier.
  (function () {
    var rep = $('carte-reponse'), tour = $('tour');
    if (!rep || !tour || !window.MutationObserver) return;
    var attente = null;
    new MutationObserver(function () {
      if (rep.hidden || attente) return;
      attente = window.requestAnimationFrame(function () {
        attente = null;
        if (tour.scrollHeight > tour.clientHeight + 1) tour.scrollTop = tour.scrollHeight;
      });
    }).observe(rep, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true, characterData: true, subtree: true });
  })();

  // ---------- Pavé numérique (v9.0, demande du 16/11/2026) ----------
  // Toute réponse en nombre se tape sur le pavé de la carte : plus besoin du clavier du téléphone ni de l'ordinateur.
  // Sur écran tactile, la case ne fait plus apparaître le clavier du système (inputmode="none", Safari iOS 13 et plus,
  // Chrome Android) ; sur ordinateur, le clavier physique reste utilisable.
  function pave(oui) {
    $('pave').hidden = !oui;
    $('carte-saisie').classList.toggle('avec-pave', !!oui);
    if (oui && window.matchMedia('(pointer: coarse)').matches) $('reponse-joueur').setAttribute('inputmode', 'none');
  }
  // ---------- Clavier à lettres (v9.3, demande du 16/11/2026) ----------
  // Toute réponse écrite en lettres se donne en touchant les lettres proposées (js/clavier-lettres.js) :
  // une case par signe de la réponse attendue (lettre, espace, tiret, apostrophe), au moins 18 lettres proposées.
  // o = { modele: réponse tapable } ou { modele: null, base: lettres à proposer } (pas de cases : le / la / un / une).
  var clavierEtat = null;
  function clavier(o) {
    var box = $('clavier'), champ = $('reponse-joueur');
    clavierEtat = o || null;
    box.hidden = !o;
    $('carte-saisie').classList.toggle('avec-clavier', !!o);
    if (!o) return;
    clavierEtat.max = o.modele ? o.modele.length : 12;
    $('clavier-grille').innerHTML = CL.lettres(o.modele || o.base).map(function (l) {
      return '<button type="button" class="touche" data-cl="' + l + '">' + l.toUpperCase() + '</button>';
    }).join('');
    champ.setAttribute('autocapitalize', 'off');
    if (window.matchMedia('(pointer: coarse)').matches) champ.setAttribute('inputmode', 'none');
    majCases();
  }
  function majCases() {
    if (!clavierEtat) return;
    var champ = $('reponse-joueur'), el = $('cases-reponse');
    if (clavierEtat.modele) CL.dessinerCases(el, clavierEtat.modele, champ.value, !champ.disabled);
    else CL.dessinerLigne(el, champ.value, !champ.disabled);
    tailleCases();
  }
  // Largeur des cases : le mot le plus long (jusqu'à son tiret ou son espace) tient sur une ligne, 34 px au plus.
  function tailleCases() {
    var el = $('cases-reponse');
    if (!clavierEtat || !clavierEtat.modele || $('clavier').hidden) return;
    var long = Math.max.apply(null, clavierEtat.modele.match(/[^ \-\u2019]*[ \-\u2019]?/g).map(function (g) { return g.length; }));
    var dispo = (el.clientWidth || 300) - 12;
    el.style.setProperty('--case', Math.max(14, Math.min(34, Math.floor((dispo - 3 * (long - 1)) / Math.max(1, long)))) + 'px');
  }
  // La place du clavier change après coup (question en plein écran, écran carré : clavier à droite) : on remesure.
  if (window.ResizeObserver) new ResizeObserver(function () { tailleCases(); }).observe($('cases-reponse'));
  else window.addEventListener('resize', tailleCases);
  function changerReponse(v) {
    var champ = $('reponse-joueur');
    champ.value = CL.nettoyer(v, clavierEtat.max);
    champ.removeAttribute('aria-invalid');
    var rep = $('carte-reponse');
    if (rep.classList.contains('alerte')) rep.hidden = true; // « Touche les lettres… » disparaît dès qu'on touche
    majCases();
  }
  // Clavier physique quand la case n'a pas le curseur (ex. après un clic sur une lettre à l'écran) : il marche aussi.
  function clavierPhysique(e) {
    var champ = $('reponse-joueur');
    if (!clavierEtat || $('clavier').hidden || champ.disabled || e.ctrlKey || e.metaKey || e.altKey) return;
    var cible = e.target;
    if (cible && /^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName)) return;
    if (document.querySelector('dialog[open]')) return;
    var k = e.key, t = null;
    if (k === 'Backspace') t = 'retour';
    else if (k === 'Enter' || k === ' ') { if (cible && cible.tagName === 'BUTTON') return; if (k === 'Enter') { e.preventDefault(); $('carte-saisie').requestSubmit(); return; } t = 'espace'; }
    else if (k.length === 1 && CL.nettoyer(k)) t = CL.nettoyer(k);
    if (!t) return;
    e.preventDefault();
    changerReponse(CL.toucher(champ.value, t, clavierEtat.max));
  }
  // Cases de l'orthographe : le mot attendu ; les lettres à trouver (une case par lettre différente) ; le / la : pas de cases.
  function modeleOrtho(c) {
    var q = c.question, att = q.attendu(c.mot, C.INFOS[c.mot], c.params);
    if (q.saisie === 'article') return { modele: null, base: 'le la un une' };
    if (Array.isArray(att)) {
      var vues = [];
      att.forEach(function (l) { CL.sansAccent(CL.tapable(l)).split('').forEach(function (x) { if (/[a-z]/.test(x) && vues.indexOf(x) < 0) vues.push(x); }); });
      return { modele: vues.join('') };
    }
    return { modele: CL.tapable(att) };
  }

  // Une touche appliquée à la réponse en cours : « 0 » de tête remplacé, une seule virgule, 12 caractères au plus.
  function touchePave(v, t) {
    v = v || '';
    if (t === 'retour') return v.slice(0, -1);
    if (t === 'tout') return '';
    if (t === ',') return /[.,]/.test(v) ? v : (v || '0') + ',';
    if (v.length >= 12) return v;
    return v === '0' ? t : v + t;
  }
  // Question ouverte (Géographie, Histoire) dont la réponse est un nombre (une année…).
  function attenduNombre(c) {
    return String(c.attendu).split('|').every(function (a) { return /^\d+([.,]\d+)?$/.test(a.trim()); });
  }

  // ---------- Question en plein écran sur téléphone et tablette (v9.0, demande du 16/11/2026) ----------
  // Dès qu'une question apparaît, elle prend tout l'écran (plus de plateau) ; la correction reste en plein écran,
  // le plateau revient quand le dé se lance (choix de l'utilisateur). L'ordinateur garde le plateau à côté.
  // v10.18 (demande du 18/11/2026) : bonne réponse = le plateau revient tout de suite ; mauvaise = la correction et « J'ai compris » restent en plein écran.
  // 13/12/2026 (paysage imposé, proposition A) : un écran tactile en paysage garde le plateau à côté de la question, comme l'ordinateur ;
  // seuls les écrans tactiles presque carrés (téléphone 480 × 480) et les fenêtres étroites d'ordinateur passent la question en plein écran.
  var ecranPlein = window.matchMedia('(pointer: coarse) and (max-aspect-ratio: 5/4), (max-width: 899px) and (pointer: fine)');
  function majPlein() {
    var r = partie.regles, c = partie.carte;
    var question = !!(r && c && !$('ecran-plateau').hidden && !$('carte-piochee').hidden &&
      (r.etape === 'repondre' || (r.etape === 'lancer' && !partie.roule && c.attente) || ((r.etape === 'suivant' || r.etape === 'fin') && c.attente)));
    var oui = question && ecranPlein.matches;
    if (oui === document.body.classList.contains('question-plein')) return;
    document.body.classList.toggle('question-plein', oui);
    var table = document.querySelector('.table');
    if (oui && table) table.classList.remove('tour-monte');
    if (!oui) ajusterTour();
  }
  if (ecranPlein.addEventListener) ecranPlein.addEventListener('change', majPlein);

  // ---------- Saisie au clavier sur écran tactile (v6.13, lignes 106-107 du backlog) ----------
  // Quand le joueur écrit sa réponse, le clavier du téléphone couvre une bonne partie de l'écran.
  // La carte se pose alors par-dessus le plateau et occupe exactement la partie visible au-dessus
  // du clavier (API Visual Viewport) : rien n'est coupé en haut, rien n'est caché par le clavier,
  // la case de réponse est juste au-dessus du clavier. Le clavier refermé, tout revient en place.
  var tactile = window.matchMedia('(pointer: coarse)');
  var vv = window.visualViewport;
  // suivi : le curseur est dans la case ; clavierVu : le clavier est ouvert (zone visible réduite).
  // La carte ne passe en grand que si les deux sont vrais : un clavier physique (tablette) ne change rien.
  var saisie = { suivi: false, hauteurSansClavier: 0, clavierVu: false, minuteur: 0 };

  function hauteurVisible() { return vv ? vv.height : window.innerHeight; }

  // Zone visible de l'écran (au-dessus du clavier), reportée dans des variables CSS.
  function placerSaisie() {
    var h = hauteurVisible();
    var s = document.body.style;
    s.setProperty('--vv-haut', (vv ? vv.offsetTop : 0) + 'px');
    s.setProperty('--vv-h', h + 'px');
    // Très peu de hauteur (téléphone en paysage, clavier ouvert) : carte resserrée.
    document.body.classList.toggle('saisie-basse', h < 340);
  }

  // Met la carte en grand (ou la range) selon l'état du curseur et du clavier.
  function afficherSaisie() {
    var oui = saisie.suivi && saisie.clavierVu;
    var avant = document.body.classList.contains('saisie-clavier');
    if (oui) { document.querySelector('.table').classList.remove('tour-monte'); placerSaisie(); }
    if (oui === avant) return;
    document.body.classList.toggle('saisie-clavier', oui);
    if (!oui) { document.body.classList.remove('saisie-basse'); ajusterTour(); }
  }

  function doitSuivre() {
    var champ = $('reponse-joueur');
    return tactile.matches && document.activeElement === champ && !champ.disabled && !$('ecran-plateau').hidden;
  }

  function majSaisie() {
    clearTimeout(saisie.minuteur);
    var oui = doitSuivre();
    if (oui && !saisie.suivi) {
      saisie.hauteurSansClavier = window.innerHeight;
      saisie.clavierVu = hauteurVisible() < saisie.hauteurSansClavier * 0.85; // clavier déjà ouvert
    }
    saisie.suivi = oui;
    if (!oui) saisie.clavierVu = false;
    afficherSaisie();
  }

  // Le clavier s'ouvre ou se ferme : la zone visible change de taille.
  function clavierBouge() {
    if (!saisie.suivi) return;
    var ouvert = hauteurVisible() < saisie.hauteurSansClavier * 0.85;
    // Clavier refermé par le joueur (touche « retour » d'Android) : on rend le plateau.
    if (!ouvert && saisie.clavierVu) { saisie.clavierVu = false; $('reponse-joueur').blur(); afficherSaisie(); return; }
    saisie.clavierVu = ouvert;
    afficherSaisie();
  }

  // Entrée immédiate (le curseur arrive dans la case). Sortie différée : un toucher sur « OK »
  // ou « Écouter » déplace le focus, et le clic doit tomber sur le bouton visé, pas sur ce qui
  // apparaîtrait dessous si la carte se rangeait au même instant.
  function majSaisieBientot() { clearTimeout(saisie.minuteur); saisie.minuteur = setTimeout(majSaisie, 300); }
  document.addEventListener('focusin', function (e) { if (e.target === $('reponse-joueur')) majSaisie(); else majSaisieBientot(); });
  document.addEventListener('focusout', majSaisieBientot);
  if (vv) { vv.addEventListener('resize', clavierBouge); vv.addEventListener('scroll', clavierBouge); }
  else window.addEventListener('resize', clavierBouge);

  // ---------- Dés ----------
  // Durée du roulé du dé (ms). Les tests la raccourcissent avec window.AVENTURA_DUREE_DE.
  var DUREE_DE = typeof window.AVENTURA_DUREE_DE === 'number' ? window.AVENTURA_DUREE_DE : 1400;
  // Orientation du cube qui montre chaque face (face k = valeur FACES[type][k]).
  var ORIENTATIONS = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
  var CLASSES_FACES = ['avant', 'droite', 'arriere', 'gauche', 'haut', 'bas'];

  // Points d'une face (grille 3 × 3, cases données par js/des.js).
  function facePoints(valeur) {
    var cases = window.Des.POINTS[valeur], html = '';
    for (var k = 0; k < 9; k++) if (cases.indexOf(k) >= 0) html += '<i data-css="grid-area:' + (Math.floor(k / 3) + 1) + '/' + (k % 3 + 1) + '"></i>';
    return html;
  }

  // Construit le cube du dé demandé (FAIBLE : 1-1-2-2-3-3, FORT : 4-4-5-5-6-6).
  function construireCube(type) {
    var cube = $('de3d');
    cube.className = 'de3d de3d-' + type;
    cube.innerHTML = window.Des.FACES[type].map(function (v, k) {
      return '<span class="face face-' + CLASSES_FACES[k] + '" data-valeur="' + v + '">' + facePoints(v) + '</span>';
    }).join('') +
    // v11.28 : noyau opaque caché sous les faces — les coins arrondis ne laissent plus voir à travers aux sommets.
    CLASSES_FACES.map(function (c) { return '<span class="noyau noyau-' + c + '"></span>'; }).join('');
    if (window.StylesEnLigne) window.StylesEnLigne(cube); // audit M3 : points des faces (grid-area) posés tout de suite
    return cube;
  }

  // Lance le dé demandé par la règle : il roule sur le plateau, puis ses points s'ajoutent à l'équipe.
  // geste (v11.19) : { dx, dy, ux, uy } = glissement du doigt ; absent (clavier, tests) : le dé arrive du bord du plateau.
  function lancerDe(type, geste) {
    var r = partie.regles;
    if (r.etape !== 'lancer' || r.de !== type || partie.roule) return;
    if (partie.eval) { clearTimeout(minuteurDe); minuteurDe = null; suiteEval(); return; } // v10.49 : pas de dé, on passe à la question suivante
    clearTimeout(minuteurDe); minuteurDe = null; // lancé (par les tests) avant le lancer automatique
    partie.roule = true;
    var departCube = $('de3d').style.transform || 'rotateX(0deg) rotateY(0deg)'; // inclinaison du dé tenu au doigt
    desarmerDe();
    majPlein(); // v9.0 : le plateau revient pour le dé
    $('tour-actions').innerHTML = '';
    var v = window.Des.lancer(type);
    var faces = window.Des.FACES[type];
    // Une des faces qui portent cette valeur, au hasard.
    var possibles = [];
    faces.forEach(function (f, k) { if (f === v) possibles.push(k); });
    var k = possibles[Math.floor(Math.random() * possibles.length)];

    var zone = $('de-plateau'), cube = construireCube(type);
    zone.hidden = false;
    zone.dataset.valeur = v;
    $('de-gain').textContent = '';
    zone.style.top = ''; zone.style.left = ''; // repart de sa place d'origine (voir degagerDe)
    var fin = 'rotateX(' + (ORIENTATIONS[k][0] - 720) + 'deg) rotateY(' + (ORIENTATIONS[k][1] - 1080) + 'deg)';
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var anime = !(calme || DUREE_DE < 100 || !cube.animate);
    // v10.61 : vibration de 0,1 s au lancer. v11.19 : le son du dé tombe à la fin de l'animation (il se termine avec elle).
    if (window.Sons) { window.Sons.vibrer(100); window.Sons.jouer('de', { finDans: anime ? DUREE_DE : 0 }); }

    function poser() {
      cube.style.transform = fin;
      $('de-gain').textContent = '+' + v;
      zone.classList.add('pose');
      var avant = r.points;
      R.lancer(r, v);
      partie.roule = false;
      var vole = retenirPoints(avant, v); // v10.15 : les points s'envolent vers l'image avant d'être comptés
      rendre();
      if (vole) lancerEnvol(v); else impulsion();
      enchainer();
    }

    zone.classList.remove('pose');
    if (!anime) { poser(); return; }
    if (geste) {
      // Lancé au doigt : le dé part de là où le doigt l'a mené, file dans le sens du glissement, rebondit et se pose à sa place.
      var D = zone.offsetWidth || 60;
      zone.animate([
        { transform: 'translate(' + geste.dx + 'px, ' + geste.dy + 'px) scale(1.2)' },
        { transform: 'translate(' + Math.round(geste.dx + geste.ux * D * 1.8) + 'px, ' + Math.round(geste.dy + geste.uy * D * 1.8 - D * 0.4) + 'px) scale(1.05)', offset: 0.4 },
        { transform: 'translate(' + Math.round(-geste.ux * D * 0.5) + 'px, ' + Math.round(-geste.uy * D * 0.35) + 'px) scale(1)', offset: 0.72 },
        { transform: 'translate(0, 0) scale(1)' }
      ], { duration: DUREE_DE, easing: 'cubic-bezier(.2,.7,.3,1)' });
    } else {
      // Le dé arrive depuis le bord du plateau en roulant et en rebondissant, puis se pose.
      zone.animate([
        { transform: 'translate(-260%, -120%) scale(.7)' },
        { transform: 'translate(-90%, 10%) scale(1)', offset: 0.45 },
        { transform: 'translate(-30%, -25%) scale(1.05)', offset: 0.65 },
        { transform: 'translate(0, 0) scale(1)' }
      ], { duration: DUREE_DE, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    var anim = cube.animate([
      { transform: geste ? departCube : 'rotateX(0deg) rotateY(0deg)' },
      { transform: fin }
    ], { duration: DUREE_DE, easing: 'cubic-bezier(.15,.6,.25,1)' });
    anim.onfinish = poser;
  }

  // ---------- Défi du jour (v6.37) ----------
  // d : défi tiré par js/defis.js (aventure, aventuriers, matière et réglages). On remplit la préparation
  // comme si le joueur l'avait faite, puis on lance la partie. Les réglages d'avant sont gardés de côté
  // et reviennent après le défi (« Nouvelle partie »).
  function copie(x) { return JSON.parse(JSON.stringify(x)); }
  // « Qui joue ? » (v10.29) : demandé à chaque lancement d'un défi du jour, d'une partie rapide ou d'un mini-jeu (v10.41).
  // n places imposées par le défi ; on propose d'abord les joueurs de la dernière partie. « C'est parti » reste grisé tant
  // qu'une place est vide ; « Annuler » ne lance rien.
  function demanderJoueurs(n, suite) {
    var dlg = $('fenetre-joueurs'), ok = $('fenetre-joueurs-ok'), annuler = $('fenetre-joueurs-annuler');
    if (!dlg || !window.ChoixJoueurs) { suite(partie.profils.slice(0, n)); return; }
    var ids = profilsDuCompte().map(function (j) { return j.id; });
    // v11.74 : le joueur principal d'abord, puis les joueurs de la dernière partie (on peut toujours changer).
    var depart = departAvecPrincipal(partie.profils.filter(function (id) { return ids.indexOf(id) >= 0; }), n);
    if (!depart.length && ids.length) depart = [ids[0]];
    var ctl = window.ChoixJoueurs.creer($('fenetre-joueurs-choix'), {
      idBase: 'qui', fixe: n, slots: depart, surCreer: function () { dlg.close(); afficher('ecran-compte'); },
      surChangement: function (sl) { ok.disabled = !sl.every(Boolean); }
    });
    ok.disabled = !ctl.complet();
    function fermer() { ok.onclick = null; annuler.onclick = null; dlg.onclose = null; }
    ok.onclick = function () { if (!ctl.complet()) return; var sl = ctl.places(); fermer(); dlg.close(); suite(sl); };
    annuler.onclick = function () { fermer(); dlg.close(); };
    dlg.onclose = fermer;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  // Pose les joueurs choisis dans la partie (personnage = celui de leur profil).
  function poserProfils(sl) {
    partie.profils = sl.slice();
    for (var i = 0; i < sl.length; i++) { var j = profil(sl[i]); if (j && P.trouver(j.perso)) partie.choix[i] = j.perso; }
    if (choixJ) majChoixJoueurs();
  }
  function garderAvant() {
    if (!partie.defi && !partie.avantDefi) {
      partie.avantDefi = copie({ profils: partie.profils, aventure: (document.querySelector('input[name="aventure"]:checked') || {}).value,
        choix: partie.choix, matiere: partie.matiere, francais: partie.francais, maths: partie.maths, conj: partie.conj,
        packs: partie.packs, types: partie.types, orthoNiveau: partie.orthoNiveau, gram: partie.gram,
        parcours: partie.parcours, pret: partie.pret, suivi: partie.suivi, niveauProg: partie.niveauProg });
    }
  }
  // v10.36 (demande du 24/11/2026, backlog lignes 475 à 477) : le joueur n'a choisi que ses profils (ids : 1 = défi solo,
  // 2 à 4 = défi en équipe) ; d vient de Defis.genererJour (aventure et type). Les cartes de chaque joueur (matière, niveau)
  // sont tirées une par une dans carteDefi ; ici on prépare seulement l'orthographe, dont les mots sont pris dans le tas du
  // joueur, au niveau de son Français.
  function lancerDefi(d, ids) {
    var R2 = window.Rapide, DF = window.Defis, JO = window.Joueurs;
    partie.rapide = null;
    garderAvant();
    poserProfils(ids);
    document.querySelector('input[name="aventure"][value="' + d.aventure + '"]').checked = true;
    for (var i = 0; i < 4; i++) {
      var pr = ids[i] ? profil(ids[i]) : null;
      var o = R2.ortho(DF.niveauPourScore(pr ? JO.scoreMatiere(pr, 'francais') : 0), TOUS_TYPES);
      partie.matiere[i] = 'orthographe';
      partie.francais[i] = true;
      partie.maths[i] = R2.mathsTout('moyen');
      partie.conj[i] = R2.conjTout('moyen');
      partie.gram[i] = R2.gramTout('facile');
      partie.packs[i] = TOUS_PACKS.slice();
      partie.types[i] = o.types.length ? o.types.slice() : TOUS_TYPES.slice();
      partie.mots[i] = o.mots.slice();
    }
    partie.defi = { type: d.type, jour: d.jour, niveau: d.niveau, matiere: 'mixte', mixte: true };
    partie.parcours = [null, null, null, null]; // v10.38 : un défi a ses propres réglages (pas de « Suivre ma progression »)
    partie.etapePrepa = 3; partie.sousEtape = 'matiere'; partie.actif = 0;
    majDetail(); majAventuriers();
    lancerPartie();
  }
  // Carte du défi du jour pour le joueur j : matière tirée au hasard parmi les quatre, au niveau de ce joueur dans cette matière.
  function carteDefi(j) {
    var DF = window.Defis, id = partie.profils[j.index], pr = id ? profil(id) : null;
    var m = DF.MATIERES_DEFI[Math.floor(Math.random() * DF.MATIERES_DEFI.length)];
    return window.Rapide.carte([m], DF.niveauPourScore(pr ? window.Joueurs.scoreMatiere(pr, m) : 0), null, 'quiz');
  }
  // Après un défi : réglages d'avant remis en place, mots de tous niveaux.
  function quitterDefi() {
    if (!partie.defi && !partie.avantDefi && !partie.rapide) return;
    var a = partie.avantDefi;
    partie.rapide = null;
    partie.defi = null; partie.avantDefi = null; partie.mots = [null, null, null, null];
    if (!a) return;
    var av = a.aventure && document.querySelector('input[name="aventure"][value="' + a.aventure + '"]'); if (av) av.checked = true;
    partie.choix = a.choix; partie.matiere = a.matiere; partie.francais = a.francais; partie.maths = a.maths; partie.conj = a.conj;
    partie.packs = a.packs; partie.types = a.types;
    partie.profils = a.profils || [];
    if (choixJ) majChoixJoueurs();
    if (a.orthoNiveau) partie.orthoNiveau = a.orthoNiveau;
    if (a.gram) partie.gram = a.gram;
    ['parcours', 'pret', 'suivi', 'niveauProg'].forEach(function (cle) { if (a[cle]) partie[cle] = a[cle]; });
  }

  // ---------- Évaluation d'une matière (v10.49, demande du 24/11/2026, backlog lignes 512 à 517) ----------
  // Bouton « Évaluer » en face de chaque matière d'un profil (Mon compte → Statistiques) : 10 questions de la matière, sans plateau
  // (le plateau est caché, la partie « Suivre ma progression » sert de support), dont le niveau 1 à 100 suit les réponses
  // (js/evaluation.js). Ni étoiles, ni statistiques, ni point de niveau : seulement la progression trouvée, donnée au profil.
  // Tirée à chaque question parmi les sous-matières de la matière, au niveau demandé (même tirage que « Suivre ma progression »).
  function carteEval(j) {
    // v11.31 : piocherUnique (questions déjà posées) peut redemander une carte pour la même question : on ne compte pas une
    // question de plus (sinon l'évaluation sautait un numéro, et la question sautée restait sans réponse).
    var et = partie.eval.etat;
    if (et.niveaux.length > et.resultats.length) et.niveaux.pop();
    var niv = window.Evaluation.poser(partie.eval.etat), serie = window.Evaluation.serieDe(partie.eval.etat);
    partie.eval.niveau = niv;
    for (var essai = 0; essai < 40; essai++) {
      // v11.33 : en Anglais, les sous-matières d'une série alternent (Vocabulaire, Orthographe, Vocabulaire… ; hypothèse à valider).
      var permis = serie.subs;
      if (partie.eval.etat.matiere === 'anglais' && permis.length > 1) permis = [permis[(window.Evaluation.rangDansSerie(partie.eval.etat) - 1) % permis.length]];
      var cs = carteSuivie(0, niv, permis), c = null; // v11.15 : seulement les sous-matières de la série en cours
      if (cs.carte) c = cs.carte;
      else if (cs.calcul) c = carteCalculProgression(cs.calcul, cs.probleme);
      else if (cs.progression) c = carteFrancaisProgression(j, cs.sous.s, cs.progression);
      if (c && c.format !== 'I') return c; // « Qui suis-je ? » n'a pas de dé : écartée
    }
    return null;
  }
  // En-tête de l'évaluation : matière, série en cours, numéro de la question et une pastille par question (v11.15 : séries de 5).
  function enteteEval() {
    var E = window.Evaluation, e = partie.eval, n = E.numero(e.etat) + 1, tot = E.nbQuestions(e.etat);
    $('eval-titre').textContent = 'Évaluation · ' + e.nomMatiere + ' · ' + e.nomJoueur;
    $('eval-compte').textContent = 'Question ' + n + ' sur ' + tot + ' · ' + E.serieDe(e.etat, n).nom + ' (' + E.rangDansSerie(e.etat, n) + '/' + E.PAR_SERIE + ')';
    var h = '';
    for (var k = 0; k < tot; k++) h += '<i class="' + (k < n - 1 ? 'fait' : k === n - 1 ? 'en-cours' : '') + (k > 0 && k % E.PAR_SERIE === 0 ? ' debut-serie' : '') + '"></i>';
    $('eval-pastilles').innerHTML = h;
    $('eval-entete').hidden = false;
  }
  function lancerEvaluation(idProfil, matiereId) {
    var J = window.Joueurs, m = J.matiere(matiereId), pr = profil(idProfil);
    if (!m || !pr) return;
    annulerMinuteurs();
    // D'abord marquer l'évaluation (plus aucune sauvegarde), puis effacer l'ancienne : un rechargement repart de l'accueil.
    partie.vues = {}; // une évaluation est une partie : aucune question déjà posée
    partie.eval = { etat: window.Evaluation.nouvelle(matiereId), matiere: matiereId, nomMatiere: m.nom, profil: idProfil, nomJoueur: pr.nom, niveau: null };
    try { sessionStorage.removeItem(CLE); } catch (e) { /* rien */ }
    partie.rapide = null; partie.defi = null; partie.avantDefi = null; partie.modif = false;
    partie.mots = [null, null, null, null];
    poserProfils([idProfil]);
    partie.parcours = ['suivre', null, null, null]; partie.pret = [true, false, false, false];
    partie.suivi = [matiereId, null, null, null];
    $('ecran-plateau').classList.add('mode-eval');
    lancerPartie();
  }
  // Après une réponse (bonne : la réaction passe ; fausse : « J'ai compris ») : on note le résultat, puis question suivante ou bilan.
  function suiteEval() {
    var E = window.Evaluation, e = partie.eval, r = partie.regles;
    E.repondre(e.etat, r.de === 'fort');
    if (E.terminee(e.etat)) { finEval(); return; }
    var id = r.id;
    partie.regles = R.nouvellePartie(1, 9999);
    partie.regles.id = id;
    partie.carte = null; partie.vue = 'cache'; partie.roule = false;
    $('carte-piochee').hidden = true;
    rendre({ sansDeplacement: true });
  }
  function quitterEval() {
    window.Confirmer({ titre: 'Quitter l’évaluation ?', texte: 'Rien ne sera enregistré : ta progression reste comme elle est.', oui: 'Oui, quitter' }).then(function (oui) { if (oui) retourAccueil(); });
  }
  // Bilan : la progression trouvée, ce qui monte tout seul, et pour chaque sous-matière déjà plus haute le choix « garder » ou « prendre ».
  function finEval() {
    var E = window.Evaluation, J = window.Joueurs, e = partie.eval, c = J.compteDeLaPage(), pr = c && J.trouver(c.etat, e.profil), m = J.matiere(e.matiere);
    annulerMinuteurs();
    if (!pr) { retourAccueil(); return; }
    var series = E.resultatsSeries(e.etat), actuels = {}, plan = [];
    m.subs.forEach(function (s) { actuels[s.id] = J.score(pr, m.id, s.id); });
    // Un niveau par série, donné à toutes ses sous-matières (v11.15).
    series.forEach(function (sr) {
      var subs = m.subs.filter(function (x) { return sr.subs.indexOf(x.id) >= 0; });
      sr.plan = E.plan(actuels, subs, sr.niveau);
      plan = plan.concat(sr.plan);
    });
    function esc(t) { return String(t).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); }
    $('eval-fin-texte').textContent = 'Tu as réussi ' + E.reussies(e.etat) + (E.reussies(e.etat) > 1 ? ' questions' : ' question') + ' sur ' + E.nbQuestions(e.etat) + ' en ' + e.nomMatiere + '.';
    var h = '';
    series.forEach(function (sr) {
      if (sr.subs.length > 1) h += '<li class="serie"><span>' + esc(sr.nom) + '</span><strong>niveau ' + sr.niveau + ' sur 100</strong></li>'; // une série à plusieurs sous-matières a son titre
      sr.plan.forEach(function (p) {
        if (p.action === 'monte') h += '<li class="monte"><span>' + esc(p.nom) + '</span><strong>' + p.actuel + ' → ' + p.propose + '</strong></li>';
        else if (p.action === 'egal') h += '<li><span>' + esc(p.nom) + '</span><strong>' + p.actuel + ' (inchangé)</strong></li>';
        else h += '<li class="demande"><fieldset><legend>' + esc(p.nom) + ' : tu es déjà à ' + p.actuel + '</legend>' +
          '<label><input type="radio" name="eval-' + p.id + '" value="garder" checked> Garder ' + p.actuel + '</label>' +
          '<label><input type="radio" name="eval-' + p.id + '" value="prendre"> Passer à ' + p.propose + '</label></fieldset></li>';
      });
    });
    $('eval-fin-liste').innerHTML = h;
    $('eval-fin-ok').onclick = function () {
      window.Blasons.surveiller([e.profil], function () { plan.forEach(function (p) {
        if (p.action === 'monte') J.ajouterPoints(c.etat, e.profil, m.id, p.id, p.propose - p.actuel);
        else if (p.action === 'demande') {
          var ch = $('eval-fin-liste').querySelector('input[name="eval-' + p.id + '"]:checked');
          if (ch && ch.value === 'prendre') J.fixerScore(c.etat, e.profil, m.id, p.id, p.propose);
        }
      }); });
      J.enregistrer();
      $('eval-fin').close();
      // v11.79 : sans rechargement, on va droit sur Mon compte, statistiques du joueur ouvertes (avant : au chargement, v10.49).
      var profil = e.profil;
      accueilSansRecharger(0);
      if (window.JoueursEcran && window.JoueursEcran.ouvrirStats) window.JoueursEcran.ouvrirStats(profil);
      afficher('ecran-compte');
    };
    $('eval-fin-non').onclick = function () { $('eval-fin').close(); retourAccueil(); };
    $('eval-fin').showModal();
  }
  $('btn-eval-quitter').addEventListener('click', quitterEval);

  // Partie rapide : retirée le 24/11/2026 (demande de l'utilisateur, backlog ligne 519). Son tirage de cartes (js/rapide.js) sert encore
  // au défi du jour ; l'écran, le lancement et « Modifier les choix » de la partie rapide n'existent plus.

  // ---------- Fin de partie ----------
  function montrerFin() {
    var r = partie.regles, av = partie.aventure;
    var ok = R.reussie(r);
    noterNiveauxProfils(r);
    montrerFinJoueurs(r);
    $('fin-icone').textContent = ok ? '🏆' : '🌋';
    $('fin-titre').textContent = ok ? 'Aventure réussie !' : 'Aventure manquée…';
    $('fin-texte').textContent = 'L’équipe a ' + av.objet.participe + ' ' + A.quantite(av, r.points) + ', il en fallait ' + r.objectif + '. ' +
      (ok ? 'Bravo, vous avez tous réussi l’aventure ' + av.nom + ' !' : 'Vous ferez mieux la prochaine fois !');
    $('fin').className = 'fin ' + (ok ? 'gagne' : 'perdu');
    // Fin d'une partie rapide (v6.45) : pas de retour aux choix, seulement « Recommencer la partie » ou « Retour à l'accueil ».
    $('btn-rejouer').textContent = partie.rapide ? 'Recommencer la partie' : 'Rejouer cette aventure';
    $('btn-nouvelle').textContent = partie.rapide ? 'Retour à l’accueil' : 'Nouvelle partie';
    $('btn-fin-accueil').hidden = !!partie.rapide; // v7.1 : 3e bouton, sauf partie rapide (déjà « Retour à l'accueil »)
    // Étoiles gagnées (v6.36) : toute aventure gagnée rapporte ce que l'équipe a récolté (triplé pour un défi du jour).
    if (window.Recompenses) {
      // v10.30 (backlog ligne 454) : chacun reçoit les étoiles qu'il a lui-même récoltées (en solo : tout ce qui est récolté).
      var ptsJ = pointsParJoueur(r);
      window.Recompenses.finDePartie({ regles: r, aventure: av, gagnee: ok, defi: partie.defi ? partie.defi.type : null,
        joueurs: partie.joueurs.map(function (j, i) { return { profil: j.profil || null, nom: j.nom, unites: r.nbJoueurs < 2 ? r.points : Math.max(0, ptsJ[i] || 0) }; }) });
      sauver();
    }
    $('fin').showModal();
  }
  $('btn-rejouer').addEventListener('click', function () { $('fin').close(); lancerPartie(); });
  $('btn-nouvelle').addEventListener('click', function () {
    $('fin').close();
    if (partie.rapide) { accueilApresFin(); return; } // partie rapide (v6.45) : retour à l'accueil, la partie est effacée
    annulerMinuteurs(); partie.modif = false; quitterDefi();
    partie.parcours = [null, null, null, null]; partie.pret = [false, false, false, false]; // v10.36 : chacun se prépare de nouveau
    preparer(1);
  });
  // v7.1 : la partie est finie, on revient à l'accueil sans confirmation (rien n'est perdu : étoiles déjà comptées).
  $('btn-fin-accueil').addEventListener('click', function () { $('fin').close(); accueilApresFin(); });
  // v9.8 (17/11/2026) : en revenant à l'accueil après une partie gagnée, les étoiles gagnées s'envolent du centre
  // de l'écran vers le compteur (v10.30 : vers le bouton du compte, l'accueil ne montre plus de nombres) (js/recompenses.js → animerGain). La page se recharge : on note le gain dans
  // l'onglet (sessionStorage) pour que l'accueil le retrouve. « Rejouer » ou « Nouvelle partie » : pas d'animation,
  // les étoiles sont déjà dans le compte depuis l'affichage du résultat.
  function accueilApresFin() {
    var r = partie.regles, rc = r && r.recompense;
    var n = rc && R.reussie(r) && window.Recompenses ? window.Recompenses.gainTotal(rc) : 0;
    // v10.3 : s'ajoute aux étoiles déjà en attente (coffre ouvert sur l'écran de fin) : un seul envol pour le tout.
    // v11.78 : plus de rechargement, l'envol est annoncé directement (Recompenses.annoncerGain cumule ce qui attend déjà).
    accueilSansRecharger(n);
  }

  // ---------- Sauvegarde de la partie (stockage de session) ----------
  // sessionStorage : « survit aux rechargements et restaurations de la page ; fermer l'onglet efface les données »
  // (MDN, Window.sessionStorage). Les objets (aventure, aventuriers, questions) sont enregistrés par leur identifiant.
  var CLE = 'ludoaventura-partie';
  var PAGES_ACCUEIL = ['ecran-mode', 'ecran-coffres', 'ecran-minijeux', 'ecran-minijeu']; // écrans ouverts depuis l'accueil (v6.36 ; v10.36 : plus d'écran du défi, c'est une fenêtre)
  var pretASauver = false; // pas de sauvegarde pendant la construction initiale de la page

  function carteVersDonnees(c) {
    if (!c) return null;
    var d = {};
    for (var k in c) d[k] = c[k];
    d.question = c.question ? c.question.id : null;
    return d;
  }
  function donneesVersCarte(d) {
    if (!d) return null;
    d.question = d.question ? Q.trouver(d.question) : null;
    return d;
  }

  function sauver() {
    if (!pretASauver || partie.eval) return; // v10.49 : une évaluation interrompue (rechargement) n'est pas reprise
    var avRadio = document.querySelector('input[name="aventure"]:checked');
    var d = {
      ecran: partie.ecran || 'ecran-accueil',
      nb: nbChoisi(), profils: partie.profils, mode: partie.mode, prepaV: 3, // prepaV 3 : parcours « Suivre ma progression » / « Personnaliser » (v10.36)
      parcours: partie.parcours, pret: partie.pret, suivi: partie.suivi, niveauProg: partie.niveauProg,
      aventure: avRadio ? avRadio.value : partie.aventure.id,
      choix: partie.choix, packs: partie.packs, types: partie.types, actif: partie.actif,
      matiere: partie.matiere, francais: partie.francais, maths: partie.maths, conj: partie.conj,
      etapePrepa: partie.etapePrepa, sousEtape: partie.sousEtape, modif: !!partie.modif,
      mots: partie.mots, orthoNiveau: partie.orthoNiveau, gram: partie.gram, phon: partie.phon, defi: partie.defi, avantDefi: partie.avantDefi || null, rapide: partie.rapide,
      savoirs: partie.savoirs, baby: partie.baby
    };
    if (partie.regles && partie.joueurs.length) {
      d.jeu = {
        aventure: partie.aventure.id, objectif: partie.objectif, regles: partie.regles,
        joueurs: partie.joueurs.map(function (j) { return { id: j.aventurier.id, nom: j.nom, profil: j.profil || null, sousMat: j.sousMat || null, sous: j.sous || null, tas: j.tas.map(carteVersDonnees) }; }),
        carte: carteVersDonnees(partie.carte), vue: partie.vue || 'cache', etapesVues: partie.etapesVues || 0, vues: partie.vues
      };
    }
    try { sessionStorage.setItem(CLE, JSON.stringify(d)); } catch (e) { /* stockage indisponible : la partie reste en mémoire */ }
  }

  // Reprend la partie sauvegardée dans l'onglet (rechargement, retour sur la page…). Renvoie vrai si c'est le cas.
  function reprendre() {
    var d;
    try { d = JSON.parse(sessionStorage.getItem(CLE) || 'null'); } catch (e) { d = null; }
    // Écrans des étoiles (v6.36) : ils s'ouvrent depuis l'accueil, on y revient.
    if (!d || !d.ecran || d.ecran === 'ecran-accueil' || PAGES_ACCUEIL.indexOf(d.ecran) >= 0) return false;
    try {
      // Préparation : nombre de joueurs, aventure, aventuriers et réglages des cartes.
      // Sauvegarde d'avant la v10.29 (préparation en 4 étapes, sans profils) : on repart de l'accueil.
      if (d.prepaV !== 3) { try { sessionStorage.removeItem(CLE); } catch (e3) { /* rien */ } return false; }
      partie.profils = Array.isArray(d.profils) ? d.profils : [];
      partie.mode = d.mode === 'solo' ? 'solo' : 'multi'; // v11.5 ; sauvegarde plus ancienne : Multijoueur (comme avant)
      if (choixJ) choixJ.fixer(partie.mode === 'solo' ? 1 : 0);
      // v10.36 : parcours de chaque joueur (suivre / personnaliser), préparation finie ou non, matière suivie, niveau 1 à 10.
      ['parcours', 'pret', 'suivi', 'niveauProg'].forEach(function (cle) { if (Array.isArray(d[cle]) && d[cle].length === 4) partie[cle] = d[cle]; });
      var av = document.querySelector('input[name="aventure"][value="' + d.aventure + '"]');
      if (av) av.checked = true;
      partie.choix = d.choix; partie.packs = d.packs.map(function (l) { return l.filter(function (id) { return TOUS_PACKS.indexOf(id) >= 0; }); }); partie.types = d.types.map(function (l) { return l.filter(function (id) { return TOUS_TYPES.indexOf(id) >= 0; }); }); partie.actif = d.actif || 0;
      partie.etapePrepa = d.etapePrepa || 1;
      if (choixJ) majChoixJoueurs();
      partie.sousEtape = d.sousEtape || 'matiere';
      partie.modif = !!(d.modif && d.jeu); // « Modifier les choix » en cours : la partie attend d'être reprise
      partie.mots = d.mots || partie.mots;
      // Sauvegarde d'avant la v6.50 : niveau d'orthographe Facile.
      partie.orthoNiveau = (d.orthoNiveau || partie.orthoNiveau).map(function (n) { return window.Defis.ORTHO[n] ? n : 'facile'; });
      // Grammaire (v6.54) : sauvegarde d'avant → tout coché, niveau Facile.
      if (d.gram) partie.gram = d.gram.map(function (g) {
        return { niveau: G.niveauValide(g && g.niveau), jeux: ((g && g.jeux) || []).filter(function (id) { return TOUS_JEUX.indexOf(id) >= 0; }) };
      });
      // Phonèmes (v7.3) : seuls les sons, catégories et jeux qui existent encore.
      if (d.phon) partie.phon = d.phon.map(function (x) {
        x = x || {};
        return { categories: (x.categories || []).filter(function (id) { return PH.CATEGORIES.some(function (c) { return c.id === id; }); }),
          sons: (x.sons || []).filter(function (id) { return PH.SONS[id]; }),
          jeux: (x.jeux || []).filter(function (id) { return TOUS_JEUX_PH.indexOf(id) >= 0; }) };
      });
      partie.defi = d.jeu ? d.defi || null : null;
      partie.avantDefi = d.avantDefi || null;
      partie.rapide = d.jeu ? d.rapide || null : null;
      if (d.savoirs) partie.savoirs = d.savoirs.map(savoirComplet);
      if (Array.isArray(d.baby) && d.baby.length === 4) partie.baby = d.baby.map(function (x) { return BB.reglagesMatiereValides(x); }); // v10.41
      if (d.matiere) {
        partie.matiere = d.matiere.map(function (m) { return MATIERES.indexOf(m) >= 0 ? m : null; });
        partie.francais = d.francais || partie.francais;
        partie.maths = d.maths || partie.maths;
        partie.conj = (d.conj || partie.conj).map(function (c) {
          // Sauvegarde d'avant la v6.0 : les modes se déduisent des temps choisis.
          if (!c.modes) c.modes = c.temps.map(function (t) { return t.split('.')[0]; }).filter(function (m, k, l) { return l.indexOf(m) === k; });
          return c;
        });
      } else {
        // Sauvegarde d'avant la v5.7 : un joueur qui avait des packs jouait en orthographe.
        partie.matiere = partie.packs.map(function (l) { return l.length ? 'orthographe' : null; });
        partie.francais = partie.matiere.map(function (m) { return !!m; });
      }
      majDetail();
      majAventuriers();

      if (d.jeu) {
        var g = d.jeu;
        partie.aventure = A.trouver(g.aventure);
        partie.nbJoueurs = g.joueurs.length;
        partie.objectif = g.objectif;
        partie.regles = g.regles;
        partie.joueurs = g.joueurs.map(function (s, i) {
          var perso = P.trouver(s.id), pf = s.profil && profil(s.profil);
          return { nom: pf ? pf.nom : (s.nom || perso.nom), aventurier: perso, profil: s.profil || null, sousMat: s.sousMat || null, sous: s.sous || null, couleur: COULEURS[i], index: i, tas: s.tas.map(donneesVersCarte) };
        });
        partie.carte = donneesVersCarte(g.carte);
        partie.etapesVues = g.etapesVues;
        partie.vues = g.vues || {}; // parties sauvegardées avant cette version : on repart sans mémoire
        preparerPlateau(false);
      }
      if (d.ecran !== 'ecran-plateau' || !d.jeu) {
        if (d.jeu) partie.vue = d.jeu.vue;
        afficher(d.ecran);
        montrerEtape(partie.etapePrepa); // même écran de la préparation, même joueur
        return true;
      }
      montrerEtape(partie.etapePrepa);

      reprendreLePlateau(d.jeu.vue);
      return true;
    } catch (e) {
      // Sauvegarde illisible (ancienne version du jeu…) : on repart de l'accueil.
      try { sessionStorage.removeItem(CLE); } catch (e2) { /* rien */ }
      return false;
    }
  }


  // Plateau : on reprend l'étape en cours. Une animation interrompue (dé, pause de lecture) est rejouée ou terminée.
  // vue : ce qui était ouvert sur la carte (« cache », « mot » ou « reponse »).
  function reprendreLePlateau(vue) {
    var r = partie.regles;
    afficher('ecran-plateau');
    if (r.etape === 'suivant') R.suivant(r); // les points étaient déjà comptés : on passe au joueur suivant
    var j = partie.joueurs[r.joueur];
    if ((r.etape === 'repondre' || r.etape === 'lancer') && partie.carte) {
      partie.vue = vue || 'cache'; // orthographe écrite : « Voir le mot » reste ouvert après un rechargement
      montrerCarte(j);
      if (!partie.carte.lettre && !aSaisir(partie.carte) && !estGram(partie.carte)) {
        if (vue === 'mot') montrerMotSeul(); else if (vue === 'reponse') montrerReponse();
      }
    } else $('carte-piochee').hidden = true;
    rendre();
    if (r.etape === 'lancer') lancerApresReaction();
    if (r.etape === 'fin') montrerFin();
  }

  // ---------- Menu de la partie (v6.22) ----------
  // « Redémarrer partie » : même préparation, on recommence à zéro.
  // « Modifier les choix » : retour à la préparation (tous les choix gardés), puis « Reprendre la partie »
  //   la continue là où elle en était, avec les nouveaux réglages.
  // « Retour à l'accueil » : la partie est arrêtée et tout repart de zéro.
  function ouvrirMenu() {
    if (partie.eval) { quitterEval(); return; } // v10.49 : pas de menu de partie pendant une évaluation
    if (!$('menu-partie').open) { montrerChoix(); $('menu-partie').showModal(); }
  }
  // Le menu montre ses 3 choix, ou la question de confirmation (v6.25, choix de l'utilisateur).
  var aConfirmer = null;
  function montrerChoix() {
    aConfirmer = null;
    $('menu-confirmer').hidden = true;
    $('menu-partie').querySelector('.menu-actions').hidden = false;
    $('menu-titre').textContent = 'Menu';
  }
  function demanderConfirmation(titre, texte, oui, action) {
    aConfirmer = action;
    $('menu-titre').textContent = titre;
    $('menu-confirmer-texte').textContent = texte;
    $('btn-confirmer-oui').textContent = oui;
    $('menu-partie').querySelector('.menu-actions').hidden = true;
    $('menu-confirmer').hidden = false;
    $('btn-confirmer-non').focus();
  }
  // Crédits (v7.0) : sources libres (drapeaux, cartes) et leurs licences.
  $('btn-credits').addEventListener('click', function () { $('credits').showModal(); });
  $('btn-credits-ok').addEventListener('click', function () { $('credits').close(); });
  $('credits').addEventListener('click', function (e) { if (e.target === $('credits')) $('credits').close(); });
  function fermerMenu() { if ($('menu-partie').open) $('menu-partie').close(); }

  // Reprend la partie après « Modifier les choix ». Hypothèses (à valider, voir BACKLOG) :
  //  - la carte piochée mais pas encore répondue retourne dans le tas (le joueur repioche avec ses nouveaux réglages) ;
  //  - les tas de cartes sont refaits avec les nouveaux réglages ; les points de l'équipe sont gardés ;
  //  - l'objectif suit l'aventure et le nombre de joueurs choisis ;
  //  - un joueur ajouté attend sur la croix d'avant et joue cette manche à son tour ;
  //  - si le joueur dont c'était le tour est retiré, on passe à la manche suivante.
  function reprendreApresModif() {
    annulerMinuteurs();
    partie.modif = false;
    lireChoix();
    var r = partie.regles, nb = partie.nbJoueurs, avant = r.nbJoueurs;
    if (r.etape === 'repondre') { r.pioches[r.joueur]--; r.etape = 'piocher'; partie.carte = null; }
    if (nb !== avant) {
      r.positions.length = Math.min(r.positions.length, nb);
      r.pioches.length = Math.min(r.pioches.length, nb);
      for (var i = avant; i < nb; i++) {
        // Un joueur ajouté vient après le joueur en cours : il attend sur la croix d'avant et joue cette manche à son tour.
        r.positions.push(r.manche - 1);
        r.pioches.push(0);
      }
      r.nbJoueurs = nb;
      if (r.joueur >= nb) {
        // Le joueur dont c'était le tour n'est plus là : manche suivante (ou fin après l'arrivée).
        partie.carte = null; r.de = null; r.dernierLancer = null; r.joueur = 0;
        if (r.manche >= R.NB_CROIX) r.etape = 'fin';
        else { r.manche++; r.positions[0] = r.manche; r.etape = 'piocher'; }
      } else if (r.etape === 'fin' && r.joueur < nb - 1) {
        r.etape = 'suivant'; // des joueurs ajoutés n'ont pas encore joué à l'arrivée
      }
    }
    preparerSuivis();
    var anciens = partie.joueurs;
    partie.joueurs = [];
    for (var k = 0; k < nb; k++) {
      var jk = joueurDePlace(k);
      partie.joueurs.push({ nom: jk.nom, aventurier: jk.aventurier, profil: jk.profil, couleur: COULEURS[k], index: k, tas: melanger(cartesDuJoueur(k)),
        sousMat: sousMatiereDe(k), sous: anciens[k] && anciens[k].profil === jk.profil ? anciens[k].sous || null : null });
    }
    partie.objectif = A.objectif(partie.aventure, nb);
    r.objectif = partie.objectif;
    preparerPlateau(false);
    reprendreLePlateau(partie.vue);
  }

  $('btn-menu').addEventListener('click', ouvrirMenu);
  $('btn-menu-fermer').addEventListener('click', fermerMenu);
  // Un toucher à côté de la boîte (sur le fond sombre) referme aussi le menu.
  $('menu-partie').addEventListener('click', function (e) { if (e.target === $('menu-partie')) fermerMenu(); });
  // Défi du jour en cours (v6.47) : quitter ou redémarrer, c'est abandonner les récompenses du défi pour aujourd'hui.
  var AVERTIR_DEFI = ' Attention : ce défi ne pourra plus rien te rapporter aujourd’hui (ni étoiles, ni pierres), même si tu le rejoues.';
  function avertirDefi() { return partie.defi && partie.regles && partie.regles.etape !== 'fin' ? AVERTIR_DEFI : ''; }
  $('btn-redemarrer').addEventListener('click', function () {
    demanderConfirmation('Redémarrer ?', 'La partie en cours sera perdue : on recommence avec les mêmes joueurs et la même aventure.' + avertirDefi(),
      'Oui, redémarrer', function () { fermerMenu(); lancerPartie(); });
  });
  $('btn-confirmer-oui').addEventListener('click', function () { var a = aConfirmer; montrerChoix(); if (a) a(); });
  $('btn-confirmer-non').addEventListener('click', montrerChoix);
  $('btn-modifier').addEventListener('click', function () {
    fermerMenu();
    annulerMinuteurs();
    partie.modif = true;
    // Changer les réglages d'un défi en fait une partie libre (v6.37, hypothèse à valider) : on garde ceux du défi.
    if (partie.defi && window.Recompenses) window.Recompenses.compte.marquerQuitte(partie.defi.type); // défi quitté (v6.47)
    if (partie.defi) { partie.defi = null; partie.avantDefi = null; partie.mots = [null, null, null, null]; }
    preparer(1);
  });
  $('btn-accueil').addEventListener('click', function () {
    demanderConfirmation('Retour à l’accueil ?', 'La partie en cours sera arrêtée et tous les choix effacés.' + avertirDefi(), 'Oui, arrêter la partie', function () { accueilSansRecharger(0); });
  });
  // v11.78-v11.79 (demandes du 15/12/2026) : recharger la page fait sortir du plein écran (Android). Tout retour à l'accueil
  // (fin d'aventure, menu, évaluation) se fait donc SANS recharger, comme les mini-jeux : la partie est remise à zéro en mémoire
  // (état du départ, copié au chargement) et les étoiles gagnées s'envolent sur l'accueil (Recompenses.annoncerGain).
  function accueilSansRecharger(gain) {
    fermerMenu();
    if ($('fin').open) $('fin').close();
    if ($('eval-fin').open) $('eval-fin').close();
    annulerMinuteurs();
    if (window.Voix && window.Voix.taire) window.Voix.taire();
    // Un défi du jour encore en cours est quitté (au rechargement, c'était fait au chargement de la page : verifierDefis).
    if (window.Recompenses) window.Recompenses.compte.verifierDefis(null);
    var depart = JSON.parse(PARTIE_DEPART);
    Object.keys(partie).forEach(function (k) { if (!(k in depart)) delete partie[k]; });
    Object.keys(depart).forEach(function (k) { partie[k] = depart[k]; });
    partie.aventure = A.LISTE[0];
    var av = document.querySelector('input[name="aventure"][value="' + A.LISTE[0].id + '"]'); if (av) av.checked = true;
    // Places des joueurs comme au chargement (construireJoueurs) : le joueur principal du compte en place n° 1.
    if (choixJ) { var l = profilsDuCompte(); choixJ.definir(l.length ? [principalId() || l[0].id] : [null]); surChoixJoueurs(choixJ.places()); }
    montrerEtape(1);
    try { sessionStorage.removeItem(CLE); } catch (e) { /* rien */ }
    afficher('ecran-accueil');
    if (gain > 0 && window.Recompenses && window.Recompenses.annoncerGain) window.Recompenses.annoncerGain(gain);
  }
  // v11.79 (demande du 15/12/2026) : l'évaluation non plus ne recharge plus la page (le plein écran reste).
  function retourAccueil() { accueilSansRecharger(0); }

  // Sauvegarde aussi au moment où la page est quittée ou masquée (veille, autre application).
  window.addEventListener('pagehide', sauver);
  document.addEventListener('visibilitychange', function () { if (document.hidden) sauver(); });

  // ---------- Navigation ----------
  // Ouvre la préparation sur l'écran n (1 = nombre de joueurs).
  function preparer(n) {
    if (n === 1) partie.actif = 0;
    // Les joueurs du compte ont pu changer (nom, personnage, nouveau joueur) depuis la dernière visite.
    if (choixJ) { choixJ.rendre(); surChoixJoueurs(choixJ.places()); }
    afficher('ecran-preparation');
    montrerEtape(n);
  }
  // v10.36 : à chaque nouvelle préparation, chaque joueur choisit de nouveau « Suivre ma progression » ou « Personnaliser ».
  // v11.5 (demande du 03/12/2026) : « Commencer l'aventure » ouvre d'abord « Comment veux-tu jouer ? » (Solo / Multijoueur).
  $('btn-commencer').addEventListener('click', function () { afficher('ecran-mode'); });
  // Solo : un seul joueur, à choisir parmi les profils du compte (« Changer ») ; Multijoueur : 1 à 4 joueurs, comme avant.
  function demarrer(mode) {
    partie.mode = mode;
    partie.parcours = [null, null, null, null]; partie.pret = [false, false, false, false];
    // v11.74 : le joueur principal est proposé d'abord (solo : seul ; multijoueur : en place n° 1, les autres places restent). Sans
    // changement en début de partie, c'est lui qui joue et qui gagne les étoiles.
    var existants = partie.profils.filter(Boolean);
    partie.profils = departAvecPrincipal(existants, mode === 'solo' ? 1 : 4);
    if (choixJ) { choixJ.fixer(mode === 'solo' ? 1 : 0); majChoixJoueurs(); }
    preparer(1);
  }
  $('btn-solo').addEventListener('click', function () { demarrer('solo'); });
  $('btn-multi').addEventListener('click', function () { demarrer('multi'); });
  $('btn-prepa-retour').addEventListener('click', revenir);

  // ---------- Touche « précédent » du téléphone ou de la tablette (v6.23) ----------
  // Sans rien faire, elle quitte la page. On garde donc une entrée
  // « garde » dans l'historique (History API, pushState) : la touche la retire, l'évènement popstate arrive,
  // et on fait comme le bouton « ← Retour » : écran précédent de la préparation, ou menu sur le plateau.
  // Sur l'accueil, il n'y a pas d'écran précédent : la touche quitte normalement.
  // Chrome ignore les entrées ajoutées sans geste de l'utilisateur : la garde est reposée au toucher suivant.
  var quitter = false;
  function armerRetour(geste) {
    var st = history.state;
    if (st && st.aventura === 'garde' && (st.geste || !geste)) return;
    try { history.pushState({ aventura: 'garde', geste: !!geste }, ''); } catch (e) { /* historique indisponible */ }
  }
  function surInteraction() { if ((partie.ecran || 'ecran-accueil') !== 'ecran-accueil') armerRetour(true); }
  document.addEventListener('pointerdown', surInteraction, true);
  document.addEventListener('keydown', surInteraction, true);
  window.addEventListener('popstate', function () {
    var ecran = partie.ecran || 'ecran-accueil';
    if (quitter || ecran === 'ecran-accueil') {
      // Accueil : on laisse la touche quitter, en sautant les gardes restées dans l'historique.
      quitter = true;
      if (history.state && history.state.aventura === 'garde') history.back();
      return;
    }
    if ($('menu-partie').open) fermerMenu();
    else if ($('fin').open) { /* fin de partie : on reste sur le résultat */ }
    else if (ecran === 'ecran-preparation') revenir();
    else if (ecran === 'ecran-plateau') ouvrirMenu();
    else if (PAGES_ACCUEIL.indexOf(ecran) >= 0) { if ($('coffre').open) $('coffre').close(); else afficher('ecran-accueil'); }
    if ((partie.ecran || 'ecran-accueil') !== 'ecran-accueil') armerRetour(false);
  });
  ['btn-valider-joueurs', 'btn-valider-reglages'].forEach(function (id) { $(id).addEventListener('click', valider); });
  // Entrée dans le formulaire : « Valider » sur les premiers écrans, « Lancer la partie » sur le dernier.
  $('form-preparation').addEventListener('submit', function (e) {
    e.preventDefault();
    if (partie.etapePrepa < NB_ETAPES) { valider(); return; }
    if (!verifierReglages()) return;
    if (partie.modif && partie.regles) reprendreApresModif(); else lancerPartie();
  });

  construireAventures();
  construireJoueurs();
  construireCases();
  brancherCarte();
  montrerEtape(1);
  reprendre();
  pretASauver = true;
  sauver();
  // Après une évaluation (v10.49) : la page est rechargée, on revient sur Mon compte, statistiques du joueur ouvertes.
  // (au chargement complet : js/joueurs-ecran.js, qui dessine les cartes, est chargé après ce fichier)
  window.addEventListener('load', function () {
    try {
      var apresEval = sessionStorage.getItem('ludoaventura-apres-eval');
      if (!apresEval) return;
      sessionStorage.removeItem('ludoaventura-apres-eval');
      if (window.JoueursEcran && window.JoueursEcran.ouvrirStats) window.JoueursEcran.ouvrirStats(apresEval);
      afficher('ecran-compte');
    } catch (e) { /* rien */ }
  });
  // Défi quitté (v6.47) : un défi noté « en cours » qui n'est pas la partie reprise a été arrêté
  // (retour à l'accueil, jeu fermé…) : plus de récompense pour ce défi aujourd'hui.
  if (window.Recompenses) {
    window.Recompenses.compte.verifierDefis(partie.defi && partie.regles ? partie.defi.type : null, partie.regles ? partie.regles.id : null);
    window.Recompenses.majTout();
  }

  // Préchargement discret des plateaux pendant que l'accueil est affiché (v6.26 ; v11.17 : un plateau par aventure).
  // Les images restent référencées : une fois la page ouverte, le plateau s'affiche même si le
  // réseau est coupé ensuite (mode avion), sans dépendre de la copie hors ligne.
  // Seul le plateau de l'aventure sélectionnée est chargé d'avance (majDetail → garderPlateau) : 10 plateaux = 2,4 Mo, inutile de tout charger.
  function garderPlateau(src) {
    if (!src || plateauxGardes.some(function (im) { return im.getAttribute('data-src') === src; })) return;
    var im = new Image();
    im.setAttribute('data-src', src);
    im.src = src;
    if (im.decode) im.decode().catch(function () {});
    plateauxGardes.push(im);
  }
  // Si le plateau n'a pas pu se charger (hors ligne), il se recharge seul au retour du réseau.
  $('plateau-img').addEventListener('error', function () {
    var img = this;
    window.addEventListener('online', function () {
      var src = img.getAttribute('src');
      img.src = '';
      img.src = src;
    }, { once: true });
  });

  window.Aventura = { afficher: afficher, demanderJoueurs: demanderJoueurs, lancerEvaluation: lancerEvaluation, lancerDefi: lancerDefi, piocherCarte: piocherCarte, piocherUnique: piocherUnique, cases: CASES, route: ROUTE, parcours: parcours, trajet: trajet, decalages: DECALAGES, partie: partie, cartesDuJoueur: cartesDuJoueur, majConstruction: majConstruction,
    // Tests : lancer le dé sans attendre le lancer automatique (il n'y a plus de bouton depuis v4.3).
    lancerDe: function () { lancerDe(partie.regles.de); },
    introEnCours: function () { return !!intro; } };
})();
