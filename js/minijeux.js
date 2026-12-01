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
// Pour en ajouter un : une ligne dans JEUX (+ sa capture : python3 outils/captures_minijeux.py <id>), et soit sa fonction de départ dans DEPARTS (elle rend { carte, titre… }), soit un champ
// « module » : un script qui expose window.X.monter(hote, { fini(gagne, ligneHtml) }) et rend { detruire() }.
(function () {
  'use strict';

  var B = window.Baby, BC = window.BabyCarte, R = window.Recompenses, PH = window.Phonemes, GC = window.GrammaireCarte;
  var $ = function (id) { return document.getElementById(id); };
  var ETOILES = 10; // par partie terminée, gagnée ou perdue
  var IMAGES = 'img/minijeux/'; // une capture d'écran par jeu : <id>.webp
  var JEUX = [
    { id: 'fabrique', nom: 'La fabrique à mots', icone: '🏭', aide: 'Fabrique des mots avec des lettres et des sons, puis écoute-les.' },
    { id: 'sons', nom: 'Les sons', icone: '👂', aide: 'Complète, trie, relie : trouve les sons des mots (phonèmes).' },
    { id: 'etoiles', nom: 'Course aux étoiles', icone: '⭐', module: 'MJEtoiles', aide: 'Choisis la bonne réponse parmi trois, gagne des étoiles et bats ton record.' },
    { id: 'aventure', nom: 'Aventure des multiplications', icone: '🏃', module: 'MJAventure', aide: 'Cours, saute et casse la caisse qui donne le nombre à trouver : il change à chaque fois et l’aventure ne s’arrête que quand tu n’as plus de cœur.' },
    { id: 'quiz', nom: 'Quiz', icone: '❓', module: 'MJQuiz', aide: 'Histoire et Géographie : 10 ou 15 questions, 15 secondes pour répondre, un niveau de 1 à 10 à choisir.' },
    { id: 'reperes', nom: 'Chasse aux lettres', icone: '🔎', module: 'MJReperes', aide: 'Trouve le plus de fois possible la lettre demandée en une minute : b ou d, m ou n…' },
    { id: 'chiffres', nom: 'Attrape le chiffre', icone: '🎲', module: 'MJChiffres', aide: 'Trouve le plus de fois possible le chiffre demandé en une minute : 6 ou 9, 2 ou 5, 3 ou 8…' },
    { id: 'bulles', nom: 'Les bulles', icone: '🫧', module: 'MJBulles', aide: 'Éclate les bulles dans l’ordre, du plus petit chiffre au plus grand, puis d’autres arrivent. 10 niveaux (de 1 à 10 jusqu’à de 1 à 100), 1 minute, 3 cœurs.' },
    { id: 'alphabet', nom: 'Alphabet dans l’ordre', icone: '🔤', module: 'MJAlphabet', aide: 'Éclate les bulles dans l’ordre de l’alphabet, de la première lettre à la dernière, puis d’autres arrivent. 1 minute, 3 cœurs.' },
    { id: 'compte', nom: 'Compte les objets', icone: '🧮', module: 'MJCompte', aide: 'Compte les objets (de 1 à 10) et touche le bon chiffre. 1 minute, 3 cœurs.' },
    { id: 'manque', nom: 'Le chiffre qui manque', icone: '❓', module: 'MJManque', aide: 'Trouve le chiffre qui manque dans une suite de quatre chiffres (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'ordre', nom: 'Du plus petit au plus grand', icone: '📶', module: 'MJOrdre', aide: 'Touche les quatre chiffres (de 1 à 10) du plus petit au plus grand, puis d’autres arrivent. 1 minute, 3 cœurs.' },
    { id: 'plus', nom: 'Où y en a-t-il le plus ?', icone: '⚖️', module: 'MJPlus', aide: 'Deux paniers : touche celui qui contient le plus d’objets (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'ajoute', nom: 'J’en ajoute', icone: '➕', module: 'MJAjoute', aide: 'Tu as quelques objets et on t’en donne encore : combien en as-tu en tout ? Touche le bon chiffre (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'doigts', nom: 'Les doigts', icone: '✋', module: 'MJDoigts', aide: 'Compte les doigts levés (de 1 à 10) et touche le bon chiffre. 1 minute, 3 cœurs.' },
    { id: 'relier', nom: 'Relier dés et chiffres', icone: '🎲', module: 'MJRelier', aide: 'Touche un dé, puis le chiffre qui dit combien il a de points (de 1 à 6). 1 minute, 3 cœurs.' },
    { id: 'entends', nom: 'J’entends le chiffre', icone: '👂', module: 'MJEntends', aide: 'Écoute le chiffre dit par la voix (🔊 pour le réécouter) et touche-le (de 1 à 10). 1 minute, 3 cœurs.' },
    { id: 'lmanque', nom: 'La lettre qui manque', icone: '🔡', module: 'MJLManque', aide: 'Trouve la lettre qui manque dans une suite de quatre lettres de l’alphabet. 1 minute, 3 cœurs.' },
    { id: 'lentends', nom: 'J’entends la lettre', icone: '🗣️', module: 'MJLEntends', aide: 'Écoute la lettre dite par la voix (🔊 pour la réécouter) et touche-la parmi quatre. 1 minute, 3 cœurs.' },
    { id: 'premiere', nom: 'La première lettre', icone: '🍌', module: 'MJPremiere', aide: 'Regarde l’image : par quelle lettre commence son nom ? Touche-la parmi quatre (🔊 pour écouter le mot). 1 minute, 3 cœurs.' },
    { id: 'grandes', nom: 'Grandes et petites', icone: '🔗', module: 'MJGrandes', aide: 'Touche une MAJUSCULE, puis la minuscule qui lui correspond : A et a, B et b… 1 minute, 3 cœurs.' },
    { id: 'voyelle', nom: 'Voyelle ou consonne', icone: '🅰️', module: 'MJVoyelle', aide: 'Une lettre s’affiche : est-ce une voyelle (A, E, I, O, U) ou une consonne ? Touche le bon bouton. 1 minute, 3 cœurs.' },
    { id: 'syllabes', nom: 'Les syllabes', icone: '🗣️', module: 'MJSyllabes', aide: 'Écoute la syllabe dite par la voix (🔊 pour la réécouter) : ba, di, mo… Touche-la parmi quatre. 1 minute, 3 cœurs.' },
    { id: 'ecritures', nom: 'Un son, des écritures', icone: '✏️', module: 'MJEcritures', aide: 'Écoute le son dit par la voix (🔊 pour le réécouter) : in, an, o… Touche une façon de l’écrire parmi quatre : IN, AIN, UN… 1 minute, 3 cœurs.' }
  ];
  var etat = null; // partie en cours : { jeu, profil, carte, fini }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(id, cl) { return '<svg class="ico ' + (cl || '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function jeuDe(id) { return JEUX.filter(function (j) { return j.id === id; })[0] || null; }
  function nomJoueur(id) {
    var J = window.Joueurs, j = J && R && J.trouver(R.compte.etat, id);
    return j ? j.nom : '';
  }

  // ---------- La liste ----------
  function liste() {
    var h = '<section class="carte-page minijeux"><p class="minijeux-intro">Choisis un mini-jeu. À chaque partie terminée, tu gagnes ' +
      ETOILES + ' ' + ico('i-etoile', 'ico-gain') + ' étoiles, sans rien changer à ton niveau.</p><div class="minijeux-liste" role="group" aria-label="Mini-jeux">';
    JEUX.forEach(function (j) {
      h += '<div class="minijeu-case"><button type="button" class="minijeu-carte" data-jeu="' + j.id + '"><span class="minijeu-ico" aria-hidden="true">' + j.icone + '</span>' +
        '<span class="minijeu-nom">' + esc(j.nom) + '</span></button>' +
        '<button type="button" class="minijeu-info" data-info="' + j.id + '" aria-label="Comment on joue à ' + esc(j.nom) + ' ?"><span aria-hidden="true">i</span></button></div>';
    });
    $('minijeux-corps').innerHTML = h + '</div></section>';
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
    $('titre-minijeu').textContent = j.nom;
    window.Aventura.afficher('ecran-minijeu');
    if (j.module) { // jeu à lui seul (étoiles, aventure) : il se dessine lui-même dans l'écran et dit quand il est fini
      $('minijeu-corps').innerHTML = '<section class="carte-page minijeu"><p class="minijeu-qui">' + (etat.profil && nomJoueur(etat.profil) ? esc(nomJoueur(etat.profil)) + ' joue' : '') +
        '</p><div class="minijeu-jeu" id="minijeu-jeu"></div></section>';
      var moi = etat;
      etat.inst = window[j.module].monter($('minijeu-jeu'), { profil: etat.profil, fini: function (gagne, ligne, bonus) { if (etat === moi) terminer(gagne, null, null, false, ligne, bonus); } });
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
    $('minijeu-info-titre').textContent = j.nom;
    $('minijeu-info-texte').textContent = j.aide;
    var img = $('minijeu-info-img');
    img.alt = 'Capture d’écran de ' + j.nom + ' : une partie en cours';
    function ouvrir() { if (n === ouverture && !f.open) f.showModal(); }
    if (f.open) { img.src = IMAGES + j.id + '.webp'; return; }
    img.src = IMAGES + j.id + '.webp'; // fenêtre fermée : le changement d'image ne se voit pas
    if (img.decode) img.decode().then(ouvrir, ouvrir); else ouvrir(); // image introuvable : on ouvre quand même (texte seul)
  }
  $('minijeux-corps').addEventListener('click', function (e) {
    var i = e.target.closest('.minijeu-info');
    if (i) { expliquer(jeuDe(i.dataset.info)); return; }
    var b = e.target.closest('.minijeu-carte');
    if (!b) return;
    // « Qui joue ? » : un seul profil, pour recevoir les étoiles.
    window.Aventura.demanderJoueurs(1, function (sl) { lancer(b.dataset.jeu, sl && sl[0]); });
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
  document.addEventListener('aventura-ecran', function (e) { if (e.detail !== 'ecran-minijeu') { rendre(); demonter(); } if (e.detail === 'ecran-minijeux') liste(); });
  if (!$('ecran-minijeux').hidden) liste();

  window.Minijeux = { JEUX: JEUX, ETOILES: ETOILES, carte: function () { return etat && etat.carte; }, lancer: lancer }; // carte() et lancer() : pour les tests et les captures
})();
