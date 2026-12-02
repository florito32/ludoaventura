// Préparation de la partie sur UN seul écran (v10.92, demande du 02/12/2026, apparence D de la page de test
// outils/propositions-preparation.html). Remplace les onglets et bandeaux déroulants de la v10.13.
//
// Ce fichier ne change PAS la logique du jeu : les choix restent les cases rondes de index.html (rangées .reglage-ligne),
// gérées par js/plateau.js, qui montre ou cache chaque rangée selon la matière. Ici on ne fait que l'affichage :
//   - chaque case de matière, d'exercice (Calcul mental, Orthographe, Quiz…) reçoit son bouton illustré (img/preparation/) ;
//   - le niveau de 1 à 10 s'affiche en étoiles (celles jusqu'au niveau choisi sont dorées) ;
//   - « Et plus précisément : » sépare la matière de son exercice, seulement quand il y en a un.
// Le texte de chaque case reste dans la page (caché à l'œil, lu par les lecteurs d'écran), les cases gardent leur rôle.
// plateau.js appelle Selecteur.maj() à chaque rafraîchissement de l'étape 2.
(function () {
  'use strict';

  var DOSSIER = 'img/preparation/';
  // Image de chaque case (valeur de la case → fichier). Rangées illustrées : la matière, et les exercices.
  var IMAGES = {
    matieres: { maths: 'maths', francais: 'francais', geographie: 'geographie', histoire: 'histoire', lettres: 'lettres', chiffres: 'chiffres' },
    'suivre-matieres': { maths: 'maths', francais: 'francais', geographie: 'geographie', histoire: 'histoire', lettres: 'lettres', chiffres: 'chiffres' },
    francais: { orthographe: 'orthographe', conjugaison: 'conjugaison', grammaire: 'grammaire' },
    'type-maths': { calcul: 'calcul', probleme: 'probleme' },
    'mode-savoir': { quiz: 'quiz', normal: 'normal' }
  };
  // Rangées « exercice » : le séparateur « Et plus précisément » s'affiche dès que l'une est visible.
  var LIGNES_TYPE = ['reglage-francais', 'reglage-type-maths', 'reglage-mode-savoir'];

  var conteneur;

  function $(id) { return document.getElementById(id); }

  // Ajoute le bouton illustré à chaque case des rangées connues (une seule fois par case : plateau.js recrée parfois les cases).
  function illustrer() {
    Object.keys(IMAGES).forEach(function (id) {
      var boite = $(id);
      if (!boite) return;
      boite.querySelectorAll('.pack').forEach(function (l) {
        var i = l.querySelector('input'), f = i && IMAGES[id][i.value];
        if (!f || l.classList.contains('pack-illustre')) return;
        var img = document.createElement('img');
        img.className = 'pack-img';
        img.src = DOSSIER + f + '.webp';
        img.alt = ''; // le nom de la case est lu dans son texte
        img.draggable = false;
        l.classList.add('pack-illustre');
        l.insertBefore(img, i.nextSibling);
      });
    });
  }

  // Niveau en étoiles : toutes celles jusqu'au niveau choisi (inclus) sont dorées.
  function etoiles() {
    var boite = $('niveau-prog');
    if (!boite) return;
    var niv = 0;
    boite.querySelectorAll('input:checked').forEach(function (i) { niv = Number(i.value) || 0; });
    boite.querySelectorAll('.pack').forEach(function (l) {
      var v = Number(l.querySelector('input').value) || 0;
      l.classList.add('pack-etoile');
      var sp = l.querySelector('span'); if (sp) sp.dataset.n = v;
      l.classList.toggle('doree', v <= niv);
    });
  }

  function maj() {
    illustrer();
    etoiles();
    var sep = $('sep-precis');
    if (sep) sep.hidden = !LIGNES_TYPE.some(function (id) { var l = $(id); return l && !l.hidden; });
  }

  // La rangée de l'écran qui porte un choix (pour le guide de Ludo) : 'matiere', 'type', 'niveau' ou 'signes'.
  var LIGNES = {
    matiere: ['reglage-matiere'],
    type: LIGNES_TYPE,
    niveau: ['reglage-niveau-prog', 'reglage-niveau-maths', 'reglage-niveau-ortho', 'reglage-niveau-conj', 'reglage-niveau-gram', 'reglage-niveau-savoir'],
    signes: ['reglage-nb-signes']
  };
  function ligne(cle) {
    var ids = LIGNES[cle] || [];
    for (var i = 0; i < ids.length; i++) { var l = $(ids[i]); if (l && !l.hidden) return l; }
    return null;
  }

  function init() {
    conteneur = $('choix-matiere');
    if (!conteneur) return;
    // Un choix change : les étoiles se redorent tout de suite (plateau.js rafraîchit ensuite l'étape).
    conteneur.addEventListener('change', etoiles);
    maj();
  }

  // Un seul bouton « Valider » (celui du bas de l'écran) : pour Ludo.
  function boutonValider() { return $('btn-valider-reglages'); }
  window.Selecteur = { maj: maj, boutonValider: boutonValider, onglet: ligne };
  init();
})();
