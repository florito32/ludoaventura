// Matière Anglais (demande de l'utilisateur du 10/12/2026, BACKLOG lignes 708 à 723 ; plan : doc du projet « anglais-structure »).
// 6 sous-matières notées de 0 à 100 (js/joueurs.js) ; seul le Vocabulaire est prêt pour l'instant (choix du 10/12 : la matière
// est visible tout de suite avec ce qui est prêt, les autres sous-matières s'ajoutent au fur et à mesure).
// Les cartes sont des cartes « savoir » (même dessin que la Géographie et l'Histoire, js/savoirs-carte.js) :
//   Q = 4 choix, R = relier 4 paires. Chaque format a une plage de niveaux (1 à 100) validée par l'utilisateur ; un jeu choisi
//   hors de sa plage reste jouable, au plus près de sa limite (choix du 10/12).
// Les mots viennent de js/anglais-vocabulaire.js (fichier généré : outils/anglais/generer_js.py), sans les mots SENS, EXCL, US.
// Module sans interface : dans la page (window.Anglais) et dans les tests Node.
(function (racine) {
  'use strict';

  function vocabulaire() {
    if (racine && racine.AnglaisVocabulaire) return racine.AnglaisVocabulaire;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-vocabulaire.js') : { MOTS: [], PICTOS: {} };
  }
  var VOC = vocabulaire();

  // Sous-matières (ordre et noms validés le 10/12/2026). pret = jouable dans le jeu (les autres arrivent plus tard).
  var SOUS_MATIERES = [
    { id: 'vocab', nom: 'Vocabulaire', icone: '📚', pret: true },
    { id: 'ecoute', nom: 'Écoute', icone: '👂', pret: true },
    { id: 'ortho', nom: 'Orthographe', icone: '✏️', pret: false },
    { id: 'conj', nom: 'Conjugaison', icone: '🔁', pret: false },
    { id: 'temps', nom: 'Les temps dans la phrase', icone: '🕒', pret: false },
    { id: 'phrases', nom: 'Structure des phrases', icone: '🧱', pret: false }
  ];
  // Formats de chaque sous-matière, avec leur plage de niveaux (étape 2, validée le 10/12/2026).
  // « Expression en situation » attend sa banque d'expressions : masquée d'ici là (pret: false).
  var FORMATS = {
    vocab: [
      { id: 'image', nom: 'Image → mot', icone: '🖼️', bas: 1, haut: 40, pret: true },
      { id: 'traduction', nom: 'Mot anglais → français', icone: '🔤', bas: 1, haut: 70, pret: true },
      { id: 'relier', nom: 'Relier les paires', icone: '🔗', bas: 5, haut: 100, pret: true },
      { id: 'intrus', nom: 'L’intrus', icone: '🕵️', bas: 10, haut: 80, pret: true },
      { id: 'expression', nom: 'Expression en situation', icone: '💬', bas: 15, haut: 100, pret: false }
    ],
    // Écoute (v11.31) : la voix anglaise parle, le texte n'est pas écrit. Seul « J'entends → je touche l'image » est prêt : il
    // s'appuie sur les mots qui ont un pictogramme. Les 4 autres formats attendent leur banque de phrases (pret: false).
    ecoute: [
      { id: 'son-image', nom: 'J’entends → je touche l’image', icone: '👂', bas: 1, haut: 40, pret: true },
      { id: 'son-traduction', nom: 'Phrase entendue → traduction', icone: '🗣️', bas: 10, haut: 100, pret: false },
      { id: 'son-vf', nom: 'Vrai ou faux', icone: '✅', bas: 5, haut: 100, pret: false },
      { id: 'dialogue', nom: 'Petit dialogue → question', icone: '💬', bas: 20, haut: 100, pret: false },
      { id: 'mot-manquant', nom: 'Le mot qui manque', icone: '✏️', bas: 15, haut: 100, pret: false }
    ]
  };
  // Thèmes qui forment une vraie « famille » de mots pour L'intrus (les thèmes fourre-tout — petits mots, verbes, adjectifs,
  // divers, émotions, objets, communication — sont écartés). Nom affiché dans la correction.
  var FAMILLES_INTRUS = {
    col: 'les couleurs', nb: 'les nombres', fam: 'la famille', corps: 'le corps', ani: 'les animaux', alim: 'la nourriture',
    vet: 'les vêtements', mais: 'la maison', eco: 'l’école', ville: 'la ville', transp: 'les transports', nat: 'la nature',
    meteo: 'la météo', date: 'le temps et les dates', sport: 'le sport', lois: 'les loisirs', met: 'les métiers',
    sante: 'la santé', arg: 'l’argent', voy: 'les voyages'
  };

  // ---------- Mots ----------
  // MOTS : [rang, anglais, nature, niveau, français, thème].
  var EN = 1, NAT = 2, NIV = 3, FR = 4, THEME = 5;
  var MOTS = VOC.MOTS || [], PICTOS = VOC.PICTOS || {};
  // Un mot anglais peut apparaître deux fois (nom et verbe) : pour les pictogrammes, on garde sa ligne la plus basse.
  var AVEC_IMAGE = [], vusImage = {};
  MOTS.forEach(function (m) { if (PICTOS[m[EN]] && !vusImage[m[EN]]) { vusImage[m[EN]] = true; AVEC_IMAGE.push(m); } });

  // ---------- Hasard (remplaçable par les tests) ----------
  var hasard = Math.random;
  function auHasard(t) { return t[Math.floor(hasard() * t.length)]; }
  function melanger(t) {
    t = t.slice();
    for (var i = t.length - 1; i > 0; i--) { var k = Math.floor(hasard() * (i + 1)); var x = t[i]; t[i] = t[k]; t[k] = x; }
    return t;
  }
  function borne(n) { return Math.max(1, Math.min(100, Math.round(Number(n) || 1))); }
  function cleTexte(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(le |la |les |l'|l’|un |une )/, '').trim(); }

  // ---------- Fenêtre de niveaux ----------
  function format(sous, id) { return (FORMATS[sous] || []).filter(function (f) { return f.id === id; })[0] || null; }
  // Fenêtre demandée ramenée dans la plage du format : si elles ne se croisent pas, 5 niveaux au bord le plus proche.
  function dansPlage(f, bas, haut) {
    bas = borne(bas); haut = Math.max(bas, borne(haut));
    var b = Math.max(bas, f.bas), h = Math.min(haut, f.haut);
    if (b <= h) return { bas: b, haut: h };
    if (haut < f.bas) return { bas: f.bas, haut: Math.min(f.haut, f.bas + 4) };
    return { bas: Math.max(f.bas, f.haut - 4), haut: f.haut };
  }
  // Mots de la liste dont le niveau est dans [bas, haut] et qui passent le filtre ; la fenêtre s'élargit peu à peu
  // (2, 5, 10, 25… niveaux de chaque côté) tant qu'il y a moins de `min` mots.
  function piocheDans(liste, bas, haut, min, filtre) {
    var ecarts = [0, 2, 5, 10, 25, 50, 100];
    for (var e = 0; e < ecarts.length; e++) {
      var b = bas - ecarts[e], h = haut + ecarts[e];
      var t = liste.filter(function (m) { return m[NIV] >= b && m[NIV] <= h && (!filtre || filtre(m)); });
      if (t.length >= min) return t;
    }
    return [];
  }
  // Mots proches pour les mauvaises réponses : niveau voisin (±10, élargi si besoin), mais jamais la même réponse.
  function voisins(liste, niveau, n, filtre) {
    return melanger(piocheDans(liste, niveau - 10, niveau + 10, n, filtre)).slice(0, n * 4);
  }
  // Prend n éléments distincts (selon cle) d'une liste, en écartant les clés déjà prises.
  function distincts(liste, n, cle, pris) {
    var vu = {}, res = [];
    (pris || []).forEach(function (k) { vu[k] = true; });
    liste.forEach(function (x) { var k = cle(x); if (res.length < n && !vu[k]) { vu[k] = true; res.push(x); } });
    return res;
  }

  // ---------- Formats du Vocabulaire ----------
  var GENERATEURS = {
    // Image → mot : un pictogramme, 4 mots anglais (mots qui ont un pictogramme différent, du même thème si possible).
    image: function (bas, haut) {
      var cibles = piocheDans(AVEC_IMAGE, bas, haut, 1);
      if (!cibles.length) return null;
      var m = auHasard(cibles), picto = PICTOS[m[EN]];
      var autres = AVEC_IMAGE.filter(function (x) { return x[EN] !== m[EN] && PICTOS[x[EN]] !== picto; });
      var memeTheme = melanger(autres.filter(function (x) { return x[THEME] === m[THEME]; }));
      // Clé = le pictogramme : jamais deux mots pour la même image (burger et hamburger).
      var fausses = distincts(memeTheme.concat(voisins(autres, m[NIV], 3)), 3, function (x) { return PICTOS[x[EN]]; }, [picto]);
      if (fausses.length < 3) return null;
      return {
        format: 'Q', jeuAnglais: 'image', langOptions: 'en', consigne: 'Comment dit-on cela en anglais ?', picto: picto, nomImage: m[FR],
        options: melanger([m[EN]].concat(fausses.map(function (x) { return x[EN]; }))), bonne: m[EN],
        explication: m[EN] + ' = ' + m[FR] + '.', dire: m[EN], niveauAnglais: m[NIV], cle: 'en|image|' + m[EN]
      };
    },
    // Mot anglais → français : le mot (bouton 🔊 pour l'entendre), 4 traductions de mots de même nature et de niveau proche.
    traduction: function (bas, haut) {
      var cibles = piocheDans(MOTS, bas, haut, 1);
      if (!cibles.length) return null;
      var m = auHasard(cibles);
      var memes = MOTS.filter(function (x) { return x[NAT] === m[NAT] && x[EN] !== m[EN] && cleTexte(x[FR]) !== cleTexte(m[FR]); });
      var fausses = distincts(voisins(memes, m[NIV], 3), 3, function (x) { return cleTexte(x[FR]); }, [cleTexte(m[FR])]);
      if (fausses.length < 3) return null;
      return {
        format: 'Q', jeuAnglais: 'traduction', consigne: 'Que veut dire ce mot anglais ?', motAnglais: m[EN], dire: m[EN],
        options: melanger([m[FR]].concat(fausses.map(function (x) { return x[FR]; }))), bonne: m[FR], longues: true,
        explication: m[EN] + ' = ' + m[FR] + '.', niveauAnglais: m[NIV], cle: 'en|traduction|' + m[EN] + '|' + m[NAT]
      };
    },
    // Relier les paires : 4 mots anglais à gauche, leurs traductions mélangées à droite.
    // (Faux amis aux niveaux experts : quand une liste de faux amis existera, choix du 10/12/2026.)
    relier: function (bas, haut) {
      var t = melanger(piocheDans(MOTS, bas, haut, 4));
      var vuFr = {};
      var choix = distincts(t, 4, function (x) { return x[EN].toLowerCase(); }).filter(function (x) {
        var k = cleTexte(x[FR]); if (vuFr[k]) return false; vuFr[k] = true; return true;
      });
      if (choix.length < 4) {
        choix = distincts(melanger(piocheDans(MOTS, bas, haut, 12)), 12, function (x) { return x[EN].toLowerCase(); });
        vuFr = {};
        choix = choix.filter(function (x) { var k = cleTexte(x[FR]); if (vuFr[k]) return false; vuFr[k] = true; return true; }).slice(0, 4);
      }
      if (choix.length < 4) return null;
      var niv = Math.round(choix.reduce(function (a, x) { return a + x[NIV]; }, 0) / 4);
      return {
        format: 'R', jeuAnglais: 'relier', consigne: 'Relie chaque mot anglais à sa traduction.',
        gauche: choix.map(function (x) { return x[EN]; }), droite: melanger(choix.map(function (x) { return x[FR]; })),
        bonnes: choix.map(function (x) { return x[FR]; }), image: null, liens: [null, null, null, null], choisi: 0,
        dire: choix.map(function (x) { return x[EN]; }).join(', '), niveauAnglais: niv,
        cle: 'en|relier|' + choix.map(function (x) { return x[EN]; }).sort().join('|')
      };
    },
    // J'entends → je touche l'image (Écoute) : la voix dit un mot anglais (non écrit), 4 pictogrammes ; toucher le bon.
    // Mêmes mots et mêmes images que « Image → mot », dans l'autre sens. Le nom français de chaque image sert de texte
    // de remplacement (lecteurs d'écran) : il ne donne pas la réponse à qui ne comprend pas le mot anglais.
    'son-image': function (bas, haut) {
      var cibles = piocheDans(AVEC_IMAGE, bas, haut, 1);
      if (!cibles.length) return null;
      var m = auHasard(cibles), picto = PICTOS[m[EN]];
      var autres = AVEC_IMAGE.filter(function (x) { return x[EN] !== m[EN] && PICTOS[x[EN]] !== picto; });
      var memeTheme = melanger(autres.filter(function (x) { return x[THEME] === m[THEME]; }));
      var fausses = distincts(memeTheme.concat(voisins(autres, m[NIV], 3)), 3, function (x) { return PICTOS[x[EN]]; }, [picto]);
      if (fausses.length < 3) return null;
      var noms = {};
      [m].concat(fausses).forEach(function (x) { noms[PICTOS[x[EN]]] = x[FR]; });
      return {
        format: 'Q', jeuAnglais: 'son-image', consigne: 'Écoute et touche la bonne image.', ecouteAnglais: true,
        options: melanger([picto].concat(fausses.map(function (x) { return PICTOS[x[EN]]; }))), optionsImages: true, nomsImages: noms,
        bonne: picto, explication: 'On entendait « ' + m[EN] + ' » = ' + m[FR] + '.', dire: m[EN], niveauAnglais: m[NIV],
        cle: 'en|son-image|' + m[EN]
      };
    },
    // L'intrus : 3 mots d'une même famille (thème) et 1 mot d'une autre famille, de même nature.
    intrus: function (bas, haut) {
      var familles = function (m) { return !!FAMILLES_INTRUS[m[THEME]]; };
      for (var essai = 0; essai < 20; essai++) {
        var cibles = piocheDans(MOTS, bas, haut, 1, familles);
        if (!cibles.length) return null;
        var m = auHasard(cibles), theme = m[THEME];
        var freres = distincts(voisins(MOTS.filter(function (x) { return x[THEME] === theme && x[NAT] === m[NAT] && x[EN] !== m[EN]; }), m[NIV], 2),
          2, function (x) { return x[EN].toLowerCase(); }, [m[EN].toLowerCase()]);
        if (freres.length < 2) continue;
        var dehors = voisins(MOTS.filter(function (x) { return familles(x) && x[THEME] !== theme && x[NAT] === m[NAT]; }), m[NIV], 1);
        var intrus = distincts(dehors, 1, function (x) { return x[EN].toLowerCase(); }, [m[EN], freres[0][EN], freres[1][EN]].map(function (w) { return w.toLowerCase(); }))[0];
        if (!intrus) continue;
        var groupe = [m].concat(freres);
        return {
          format: 'Q', jeuAnglais: 'intrus', langOptions: 'en', consigne: 'Trouve l’intrus : quel mot n’est pas de la même famille que les autres ?',
          options: melanger(groupe.concat([intrus]).map(function (x) { return x[EN]; })), bonne: intrus[EN],
          explication: groupe.map(function (x) { return x[EN] + ' (' + x[FR] + ')'; }).join(', ') + ' : ' + FAMILLES_INTRUS[theme] + '. ' +
            intrus[EN] + ' (' + intrus[FR] + ') n’en fait pas partie.',
          dire: groupe.concat([intrus]).map(function (x) { return x[EN]; }).join(', '), niveauAnglais: m[NIV],
          cle: 'en|intrus|' + groupe.concat([intrus]).map(function (x) { return x[EN]; }).sort().join('|')
        };
      }
      return null;
    }
  };

  // Une carte du format demandé (sous-matière, format), dans la fenêtre de niveaux [bas, haut] ramenée à la plage du format.
  // Renvoie null si le format n'est pas prêt ou si rien ne convient.
  function generer(sous, idFormat, bas, haut) {
    var f = format(sous, idFormat), g = GENERATEURS[idFormat];
    if (!f || !f.pret || !g) return null;
    var p = dansPlage(f, bas, haut), c = g(p.bas, p.haut);
    if (!c) return null;
    c.matiere = 'anglais';
    c.sousAnglais = sous;
    return c;
  }
  // Formats prêts d'une sous-matière.
  function formatsPrets(sous) { return (FORMATS[sous] || []).filter(function (f) { return f.pret; }); }
  function sousMatieresPretes() { return SOUS_MATIERES.filter(function (s) { return s.pret && formatsPrets(s.id).length; }); }

  // ---------- Jeux pour le moteur des savoirs (js/savoirs.js) ----------
  // Chaque format prêt devient un « jeu » de la matière 'anglais' dont la famille est la sous-matière : l'écran des jeux
  // de « Personnaliser » montre ainsi une famille par sous-matière, un jeu par format, et son bouton « Tout » (= « Tout mélangé »).
  // gen(fenetre) : fenetre = { bas, haut } (niveaux 1 à 100).
  var NIVEAUX_SAVOIR = { facile: [1, 25], moyen: [26, 50], difficile: [51, 75], expert: [76, 100] };
  function jeuxSavoirs() {
    var jeux = [];
    sousMatieresPretes().forEach(function (s) {
      formatsPrets(s.id).forEach(function (f) {
        jeux.push({
          id: 'en-' + s.id + '-' + f.id, matiere: 'anglais', famille: s.id, nom: f.nom, court: f.nom, icone: f.icone, series: [], titre: 'Anglais · ' + f.nom,
          gen: function (fenetre, niveau) {
            var fen = fenetre || { bas: NIVEAUX_SAVOIR[niveau || 'facile'][0], haut: NIVEAUX_SAVOIR[niveau || 'facile'][1] };
            return generer(s.id, f.id, fen.bas, fen.haut);
          }
        });
      });
    });
    return jeux;
  }
  // Familles (sous-matières prêtes) pour l'écran des jeux : { id, nom, icone }.
  function familles() { return sousMatieresPretes().map(function (s) { return { id: s.id, nom: s.nom, icone: s.icone }; }); }

  var api = {
    SOUS_MATIERES: SOUS_MATIERES, FORMATS: FORMATS, FAMILLES_INTRUS: FAMILLES_INTRUS, MOTS: MOTS, PICTOS: PICTOS, AVEC_IMAGE: AVEC_IMAGE,
    format: format, dansPlage: dansPlage, generer: generer, formatsPrets: formatsPrets, sousMatieresPretes: sousMatieresPretes,
    jeuxSavoirs: jeuxSavoirs, familles: familles,
    regler: function (f) { hasard = f || Math.random; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Anglais = api;
  // Dans la page : les jeux d'anglais rejoignent ceux de la Géographie et de l'Histoire (js/savoirs.js doit être chargé avant).
  if (racine && racine.Savoirs && !(typeof module !== 'undefined' && module.exports)) racine.Savoirs.ajouter(jeuxSavoirs());
})(this);
