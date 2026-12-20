// Installer Aventura sur l'écran d'accueil (v11.82, demande du 18/12/2026) : téléphones et tablettes (Android, iPhone, iPad).
// Pas de service worker ni de copie hors ligne : le jeu vient toujours du site en ligne (décision du 12/11/2026 gardée pour la mise à jour).
// Android (Chrome) : l'événement « beforeinstallprompt » permet d'ouvrir la fenêtre d'installation du navigateur depuis notre bouton
// (developer.mozilla.org/docs/Web/API/BeforeInstallPromptEvent). Sans lui (iPhone, iPad, autres navigateurs), la carte explique les étapes.
// La carte est dans Paramètres › Aide ; elle reste cachée sur ordinateur et quand le jeu est déjà ouvert comme application.
(function () {
  'use strict';

  var carte = document.getElementById('installer-carte');
  var bouton = document.getElementById('btn-installer');
  var texte = document.getElementById('installer-texte');
  var boutonTourne = document.getElementById('btn-installer-tourne'); // même bouton, sur l'écran « Tourne ton téléphone » (v11.87)
  var aideTourne = document.getElementById('installer-tourne-aide'); // étapes à suivre quand Chrome n'a pas encore proposé l'installation (v11.89)
  if (!carte || !bouton || !texte) return;

  var ua = navigator.userAgent || '';
  var iphone = /iPhone|iPod/.test(ua);
  // iPad récent : Safari se présente comme un Mac, mais avec un écran tactile.
  var ipad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var tactile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var propose = null; // événement beforeinstallprompt mis de côté

  function dejaInstallee() {
    // v11.86 : le manifeste demande « fullscreen » (repli : standalone) ; les deux modes comptent comme « installée ».
    return (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches)) || window.navigator.standalone === true;
  }

  function afficher() {
    // Sur l'écran « Tourne ton téléphone » : le bouton n'apparaît que si le navigateur peut ouvrir l'installation (Android, Chrome).
    // v11.89 : sur Android, le bouton est là tout de suite. Chrome ne donne l'événement d'installation qu'après un toucher et
    // 30 secondes sur la page (web.dev/articles/install-criteria) : tant qu'il manque, le bouton montre les étapes du menu.
    if (boutonTourne) boutonTourne.hidden = !((propose || android) && !dejaInstallee());
    if (aideTourne && propose) aideTourne.hidden = true;
    if (dejaInstallee()) { carte.hidden = true; return; }
    if (propose) {
      texte.textContent = 'Mets l’icône d’Aventura sur l’écran d’accueil de ton appareil.';
      bouton.hidden = false;
      carte.hidden = false;
    } else if (iphone || ipad) {
      texte.textContent = 'Dans Safari, touche le bouton Partager (le carré avec une flèche), puis « Sur l’écran d’accueil ».';
      bouton.hidden = true;
      carte.hidden = false;
    } else if (android || tactile) {
      texte.textContent = 'Dans le menu de ton navigateur (les trois points), choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».';
      bouton.hidden = true;
      carte.hidden = false;
    } else {
      carte.hidden = true; // ordinateur : on joue dans le navigateur
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); // garde l'événement pour l'ouvrir au clic sur notre bouton
    propose = e;
    afficher();
  });
  window.addEventListener('appinstalled', function () { propose = null; afficher(); });

  function installer() {
    if (!propose) { if (aideTourne) aideTourne.hidden = false; return; } // pas encore d'événement : on montre le chemin par le menu
    var e = propose;
    propose = null; // un événement ne sert qu'une fois
    try {
      e.prompt();
      if (e.userChoice && e.userChoice.then) e.userChoice.then(afficher, afficher);
    } catch (err) { afficher(); }
  }
  bouton.addEventListener('click', installer);
  if (boutonTourne) boutonTourne.addEventListener('click', installer);

  afficher();
})();
