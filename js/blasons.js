// Blasons de rang (demande du 26/12/2026, backlog lignes 842 à 847) : 20 blasons, un tous les 5 niveaux, sur la moyenne
// des 5 matières (choix de l'utilisateur sur la page de test). Ce module donne le rang, dessine le blason, ouvre sa fiche,
// la page « Mes blasons » (un sentier qui monte) et l'animation « Nouveau blason ! ». Rien n'est enregistré : le rang se
// déduit toujours des niveaux du joueur (js/joueurs.js). Utilisable aussi dans les tests Node.
// Bandeaux (02/01/2027) : chaque blason compte 5 niveaux (1 à 5), un bandeau par niveau posé au-dessus du blason, aux
// couleurs de celui-ci (img/bandeaux/tTT-n.webp). Une « étape » = un niveau de 1 à 100 ; le sentier en montre 100.
(function (racine) {
  'use strict';

  var NOMS = ['Graine d’aventurier', 'Pousse du sentier', 'Apprenti du camp', 'Page de la clairière', 'Veilleur de l’orée',
    'Porteur de lanterne', 'Cartographe des bois', 'Arpenteur des brumes', 'Éclaireur des gués', 'Écuyer des marches',
    'Pisteur des royaumes', 'Voyageur des chroniques', 'Chevalier du seuil', 'Gardien des archives', 'Paladin des citadelles',
    'Navigateur des confins', 'Stratège des blasons', 'Maître d’armes', 'Archonte des savoirs', 'Souverain des mondes'];

  // Niveaux 0 à 5 → blason 1, 6 à 10 → blason 2 … 96 à 100 → blason 20.
  function rangDe(n) { return Math.max(1, Math.min(20, Math.ceil(n / 5))); }
  function niveau(j) { return Math.floor(racine.Joueurs.scoreGlobal(j)); }
  function rang(j) { return rangDe(niveau(j)); }
  function nom(t) { return NOMS[t - 1]; }
  function deux(t) { return (t < 10 ? '0' : '') + t; }
  function image(t) { return 'img/blasons/t' + deux(t) + '.webp'; }
  // Étape 1 à 100 (un joueur au niveau 0 porte déjà le premier bandeau) ; bandeau 1 à 5 à l'intérieur du blason.
  function etapeDe(n) { return Math.max(1, Math.min(100, n)); }
  function bandeauDe(n) { return etapeDe(n) - 5 * (rangDe(etapeDe(n)) - 1); }
  function imageBandeau(t, s) { return 'img/bandeaux/t' + deux(t) + '-' + s + '.webp'; }
  function manque(n) {
    var t = rangDe(n);
    if (t === 20) return 'Tu as le dernier blason !';
    var r = 5 * t + 1 - n;
    return 'Encore ' + r + (r > 1 ? ' niveaux' : ' niveau') + ' avant « ' + nom(t + 1) + ' »';
  }
  // Part parcourue vers le blason suivant, de 0 à 100.
  function part(n) { return Math.max(0, Math.min(100, (n - 5 * (rangDe(n) - 1)) * 20)); }

  var api = { NOMS: NOMS, rangDe: rangDe, niveau: niveau, rang: rang, nom: nom, image: image, manque: manque, part: part,
    etapeDe: etapeDe, bandeauDe: bandeauDe, imageBandeau: imageBandeau };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  racine.Blasons = api;

  // ---------- Interface ----------
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // L'écu : le bandeau du niveau posé sur le blason (mêmes proportions partout, réglées dans css/site.css).
  function ecu(n, classe, differe) {
    var e = etapeDe(n), t = rangDe(e), attente = differe ? ' loading="lazy"' : '';
    return '<span class="ecu' + (classe ? ' ' + classe : '') + '" data-etape="' + e + '">' +
      '<img class="ecu-bandeau" src="' + imageBandeau(t, bandeauDe(e)) + '" alt="" width="264" height="236" draggable="false"' + attente + '>' +
      '<img class="ecu-blason" src="' + image(t) + '" alt="" width="170" height="170" draggable="false"' + attente + '></span>';
  }
  function trouver(id) { var l = racine.Joueurs.duCompte(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  // Bouton « blason du joueur » : ouvre sa page « Mes blasons ».
  // « legende » : texte écrit sous le blason (carte du profil : « Mes blasons »).
  api.bouton = function (j, legende) {
    var t = rang(j), s = bandeauDe(niveau(j));
    return '<button type="button" class="blason-btn' + (legende ? ' avec-legende' : '') + '" data-blasons="' + esc(j.id) + '" data-rang="' + t + '" aria-label="Blason de ' + esc(j.nom) +
      ' : ' + esc(nom(t)) + ', niveau ' + s + ' sur 5' + (legende ? '. ' + legende : '. Voir ses blasons') + '" title="' + esc(nom(t)) + ', niveau ' + s + ' sur 5">' + ecu(niveau(j)) +
      (legende ? '<span class="blason-legende">' + legende + '</span>' : '') + '</button>';
  };
  api.ecu = ecu;

  // ---------- Page « Mes blasons » : le sentier qui monte (le 20 en haut, le 1 en bas) ----------
  var PAS = 140; // hauteur d'une étape, en px (la même que .sentier-etape dans css/site.css)
  var COURBE = [50, 68, 76, 64, 46, 30, 24, 34]; // position horizontale des étapes, en %, du bas vers le haut
  var joueur = null;
  function x(t) { return COURBE[(t - 1) % COURBE.length]; }
  function y(t) { return (100 - t) * PAS + PAS / 2; }
  function trace(de, a) {
    var d = 'M' + x(de) + ' ' + y(de);
    for (var t = de + 1; t <= a; t++) d += ' C' + x(t - 1) + ' ' + (y(t - 1) - PAS / 2) + ' ' + x(t) + ' ' + (y(t) + PAS / 2) + ' ' + x(t) + ' ' + y(t);
    return d;
  }
  function etape(e, actuel) {
    var t = rangDe(e), s = bandeauDe(e), etat = e < actuel ? 'gagne' : e === actuel ? 'ici' : 'mystere';
    var dit = 'Niveau ' + s + ' sur 5 · ' + (etat === 'gagne' ? 'gagné' : etat === 'ici' ? 'tu es ici' : 'à gagner');
    return '<li class="sentier-etape ' + etat + (x(e) > 50 ? ' texte-gauche' : '') + '" data-rang="' + t + '" data-etape="' + e + '" data-css="--x:' + x(e) + '%"' +
      (etat === 'ici' ? ' aria-current="step"' : '') + '>' +
      '<button type="button" class="sentier-blason" data-fiche="' + e + '" aria-label="Blason ' + t + ' : ' + esc(nom(t)) + ', ' + dit.toLowerCase() + '">' + ecu(e, '', true) + '</button>' +
      '<p class="sentier-texte"><strong>' + esc(nom(t)) + '</strong><span>' + dit + '</span></p></li>';
  }
  function rendre() {
    var n = niveau(joueur), ici = etapeDe(n), r = rangDe(ici), h = '';
    for (var e = 100; e >= 1; e--) h += etape(e, ici);
    $('blasons-titre').textContent = 'Les blasons de ' + joueur.nom;
    $('blasons-tete').innerHTML = ecu(ici) + '<div><p class="blasons-nom">' + esc(nom(r)) + '</p>' +
      '<p>Blason ' + r + ' sur 20, niveau ' + bandeauDe(ici) + ' sur 5 · niveau ' + n + ' sur 100</p>' +
      '<div class="blason-barre" role="meter" aria-label="Progression vers le blason suivant" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + part(n) + '"><i data-css="width:' + part(n) + '%"></i></div>' +
      '<p>' + esc(manque(n)) + '</p></div>';
    $('sentier').innerHTML = '<svg class="sentier-ligne" viewBox="0 0 100 ' + 100 * PAS + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="sentier-terre" d="' + trace(1, 100) + '"/><path class="sentier-pas" d="' + trace(1, 100) + '"/>' +
      (ici > 1 ? '<path class="sentier-fait" d="' + trace(1, ici) + '"/>' : '') + '</svg><ol class="sentier-liste" reversed>' + h + '</ol>';
  }
  // Montre l'étape du joueur au milieu de la page.
  function centrer() {
    var zone = $('blasons-defile'), ici = zone.querySelector('.sentier-etape.ici'); if (!ici) return;
    zone.scrollTop += ici.getBoundingClientRect().top - zone.getBoundingClientRect().top - (zone.clientHeight - ici.offsetHeight) / 2;
  }
  api.ouvrir = function (id) {
    joueur = trouver(id); var d = $('dlg-blasons'); if (!joueur || !d) return;
    rendre();
    if (!d.open) d.showModal();
    centrer();
    $('blasons-fermer').focus();
  };
  // Fiche d'un niveau (e = 1 à 100) ; « fete » = animation « Nouveau niveau ! » ou « Nouveau blason ! ».
  function fiche(e, o) {
    var d = $('dlg-blason'), j = o.joueur, n = niveau(j), ici = etapeDe(n), t = rangDe(e), s = bandeauDe(e);
    var titre = o.fete ? (o.blason ? 'Nouveau blason !' : 'Nouveau niveau !') : nom(t);
    $('blason-corps').innerHTML = ecu(e, 'blason-grand' + (!o.fete && e > ici ? ' mystere' : '')) +
      '<h2 id="blason-titre">' + esc(titre) + '</h2>' +
      (o.fete ? '<p class="blasons-nom">' + esc(nom(t)) + ', niveau ' + s + ' sur 5</p><p>Bravo ' + esc(j.nom) + ' !</p>'
        : '<p>Blason ' + t + ' sur 20, niveau ' + s + ' sur 5</p><p>' +
          (e < ici ? 'Gagné' : e === ici ? 'Ton niveau actuel' : 'Encore ' + (e - n) + (e - n > 1 ? ' niveaux' : ' niveau') + ' pour le gagner') + '</p>');
    d.classList.toggle('fete', !!o.fete);
    if (!d.open) d.showModal();
  }
  // Exécute « action » (qui change des niveaux), puis fête les joueurs qui ont gagné un bandeau ou un blason.
  api.surveiller = function (ids, action) {
    var lire = function (id) { var j = id && trouver(id); return j ? etapeDe(niveau(j)) : null; };
    var avant = ids.map(lire);
    action();
    var file = [];
    ids.forEach(function (id, i) {
      var e = lire(id);
      if (e !== null && avant[i] !== null && e > avant[i] && !file.some(function (f) { return f.id === id; })) file.push({ id: id, e: e, blason: rangDe(e) > rangDe(avant[i]) });
    });
    // Après la fenêtre de fin de partie, pour passer devant elle.
    if (file.length) setTimeout(function () { suivant(file); }, 600);
  };
  function suivant(file) {
    var f = file.shift(); if (!f) return;
    var d = $('dlg-blason');
    fiche(f.e, { joueur: trouver(f.id), fete: true, blason: f.blason });
    d.addEventListener('close', function () { suivant(file); }, { once: true });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-blasons], [data-fiche]');
    if (b && b.hasAttribute('data-blasons')) api.ouvrir(b.getAttribute('data-blasons'));
    else if (b && joueur) fiche(Number(b.getAttribute('data-fiche')), { joueur: joueur });
    else if (e.target.closest('#blasons-fermer')) $('dlg-blasons').close();
  });
})(this);
