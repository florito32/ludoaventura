// Garde de l'écran de lancement (v11.44, choix de l'utilisateur le 12/12/2026) : l'écran vert n'est montré qu'à l'OUVERTURE du jeu,
// pas quand on revient à l'accueil après une partie. Revenir à l'accueil recharge la page ; js/plateau.js (retourAccueil) laisse alors
// un petit mot dans l'onglet (sessionStorage). Ce script, lu avant que l'écran soit dessiné, le consomme (une seule fois) et pose
// la classe « sans-lancement » sur <html> ; css/lancement.css masque alors l'écran. Volontairement minuscule et sans « defer ».
(function () {
  'use strict';
  try {
    if (sessionStorage.getItem('ludoaventura-sans-lancement')) {
      sessionStorage.removeItem('ludoaventura-sans-lancement');
      document.documentElement.classList.add('sans-lancement');
    }
  } catch (e) { /* stockage refusé : l'écran de lancement s'affiche comme à l'ouverture */ }
})();
