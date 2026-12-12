// Numéro de version du site + historique des changements.
// À chaque mise en ligne : incrémenter VERSION ici et ajouter une entrée en tête de js/version-historique.js.
// Le badge s'insère dans tout élément portant l'attribut [data-version].
(function () {
  'use strict';

  var VERSION = '11.45';

  // L'historique (ce qui a changé à chaque version) est dans js/version-historique.js, chargé au premier clic.

  // Construit la fenêtre d'historique (élément <dialog> natif, accessible au clavier).
  function buildDialog() {
    var dialog = document.createElement('dialog');
    dialog.className = 'version-dialog';
    dialog.setAttribute('aria-labelledby', 'version-title');

    var html = '<h2 id="version-title">Historique des versions</h2><ol class="version-list">';
    (window.SITE_HISTORY || []).forEach(function (item) {
      html += '<li><h3>v' + item.v + ' <time datetime="' + item.date + '">' +
        new Date(item.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) +
        '</time></h3><ul>';
      item.changes.forEach(function (c) { html += '<li>' + c + '</li>'; });
      html += '</ul></li>';
    });
    html += '</ol><form method="dialog"><button class="version-close">Fermer</button></form>';
    dialog.innerHTML = html;

    // Clic sur le fond (hors contenu) : fermeture.
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    document.body.appendChild(dialog);
    return dialog;
  }

  // v9.5 (17/11/2026) : le numéro de version cliquable et l'historique ne sont montrés qu'au compte de l'auteur.
  // Audit de sécurité F3 (10/12/2026, choix de l'utilisateur) : plus d'adresse e-mail dans le code. La base dit si le compte connecté est
  // « auteur » : fonction est_admin() de Supabase (table admins, outils/supabase/20261210_admins.sql), appelée avec le jeton du joueur ;
  // la réponse dépend de auth.uid(), que le navigateur ne peut pas choisir. Une session inventée dans le stockage n'a pas de jeton valable :
  // la base refuse, rien ne s'affiche. Ce n'est qu'un masquage d'affichage : l'historique (js/version-historique.js) reste un fichier public.
  var verdict = { uid: null, promesse: null };
  function uidSession() {
    try {
      var s = JSON.parse(localStorage.getItem('ludoaventura-session') || 'null');
      return (s && s.user && typeof s.user.id === 'string' && s.user.id) || null;
    } catch (e) { return null; }
  }
  // Promesse : vrai si la base confirme le rôle « auteur » du compte connecté. Une seule demande par compte et par ouverture du jeu.
  function estAdmin() {
    var uid = uidSession();
    if (!uid || !window.Compte || !window.Compte.rpc) { verdict = { uid: null, promesse: null }; return Promise.resolve(false); }
    if (verdict.uid !== uid || !verdict.promesse) {
      verdict = { uid: uid, promesse: window.Compte.rpc('est_admin', {}).then(function (r) { return r === true; }, function () {
        verdict.promesse = null; // erreur réseau : on redemandera au prochain rafraîchissement
        return false;
      }) };
    }
    return verdict.promesse;
  }

  var dialog = null;
  function rafraichir() { return estAdmin().then(afficher); }
  function afficher(admin) {
    var slots = document.querySelectorAll('[data-version]');
    slots.forEach(function (slot) {
      slot.hidden = !admin;
      // v10.91 : dans Paramètres › Aide, le badge de l'administrateur prend la place du numéro simple (data-remplace = id de ce numéro).
      var remplace = slot.getAttribute('data-remplace') && document.getElementById(slot.getAttribute('data-remplace'));
      if (remplace) remplace.hidden = admin;
      if (!admin || slot.querySelector('.version-badge')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'version-badge';
      // Texte visible « v1.x » + précision réservée aux lecteurs d'écran.
      btn.innerHTML = 'v' + VERSION + '<span class="visually-hidden"> — historique des versions</span>';
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.addEventListener('click', ouvrir);
      slot.appendChild(btn);
    });
  }
  // Premier clic : charge l'historique, puis ouvre la fenêtre.
  var chargement = null;
  function charger() {
    if (window.SITE_HISTORY) return Promise.resolve();
    if (!chargement) chargement = new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = 'js/version-historique.js?v=' + VERSION;
      s.onload = s.onerror = function () { ok(); };
      document.head.appendChild(s);
    });
    return chargement;
  }
  function ouvrir() {
    charger().then(function () {
      if (!dialog) dialog = buildDialog();
      if (!dialog.open) dialog.showModal();
    });
  }
  function init() { rafraichir(); }

  // Appelé par js/compte.js à la connexion et à la déconnexion.
  window.SiteVersion = { rafraichir: rafraichir };
  window.SITE_VERSION = VERSION;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
