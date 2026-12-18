// Mini-jeux de français : outils communs (v11.81, demande du 18/12/2026, backlog lignes 823 à 826).
// Même principe que les mini-jeux d'anglais (js/mj-anglais.js) : 10 niveaux au choix, une image (Twemoji, img/twemoji/) pour chaque mot.
// Banque de 147 mots courants rangés en 5 paliers de difficulté (écrits par Claude, à relire par l'utilisateur) ; le niveau N (1 à 10)
// prend les mots du palier ⌈N / 2⌉ et des paliers voisins (hypothèse à valider). Chaque mot a un thème (Animaux, Fruits, Nature…) :
// le Pendu le garde caché et le révèle à la demande (« indice caché », demande du 18/12/2026).
(function (racine) {
  'use strict';

  var NOMS = ['', 'Mots tout simples', 'Mots simples', 'Mots de tous les jours', 'Mots courants', 'Mots plus longs',
    'Mots à bien écrire', 'Mots plus rares', 'Mots difficiles', 'Mots longs', 'Expert'];

  // [mot, image Twemoji (nom du fichier sans .svg), thème, palier 1 à 5]
  var BANQUE = [
    ['chat', '1f431', 'Animaux', 1],
    ['chien', '1f436', 'Animaux', 1],
    ['lion', '1f981', 'Animaux', 1],
    ['ours', '1f43b', 'Animaux', 1],
    ['vache', '1f42e', 'Animaux', 1],
    ['poule', '1f414', 'Animaux', 1],
    ['lapin', '1f430', 'Animaux', 1],
    ['cochon', '1f437', 'Animaux', 2],
    ['souris', '1f42d', 'Animaux', 2],
    ['cheval', '1f434', 'Animaux', 2],
    ['singe', '1f435', 'Animaux', 2],
    ['tigre', '1f42f', 'Animaux', 2],
    ['loup', '1f43a', 'Animaux', 2],
    ['canard', '1f986', 'Animaux', 2],
    ['girafe', '1f992', 'Animaux', 3],
    ['zèbre', '1f993', 'Animaux', 3],
    ['renard', '1f98a', 'Animaux', 3],
    ['tortue', '1f422', 'Animaux', 3],
    ['poisson', '1f41f', 'Animaux', 3],
    ['oiseau', '1f426', 'Animaux', 3],
    ['hibou', '1f989', 'Animaux', 3],
    ['mouton', '1f411', 'Animaux', 3],
    ['fourmi', '1f41c', 'Animaux', 3],
    ['abeille', '1f41d', 'Animaux', 4],
    ['dauphin', '1f42c', 'Animaux', 4],
    ['baleine', '1f433', 'Animaux', 4],
    ['requin', '1f988', 'Animaux', 4],
    ['serpent', '1f40d', 'Animaux', 4],
    ['papillon', '1f98b', 'Animaux', 5],
    ['éléphant', '1f418', 'Animaux', 5],
    ['escargot', '1f40c', 'Animaux', 5],
    ['crocodile', '1f40a', 'Animaux', 5],
    ['grenouille', '1f438', 'Animaux', 5],
    ['pingouin', '1f427', 'Animaux', 5],
    ['kangourou', '1f998', 'Animaux', 5],
    ['araignée', '1f577', 'Animaux', 5],
    ['pomme', '1f34e', 'Fruits', 1],
    ['poire', '1f350', 'Fruits', 1],
    ['fraise', '1f353', 'Fruits', 2],
    ['banane', '1f34c', 'Fruits', 2],
    ['citron', '1f34b', 'Fruits', 2],
    ['orange', '1f34a', 'Fruits', 2],
    ['melon', '1f348', 'Fruits', 2],
    ['pêche', '1f351', 'Fruits', 2],
    ['kiwi', '1f95d', 'Fruits', 2],
    ['cerise', '1f352', 'Fruits', 3],
    ['raisin', '1f347', 'Fruits', 3],
    ['ananas', '1f34d', 'Fruits', 3],
    ['tomate', '1f345', 'Légumes', 2],
    ['maïs', '1f33d', 'Légumes', 2],
    ['carotte', '1f955', 'Légumes', 3],
    ['oignon', '1f9c5', 'Légumes', 3],
    ['salade', '1f96c', 'Légumes', 3],
    ['brocoli', '1f966', 'Légumes', 4],
    ['piment', '1f336', 'Légumes', 4],
    ['aubergine', '1f346', 'Légumes', 5],
    ['champignon', '1f344', 'Légumes', 5],
    ['lit', '1f6cf', 'Maison', 1],
    ['porte', '1f6aa', 'Maison', 1],
    ['livre', '1f4d6', 'Maison', 1],
    ['clé', '1f511', 'Maison', 2],
    ['stylo', '1f58a', 'Maison', 2],
    ['ballon', '1f388', 'Maison', 2],
    ['chaise', '1fa91', 'Maison', 3],
    ['cadeau', '1f381', 'Maison', 3],
    ['loupe', '1f50d', 'Maison', 3],
    ['cloche', '1f514', 'Maison', 3],
    ['bougie', '1f56f', 'Maison', 3],
    ['ciseaux', '2702', 'Maison', 4],
    ['horloge', '1f570', 'Maison', 4],
    ['clavier', '2328', 'Maison', 4],
    ['téléphone', '260e', 'Maison', 5],
    ['parapluie', '2602', 'Maison', 5],
    ['train', '1f686', 'Transports', 1],
    ['avion', '2708', 'Transports', 1],
    ['vélo', '1f6b2', 'Transports', 1],
    ['bus', '1f68c', 'Transports', 1],
    ['voiture', '1f697', 'Transports', 2],
    ['bateau', '26f5', 'Transports', 2],
    ['moto', '1f3cd', 'Transports', 2],
    ['camion', '1f69a', 'Transports', 3],
    ['fusée', '1f680', 'Transports', 3],
    ['tracteur', '1f69c', 'Transports', 5],
    ['ambulance', '1f691', 'Transports', 5],
    ['hélicoptère', '1f681', 'Transports', 5],
    ['soleil', '2600', 'Nature', 1],
    ['lune', '1f319', 'Nature', 1],
    ['arbre', '1f333', 'Nature', 1],
    ['fleur', '1f338', 'Nature', 1],
    ['feu', '1f525', 'Nature', 1],
    ['eau', '1f4a7', 'Nature', 1],
    ['étoile', '2b50', 'Nature', 2],
    ['nuage', '2601', 'Nature', 2],
    ['pluie', '1f327', 'Nature', 2],
    ['neige', '2744', 'Nature', 2],
    ['plage', '1f3d6', 'Nature', 2],
    ['volcan', '1f30b', 'Nature', 3],
    ['désert', '1f3dc', 'Nature', 3],
    ['orage', '26c8', 'Nature', 3],
    ['océan', '1f30a', 'Nature', 3],
    ['tornade', '1f32a', 'Nature', 4],
    ['montagne', '26f0', 'Nature', 4],
    ['main', '270b', 'Corps', 1],
    ['pied', '1f9b6', 'Corps', 1],
    ['nez', '1f443', 'Corps', 1],
    ['dent', '1f9b7', 'Corps', 2],
    ['bras', '1f4aa', 'Corps', 2],
    ['bouche', '1f444', 'Corps', 2],
    ['jambe', '1f9b5', 'Corps', 3],
    ['langue', '1f445', 'Corps', 3],
    ['oreille', '1f442', 'Corps', 3],
    ['cerveau', '1f9e0', 'Corps', 4],
    ['robe', '1f457', 'Vêtements', 1],
    ['gant', '1f9e4', 'Vêtements', 2],
    ['botte', '1f97e', 'Vêtements', 2],
    ['short', '1fa73', 'Vêtements', 2],
    ['chapeau', '1f3a9', 'Vêtements', 3],
    ['manteau', '1f9e5', 'Vêtements', 4],
    ['écharpe', '1f9e3', 'Vêtements', 4],
    ['lunettes', '1f453', 'Vêtements', 4],
    ['cravate', '1f454', 'Vêtements', 4],
    ['chaussette', '1f9e6', 'Vêtements', 5],
    ['pantalon', '1f456', 'Vêtements', 5],
    ['chaussure', '1f45f', 'Vêtements', 5],
    ['bébé', '1f476', 'Personnages', 1],
    ['roi', '1f934', 'Personnages', 2],
    ['reine', '1f478', 'Personnages', 2],
    ['robot', '1f916', 'Personnages', 2],
    ['pirate', '1f3f4-200d-2620-fe0f', 'Personnages', 3],
    ['clown', '1f921', 'Personnages', 3],
    ['pompier', '1f9d1-200d-1f692', 'Personnages', 4],
    ['artiste', '1f9d1-200d-1f3a8', 'Personnages', 4],
    ['fantôme', '1f47b', 'Personnages', 4],
    ['cuisinier', '1f9d1-200d-1f373', 'Personnages', 5],
    ['pain', '1f35e', 'Nourriture', 1],
    ['lait', '1f95b', 'Nourriture', 1],
    ['miel', '1f36f', 'Nourriture', 2],
    ['soupe', '1f372', 'Nourriture', 2],
    ['gâteau', '1f382', 'Nourriture', 2],
    ['glace', '1f366', 'Nourriture', 2],
    ['pizza', '1f355', 'Nourriture', 2],
    ['frites', '1f35f', 'Nourriture', 3],
    ['bonbon', '1f36c', 'Nourriture', 3],
    ['fromage', '1f9c0', 'Nourriture', 3],
    ['biscuit', '1f36a', 'Nourriture', 4],
    ['chocolat', '1f36b', 'Nourriture', 5],
    ['croissant', '1f950', 'Nourriture', 5]
  ].map(function (m) {
    return { mot: m[0], cle: sansAccent(m[0]), picto: 'img/twemoji/' + m[1] + '.svg', theme: m[2], palier: m[3] };
  });

  // Clé de grille et de clavier : minuscules sans accents (é → e, ï → i…).
  function sansAccent(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function melanger(l) { var a = l.slice(), j, t; for (var i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // n mots d'un niveau (1 à 10), de min à max lettres, de thèmes variés d'abord. Les mots du palier du niveau passent en premier.
  function tirer(niveau, n, min, max) {
    niveau = Math.min(10, Math.max(1, Math.round(niveau) || 1));
    var p = Math.ceil(niveau / 2), vus = {};
    var pool = BANQUE.filter(function (m) { return m.cle.length >= min && m.cle.length <= max; });
    pool = melanger(pool).sort(function (a, b) { return Math.abs(a.palier - p) - Math.abs(b.palier - p); });
    pool = melanger(pool.slice(0, Math.max(3 * n, 12))); // un peu de hasard parmi les mots les plus proches du niveau
    var res = [], i;
    for (i = 0; i < pool.length && res.length < n; i++) if (!vus[pool[i].theme]) { vus[pool[i].theme] = 1; res.push(pool[i]); }
    for (i = 0; i < pool.length && res.length < n; i++) if (res.indexOf(pool[i]) < 0) res.push(pool[i]);
    return res;
  }
  // Image du mot (jamais son nom : c'est la réponse).
  function image(m, classe) {
    return '<img class="' + (classe || 'mja-picto') + '" src="' + m.picto + '" alt="Image du mot à trouver" width="72" height="72" decoding="async">';
  }

  // Écran « Niveau (1 à 10) » (mêmes classes que les mini-jeux d'anglais et « Lire l'heure »).
  // opts : { id (préfixe des champs), dernier, detail(n) → texte sous les niveaux, lancer(n) }.
  function choixNiveau(hote, opts) {
    var h = '<section class="mjh mjh-choix mja-choix"><fieldset class="defi-choix"><legend>Niveau (1 à 10)</legend><div class="packs quiz-niveaux">';
    for (var n = 1; n <= 10; n++) h += '<label class="pack"><input type="radio" name="' + opts.id + '-niveau" value="' + n + '"' + (n === opts.dernier ? ' checked' : '') + '><span>' + n + '</span></label>';
    h += '</div></fieldset><p class="quiz-info" id="' + opts.id + '-info" role="status"></p><button type="button" class="btn btn-principal" id="' + opts.id + '-lancer">Valider</button></section>';
    hote.innerHTML = h;
    var niveau = opts.dernier;
    function info() { var e = hote.querySelector('#' + opts.id + '-info'); if (e) e.textContent = 'Niveau ' + niveau + ' : ' + NOMS[niveau] + (opts.detail ? ' · ' + opts.detail(niveau) : ''); }
    info();
    hote.querySelectorAll('input[name="' + opts.id + '-niveau"]').forEach(function (r) { r.addEventListener('change', function () { niveau = Number(r.value) || 1; info(); }); });
    hote.querySelector('#' + opts.id + '-lancer').addEventListener('click', function () { opts.lancer(niveau); });
  }

  racine.MJFrancais = { BANQUE: BANQUE, NOMS: NOMS, tirer: tirer, image: image, choixNiveau: choixNiveau, sansAccent: sansAccent, melanger: melanger, esc: esc };
})(typeof window !== 'undefined' ? window : globalThis);
