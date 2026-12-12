// Matière Anglais (demande de l'utilisateur du 10/12/2026, BACKLOG lignes 708 à 723 ; plan : doc du projet « anglais-structure »).
// 6 sous-matières notées de 0 à 100 (js/joueurs.js) ; Vocabulaire (v11.24), Écoute (v11.31), Orthographe (v11.33), Conjugaison (v11.34)
// et Les temps dans la phrase (v11.37) sont prêts (choix du 10/12 : la matière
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
  // Orthographe (v11.33) : banque des mots qui se prononcent pareil (js/anglais-homophones.js, écrite à la main).
  function homophones() {
    if (racine && racine.AnglaisHomophones) return racine.AnglaisHomophones;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-homophones.js') : { GROUPES: [] };
  }
  var HOMO = homophones().GROUPES || [];
  // Conjugaison (v11.34) : verbes, formes et moteur de phrases (js/anglais-conjugaison.js).
  function conjugaison() {
    if (racine && racine.AnglaisConj) return racine.AnglaisConj;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-conjugaison.js') : null;
  }
  var CONJ = conjugaison();
  // Les temps dans la phrase (v11.37) : situations, indices et cartes (js/anglais-temps.js, qui s'appuie sur la Conjugaison).
  function tempsDansLaPhrase() {
    if (racine && racine.AnglaisTemps) return racine.AnglaisTemps;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-temps.js') : null;
  }
  var TEMPS = tempsDansLaPhrase();
  // Structure des phrases (v11.40) : phrases écrites à la main et cartes (js/anglais-phrases.js).
  function structureDesPhrases() {
    if (racine && racine.AnglaisPhrases) return racine.AnglaisPhrases;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-phrases.js') : null;
  }
  var PHRASES = structureDesPhrases();
  // Écoute (v11.41) : phrases, dialogues et mots manquants écrits à la main (js/anglais-ecoute.js).
  function ecouteAnglaise() {
    if (racine && racine.AnglaisEcoute) return racine.AnglaisEcoute;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-ecoute.js') : null;
  }
  var ECOUTE = ecouteAnglaise();
  // Vocabulaire, « Expression en situation » (v11.42) : situations et expressions écrites à la main (js/anglais-expressions.js).
  function expressionsAnglaises() {
    if (racine && racine.AnglaisExpressions) return racine.AnglaisExpressions;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-expressions.js') : null;
  }
  var EXPRESSIONS = expressionsAnglaises();
  // Vocabulaire, « Relier les paires », faux amis aux niveaux experts (v11.43) : liste écrite à la main (js/anglais-faux-amis.js).
  function fauxAmisAnglais() {
    if (racine && racine.AnglaisFauxAmis) return racine.AnglaisFauxAmis;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-faux-amis.js') : null;
  }
  var FAUX_AMIS = fauxAmisAnglais();

  // Sous-matières (ordre et noms validés le 10/12/2026). pret = jouable dans le jeu (les autres arrivent plus tard).
  var SOUS_MATIERES = [
    { id: 'vocab', nom: 'Vocabulaire', icone: '📚', pret: true },
    { id: 'ecoute', nom: 'Écoute', icone: '👂', pret: true },
    { id: 'ortho', nom: 'Orthographe', icone: '✏️', pret: true }, // v11.33 (choix du 10/12/2026 : sous-matière suivante)
    { id: 'conj', nom: 'Conjugaison', icone: '🔁', pret: true },
    { id: 'temps', nom: 'Les temps dans la phrase', icone: '🕒', pret: true }, // v11.37 (choix du 11/12/2026)
    { id: 'phrases', nom: 'Structure des phrases', icone: '🧱', pret: true } // v11.40 (choix du 11/12/2026)
  ];
  // Formats de chaque sous-matière, avec leur plage de niveaux (étape 2, validée le 10/12/2026).
  // « Expression en situation » (v11.42) : banque d'expressions dans js/anglais-expressions.js.
  var FORMATS = {
    vocab: [
      { id: 'image', nom: 'Image → mot', icone: '🖼️', bas: 1, haut: 40, pret: true },
      { id: 'traduction', nom: 'Mot anglais → français', icone: '🔤', bas: 1, haut: 70, pret: true },
      { id: 'relier', nom: 'Relier les paires', icone: '🔗', bas: 5, haut: 100, pret: true },
      { id: 'intrus', nom: 'L’intrus', icone: '🕵️', bas: 10, haut: 80, pret: true },
      { id: 'expression', nom: 'Expression en situation', icone: '💬', bas: 15, haut: 100, pret: true }
    ],
    // Écoute (v11.31) : la voix anglaise parle, le texte n'est pas écrit. « J'entends → je touche l'image » s'appuie sur les mots
    // qui ont un pictogramme ; les 4 autres formats (v11.41) viennent de js/anglais-ecoute.js.
    ecoute: [
      { id: 'son-image', nom: 'J’entends → je touche l’image', icone: '👂', bas: 1, haut: 40, pret: true },
      { id: 'son-traduction', nom: 'Phrase entendue → traduction', icone: '🗣️', bas: 10, haut: 100, pret: true },
      { id: 'son-vf', nom: 'Vrai ou faux', icone: '✅', bas: 5, haut: 100, pret: true },
      { id: 'dialogue', nom: 'Petit dialogue → question', icone: '💬', bas: 20, haut: 100, pret: true },
      { id: 'mot-manquant', nom: 'Le mot qui manque', icone: '✏️', bas: 15, haut: 100, pret: true }
    ],
    // v11.33 : Orthographe (formats et plages validés le 10/12/2026). Lettre manquante, Mot mélangé et Dictée se répondent avec
    // le clavier à lettres du jeu (format O) ; Lequel est bien écrit ? et Mots qui se prononcent pareil sont des choix (format Q).
    ortho: [
      { id: 'lettre', nom: 'Lettre manquante', icone: '🔡', bas: 1, haut: 60, pret: true },
      { id: 'melange', nom: 'Mot mélangé', icone: '🔀', bas: 5, haut: 70, pret: true },
      { id: 'dictee', nom: 'Dictée', icone: '🎧', bas: 10, haut: 100, pret: true },
      { id: 'bienecrit', nom: 'Lequel est bien écrit ?', icone: '✅', bas: 10, haut: 100, pret: true },
      { id: 'homophones', nom: 'Mots qui se prononcent pareil', icone: '👯', bas: 20, haut: 100, pret: true }
    ],
    // v11.34 : Conjugaison (formats et plages validés le 10/12/2026, échelle des formes de verbes validée le 11/12/2026).
    // Les 5 formats se jouent avec les cartes de l'Orthographe (phrase à trou) ; js/anglais-conjugaison.js fabrique les phrases.
    conj: [
      { id: 'forme', nom: 'Choisir la bonne forme', icone: '☑️', bas: 1, haut: 100, pret: true },
      { id: 'ecrire', nom: 'Écrire la forme', icone: '⌨️', bas: 10, haut: 100, pret: true },
      { id: 'irreguliers', nom: 'Verbes irréguliers', icone: '🌀', bas: 25, haut: 100, pret: true },
      { id: 'relier-formes', nom: 'Relier les formes', icone: '🔗', bas: 1, haut: 100, pret: true },
      { id: 'transformer', nom: 'Transformer la phrase', icone: '🔄', bas: 15, haut: 100, pret: true }
    ],
    // v11.37 : Les temps dans la phrase (formats et plages validés le 10/12/2026, échelle des indices validée le 11/12/2026).
    // js/anglais-temps.js fabrique les phrases ; « Toucher le mot indicateur » montre la phrase en morceaux à toucher.
    temps: [
      { id: 'indice', nom: 'L’indice choisit le temps', icone: '🔎', bas: 10, haut: 100, pret: true },
      { id: 'indicateur', nom: 'Toucher le mot indicateur', icone: '👆', bas: 15, haut: 80, pret: true },
      { id: 'parentheses', nom: 'Le verbe entre parenthèses', icone: '⌨️', bas: 10, haut: 100, pret: true },
      { id: 'phrase-juste', nom: 'Quelle phrase est juste ?', icone: '✅', bas: 20, haut: 100, pret: true },
      { id: 'ppf', nom: 'Passé, présent ou futur ?', icone: '🕒', bas: 5, haut: 60, pret: true }
    ],
    // v11.40 : Structure des phrases (formats et plages validés le 10/12/2026 ; échelle des niveaux : hypothèse à valider).
    phrases: [
      { id: 'ordre', nom: 'Remettre les mots dans l’ordre', icone: '🔀', bas: 5, haut: 100, pret: true },
      { id: 'erreur', nom: 'Trouver l’erreur', icone: '🕵️', bas: 15, haut: 100, pret: true },
      { id: 'manque', nom: 'Le petit mot qui manque', icone: '🧩', bas: 5, haut: 100, pret: true },
      { id: 'adjectifs', nom: 'Place des adjectifs et adverbes', icone: '🎨', bas: 1, haut: 90, pret: true },
      { id: 'lien', nom: 'Relier deux idées', icone: '🔗', bas: 10, haut: 100, pret: true }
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
  // v11.45 (backlog 752) : le vocabulaire (js/anglais-vocabulaire.js, 475 Ko) arrive APRÈS l'accueil (js/donnees-differees.js).
  // Les tableaux ci-dessous sont donc remplis sur place par chargerMots(), au lancement s'il est déjà là, sinon à son arrivée :
  // les fonctions du module et l'objet exporté (api) gardent les mêmes tableaux.
  var MOTS = [], PICTOS = {};
  // Un mot anglais peut apparaître deux fois (nom et verbe) : pour les pictogrammes, on garde sa ligne la plus basse.
  var AVEC_IMAGE = [];
  // Orthographe (v11.33) : mots d'un seul tenant (3 à 14 lettres, sans sigle comme TV), une fois chacun (sa ligne la plus basse) ;
  // on écarte ceux dont la traduction contient le mot anglais (« (futur) will : … I will come ») : l'indice donnerait la réponse.
  var MOTS_ORTHO = [];
  // Tous les mots anglais connus (pour qu'une « faute » ne soit jamais un vrai mot de la liste).
  var DICO = {};
  function chargerMots(voc) {
    if (MOTS.length || !voc || !voc.MOTS || !voc.MOTS.length) return false;
    voc.MOTS.forEach(function (m) { MOTS.push(m); });
    Object.keys(voc.PICTOS || {}).forEach(function (k) { PICTOS[k] = voc.PICTOS[k]; });
    var vusImage = {}, vusOrtho = {};
    MOTS.forEach(function (m) { if (PICTOS[m[EN]] && !vusImage[m[EN]]) { vusImage[m[EN]] = true; AVEC_IMAGE.push(m); } });
    MOTS.forEach(function (m) {
      var w = m[EN], k = w.toLowerCase();
      if (!/^[A-Za-z]{3,14}$/.test(w) || w === w.toUpperCase() || vusOrtho[k]) return;
      if (m[FR].toLowerCase().indexOf(k) >= 0) return;
      vusOrtho[k] = true;
      MOTS_ORTHO.push(m);
    });
    MOTS.forEach(function (m) { m[EN].toLowerCase().split(/[\s\-]+/).forEach(function (x) { DICO[x] = true; }); });
    niveauxVerbes = null; // niveaux des verbes recalculés avec le vocabulaire complet
    return true;
  }
  chargerMots(VOC);
  // Phrases des homophones : [rang, phrase, mot attendu, niveau, groupe] (niveau à la même place que dans MOTS).
  var PHRASES_HOMO = [];
  HOMO.forEach(function (g, k) { g[2].forEach(function (p, i) { PHRASES_HOMO.push([k * 10 + i, p[0], p[1], g[0], k]); }); });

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

  // ---------- Outils de l'Orthographe ----------
  var VOYELLES = 'aeiou';
  function consonne(ch) { return /[a-z]/.test(ch) && VOYELLES.indexOf(ch) < 0; }
  // Lettre à cacher (Lettre manquante) : au-dessus du niveau 15, les lettres « pièges » sortent trois fois plus souvent
  // (voyelle après la 1re lettre, lettre muette : k de kn-, w de wr-, b de -mb, h de wh- ou -gh-, 2e lettre d'une consonne double, e final).
  function positionTrou(w, niveau) {
    var l = w.toLowerCase(), poids = [], total = 0;
    for (var i = 0; i < l.length; i++) {
      var p = 1;
      if (niveau > 15) {
        var ch = l.charAt(i);
        if (i > 0 && VOYELLES.indexOf(ch) >= 0) p = 3;
        if ((i === 0 && /^(kn|wr)/.test(l)) || (ch === 'b' && i === l.length - 1 && l.charAt(i - 1) === 'm') ||
          (ch === 'h' && (l.charAt(i - 1) === 'w' || l.charAt(i - 1) === 'g')) || (i > 0 && consonne(ch) && l.charAt(i - 1) === ch) ||
          (ch === 'e' && i === l.length - 1)) p = 3;
      }
      poids.push(p); total += p;
    }
    var r = hasard() * total;
    for (var k = 0; k < poids.length; k++) { r -= poids[k]; if (r < 0) return k; }
    return l.length - 1;
  }
  // Une « faute » qui est en fait l'écriture américaine (color, center, organize…) ou une autre écriture admise (organize,
  // judgment) ne doit jamais être proposée comme fausse.
  function variante(l, x) {
    return [l.replace(/our/g, 'or'), l.replace(/re$/, 'er'), l.replace(/res$/, 'ers'), l.replace(/is(e|ed|es|ing|ation|ations)$/, 'iz$1'),
      l.replace(/iz/g, 'is'), l.replace(/ll(ed|ing|er|ers)$/, 'l$1'), l.replace(/ogue$/, 'og'), l.replace(/ence$/, 'ense'),
      l.replace(/ae/g, 'e'), l.replace(/oe/g, 'e'), l.replace(/mme$/, 'm'), l.replace(/gement/, 'gment'), l.replace(/eing$/, 'ing'),
      l.replace(/yse$/, 'yze'), l.replace(/ey$/, 'y')].indexOf(x) >= 0;
  }
  // 3 fausses écritures plausibles d'un mot : d'abord les fautes « typiques » (consonne doublée ou dédoublée, ie/ei, lettre muette
  // oubliée, ea/ee, -ful/-full, -tion/-sion, -able/-ible…), puis voyelles changées, puis deux lettres inversées.
  var REGLES = [[/ie/g, 'ei'], [/ei/g, 'ie'], [/^kn/g, 'n'], [/^wr/g, 'r'], [/mb$/g, 'm'], [/^wh/g, 'w'], [/gh/g, ''], [/ph/g, 'f'],
    [/f/g, 'ph'], [/ck/g, 'k'], [/ea/g, 'ee'], [/ee/g, 'ea'], [/ai/g, 'ay'], [/ay/g, 'ai'], [/ou/g, 'ow'], [/ow/g, 'ou'], [/oo/g, 'u'],
    [/au/g, 'aw'], [/ful$/g, 'full'], [/tion$/g, 'sion'], [/sion$/g, 'tion'], [/ous$/g, 'us'], [/able$/g, 'ible'], [/ible$/g, 'able'],
    [/ance$/g, 'ence'], [/ence$/g, 'ance'], [/ant$/g, 'ent'], [/ent$/g, 'ant'], [/er$/g, 'or'], [/or$/g, 'er'], [/ar$/g, 'er'],
    [/le$/g, 'el'], [/el$/g, 'le'], [/y$/g, 'ey'], [/y$/g, 'ie'], [/c([aou])/g, 'k$1'], [/k([aou])/g, 'c$1'], [/ce$/g, 'se'], [/e$/g, ''],
    [/^([a-z]{1,4}[aiou][^aeiouy])$/g, '$1e'], [/ch/g, 'sh'], [/qu/g, 'kw'], [/x/g, 'cks'], [/ss/g, 's'], [/([aeiou])s([aeiou])/g, '$1ss$2'], [/(.)y/g, '$1i']];
  function fautes(w, n) {
    var l = w.toLowerCase(), typiques = [], voyelles = [], inversions = [], vu = {};
    function garder(t, x) {
      if (!x || x === l || x.length < 3 || vu[x] || DICO[x] || /(.)\1\1/.test(x) || variante(l, x)) return;
      vu[x] = true; t.push(x);
    }
    var i;
    for (i = 0; i < l.length; i++) {
      var a = l.charAt(i), b = l.charAt(i + 1);
      if (consonne(a) && a === b) garder(typiques, l.slice(0, i) + l.slice(i + 1));                  // consonne dédoublée
      if (i > 0 && consonne(a) && a !== b && l.charAt(i - 1) !== a && VOYELLES.indexOf(l.charAt(i - 1)) >= 0 && b && VOYELLES.indexOf(b) >= 0)
        garder(typiques, l.slice(0, i + 1) + a + l.slice(i + 1));                                     // consonne doublée
    }
    REGLES.forEach(function (r) {
      var re = new RegExp(r[0].source, 'g'), m;
      while ((m = re.exec(l)) !== null) {
        garder(typiques, l.slice(0, m.index) + m[0].replace(new RegExp(r[0].source), r[1]) + l.slice(m.index + m[0].length));
        if (re.lastIndex === m.index) re.lastIndex++;
      }
    });
    var AUTRE = { a: 'e', e: 'a', i: 'e', o: 'u', u: 'o' };
    for (i = 1; i < l.length; i++) {
      var v = l.charAt(i);
      if (AUTRE[v] && !(v === 'e' && i === l.length - 1)) garder(voyelles, l.slice(0, i) + AUTRE[v] + l.slice(i + 1));                     // voyelle changée
      if (VOYELLES.indexOf(v) >= 0 && VOYELLES.indexOf(l.charAt(i - 1)) >= 0) garder(voyelles, l.slice(0, i) + l.slice(i + 1)); // voyelle oubliée
    }
    for (i = 1; i < l.length - 1; i++) if (l.charAt(i) !== l.charAt(i + 1)) garder(inversions, l.slice(0, i) + l.charAt(i + 1) + l.charAt(i) + l.slice(i + 2));
    var res = melanger(typiques).concat(melanger(voyelles), melanger(inversions)).slice(0, n);
    // Même majuscule que le mot (Monday → Mondey).
    return w.charAt(0) !== l.charAt(0) ? res.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }) : res;
  }
  function majuscule(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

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
    // Faux amis aux niveaux experts (v11.43, choix du 10/12/2026) : à partir du niveau 66, une carte sur trois relie 4 faux amis
    // (actually, eventually…) à leur vraie traduction ; la correction rappelle le mot français qui piège.
    relier: function (bas, haut) {
      if (FAUX_AMIS && haut >= FAUX_AMIS.NIVEAU_MIN && hasard() < 0.34) {
        var fa = FAUX_AMIS.quatre(Math.max(bas, FAUX_AMIS.NIVEAU_MIN), haut, melanger);
        if (fa) {
          return {
            format: 'R', jeuAnglais: 'relier', fauxAmis: true,
            consigne: 'Faux amis ! Relie chaque mot anglais à sa vraie traduction.',
            gauche: fa.map(function (x) { return x[0]; }), droite: melanger(fa.map(function (x) { return x[1]; })),
            bonnes: fa.map(function (x) { return x[1]; }), image: null, liens: [null, null, null, null], choisi: 0,
            dire: fa.map(function (x) { return x[0]; }).join(', '),
            niveauAnglais: Math.round(fa.reduce(function (a, x) { return a + x[2]; }, 0) / 4),
            explication: fa.map(function (x) { return x[0] + ' = ' + x[1] + ' (pas « ' + x[3] + ' »)'; }).join(' ; ') + '.',
            cle: 'en|relier-faux-amis|' + fa.map(function (x) { return x[0]; }).sort().join('|')
          };
        }
      }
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
    },

    // ---------- Formats de l'Orthographe (v11.33) ----------
    // Tous donnent un indice : le pictogramme du mot s'il en a un, et sa traduction (le mot à écrire n'est jamais ambigu).
    // Lettre manquante : le mot avec un trou, on écrit la lettre (clavier à lettres, une case).
    lettre: function (bas, haut) {
      var cibles = piocheDans(MOTS_ORTHO, bas, haut, 1);
      if (!cibles.length) return null;
      var m = auHasard(cibles), w = m[EN], pos = positionTrou(w, m[NIV]), lettre = w.charAt(pos).toLowerCase();
      return {
        format: 'O', jeuAnglais: 'lettre', ortho: true, exact: true, consigne: 'Quelle lettre manque dans ce mot anglais ?',
        trou: [w.slice(0, pos), w.slice(pos + 1)], picto: PICTOS[w] || null, indice: m[FR], attendu: lettre,
        bonne: lettre + ' (' + w + ' = ' + m[FR] + ')', niveauAnglais: m[NIV], cle: 'en|lettre|' + w + '|' + pos
      };
    },
    // Mot mélangé : les lettres en désordre (en majuscules), on écrit le mot.
    melange: function (bas, haut) {
      var cibles = piocheDans(MOTS_ORTHO, bas, haut, 1, function (x) { return x[EN].length <= 12 && /(.).*[^\1]/.test(x[EN]); });
      if (!cibles.length) return null;
      var m = auHasard(cibles), w = m[EN], L = w.toUpperCase().split(''), t = L;
      for (var k = 0; k < 12 && t.join('') === L.join(''); k++) t = melanger(L);
      if (t.join('') === L.join('')) return null;
      return {
        format: 'O', jeuAnglais: 'melange', ortho: true, exact: true, consigne: 'Remets les lettres dans l’ordre : quel est ce mot anglais ?',
        lettres: t, picto: PICTOS[w] || null, indice: m[FR], attendu: w.toLowerCase(), bonne: w + ' (' + m[FR] + ')',
        niveauAnglais: m[NIV], cle: 'en|melange|' + w
      };
    },
    // Dictée : la voix anglaise dit le mot (tout de suite, puis avec 🔊), on l'écrit sans le voir.
    dictee: function (bas, haut) {
      var cibles = piocheDans(MOTS_ORTHO, bas, haut, 1);
      if (!cibles.length) return null;
      var m = auHasard(cibles), w = m[EN];
      return {
        format: 'O', jeuAnglais: 'dictee', ortho: true, exact: true, dictee: true, consigne: 'Écoute et écris le mot anglais.',
        indice: m[FR], dire: w, attendu: w.toLowerCase(), bonne: w + ' (' + m[FR] + ')', niveauAnglais: m[NIV], cle: 'en|dictee|' + w
      };
    },
    // Lequel est bien écrit ? : 4 écritures du mot dont la traduction est donnée, une seule juste.
    bienecrit: function (bas, haut) {
      for (var essai = 0; essai < 20; essai++) {
        var cibles = piocheDans(MOTS_ORTHO, bas, haut, 1, function (x) { return x[EN].length >= 4; });
        if (!cibles.length) return null;
        var m = auHasard(cibles), w = m[EN], f = fautes(w, 3);
        if (f.length < 3) continue;
        return {
          format: 'Q', jeuAnglais: 'bienecrit', ortho: true, langOptions: 'en', consigne: 'Quelle est la bonne écriture de ce mot anglais ?', indice: m[FR],
          options: melanger([w].concat(f)), bonne: w, explication: w + ' = ' + m[FR] + '.', dire: w, niveauAnglais: m[NIV],
          cle: 'en|bienecrit|' + w
        };
      }
      return null;
    },
    // Mots qui se prononcent pareil : une phrase à trous, les mots du groupe (2 ou 3) au choix ; la correction donne le sens de chacun.
    homophones: function (bas, haut) {
      var cibles = piocheDans(PHRASES_HOMO, bas, haut, 1);
      if (!cibles.length) return null;
      var p = auHasard(cibles), g = HOMO[p[4]], debut = p[1].indexOf('___') === 0;
      var forme = function (x) { return debut ? majuscule(x) : x; };
      var complete = p[1].replace('___', forme(p[2]));
      return {
        format: 'Q', jeuAnglais: 'homophones', ortho: true, langOptions: 'en', consigne: 'Complète la phrase avec le bon mot.',
        phraseAnglaise: p[1], options: melanger(g[1].map(function (x) { return forme(x[0]); })), bonne: forme(p[2]),
        explication: complete + ' (' + g[1].map(function (x) { return x[0] + ' = ' + x[1]; }).join(' ; ') + ')',
        dire: complete, niveauAnglais: p[3], cle: 'en|homophones|' + p[1]
      };
    }
  };

  // Conjugaison (v11.34) : les générateurs viennent de js/anglais-conjugaison.js ; le niveau d'un verbe est celui du Vocabulaire
  // (sa ligne « verbe » la plus basse), pour que les verbes courants arrivent en premier.
  var niveauxVerbes = null;
  function niveauVerbeVocabulaire(b) {
    if (!niveauxVerbes) {
      niveauxVerbes = {};
      MOTS.forEach(function (m) { if (m[NAT] === 'v' && (niveauxVerbes[m[EN]] == null || m[NIV] < niveauxVerbes[m[EN]])) niveauxVerbes[m[EN]] = m[NIV]; });
    }
    return niveauxVerbes[b] != null ? niveauxVerbes[b] : ((CONJ && CONJ.NIVEAU_PAR_DEFAUT[b]) || null);
  }
  if (CONJ) {
    var generateursConj = CONJ.creer({ auHasard: auHasard, melanger: melanger, alea: function () { return hasard(); }, niveauMot: niveauVerbeVocabulaire });
    Object.keys(generateursConj).forEach(function (k) { GENERATEURS[k] = generateursConj[k]; });
  }
  if (TEMPS) {
    var generateursTemps = TEMPS.creer({ alea: function () { return hasard(); } });
    Object.keys(generateursTemps).forEach(function (k) { GENERATEURS[k] = generateursTemps[k]; });
  }

  if (PHRASES) {
    var generateursPhrases = PHRASES.creer({ alea: function () { return hasard(); } });
    Object.keys(generateursPhrases).forEach(function (k) { GENERATEURS[k] = generateursPhrases[k]; });
  }

  if (ECOUTE) {
    var generateursEcoute = ECOUTE.creer({ alea: function () { return hasard(); } });
    Object.keys(generateursEcoute).forEach(function (k) { GENERATEURS[k] = generateursEcoute[k]; });
  }

  if (EXPRESSIONS) {
    var generateursExpressions = EXPRESSIONS.creer({ alea: function () { return hasard(); } });
    Object.keys(generateursExpressions).forEach(function (k) { GENERATEURS[k] = generateursExpressions[k]; });
  }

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
    MOTS_ORTHO: MOTS_ORTHO, HOMOPHONES: HOMO, fautes: fautes, variante: variante,
    format: format, dansPlage: dansPlage, generer: generer, formatsPrets: formatsPrets, sousMatieresPretes: sousMatieresPretes,
    jeuxSavoirs: jeuxSavoirs, familles: familles,
    regler: function (f) { hasard = f || Math.random; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Anglais = api;
  // Dans la page : les jeux d'anglais rejoignent ceux de la Géographie et de l'Histoire (js/savoirs.js doit être chargé avant).
  if (racine && racine.Savoirs && !(typeof module !== 'undefined' && module.exports)) racine.Savoirs.ajouter(jeuxSavoirs());
  // v11.45 : vocabulaire arrivé après l'accueil → listes remplies, puis les jeux qui en dépendent rejoignent les autres.
  if (racine && racine.Savoirs && racine.DonneesDifferees && !MOTS.length) {
    racine.DonneesDifferees.quandPret(function () {
      if (!chargerMots(racine.AnglaisVocabulaire)) return;
      racine.Savoirs.ajouter(jeuxSavoirs().filter(function (j) { return !racine.Savoirs.trouver(j.id); }));
    });
  }
})(this);
