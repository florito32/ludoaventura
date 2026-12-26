// Mode « Mini-jeux » (v10.41, demande du 24/11/2026).
// Un mode à part, qui ne fonctionne pas comme les autres : pas de plateau, pas de pion, pas de matière, pas de niveau ni de
// progression. Le joueur choisit son mini-jeu dans la liste, puis son profil (« Qui joue ? », seulement pour attribuer les
// étoiles), joue, et gagne 10 étoiles à chaque partie terminée, gagnée ou perdue.
// Mini-jeux : « La fabrique à mots » (ex-Baby jeux › Lettres, contenu et gestes dans js/baby.js et js/baby-carte.js) et
// « Les sons » (v10.43, ex-matière Phonèmes de l'aventure : un des 6 jeux de js/phonemes.js tiré au hasard, sur tous les sons ;
// les gestes sont ceux de js/grammaire-carte.js, empruntés avec GrammaireCarte.viser), puis « Course aux étoiles » (js/mj-etoiles.js)
// et « Aventure des multiplications » (js/mj-aventure.js), repris de florito32/minijeux (v10.47), puis « Quiz » Histoire / Géographie
// (js/mj-quiz.js, v10.51 : choix de la matière, de la sous-matière et du niveau 1 à 10 ; scores dans Supabase), puis « Chasse aux lettres »
// (js/mj-reperes.js, v10.54 : repérage visuel des lettres qui se ressemblent, une minute, record par profil), puis « Attrape le chiffre »
// (js/mj-chiffres.js, v10.63 : même jeu avec les chiffres qui se ressemblent ; record dans la table commune mj_parties), puis « Les bulles »
// (js/mj-bulles.js, v10.66 : éclater 10 bulles dans l'ordre, vagues successives, une minute, 3 cœurs).
// Liste (v10.54, demande du 25/11/2026) : une petite tuile par jeu (icône + nom, rien d'autre : les 10 étoiles sont dites en haut de
// l'écran) avec, à côté, une pastille « i » rouge qui ouvre une fenêtre : nom du jeu, explication (champ « aide ») et capture d'écran
// de la partie (img/minijeux/<id>.webp, faite par outils/captures_minijeux.py). Ça vaut pour tous les jeux de JEUX, y compris les futurs.
// v10.91 (02/12/2026) : la liste est en lignes par catégorie (champ « cats »), avec étoile « favori » et recherche (champ « mots »). Le quiz est éclaté en 12 tuiles.
// v11.19 (10/12/2026) : « Lire l'heure » (js/mj-heures.js), seul jeu de la nouvelle catégorie « Lire l'heure ».
// Pour en ajouter un : une ligne dans JEUX (avec « cats » et « mots ») (+ sa capture : python3 outils/captures_minijeux.py <id>), et soit sa fonction de départ dans DEPARTS (elle rend { carte, titre… }), soit un champ
// « module » : un script qui expose window.X.monter(hote, { fini(gagne, ligneHtml) }) et rend { detruire() }.
(function () {
  'use strict';

  var B = window.Baby, BC = window.BabyCarte, R = window.Recompenses, PH = window.Phonemes, GC = window.GrammaireCarte;
  var $ = function (id) { return document.getElementById(id); };
  var ETOILES = 10; // par partie terminée, gagnée ou perdue
  var IMAGES = 'img/minijeux/'; // une capture d'écran par jeu : <id>.webp
  var TUILES = 'img/minijeux/tuiles/'; // la tuile illustrée de chaque jeu : <id>.webp (v10.92, planche fournie par l'utilisateur le 02/12/2026)
  var JEUX = [
    { id: 'fabrique', nom: 'La fabrique à mots', icone: '🏭', cats: ['lettres', 'ecouter', 'phonemes'], mots: 'mots écrire lire syllabes lettres sons écouter', aide: 'Fabrique des mots avec des lettres et des sons, puis écoute-les.' },
    { id: 'sons', nom: 'Les sons', icone: '👂', cats: ['ecouter', 'phonemes', 'relier'], mots: 'phonèmes sons écouter oreille mots', aide: 'Complète, trie, relie : trouve les sons des mots (phonèmes).' },
    { id: 'etoiles', nom: 'Course aux étoiles', icone: '⭐', cats: ['calcul', 'multiplication'], mots: 'multiplication tables calcul mathématiques maths réponse choix', module: 'MJEtoiles', aide: 'Choisis la bonne réponse parmi trois, gagne des étoiles et bats ton record.' },
    { id: 'aventure', nom: 'Aventure des multiplications', icone: '🏃', cats: ['calcul', 'multiplication', 'action'], mots: 'multiplication tables calcul mathématiques maths plateforme saut course cœurs', module: 'MJAventure', aide: 'Cours, saute et casse la caisse qui donne le nombre à trouver : il change à chaque fois et l’aventure ne s’arrête que quand tu n’as plus de cœur.' },
    // v11.81 (demande du 18/12/2026) : trois nouvelles aventures sur le moteur de l'« Aventure des multiplications » (js/mj-aventure.js, modes de js/mj-aventure-modes.js).
    // Tuiles et captures provisoires (nom écrit par outils/tuiles_aventures.py) : à remplacer par les tuiles de l'utilisateur (img/minijeux/tuiles/<id>.webp).
    { id: 'aventure-add', nom: 'Aventure des additions', icone: '🏃', cats: ['calcul', 'action'], mots: 'addition additions ajouter somme plus calcul mathématiques maths plateforme saut course cœurs', module: 'MJAventure', mode: 'add', aide: 'Cours, saute et casse la caisse dont l’addition donne le nombre à trouver : il change à chaque fois et l’aventure ne s’arrête que quand tu n’as plus de cœur.' },
    { id: 'aventure-sons', nom: 'Aventure des sons', icone: '🏃', cats: ['ecouter', 'phonemes', 'action'], mots: 'sons phonèmes écouter oreille mots lire plateforme saut course cœurs', module: 'MJAventure', mode: 'sons', aide: 'Écoute le son (🔊 pour le réécouter), puis cours, saute et casse la caisse dont le mot contient ce son.' },
    { id: 'aventure-cap', nom: 'Aventure des capitales', icone: '🏃', cats: ['action'], mots: 'capitales pays drapeaux géographie monde plateforme saut course cœurs', module: 'MJAventure', mode: 'cap', aide: 'Un pays t’est donné : cours, saute et casse la caisse de sa capitale.' },
    { id: 'reperes', nom: 'Chasse aux lettres', icone: '🔎', cats: ['lettres', 'minute', 'attraper'], mots: 'b d m n lettres repérer observer chercher attraper', module: 'MJReperes', aide: 'Trouve le plus de fois possible la lettre demandée en une minute : b ou d, m ou n…' },
    { id: 'chiffres', nom: 'Attrape le chiffre', icone: '🎲', cats: ['chiffres', 'minute', 'attraper'], mots: 'chiffres 6 9 repérer observer chercher attraper nombres', module: 'MJChiffres', aide: 'Trouve le plus de fois possible le chiffre demandé en une minute : 6 ou 9, 2 ou 5, 3 ou 8…' },
    { id: 'bulles', nom: 'Les bulles', icone: '🫧', cats: ['chiffres', 'minute', 'attraper'], mots: 'bulles éclater ordre nombres chiffres attraper', module: 'MJBulles', aide: 'Éclate les bulles dans l’ordre, du plus petit chiffre au plus grand, puis d’autres arrivent. 10 niveaux (de 1 à 10 jusqu’à de 1 à 100), 1 minute, 3 cœurs.' },
    { id: 'alphabet', nom: 'Alphabet dans l’ordre', icone: '🔤', cats: ['lettres', 'minute', 'attraper'], mots: 'bulles éclater alphabet ordre lettres attraper', module: 'MJAlphabet', aide: 'Éclate les bulles dans l’ordre de l’alphabet, de la première lettre à la dernière, puis d’autres arrivent. 1 minute, 3 cœurs.' },
    { id: 'compte', nom: 'Compte les objets', icone: '🧮', cats: ['chiffres', 'calcul', 'minute'], mots: 'compter dénombrer objets nombres maths mathématiques', module: 'MJCompte', aide: 'Compte les objets (de 1 à 10) et touche le bon chiffre. 1 minute, 3 cœurs.' },
    { id: 'manque', nom: 'Le chiffre qui manque', icone: '❓', cats: ['chiffres', 'minute'], mots: 'suite nombres chiffres manquant trou maths mathématiques', module: 'MJManque', aide: 'Trouve le chiffre qui manque dans une suite de quatre chiffres (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'ordre', nom: 'Du plus petit au plus grand', icone: '📶', cats: ['chiffres', 'minute'], mots: 'ranger classer petit grand nombres chiffres maths mathématiques', module: 'MJOrdre', aide: 'Touche les quatre chiffres (de 1 à 10) du plus petit au plus grand, puis d’autres arrivent. 1 minute, 3 cœurs.' },
    { id: 'plus', nom: 'Où y en a-t-il le plus ?', icone: '⚖️', cats: ['chiffres', 'calcul', 'minute'], mots: 'comparer plus moins paniers nombres maths mathématiques', module: 'MJPlus', aide: 'Deux paniers : touche celui qui contient le plus d’objets (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'ajoute', nom: 'J’en ajoute', icone: '➕', cats: ['chiffres', 'calcul', 'minute'], mots: 'addition ajouter additionner calcul maths mathématiques', module: 'MJAjoute', aide: 'Tu as quelques objets et on t’en donne encore : combien en as-tu en tout ? Touche le bon chiffre (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'doigts', nom: 'Les doigts', icone: '✋', cats: ['chiffres', 'minute'], mots: 'compter mains doigts nombres maths', module: 'MJDoigts', aide: 'Compte les doigts levés (de 1 à 10) et touche le bon chiffre. 1 minute, 3 cœurs.' },
    { id: 'relier', nom: 'Relier dés et chiffres', icone: '🎲', cats: ['chiffres', 'minute', 'relier'], mots: 'dés chiffres relier maths mathématiques', module: 'MJRelier', aide: 'Touche un dé, puis le chiffre qui dit combien il a de points (de 1 à 6). 1 minute, 3 cœurs.' },
    { id: 'entends', nom: 'J’entends le chiffre', icone: '👂', cats: ['chiffres', 'ecouter', 'minute'], mots: 'écouter voix chiffres nombres', module: 'MJEntends', aide: 'Écoute le chiffre dit par la voix (🔊 pour le réécouter) et touche-le (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'lmanque', nom: 'La lettre qui manque', icone: '🔡', cats: ['lettres', 'minute'], mots: 'suite alphabet lettres manquante trou', module: 'MJLManque', aide: 'Trouve la lettre qui manque dans une suite de quatre lettres de l’alphabet. 1 minute, 3 cœurs.' },
    { id: 'lentends', nom: 'J’entends la lettre', icone: '🗣️', cats: ['lettres', 'ecouter', 'minute'], mots: 'écouter voix lettres alphabet', module: 'MJLEntends', aide: 'Écoute la lettre dite par la voix (🔊 pour la réécouter) et touche-la parmi quatre. 1 minute, 3 cœurs.' },
    { id: 'premiere', nom: 'La première lettre', icone: '🍌', cats: ['lettres', 'ecouter', 'minute'], mots: 'image mot première lettre écouter', module: 'MJPremiere', aide: 'Regarde l’image : par quelle lettre commence son nom ? Touche-la parmi quatre (🔊 pour écouter le mot). 1 minute, 3 cœurs.' },
    { id: 'grandes', nom: 'Grandes et petites', icone: '🔗', cats: ['lettres', 'minute', 'relier'], mots: 'majuscules minuscules relier lettres', module: 'MJGrandes', aide: 'Touche une MAJUSCULE, puis la minuscule qui lui correspond : A et a, B et b… 1 minute, 3 cœurs.' },
    { id: 'voyelle', nom: 'Voyelle ou consonne', icone: '🅰️', cats: ['lettres', 'minute'], mots: 'voyelles consonnes lettres grammaire', module: 'MJVoyelle', aide: 'Une lettre s’affiche : est-ce une voyelle (A, E, I, O, U) ou une consonne ? Touche le bon bouton. 1 minute, 3 cœurs.' },
    { id: 'syllabes', nom: 'Les syllabes', icone: '🗣️', cats: ['lettres', 'ecouter', 'phonemes', 'minute'], mots: 'syllabe écouter voix sons lire', module: 'MJSyllabes', aide: 'Écoute la syllabe dite par la voix (🔊 pour la réécouter) : ba, di, mo… Touche-la parmi quatre. 1 minute, 3 cœurs.' },
    { id: 'ecritures', nom: 'Un son, des écritures', icone: '✏️', cats: ['lettres', 'ecouter', 'phonemes', 'minute'], mots: 'son écritures orthographe écouter voix lire', module: 'MJEcritures', aide: 'Écoute le son dit par la voix (🔊 pour le réécouter) : in, an, o… Touche une façon de l’écrire parmi quatre : IN, AIN, UN… 1 minute, 3 cœurs.' },
    // v11.19 (demande du 10/12/2026) : « Lire l'heure », dans sa propre catégorie ; 10 niveaux, 10 questions à 4 réponses (js/mj-heures.js).
    // v11.46 (demande du 12/12/2026) : mini-jeux d'anglais, ligne « Anglais » ; 10 niveaux de la banque de mots (js/mj-anglais.js).
    { id: 'memory-anglais', nom: 'Memory anglais', icone: '🃏', cats: ['anglais'], mots: 'anglais english memory mémoire paires cartes mots vocabulaire traduction', module: 'MJMemoryAnglais', aide: 'Retourne deux cartes à la fois et retrouve les paires : un mot français et le même mot en anglais (la voix dit le mot anglais). 6 paires, en le moins de coups possible. 10 niveaux.' },
    { id: 'pendu-anglais', nom: 'Le pendu', icone: '🎈', cats: ['anglais'], mots: 'anglais english pendu hangman lettres deviner mot ballons vocabulaire', module: 'MJPenduAnglais', aide: 'Devine le mot anglais lettre par lettre. L’image (ou le mot français) t’aide ; chaque mauvaise lettre fait s’envoler un des 6 ballons. 5 mots par partie, 10 niveaux.' },
    { id: 'abeille-anglais', nom: 'Spelling Bee', icone: '🐝', cats: ['anglais', 'ecouter'], mots: 'anglais english spelling bee épeler écrire dictée orthographe lettres écouter voix vocabulaire', module: 'MJAbeilleAnglais', aide: 'Écoute le mot anglais (🔊 pour le réécouter), puis touche ses lettres dans l’ordre. Attention, 3 lettres pièges se cachent parmi elles ! 5 mots par partie, 3 essais par mot, 10 niveaux.' },
    { id: 'vraifaux-anglais', nom: 'Vrai ou faux express', icone: '✅', cats: ['anglais', 'ecouter', 'minute'], mots: 'anglais english vrai faux express rapide écouter voix image mot vocabulaire série', module: 'MJVraiFauxAnglais', aide: 'Regarde l’image et écoute le mot anglais : est-ce le bon mot ? Touche Vrai ou Faux le plus vite possible et enchaîne les séries. 60 secondes, 10 niveaux.' },
    { id: 'meles-anglais', nom: 'Mots mêlés', icone: '🔠', cats: ['anglais', 'lettres'], mots: 'anglais english mots mêlés mélangés cachés grille chercher trouver lettres vocabulaire', module: 'MJMelesAnglais', aide: 'Retrouve les 5 mots anglais cachés dans la grille : les images (ou les mots français) te disent lesquels. Un mot ne va pas forcément tout droit : il serpente de lettre voisine en lettre voisine. Garde le doigt appuyé et glisse de lettre en lettre, puis lâche. 10 niveaux.' },
    // v11.81 (demande du 18/12/2026) : mini-jeux de français (ligne « Français »), calqués sur ceux d'anglais ; js/mj-francais.js.
    { id: 'meles-francais', nom: 'Mots mêlés', icone: '🔠', cats: ['francais'], mots: 'français francais mots mêlés mélangés cachés grille chercher trouver lettres vocabulaire images', module: 'MJMelesFrancais', aide: 'Retrouve les mots cachés dans la grille de 8 colonnes sur 6 lignes : chaque image te dit quel mot chercher. Un mot ne va pas forcément tout droit : il serpente de lettre voisine en lettre voisine. Garde le doigt appuyé et glisse de lettre en lettre, puis lâche. 10 niveaux.' },
    { id: 'pendu-francais', nom: 'Le pendu', icone: '🎈', cats: ['francais'], mots: 'français francais pendu hangman lettres deviner mot ballons indice thème vocabulaire', module: 'MJPenduFrancais', aide: 'Devine le mot lettre par lettre. Son thème est caché : touche « Indice » pour le découvrir. Chaque mauvaise lettre fait s’envoler un des 6 ballons. 5 mots par partie, 10 niveaux.' },
    // v11.89 (demande du 20/12/2026) : « Former des phrases », un en français et un en anglais (js/mj-phrases.js) : les mots en bulles, la phrase à écouter, 10 niveaux.
    { id: 'phrases-francais', nom: 'Former des phrases', icone: '💬', cats: ['francais', 'ecouter'], mots: 'français francais former phrases phrase mots ordre écouter voix dictée grammaire construire', module: 'MJPhrasesFrancais', aide: 'Écoute la phrase (🔊 pour la réécouter), puis touche ses mots en bulles dans l’ordre pour la former. 5 phrases par partie, 3 essais par phrase, 10 niveaux : de 3 mots à plus de 13 mots.' },
    { id: 'phrases-anglais', nom: 'Former des phrases', icone: '💬', cats: ['anglais', 'ecouter'], mots: 'anglais english former phrases sentences mots ordre écouter voix grammaire construire', module: 'MJPhrasesAnglais', aide: 'Écoute la phrase en anglais (🔊 pour la réécouter), puis touche ses mots en bulles dans l’ordre pour la former. 5 phrases par partie, 3 essais par phrase, 10 niveaux.' },
    // v11.92 (demande du 26/12/2026) : jeux « partie de 10 », 3 cœurs (js/mj-dix.js, mots dans js/mj-dix-contenu.js).
    { id: 'contraires-francais', nom: 'Contraires et synonymes', icone: '↔️', cats: ['francais'], mots: 'français francais contraires synonymes antonymes relier vocabulaire', module: 'MJContraires', aide: 'Touche un mot à gauche puis son partenaire à droite : d’abord les contraires, ensuite les synonymes. 10 paires, 3 cœurs, 10 niveaux.' },
    { id: 'opposites-anglais', nom: 'Opposites', icone: '↔️', cats: ['anglais'], mots: 'anglais english opposites contraires antonyms relier vocabulaire', module: 'MJOpposites', aide: 'Touche un mot anglais à gauche puis son contraire à droite. 10 paires, 3 cœurs, 10 niveaux.' },
    { id: 'trier-francais', nom: 'Trie les mots', icone: '🧺', cats: ['francais'], mots: 'français francais trier ranger nom verbe adjectif masculin féminin grammaire', module: 'MJTrierFr', aide: 'Range chaque mot dans son panier : nom, verbe ou adjectif, puis masculin ou féminin. 10 mots, 3 cœurs, 10 niveaux.' },
    { id: 'trier-anglais', nom: 'Trie les mots anglais', icone: '🧺', cats: ['anglais'], mots: 'anglais english trier ranger thèmes vocabulaire paniers', module: 'MJTrierEn', aide: 'Range chaque mot anglais dans le bon panier : animals, food, colours… 10 mots, 3 cœurs, 10 niveaux.' },
    { id: 'train-francais', nom: 'Le train des verbes', icone: '🚂', cats: ['francais'], mots: 'français francais train verbes conjugaison présent futur imparfait passé', module: 'MJTrainFr', aide: 'Accroche au train le wagon qui porte le verbe bien conjugué. 10 verbes, 3 cœurs, 10 niveaux : du présent au subjonctif.' },
    { id: 'train-anglais', nom: 'Le train des verbes anglais', icone: '🚂', cats: ['anglais'], mots: 'anglais english train verbes conjugaison irréguliers past', module: 'MJTrainEn', aide: 'Accroche au train le wagon qui porte le verbe anglais bien conjugué. 10 verbes, 3 cœurs, 10 niveaux.' },
    { id: 'homophones-francais', nom: 'Le bon homophone', icone: '✍️', cats: ['francais'], mots: 'français francais homophones orthographe a à et est son sont on ont', module: 'MJHomophones', aide: 'Choisis le mot qui complète la phrase : a ou à, et ou est, son ou sont… 10 phrases, 3 cœurs, 10 niveaux.' },
    { id: 'ecoute-anglais', nom: 'Écoute et touche', icone: '👂', cats: ['anglais', 'ecouter'], mots: 'anglais english écouter écoute toucher images devinettes vocabulaire', module: 'MJEcouteTouche', aide: 'Écoute l’anglais (🔊 pour réécouter) et touche la bonne image : un mot aux niveaux 1 à 4, une devinette ensuite. 10 questions, 3 cœurs.' },
    { id: 'heures', nom: 'Lire l’heure', icone: '🕒', cats: ['heure'], mots: 'heure heures horloge cadran minutes montre temps durée lire', module: 'MJHeures', aide: 'Lis l’heure sur le cadran et touche la bonne réponse parmi quatre : une heure, un cadran ou une durée. 10 niveaux, des heures pile jusqu’aux calculs de minutes. 10 questions par partie.' }
  ];
  var etat = null; // partie en cours : { jeu, profil, carte, fini }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(id, cl) { return '<svg class="ico ' + (cl || '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  // ---------- Les lignes (catégories) ----------
  // v10.91 (demande du 02/12/2026) : la liste est faite de lignes, une par catégorie ; un jeu peut être dans plusieurs lignes
  // (champ « cats » de JEUX). Sur téléphone une ligne défile de droite à gauche ; sur tablette et ordinateur elle passe à la ligne.
  // Les lignes « Favoris » (étoile de chaque tuile) et « Quiz » sont fabriquées ; les mots-clés « mots » ne servent qu'à la recherche.
  var CATEGORIES = [
    { id: 'lettres', nom: 'Lettres', icone: '🔤' },
    { id: 'chiffres', nom: 'Chiffres', icone: '🔢' },
    { id: 'quiz', nom: 'Quiz', icone: '❓' },
    { id: 'heure', nom: 'Lire l’heure', icone: '🕒' }, // v11.19 : juste après Quiz (choix de l'utilisateur du 10/12/2026)
    { id: 'anglais', nom: 'Anglais', icone: '🇬🇧' }, // v11.46 : mini-jeux d'anglais (hypothèse à valider : juste après « Lire l'heure »)
    { id: 'francais', nom: 'Français', icone: '🇫🇷' }, // v11.81 : mini-jeux de français (hypothèse à valider : juste après « Anglais »)
    { id: 'calcul', nom: 'Calcul', icone: '➕' },
    { id: 'multiplication', nom: 'Multiplication', icone: '✖️' },
    { id: 'ecouter', nom: 'Écouter', icone: '👂' },
    { id: 'phonemes', nom: 'Sons et phonèmes', icone: '🔊' },
    { id: 'minute', nom: '60 secondes', icone: '⏱️' },
    { id: 'attraper', nom: 'Attraper', icone: '👆' },
    { id: 'action', nom: 'Action', icone: '🏃' },
    { id: 'relier', nom: 'Relier', icone: '🔗' }
  ];
  var FAVORIS = { id: 'favoris', nom: 'Favoris', icone: '⭐' };
  // Quiz éclatés (v10.91) : « Quiz Culture générale » (tous les thèmes), puis un quiz par période d'Histoire et par famille de Géographie.
  // Chaque tuile ouvre une préparation qui ne demande que le niveau (1 à 10), puis la partie (js/mj-quiz.js, option « quiz »).
  var NOMS_COURTS = { xix: 'XIXe siècle' }; // « Révolution et XIXe siècle » est trop long pour une tuile
  (function quizParThemes() {
    var H = window.Histoire, G = window.Geographie;
    JEUX.push({ id: 'quiz-culture', nom: 'Quiz Culture générale', icone: '🧠', module: 'MJQuiz', quiz: { matiere: 'culture', sous: 'general' }, capture: 'quiz',
      cats: ['quiz'], mots: 'culture générale tous les thèmes histoire géographie questions',
      aide: 'Des questions de tous les thèmes des quiz (Histoire et Géographie), 10 ou 15 questions, 15 secondes pour répondre. Tu choisis seulement ton niveau de 1 à 10.' });
    [['histoire', 'Histoire', H], ['geographie', 'Géo', G]].forEach(function (m) {
      (m[2] ? m[2].FAMILLES : []).forEach(function (f) {
        var court = NOMS_COURTS[f.id] || f.nom, gros = m[0] === 'histoire' ? 'Histoire' : 'Géographie';
        JEUX.push({ id: 'quiz-' + m[0] + '-' + f.id, nom: 'Quiz ' + (m[0] === 'histoire' ? '' : 'Géo ') + court, titre: 'Quiz ' + gros + ' : ' + f.nom, icone: f.icone, module: 'MJQuiz',
          quiz: { matiere: m[0], sous: f.id }, capture: 'quiz', cats: ['quiz'], mots: gros.toLowerCase() + ' ' + f.nom.toLowerCase() + ' questions culture',
          aide: gros + ' : ' + f.nom + '. 10 ou 15 questions, 15 secondes pour répondre. Tu choisis seulement ton niveau de 1 à 10.' });
      });
    });
  })();
  function jeuDe(id) { return JEUX.filter(function (j) { return j.id === id; })[0] || null; }
  function nomJoueur(id) {
    var J = window.Joueurs, j = J && R && J.trouver(R.compte.etat, id);
    return j ? j.nom : '';
  }

  // ---------- La liste ----------
  // Favoris (v11.7, demande du 03/12/2026) : rangés dans le COMPTE (R.compte, js/etoiles.js), donc synchronisés avec Supabase avec le reste de la
  // progression et retrouvés sur tous les appareils (ordinateur, tablette, téléphone). Avant la v11.7 ils étaient gardés sur l'appareil
  // (clé « ludoaventura-mj-favoris ») : cette liste est reprise une fois dans le compte, puis la clé est supprimée.
  var CLE_ANCIENS_FAVORIS = 'ludoaventura-mj-favoris';
  var memoire = []; // repli si la progression n'est pas disponible
  function reprendreAnciensFavoris() {
    try {
      var brut = localStorage.getItem(CLE_ANCIENS_FAVORIS);
      if (brut === null) return;
      var l = JSON.parse(brut);
      if (R && R.compte) R.compte.importerFavoris(Array.isArray(l) ? l : []);
      localStorage.removeItem(CLE_ANCIENS_FAVORIS);
    } catch (e) { /* stockage interdit ou liste illisible : on laisse tel quel */ }
  }
  reprendreAnciensFavoris();
  function favoris() {
    var l = R && R.compte ? R.compte.favorisListe() : memoire;
    return l.filter(function (id) { return !!jeuDe(id); });
  }
  function basculerFavori(id) {
    if (R && R.compte) return R.compte.basculerFavori(id); // vrai = vient d'être ajouté
    var k = memoire.indexOf(id);
    if (k >= 0) memoire.splice(k, 1); else memoire.push(id);
    return k < 0;
  }
  // v11.5 (demande du 03/12/2026) : étoile « favori » dessinée en SVG (choix de l'utilisateur sur la page de test : pointes de 60° au lieu de 36° pour le caractère ★,
  // pointes arrondies à 44 %, creux à 28 %, 65 % de la pastille, contour 1,7). Vide = contour seul ; favori = pleine (couleur : currentColor, fixée par le CSS).
  var ETOILE = '<svg class="minijeu-etoile" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><path d="M-3.5 -43.9Q0.0 -50.0 3.5 -43.9L13.8 -26.0Q16.1 -22.1 20.5 -21.2L40.6 -16.9Q47.6 -15.5 42.8 -10.2L29.0 5.1Q26.0 8.5 26.5 12.9L28.6 33.4Q29.4 40.5 22.9 37.6L4.1 29.2Q0.0 27.4 -4.1 29.2L-22.9 37.6Q-29.4 40.5 -28.6 33.4L-26.5 12.9Q-26.0 8.5 -29.0 5.1L-42.8 -10.2Q-47.6 -15.5 -40.6 -16.9L-20.5 -21.2Q-16.1 -22.1 -13.8 -26.0Z"/></svg>';
  // v10.92 : la tuile est une image (nom du jeu compris, tuile « A » validée pour les 24 jeux le 02/12/2026) ; le nom reste dans le bouton pour les
  // lecteurs d'écran. v10.99 : chaque quiz a sa tuile illustrée (img/minijeux/tuiles/quiz-<matière>-<thème>.webp, planche du 02/12/2026). Aucune image n'a d'étoile ni de « i » dessinés : seuls les vrais boutons s'affichent.
  function enAnglais(j) { return (j.cats || []).indexOf('anglais') >= 0; }
  function tuile(j, fav) {
    return '<div class="minijeu-case"><button type="button" class="minijeu-carte" data-jeu="' + j.id + '">' +
      '<img class="minijeu-img" src="' + TUILES + (j.tuile || j.id) + '.webp" alt="" width="400" height="308" decoding="async">' +
      '<span class="visually-hidden minijeu-nom">' + esc(j.nom) + '</span></button>' +
      '<button type="button" class="minijeu-fav" data-fav="' + j.id + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' + (fav ? 'Retirer ' : 'Mettre ') + esc(j.titre || j.nom) + (fav ? ' des favoris' : ' en favori') + '">' +
      ETOILE + '</button>' +
      '<button type="button" class="minijeu-info" data-info="' + j.id + '" aria-label="Comment on joue à ' + esc(j.titre || j.nom) + ' ?"><span aria-hidden="true">i</span></button>' +
      // v11.46 (demande du 12/12/2026) : drapeau britannique en bas à droite des tuiles des jeux en anglais, même taille que « i » et l'étoile.
      (enAnglais(j) ? '<span class="minijeu-langue" role="img" aria-label="Jeu en anglais"></span>' : '') + '</div>';
  }
  function ligne(cat, jeux, fav) {
    return '<section class="mj-ligne" data-cat="' + cat.id + '" aria-labelledby="mj-t-' + cat.id + '"><h3 class="mj-ligne-titre" id="mj-t-' + cat.id + '"><span aria-hidden="true">' + cat.icone + '</span> ' + esc(cat.nom) + '</h3>' +
      '<div class="mj-rail" role="group" aria-label="' + esc(cat.nom) + '">' + jeux.map(function (j) { return tuile(j, fav.indexOf(j.id) >= 0); }).join('') + '</div></section>';
  }
  // Recherche : minuscules, sans accents ; chaque mot tapé doit être le début d'un mot du nom, d'un mot-clé ou d'une catégorie du jeu.
  function mots(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  function nomsCats(j) { return (j.cats || []).map(function (id) { var c = CATEGORIES.filter(function (x) { return x.id === id; })[0]; return c ? c.nom : ''; }).join(' '); }
  function trouver(requete) {
    var q = mots(requete);
    if (!q.length) return [];
    return JEUX.filter(function (j) {
      var foin = mots(j.nom + ' ' + (j.titre || '') + ' ' + (j.mots || '') + ' ' + nomsCats(j));
      return q.every(function (m) { return foin.some(function (w) { return w.indexOf(m) === 0; }); });
    });
  }
  function resultats(requete, fav) {
    var l = trouver(requete);
    if (!l.length) return '<p class="mj-aucun" role="status">Aucun jeu ne correspond à « ' + esc(requete.trim()) + ' ». Essaie un autre mot : lettres, chiffres, quiz, multiplication…</p>';
    return '<p class="mj-nombre" role="status">' + l.length + (l.length > 1 ? ' jeux trouvés' : ' jeu trouvé') + '</p><div class="mj-rail mj-trouves" role="group" aria-label="Jeux trouvés">' +
      l.map(function (j) { return tuile(j, fav.indexOf(j.id) >= 0); }).join('') + '</div>';
  }
  function corps() {
    var fav = favoris(), h = '';
    var f = fav.map(jeuDe).filter(Boolean);
    if (f.length) h += ligne(FAVORIS, f, fav);
    CATEGORIES.forEach(function (c) {
      var l = JEUX.filter(function (j) { return j.cats && j.cats.indexOf(c.id) >= 0; });
      if (l.length) h += ligne(c, l, fav);
    });
    return h;
  }
  var recherche = ''; // texte tapé, gardé quand on revient à la liste
  function liste() {
    // v11.73 : la barre de recherche est dans le bandeau vert (index.html, #mj-recherche) ; le parchemin ne contient plus que les tuiles.
    var h = '<section class="carte-page minijeux"><div id="mj-contenu" class="mj-contenu"></div></section>';
    $('minijeux-corps').innerHTML = h;
    contenu();
  }
  // Remplit la zone sous la recherche : les lignes, ou les jeux trouvés. Garde le défilement (page et lignes) quand on ajoute un favori.
  function contenu() {
    var zone = $('mj-contenu'), page = $('minijeux-corps'), haut = page.scrollTop, rails = {};
    zone.querySelectorAll('.mj-ligne').forEach(function (l) { rails[l.dataset.cat] = l.querySelector('.mj-rail').scrollLeft; });
    var fav = favoris();
    zone.innerHTML = mots(recherche).length ? resultats(recherche, fav) : corps();
    zone.querySelectorAll('.mj-ligne').forEach(function (l) { if (rails[l.dataset.cat]) l.querySelector('.mj-rail').scrollLeft = rails[l.dataset.cat]; });
    page.scrollTop = haut;
  }

  // ---------- Une partie ----------
  var DEPARTS = {
    fabrique: function () { return B.generer('fabrique', B.defaut(), Math.random); },
    // Un jeu de sons au hasard, sur tous les sons (aucun niveau). Une carte qui ne sort pas est remplacée par un autre jeu.
    sons: function (jeuForce) { // jeuForce : un jeu précis (tests et capture d'écran), sinon au hasard
      var jeux = jeuForce ? [jeuForce] : PH.JEUX.map(function (x) { return x.id; }).sort(function () { return Math.random() - 0.5; }), c = null;
      for (var k = 0; k < jeux.length && !c; k++) c = PH.generer(jeux[k], PH.TOUS_SONS, Math.random, []);
      c.type = 'grammaire';
      c.consigne = c.consigne || PH.jeu(c.jeu).nom;
      return c;
    }
  };
  var cible = null; // cible précédente du moteur de js/grammaire-carte.js (à rendre en quittant « Les sons »)
  function visee(boite) {
    var r = GC.viser(boite, {
      carte: function () { return etat && etat.carte; },
      actif: function () { return !!etat && !etat.fini; },
      fini: function (reponse) { corrigerSons(reponse); },
      sauver: function () { /* un mini-jeu ne se reprend pas */ }
    });
    if (!cible) cible = r; // seule la toute première cible (celle du plateau) est à rendre
  }
  function rendre() { if (cible) { GC.viser(cible.boite, cible.rappels); cible = null; } }
  // « Les sons » : la réponse est donnée, on montre la correction puis le résultat (10 étoiles).
  function corrigerSons(reponse) {
    var c = etat.carte;
    c.reponseDonnee = reponse;
    c.juste = PH.juste(c, reponse);
    GC.afficher(c);
    terminer(c.juste, null, PH.solution(c), true);
  }
  // Démonte le mini-jeu à module en cours (boucle d'animation, clavier, minuteurs).
  function demonter() { if (etat && etat.inst) { etat.inst.detruire(); etat.inst = null; } }
  function lancer(idJeu, idProfil, jeuForce) {
    var j = jeuDe(idJeu);
    if (!j || (!DEPARTS[idJeu] && !(j.module && window[j.module]))) return;
    rendre(); demonter();
    etat = { jeu: j, profil: idProfil || null, carte: DEPARTS[idJeu] ? DEPARTS[idJeu](jeuForce) : null, inst: null, fini: false };
    $('titre-minijeu').textContent = j.titre || j.nom;
    window.Aventura.afficher('ecran-minijeu');
    if (j.module) { // jeu à lui seul (étoiles, aventure) : il se dessine lui-même dans l'écran et dit quand il est fini
      $('minijeu-corps').innerHTML = '<section class="carte-page minijeu"><p class="minijeu-qui">' + (etat.profil && nomJoueur(etat.profil) ? esc(nomJoueur(etat.profil)) + ' joue' : '') +
        '</p><div class="minijeu-jeu" id="minijeu-jeu"></div></section>';
      var moi = etat;
      etat.inst = window[j.module].monter($('minijeu-jeu'), { profil: etat.profil, quiz: j.quiz, mode: j.mode, fini: function (gagne, ligne, bonus) { if (etat === moi) terminer(gagne, null, null, false, ligne, bonus); } });
      return;
    }
    dessiner();
    // La consigne est lue une fois toute seule (les petits ne lisent pas encore), comme dans les baby jeux.
    var c = etat.carte;
    if (window.Voix && window.Voix.disponible() && c.oral) setTimeout(function () { if (etat && etat.carte === c && !etat.fini) window.Voix.lire(c.oral); }, 300);
  }

  function dessiner() {
    if (!etat) return;
    var c = etat.carte;
    if (c.module === 'phonemes') {
      $('minijeu-corps').innerHTML = '<section class="carte-page minijeu" aria-live="polite">' +
        '<p class="minijeu-qui">' + (etat.profil && nomJoueur(etat.profil) ? esc(nomJoueur(etat.profil)) + ' joue' : '') + '</p>' +
        '<p class="minijeu-consigne">' + esc(c.consigne) + '</p><div class="carte-gram" id="minijeu-gram"></div><div id="minijeu-fin"></div></section>';
      visee($('minijeu-gram'));
      GC.afficher(c);
      return;
    }
    $('minijeu-corps').innerHTML = '<section class="carte-page minijeu" aria-live="polite">' +
      '<p class="minijeu-qui">' + (etat.profil && nomJoueur(etat.profil) ? esc(nomJoueur(etat.profil)) + ' joue' : '') + '</p>' +
      '<p class="minijeu-consigne">' + esc(c.consigne) + '</p>' +
      '<div class="minijeu-jeu" id="minijeu-jeu">' + BC.html(c, false, { boutons: function () { return ''; }, relier: function () { return ''; } }) + '</div></section>';
  }

  // Outils donnés aux gestes de js/baby-carte.js (comme dans js/grammaire-carte.js).
  var outils = {
    afficher: function () { dessiner(); },
    repondre: function (reponse, texte) { terminer(true, texte); },
    sauver: function () { /* rien à garder : un mini-jeu ne se reprend pas après un rechargement */ },
    focus: function (sel) { var x = $('minijeu-corps').querySelector(sel); if (x) x.focus({ preventScroll: true }); },
    attendre: function (fn) { setTimeout(fn, 450); }
  };

  // Fin de partie : 10 étoiles pour le profil choisi, une seule fois, gagnée ou perdue. Aucun niveau, aucune progression
  // (rien n'est noté dans les matières du joueur).
  function terminer(gagne, texte, solution, dansCarte, ligne, bonus) {
    if (!etat || etat.fini) return;
    etat.fini = true;
    var total = ETOILES + Math.max(0, Math.floor(bonus || 0)); // v10.72 : « Aventure » ajoute les étoiles ramassées pendant la partie
    demonter();
    var gain = null;
    try {
      var s = etat.profil && R && R.compte.pourJoueur(etat.profil);
      if (s) { s.visite(); gain = s.gagner(total, 'minijeu', etat.jeu.nom); }
    } catch (e) { gain = null; }
    // v10.62 : ces étoiles s'envolent vers « Mon compte » (son et vibration compris) quand le joueur revient à l'accueil.
    if (gain && R && R.annoncerGain) R.annoncerGain(total);
    var nom = nomJoueur(etat.profil);
    var h = '<section class="carte-page minijeu minijeu-fin" role="status">' +
      '<p class="minijeu-bravo">' + (gagne ? 'Bravo' + (nom ? ' ' + esc(nom) : '') + ' !' : 'Dommage, mais tu as bien joué !') + '</p>' +
      (texte ? '<p class="minijeu-resultat">Ton mot : <strong>' + esc(texte) + '</strong></p>' : '') +
      (solution ? '<p class="minijeu-resultat">' + esc(solution) + '</p>' : '') +
      (ligne ? '<p class="minijeu-resultat">' + ligne + '</p>' : '') + // résultat d'un jeu à module (HTML fabriqué par le jeu, sans saisie du joueur)
      '<p class="fin-gain">' + ico('i-etoile', 'ico-gain') + '<strong>+' + total + ' étoiles</strong></p>' +
      (gain && gain.apres > gain.avant ? '<p class="fin-niveau">Niveau ' + gain.apres + ' atteint !</p>' : '') +
      (gain && gain.coffres && gain.coffres.length ? '<p class="petit">Un coffre t’attend dans « Mon compte ».</p>' : '') +
      '<div class="minijeu-actions"><button type="button" class="btn btn-principal" id="minijeu-rejouer">Rejouer</button>' +
      '<button type="button" class="btn btn-secondaire" id="minijeu-liste">Autres mini-jeux</button>' +
      '<button type="button" class="btn btn-secondaire" id="minijeu-accueil">Retour à l\'accueil</button></div></section>';
    if (dansCarte) $('minijeu-fin').innerHTML = h; else $('minijeu-corps').innerHTML = h; // « Les sons » : la carte corrigée reste visible
    var b = $('minijeu-rejouer'); if (b) b.focus({ preventScroll: true });
    // « Les sons » : le clic qui termine la partie vient de faire dire un phonème (0,5 s), on ne le coupe pas.
    if (!dansCarte && window.Voix && window.Voix.taire) window.Voix.taire();
  }

  // ---------- Branchements ----------
  $('btn-minijeux').addEventListener('click', function () { window.Aventura.afficher('ecran-minijeux'); });
  // Pastille « i » : la fenêtre d'explication d'un jeu (nom, explication, capture d'écran). Se ferme avec « Fermer », Échap ou un clic à côté.
  // v10.60 : la fenêtre ne s'ouvre qu'une fois la capture du bon jeu chargée et décodée ; avant, l'ancienne image restait
  // visible une fraction de seconde (celle du jeu ouvert en dernier) le temps que la nouvelle arrive.
  var ouverture = 0; // le dernier clic sur « i » gagne
  function expliquer(j) {
    var f = $('minijeu-info');
    if (!f || !j) return;
    var n = ++ouverture;
    $('minijeu-info-titre').textContent = j.titre || j.nom;
    $('minijeu-info-texte').textContent = j.aide;
    var img = $('minijeu-info-img');
    img.alt = 'Capture d’écran de ' + (j.titre || j.nom) + ' : une partie en cours';
    function ouvrir() { if (n === ouverture && !f.open) f.showModal(); }
    if (f.open) { img.src = IMAGES + (j.capture || j.id) + '.webp'; return; }
    img.src = IMAGES + (j.capture || j.id) + '.webp'; // fenêtre fermée : le changement d'image ne se voit pas
    if (img.decode) img.decode().then(ouvrir, ouvrir); else ouvrir(); // image introuvable : on ouvre quand même (texte seul)
  }
  $('minijeux-corps').addEventListener('click', function (e) {
    var i = e.target.closest('.minijeu-info');
    if (i) { expliquer(jeuDe(i.dataset.info)); return; }
    var f = e.target.closest('.minijeu-fav');
    if (f) { basculerFavori(f.dataset.fav); contenu(); var re = $('minijeux-corps').querySelector('.minijeu-fav[data-fav="' + f.dataset.fav + '"]'); if (re) re.focus({ preventScroll: true }); return; }
    var b = e.target.closest('.minijeu-carte');
    if (!b) return;
    // « Qui joue ? » : un seul profil, pour recevoir les étoiles.
    window.Aventura.demanderJoueurs(1, function (sl) { lancer(b.dataset.jeu, sl && sl[0]); });
  });
  $('mj-recherche').addEventListener('input', function (e) { // le champ vit dans le bandeau : il garde son texte quand on revient à la liste
    recherche = e.target.value;
    contenu();
  });
  $('minijeu-info-fermer').addEventListener('click', function () { $('minijeu-info').close(); });
  $('minijeu-info').addEventListener('click', function (e) { if (e.target === this) this.close(); }); // clic sur le fond grisé
  $('minijeu-corps').addEventListener('click', function (e) {
    if (!etat) return;
    if (e.target.closest('#minijeu-rejouer')) { lancer(etat.jeu.id, etat.profil); return; }
    if (e.target.closest('#minijeu-liste')) { rendre(); window.Aventura.afficher('ecran-minijeux'); return; }
    if (e.target.closest('#minijeu-accueil')) { rendre(); demonter(); etat = null; window.Aventura.afficher('ecran-accueil'); return; }
    if (etat.fini || !etat.carte) return;
    if (etat.carte.module === 'phonemes') GC.toucher(e); else BC.toucher(etat.carte, e, outils);
  });
  $('minijeu-retour').addEventListener('click', function () {
    demonter(); etat = null; rendre();
    if (window.Voix && window.Voix.taire) window.Voix.taire();
    window.Aventura.afficher('ecran-minijeux');
  });
  // Le moteur des cartes de grammaire revient au plateau dès qu'on quitte l'écran d'un mini-jeu.
  // v11.7 : la progression du compte vient d'être remplacée (connexion, synchronisation avec un autre appareil) : la liste relit les favoris.
  document.addEventListener('aventura-progression', function () { if ($('mj-contenu')) contenu(); });
  document.addEventListener('aventura-ecran', function (e) { if (e.detail !== 'ecran-minijeu') { rendre(); demonter(); } if (e.detail === 'ecran-minijeux') liste(); });
  if (!$('ecran-minijeux').hidden) liste();

  window.Minijeux = { JEUX: JEUX, CATEGORIES: CATEGORIES, ETOILES: ETOILES, trouver: trouver, carte: function () { return etat && etat.carte; }, lancer: lancer }; // carte() et lancer() : pour les tests et les captures
})();
