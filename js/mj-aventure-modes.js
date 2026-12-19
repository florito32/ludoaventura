// Les « modes » du jeu d'aventure de plateforme (v11.81, demande du 18/12/2026) : le moteur (js/mj-aventure.js : course, saut, caisses,
// barrière, niveaux, cœurs, décors) est le même pour 4 jeux ; ce fichier dit ce qui change d'un jeu à l'autre :
//   mult  : Aventure des multiplications (jeu d'origine)         add  : Aventure des additions
//   sons  : Aventure des sons (un son à trouver, qu'on peut écouter)   cap  : Aventure des capitales (un pays, sa capitale)
// Un mode fournit : le choix de départ (puces), le tirage d'une manche (un « but » et des caisses dont une seule est bonne, parfois deux),
// ce qui s'écrit sur les caisses et sur la barrière, et les textes. Choix de l'utilisateur (page de propositions du 18/12/2026) :
//   - additions : le joueur choisit les nombres à ajouter (1 à 10) ; 2e nombre de 1 à 10, puis 1 à 20, puis 20 à 30 (comme les multiplications) ;
//   - sons : le son est dit tout seul à chaque manche + bouton 🔊 ; les caisses montrent le mot écrit, dit quand la caisse se casse ;
//     niveaux 1-5 : le son est au début du mot ; 6-10 : n'importe où ; 11 et plus : des sons proches comme pièges (js/phonemes.js, VOISINS) ;
//   - capitales : du pays vers la capitale, drapeau et nom ; les 4 niveaux de pays (Facile à Expert) de js/geographie.js.
// Hypothèses à valider : les paliers des capitales (1-5 : fausses capitales parmi les pays Faciles ; 6-10 : parmi tous les pays choisis ;
// 11 et plus : de préférence la même initiale), le choix des sons un par un (36 puces), la phrase dite pour un son (« … comme dans … »).
(function (racine) {
  'use strict';

  function melanger(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function entier(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  var FIN_REGLE = ' Tu as 3 cœurs : une mauvaise caisse ou une chute en coûte un, et tu en regagnes un à chaque niveau. Ramasse aussi les étoiles !';
  function unique(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  /* ---------- Multiplications et additions : un calcul par caisse, un nombre à trouver ---------- */
  var PLAGES = [[1, 10], [1, 20], [20, 30]];   // 2e nombre selon le palier (niveaux 1-5, 6-10, 11 et plus)
  function arith(op) {
    var mult = op === 'x', sym = mult ? '×' : '+', nom = mult ? 'multiplications' : 'additions';
    function calc(a, b) { return mult ? a * b : a + b; }
    var tous = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    function puces() { return tous.map(function (n) { return { v: n, l: String(n), aria: (mult ? 'Table de ' : 'Ajouter ') + n }; }); }
    // Calculs possibles : un nombre choisi (a) avec un 2e nombre (b) de la plage du palier.
    function pool(sel, palier) {
      var p = PLAGES[palier], l = [];
      sel.forEach(function (a) { for (var b = p[0]; b <= p[1]; b++) l.push([a, b]); });
      return l;
    }
    // Nouveau but : on préfère un résultat qui s'obtient de plusieurs façons (caisses plus variées).
    function cible(pl, avant) {
      var nb = {};
      pl.forEach(function (pr) { var p = calc(pr[0], pr[1]); nb[p] = (nb[p] || 0) + 1; });
      var tousR = Object.keys(nb).map(Number);
      var varies = tousR.filter(function (p) { return nb[p] >= 2 && p !== avant; });
      var liste = varies.length ? varies : tousR.filter(function (p) { return p !== avant; });
      if (!liste.length) liste = tousR;
      var v = liste[Math.floor(Math.random() * liste.length)];
      return { val: v, texte: String(v), court: '= ' + v };
    }
    // n calculs dont une seule caisse (indice « bonne ») donne le but ; les autres sont plutôt proches du but (pièges).
    // bonne2 (facultatif) : indice d'une caisse d'étage 2, qui peut être une 2e bonne réponse (s'il en existe une autre) une fois sur deux.
    function tirer(pl, info, n, bonne, bonne2) {
      var but = info.val, ok = [], proches = [], loin = [], seuil = Math.max(12, but * 0.25);
      var vus = {};
      pl.forEach(function (pr) {
        var p = calc(pr[0], pr[1]), cle = Math.min(pr[0], pr[1]) + '-' + Math.max(pr[0], pr[1]);
        if (vus[cle]) return; vus[cle] = 1;   // 3 + 7 et 7 + 3 : une seule caisse des deux (jamais deux caisses « pareilles »)
        if (p === but) ok.push(pr); else if (Math.abs(p - but) <= seuil) proches.push(pr); else loin.push(pr);
      });
      ok = melanger(ok); proches = melanger(proches); loin = melanger(loin);
      var fausses = proches.slice(0, Math.ceil((n - 1) * 0.65)).concat(loin).concat(proches.slice(Math.ceil((n - 1) * 0.65)));
      var r = [], k = 0;
      for (var i = 0; i < n; i++) {
        var pr = i === bonne ? ok[0] : (i === bonne2 && ok.length > 1 && Math.random() < 0.5) ? ok[1] : fausses[(k++) % fausses.length];
        var a = pr[0], b = pr[1];
        if (Math.random() < 0.5) { a = pr[1]; b = pr[0]; }   // « 3×7 » ou « 7×3 »
        r.push({ a: a, b: b, label: a + sym + b, sens: a + ' ' + sym + ' ' + b + ' = ' + calc(a, b), ok: calc(a, b) === but });
      }
      return r;
    }
    // v11.87 : une caisse est jugée par rapport au but AFFICHÉ au moment où on la casse (voir juger dans js/mj-aventure.js).
    function juger(c, info) { return calc(c.a, c.b) === info.val; }
    return {
      id: mult ? 'mult' : 'add', jeu: mult ? 'aventure' : 'aventure-add',
      cle: mult ? 'ludoaventura-mj-aventure-tables-v1' : 'ludoaventura-mj-aventure-add-v1',
      cleRecords: mult ? 'ludoaventura-mj-aventure-records-v1' : 'ludoaventura-mj-aventure-add-records-v1',
      titre: mult ? 'Choisis tes tables' : 'Choisis les nombres à ajouter',
      regle: 'Cours et saute, puis casse par en dessous la caisse dont ' + (mult ? 'la multiplication' : 'l’addition') + ' donne le nombre à trouver : une barrière te bloque tant que tu ne l’as pas trouvée. Ensuite le nombre change et l’aventure continue, niveau après niveau, de plus en plus dure.' + FIN_REGLE,
      ariaPuces: mult ? 'Tables de multiplication' : 'Nombres à ajouter', vide: mult ? 'Touche une ou plusieurs tables pour jouer.' : 'Touche un ou plusieurs nombres pour jouer.',
      aria: 'Le niveau : un petit personnage court et saute sous des caisses marquées d’' + (mult ? 'une multiplication.' : 'une addition.'),
      intro: 'Nombre à trouver : ', nouveau: 'Nouveau nombre : ', annonceBut: 'Nombre à trouver : ', plusDur: 'Les ' + nom + ' sont plus dures !',
      noms: { un: 'nombre', pluriel: 'nombres' }, boxW: 52, espace: 130,
      tout: tous, normaliser: function (l) { return l.filter(function (n) { return n >= 1 && n <= 10; }); },
      groupes: function () { return [{ titre: '', puces: puces() }]; }, pool: pool, cible: cible, tirer: tirer, juger: juger,
      variante: function (sel) { return sel.join(','); }
    };
  }

  /* ---------- Sons : un son à trouver (qu'on écoute), des mots écrits sur les caisses ---------- */
  var MOTS_CACHE = null;
  function motsLus() {
    var P = racine.Phonemes;
    if (!MOTS_CACHE && P && P.MOTS) MOTS_CACHE = P.MOTS.map(P.lireMot);
    return MOTS_CACHE || [];
  }
  function aSon(m, id) { return m.sons.indexOf(id) >= 0; }
  // Les mots d'un son selon le palier : « avec » (bonnes caisses), « pieges » (mots d'un son voisin, sans celui-ci), « sans » (les autres).
  function motsDuSon(id, palier) {
    var P = racine.Phonemes, lus = motsLus(), voisins = (P.VOISINS && P.VOISINS[id]) || [];
    var avec = lus.filter(function (m) { return aSon(m, id); }), debut = avec.filter(function (m) { return m.sons[0] === id; });
    var sans = lus.filter(function (m) { return !aSon(m, id); });
    var pieges = sans.filter(function (m) { return voisins.some(function (v) { return aSon(m, v); }); });
    return { avec: palier === 0 && debut.length ? debut : avec, pieges: palier >= 2 ? pieges : [], sans: sans };
  }
  function exempleDe(id) { var s = racine.Phonemes.SONS[id]; return s ? s.mot : ''; }
  function parler(info) {   // dit le son (puis son mot d'exemple) ; faux si l'appareil ne sait pas lire
    var V = racine.Voix, P = racine.Phonemes;
    if (!V || !V.disponible || !V.disponible() || !info) return false;
    var dit = P.sonDit(info.val);
    V.lire((dit ? dit + '. ' : '') + 'Comme dans ' + exempleDe(info.val) + '.');
    return true;
  }
  var sons = {
    id: 'sons', jeu: 'aventure-sons', cle: 'ludoaventura-mj-aventure-sons-v1', cleRecords: 'ludoaventura-mj-aventure-sons-records-v1',
    titre: 'Choisis tes sons',
    regle: 'Écoute le son à trouver (touche 🔊 pour le réécouter), puis casse par en dessous la caisse dont le mot contient ce son : une barrière te bloque tant que tu ne l’as pas trouvée. Ensuite un autre son arrive et l’aventure continue, niveau après niveau, de plus en plus dure.' + FIN_REGLE,
    ariaPuces: 'Sons', vide: 'Touche un ou plusieurs sons pour jouer.',
    aria: 'Le niveau : un petit personnage court et saute sous des caisses marquées d’un mot ; il faut casser celle dont le mot contient le son demandé.',
    intro: 'Son à trouver : ', nouveau: 'Nouveau son : ', annonceBut: 'Son à trouver : ', plusDur: 'Les sons sont plus difficiles !',
    boxW: 84, espace: 160, ecoute: true,
    tout: function () { return racine.Phonemes.TOUS_SONS.slice(); },
    normaliser: function (l) { var t = racine.Phonemes.TOUS_SONS; return l.filter(function (id) { return t.indexOf(id) >= 0; }); },
    groupes: function () {
      var P = racine.Phonemes;
      return P.CATEGORIES.map(function (c) {
        return { titre: c.nom, puces: c.sons.map(function (s) { return { v: s.id, l: '[' + s.api + ']', aria: 'Le son ' + s.api + ', comme dans ' + s.mot }; }) };
      });
    },
    // Sons jouables : au moins une bonne caisse et assez de mots sans ce son pour remplir les caisses.
    pool: function (sel, palier) {
      var l = sel.filter(function (id) { var m = motsDuSon(id, palier); return m.avec.length >= 1 && m.sans.length >= 12; });
      return { items: l.length ? l : sel.filter(function (id) { return motsDuSon(id, 1).avec.length >= 1; }), palier: palier };
    },
    cible: function (pl, avant) {
      var P = racine.Phonemes, liste = pl.items.filter(function (id) { return id !== avant; });
      if (!liste.length) liste = pl.items;
      var id = liste[Math.floor(Math.random() * liste.length)], api = P.SONS[id].api;
      return { val: id, texte: '[' + api + '] comme dans « ' + exempleDe(id) + ' »', court: '[' + api + ']', dire: true };
    },
    tirer: function (pl, info, n, bonne, bonne2) {
      var m = motsDuSon(info.val, pl.palier), vus = {}, r = [], i;
      if (!m.avec.length) m = motsDuSon(info.val, 1);
      var avec = melanger(m.avec), nbFausses = n - 1 - (bonne2 >= 0 ? 0 : 0);
      var pieges = melanger(m.pieges).slice(0, Math.ceil(nbFausses * 0.65)), sans = melanger(m.sans);
      var fausses = pieges.concat(sans);
      function prendre(liste) { var w; while (liste.length) { w = liste.shift(); if (!vus[w.mot]) { vus[w.mot] = 1; return w; } } return null; }
      for (i = 0; i < n; i++) {
        var w = i === bonne ? prendre(avec) : (i === bonne2 && avec.length && Math.random() < 0.5) ? prendre(avec) : null;
        if (!w) w = prendre(fausses);
        if (!w) w = prendre(melanger(m.sans));
        r.push({ label: w.mot, sens: w.mot + (aSon(w, info.val) ? ' ✓' : ''), ok: aSon(w, info.val), mot: w.mot });
      }
      return r;
    },
    juger: function (c, info) { var m = motsLus().filter(function (w) { return w.mot === c.mot; })[0]; return !!m && aSon(m, info.val); },   // v11.87
    variante: function (sel) { return sel.length > 12 ? 'sons-' + sel.length : sel.join(',').replace(/[^a-zA-Z0-9,~@]/g, ''); },
    parler: parler
  };

  /* ---------- Capitales : un pays (drapeau et nom), la caisse de sa capitale ---------- */
  var NIVEAUX_PAYS = [['f', 'Facile'], ['m', 'Moyen'], ['d', 'Difficile'], ['e', 'Expert']];
  function paysListe() {
    var G = racine.Geographie, ret = [];
    ((G && G.MONDE) || []).forEach(function (p) {
      if (!p[2] || p[2] === '-') return;
      ret.push({ code: p[0], nom: p[1].split('|')[0], cap: p[2].split('|')[0], niv: p[4] });
    });
    return ret;
  }
  var cap = {
    id: 'cap', jeu: 'aventure-cap', cle: 'ludoaventura-mj-aventure-cap-v1', cleRecords: 'ludoaventura-mj-aventure-cap-records-v1',
    titre: 'Choisis tes pays',
    regle: 'Un pays t’est donné : casse par en dessous la caisse de sa capitale. Une barrière te bloque tant que tu ne l’as pas trouvée. Ensuite un autre pays arrive et l’aventure continue, niveau après niveau, de plus en plus dure.' + FIN_REGLE,
    ariaPuces: 'Niveaux des pays', vide: 'Touche un ou plusieurs niveaux pour jouer.',
    aria: 'Le niveau : un petit personnage court et saute sous des caisses marquées d’une capitale ; il faut casser celle du pays demandé.',
    intro: 'Capitale de : ', nouveau: 'Nouveau pays : ', annonceBut: 'Trouve la capitale de ', plusDur: 'Les capitales sont plus difficiles !',
    boxW: 96, espace: 170,
    tout: NIVEAUX_PAYS.map(function (n) { return n[0]; }),
    normaliser: function (l) { return l.filter(function (n) { return 'fmde'.indexOf(n) >= 0 && String(n).length === 1; }); },
    groupes: function () { return [{ titre: '', puces: NIVEAUX_PAYS.map(function (n) { return { v: n[0], l: n[1], aria: 'Pays de niveau ' + n[1] }; }) }]; },
    pool: function (sel, palier) {
      var tout = paysListe().filter(function (p) { return sel.indexOf(p.niv) >= 0; });
      return { items: tout, palier: palier, faciles: tout.filter(function (p) { return p.niv === 'f'; }) };
    },
    cible: function (pl, avant) {
      var liste = pl.items.filter(function (p) { return p.code !== avant; });
      if (!liste.length) liste = pl.items;
      var p = liste[Math.floor(Math.random() * liste.length)];
      return { val: p.code, texte: p.nom, court: p.nom, drapeau: p.code, pays: p };
    },
    tirer: function (pl, info, n, bonne, bonne2) {
      var bon = info.pays, base = pl.palier === 0 && pl.faciles.length >= 12 ? pl.faciles : pl.items;
      var autres = melanger(base.filter(function (p) { return p.code !== bon.code && p.cap !== bon.cap; }));
      if (autres.length < n) autres = melanger(pl.items.filter(function (p) { return p.code !== bon.code && p.cap !== bon.cap; }));
      if (pl.palier >= 2) autres.sort(function (x, y) { return (y.cap.charAt(0) === bon.cap.charAt(0)) - (x.cap.charAt(0) === bon.cap.charAt(0)); });
      var vus = {}, r = [], i, k = 0;
      vus[bon.cap] = 1;
      function suivante() { var p; while (k < autres.length) { p = autres[k++]; if (!vus[p.cap]) { vus[p.cap] = 1; return p; } } return null; }
      for (i = 0; i < n; i++) {
        var p = i === bonne ? bon : suivante();
        if (!p) p = { nom: '?', cap: 'Capitale ' + i, code: 'x' };
        r.push({ label: p.cap, sens: p.cap + (p === bon ? ' ✓ ' + bon.nom : ''), ok: p === bon, mot: p.cap });
      }
      return r;
    },
    juger: function (c, info) { return !!info.pays && c.label === info.pays.cap; },   // v11.87
    variante: function (sel) { return sel.join(''); }
  };

  racine.MJAventureModes = { mult: arith('x'), add: arith('+'), sons: sons, cap: cap, melanger: melanger, entier: entier, unique: unique };
})(typeof window !== 'undefined' ? window : this);
