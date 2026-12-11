// Anglais, sous-matière « Les temps dans la phrase » (v11.36 ; demande de l'utilisateur du 10/12/2026, échelle des niveaux validée
// le 11/12/2026). Le joueur choisit le temps du verbe grâce à un indice de la phrase (yesterday, since, if, he said that…).
// Module sans interface : dans la page (window.AnglaisTemps) et dans les tests Node. js/anglais.js l'appelle pour les 5 formats :
//   indice (Q : le verbe au bon temps), indicateur (Q : toucher le mot qui donne le temps), parentheses (O : écrire le verbe),
//   phrase-juste (Q : 4 phrases entières), ppf (Q : passé, présent ou futur ?).
//
// Principe : une « situation » (indice + temps attendu) fabrique une phrase découpée en morceaux (sujet, verbe, complément, indice,
// autre proposition). Le verbe se conjugue avec le moteur de la Conjugaison (js/anglais-conjugaison.js, groupeVerbal).
// Règle des fausses réponses (hypothèse à valider) : seulement des temps faux avec cet indice dans la grammaire scolaire
// britannique ; un temps qui serait aussi juste (was visiting yesterday, has been living since 2018…) n'est jamais proposé.
//
// Échelle validée le 11/12/2026 :
//   1-25 yesterday / now / tomorrow (passé, présent, futur) ; habitude → présent simple ; Look!, right now → présent continu
//   26-45 yesterday, last week, ago → past simple ; tomorrow, next week → will
//   46-65 since, already, just → present perfect ; while, at 8 last night → passé continu ; if + présent, will
//   66-80 since + action qui dure → have been doing ; by the time → had done ; this time tomorrow → will be doing ; if + passé, would
//   81-92 if + had done, would have done ; discours rapporté ; by next Friday → will have done
//   93-100 I wish / if only ; conditionnel mixte (If I had studied medicine, I would be a doctor now)
(function (racine) {
  'use strict';

  function conjugaison() {
    if (racine && racine.AnglaisConj) return racine.AnglaisConj;
    return typeof module !== 'undefined' && module.exports ? require('./anglais-conjugaison.js') : null;
  }
  var C = conjugaison();

  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // Majuscule au début de la phrase et après « Look! » / « Listen! ».
  function capPhrase(t) { return cap(t).replace(/([.!?] )([a-z])/g, function (x, a, b) { return a + b.toUpperCase(); }); }
  var PAR_VERBE = {};
  C.VERBES.forEach(function (V) { PAR_VERBE[V.b] = V; });
  function verbe(b) { var V = PAR_VERBE[b]; if (!V) throw new Error('verbe inconnu : ' + b); return V; }

  // ---------- Sujets ----------
  // Sujet → pronom de reprise (« Anna is waiting… so she can… »).
  var REPRISE = { 'the boy': 'he', 'Tom': 'he', 'my sister': 'she', 'Anna': 'she', 'the children': 'they', 'my parents': 'they' };
  function pronom(S) {
    var t = REPRISE[S.t] || S.t;
    return C.PRONOMS.filter(function (p) { return p.t === t; })[0];
  }
  function troisSg(S) { return S.p === 3 && !S.pl; }
  function etre(S) { return S.p === 1 && !S.pl ? 'am' : (troisSg(S) ? 'is' : 'are'); }
  function avoir(S) { return troisSg(S) ? 'has' : 'have'; }
  // Texte du sujet en milieu de phrase (I reste en majuscule).
  function tx(S) { return S.t; }

  // ---------- Groupe verbal ----------
  // Le verbe conjugué (auxiliaires + verbe), avec un adverbe (already, just, usually) placé après le premier auxiliaire,
  // ou avant le verbe s'il n'y a pas d'auxiliaire. code = un temps du moteur (ps, pas, pp…) ou une erreur classique :
  //   accord (he play / they plays), ing (he playing, sans be), will+p (will went), would+p (would played).
  function groupe(S, V, code, adv) {
    var f = V.f, mots;
    if (code === 'accord') mots = [troisSg(S) ? f.b : f.s];
    else if (code === 'ing') mots = [f.ing];
    else if (code === 'will+p') mots = ['will', f.p !== f.b ? f.p : f.s];
    else if (code === 'would+p') mots = ['would', f.p !== f.b ? f.p : f.s];
    else {
      var m = code === 'can' ? 'can' : code === 'could' ? 'could' : null;
      var g = C.groupeVerbal({ t: m ? 'mod' : code === 'couldp' ? 'modp' : code, m: m || (code === 'couldp' ? 'could' : null) }, S);
      mots = g.aux.concat([f[g.vf]]);
    }
    if (adv) mots.splice(mots.length > 1 ? 1 : 0, 0, adv);
    return mots.join(' ');
  }
  // Le même groupe, découpé autour de l'adverbe (pour « Toucher le mot indicateur ») : [avant, adverbe, après].
  function groupeEnMorceaux(S, V, code, adv) {
    var g = groupe(S, V, code, null).split(' ');
    if (!adv) return [g.join(' ')];
    var k = g.length > 1 ? 1 : 0;
    return [g.slice(0, k).join(' '), adv, g.slice(k).join(' ')].filter(Boolean);
  }

  // ---------- Banques (verbe, complément) écrites à la main pour que les phrases aient du sens ----------
  // Habitudes (présent simple) et activités en cours (temps en -ing : verbes d'action seulement, jamais know, want…).
  var HABITUDES = [['play', 'the guitar'], ['walk', 'to school'], ['watch', 'TV'], ['read', 'a book'], ['cook', 'the dinner'],
    ['wash', 'the car'], ['clean', 'the kitchen'], ['help', 'his mother'], ['drink', 'milk'], ['eat', 'an apple'], ['go', 'to school'],
    ['study', 'English'], ['visit', 'his aunt'], ['ride', 'a horse'], ['listen', 'to music'], ['swim', 'in the pool']];
  var ACTIVITES = [['play', 'the guitar'], ['watch', 'a film'], ['cook', 'the dinner'], ['read', 'a book'], ['write', 'a letter'],
    ['paint', 'the wall'], ['wash', 'the car'], ['clean', 'the kitchen'], ['swim', 'in the sea'], ['ride', 'a horse'], ['drive', 'a car'],
    ['sing', 'a song'], ['eat', 'an apple'], ['run', 'in the park'], ['travel', 'by train'], ['fly', 'to Paris'], ['work', 'in the garden'],
    ['study', 'English'], ['talk', 'to her friend'], ['listen', 'to music'], ['wait', 'for the bus']];
  // « Listen! » : seulement des actions qu'on entend.
  var SONORES = [['play', 'the guitar'], ['sing', 'a song'], ['talk', 'to her friend'], ['ring', 'the bell'], ['play', 'the piano']];
  // Actions qui durent depuis un moment (present perfect continu).
  var DUREES = [['wait', 'for the bus'], ['work', 'in the garden'], ['play', 'the guitar'], ['study', 'English'], ['read', 'a book'],
    ['paint', 'the wall'], ['clean', 'the kitchen'], ['talk', 'to her friend'], ['watch', 'TV'], ['cook', 'the dinner'], ['travel', 'by train']];
  // Situations qui durent (present perfect avec since) : vivre, travailler, connaître…
  var ETATS_DUREE = [['live', 'in London'], ['work', 'in a bank'], ['know', 'Anna'], ['have', 'a dog'], ['study', 'English'],
    ['play', 'the guitar'], ['teach', 'English'], ['live', 'near the sea']];
  // Actions ponctuelles du passé ou du futur.
  var EVENEMENTS = [['visit', 'his aunt'], ['buy', 'a ticket'], ['write', 'a letter'], ['go', 'to the cinema'], ['watch', 'a film'],
    ['cook', 'the dinner'], ['meet', 'the teacher'], ['take', 'a photo'], ['make', 'a cake'], ['travel', 'by train'], ['fly', 'to Paris'],
    ['paint', 'the wall'], ['clean', 'the kitchen'], ['send', 'an email'], ['play', 'the guitar'], ['read', 'a book'], ['win', 'the match']];
  // Actions terminées, avec leur conséquence présente (already / just : « so she can play now »). {s} = pronom, {be} = am / is / are.
  var ACCOMPLIS = [['do', 'the homework', 'so {s} can play now'], ['finish', 'the work', 'so {s} can go home now'],
    ['buy', 'the tickets', 'so {s} can get on the train now'], ['clean', 'the kitchen', 'so {s} can cook now'],
    ['write', 'the letter', 'so {s} can post it now'], ['read', 'the book', 'so {s} can give it back now'],
    ['lose', 'the keys', 'so {s} cannot open the door now'], ['pay', 'the bill', 'so {s} can leave now'],
    ['eat', 'lunch', 'so {s} {be} not hungry now'], ['forget', 'the password', 'so {s} cannot use the computer now'],
    ['make', 'the cake', 'so {s} can eat it now']];
  // Ce qu'on regrette de ne pas avoir fait (I wish I had…).
  var REGRETS = [['go', 'to the party'], ['see', 'that film'], ['take', 'more photos'], ['listen', 'to the teacher'], ['buy', 'the tickets'],
    ['visit', 'his aunt'], ['study', 'English'], ['meet', 'the teacher']];
  // Ce qu'on aimerait avoir ou être maintenant (I wish I had a dog).
  var SOUHAITS = [['have', 'a bigger house'], ['live', 'in London'], ['know', 'the answer'], ['have', 'a dog'], ['live', 'near the sea'],
    ['speak', 'Spanish']];
  // Conditionnel mixte : condition passée (texte), conséquence présente avec be.
  var MIXTES = [['had studied medicine', 'a doctor now'], ['had gone to bed earlier', 'less tired now'], ['had trained harder', 'in the team now'],
    ['had moved to the sea', 'happier now'], ['had eaten breakfast', 'less hungry now']];
  var EVENEMENTS_COURTS = ['the phone rang', 'it started to rain', 'the lights went out', 'someone knocked at the door', 'a bird flew into the room'];
  var AGENTS = ['Tom', 'Anna', 'my mother', 'the teacher'];
  var PARLEURS = [{ t: 'Tom', p: 'he' }, { t: 'Anna', p: 'she' }, { t: 'My brother', p: 'he' }, { t: 'My sister', p: 'she' }];

  // ---------- Indices ----------
  // [texte, sens en français, place : fin | debut | milieu]
  var IND_HABITUDE = [['every day', 'tous les jours', 'fin'], ['every morning', 'tous les matins', 'fin'], ['on Saturdays', 'tous les samedis', 'fin'],
    ['twice a week', 'deux fois par semaine', 'fin'], ['every evening', 'tous les soirs', 'fin']];
  var IND_MAINTENANT = [['right now', 'en ce moment même', 'fin'], ['at the moment', 'en ce moment', 'fin'], ['Look!', 'regarde ! (ça se passe sous nos yeux)', 'debut']];
  var IND_PASSE = [['yesterday', 'hier', 'fin'], ['last night', 'hier soir', 'fin'], ['last week', 'la semaine dernière', 'fin'],
    ['last summer', 'l’été dernier', 'fin'], ['two days ago', 'il y a deux jours', 'fin'], ['three years ago', 'il y a trois ans', 'fin'],
    ['in 2015', 'en 2015', 'fin']];
  var IND_FUTUR = [['tomorrow', 'demain', 'fin'], ['next week', 'la semaine prochaine', 'fin'], ['next year', 'l’année prochaine', 'fin'],
    ['next Monday', 'lundi prochain', 'fin'], ['in two days', 'dans deux jours', 'fin']];
  var IND_SINCE = [['since 2018', 'depuis 2018'], ['since last summer', 'depuis l’été dernier'], ['since January', 'depuis janvier'],
    ['since 2020', 'depuis 2020']];
  var IND_SINCE_HEURE = [['since 8 o’clock', 'depuis 8 heures'], ['since this morning', 'depuis ce matin'], ['since lunchtime', 'depuis midi']];
  var IND_HEURE_PASSEE = [['At 8 o’clock last night,', 'hier soir à 8 heures (en plein milieu de l’action)'],
    ['This time yesterday,', 'hier à la même heure (en plein milieu de l’action)'], ['At midnight yesterday,', 'hier à minuit (en plein milieu de l’action)']];
  var IND_FC = [['This time tomorrow,', 'demain à la même heure (en plein milieu de l’action)'],
    ['At 10 o’clock tomorrow,', 'demain à 10 heures (en plein milieu de l’action)']];
  var IND_FP = [['By next Friday,', 'd’ici vendredi prochain (ce sera terminé avant)'], ['By the end of the week,', 'd’ici la fin de la semaine (ce sera terminé avant)'],
    ['By tomorrow evening,', 'd’ici demain soir (ce sera terminé avant)']];
  var IND_DEJA = [['already', 'déjà'], ['just', 'venir de (juste)']];

  var NOMS = {
    ps: 'présent simple', pc: 'présent continu (be + -ing)', pas: 'past simple (prétérit)', fu: 'futur avec will',
    pp: 'present perfect (have + participe passé)', pac: 'passé continu (was / were + -ing)', ppc: 'present perfect continu (have been + -ing)',
    pap: 'past perfect (had + participe passé)', fc: 'futur continu (will be + -ing)', cond: 'conditionnel (would)',
    ccond: 'conditionnel passé (would have + participe passé)', fp: 'future perfect (will have + participe passé)', gt: 'futur avec going to',
    could: 'could'
  };

  // ---------- Hasard (fourni par js/anglais.js, remplaçable par les tests) ----------
  var alea = Math.random;
  function auHasard(t) { return t[Math.floor(alea() * t.length)]; }
  function melanger(t) {
    t = t.slice();
    for (var i = t.length - 1; i > 0; i--) { var k = Math.floor(alea() * (i + 1)); var x = t[i]; t[i] = t[k]; t[k] = x; }
    return t;
  }
  function sujet(n, pronomsSeuls) {
    var pool = n <= 15 || pronomsSeuls ? C.PRONOMS : C.PRONOMS.concat(C.GROUPES_NOMINAUX);
    return auHasard(pool);
  }
  function remplir(t, S) { var P = pronom(S); return t.replace('{s}', P.t).replace('{be}', etre(P)); }

  // Fausses réponses (groupes verbaux) : uniques, différentes de la bonne. Renvoie null s'il en manque.
  function fausses(S, V, codes, juste, adv) {
    var vus = {}, res = []; vus[juste] = true;
    codes.forEach(function (c) { var g = typeof c === 'string' && /^[a-z+]+$/.test(c) && !/ /.test(c) ? groupe(S, V, c, adv) : c; if (!vus[g]) { vus[g] = true; res.push(g); } });
    return res.length >= 3 ? res.slice(0, 3) : null;
  }

  // ---------- Situations ----------
  // Chaque situation : id, lo / hi (niveaux), ppf (passe | present | futur : utilisable dans « Passé, présent ou futur ? »),
  // tap (utilisable dans « Toucher le mot indicateur »), f(n, tap) → item ou null.
  // item = { parts: [{ t, r }] (r : s = sujet, v = verbe, c = complément, i = indice, a = autre), juste, fausses, base, expl,
  //          source (phrase de départ du discours rapporté), consigne (consigne propre, sinon celle du format) }
  function item(parts, juste, faux, base, expl, extra) {
    if (!faux) return null;
    var o = { parts: parts.filter(function (p) { return p.t; }), juste: juste, fausses: faux, base: base, expl: expl };
    Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function base(V) { return V.b + ' (' + V.fr + ')'; }
  function exp(ind, sens, t, juste) { return ind.replace(/,$/, '') + ' (' + sens + ') → ' + NOMS[t] + ' : ' + juste + '.'; }
  // Phrase simple : sujet + verbe + complément + indice (au début, au milieu ou à la fin).
  // Un indice « milieu » (usually, already, just) se place dans le groupe verbal : il fait alors partie du trou.
  function simple(S, V, comp, t, ind, pieges) {
    var place = ind[2], adv = place === 'milieu' ? ind[0] : null, juste = groupe(S, V, t, adv);
    var faux = fausses(S, V, pieges, juste, adv);
    var parts;
    if (place === 'debut') parts = [{ t: ind[0], r: 'i' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: comp, r: 'c' }];
    else if (place === 'milieu') parts = [{ t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: comp, r: 'c' }];
    else parts = [{ t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: comp, r: 'c' }, { t: ind[0], r: 'i' }];
    var o = item(parts, juste, faux, base(V), exp(ind[0], ind[1], t, juste));
    if (o && place === 'milieu') { o.adv = ind[0]; o.base = V.b + ' + ' + ind[0] + ' (' + V.fr + ')'; o.morceaux = groupeEnMorceaux(S, V, t, ind[0]); }
    return o;
  }
  function deBanque(b) { return { V: verbe(b[0]), comp: b[1], suite: b[2] }; }

  var SITUATIONS = [
    // 1-25 : habitude → présent simple ; Look!, right now → présent continu
    { id: 'ps-habitude', lo: 1, hi: 35, ppf: 'present', temps: 'ps', tap: true, f: function (n) {
      var b = deBanque(auHasard(HABITUDES)), S = sujet(n);
      return simple(S, b.V, b.comp, 'ps', auHasard(IND_HABITUDE), ['pc', 'accord', 'ing']);
    } },
    { id: 'pc-maintenant', lo: 5, hi: 40, ppf: 'present', temps: 'pc', tap: true, f: function (n) {
      var listen = alea() < 0.25, b = deBanque(auHasard(listen ? SONORES : ACTIVITES)), S = sujet(n);
      var ind = listen ? ['Listen!', 'écoute ! (on entend l’action en ce moment)', 'debut'] : auHasard(IND_MAINTENANT);
      // Look! / Listen! : on montre quelqu'un d'autre (pas « Look! I am… »).
      if (ind[2] === 'debut') S = auHasard((n <= 15 ? C.PRONOMS : C.PRONOMS.concat(C.GROUPES_NOMINAUX)).filter(function (x) { return x.p === 3; }));
      return simple(S, b.V, b.comp, 'pc', ind, ['ps', 'pas', 'ing']);
    } },
    // 26-45 : past simple, will (dès le niveau 1 dans « Passé, présent ou futur ? »)
    { id: 'pas', lo: 26, hi: 62, ppf: 'passe', temps: 'pas', ppfLo: 1, tap: true, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n);
      return simple(S, b.V, b.comp, 'pas', auHasard(IND_PASSE), ['pp', 'ps', 'fu']);
    } },
    { id: 'fu', lo: 26, hi: 62, ppf: 'futur', temps: 'fu', ppfLo: 1, tap: true, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n);
      return simple(S, b.V, b.comp, 'fu', auHasard(IND_FUTUR), ['pas', 'pp', 'will+p']);
    } },
    // going to : seulement pour « Passé, présent ou futur ? » (aucune fausse réponse à construire).
    { id: 'gt', lo: 30, hi: 60, ppf: 'futur', temps: 'gt', seulPpf: true, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n);
      return simple(S, b.V, b.comp, 'gt', auHasard(IND_FUTUR), ['pas', 'pp', 'ps']);
    } },
    // 46-65 : since, already, just → present perfect ; while, à 8 h hier soir → passé continu ; 1er conditionnel
    { id: 'pp-since', lo: 46, hi: 75, tap: true, f: function (n) {
      var b = deBanque(auHasard(ETATS_DUREE)), S = sujet(n), ind = auHasard(IND_SINCE);
      return simple(S, b.V, b.comp, 'pp', [ind[0], ind[1] + ' : commencé dans le passé, toujours vrai', 'fin'], ['ps', 'pc', 'pas']);
    } },
    { id: 'pp-deja', lo: 46, hi: 75, tap: true, f: function (n, tap) {
      var b = deBanque(auHasard(ACCOMPLIS)), S = sujet(n), ind = auHasard(IND_DEJA);
      var o = simple(S, b.V, b.comp + (tap ? '' : ','), 'pp', [ind[0], ind[1] + ', avec un résultat maintenant', 'milieu'], ['pc', 'pap', 'fu']);
      if (o && !tap) o.parts.push({ t: remplir(b.suite, S), r: 'a' });
      return o;
    } },
    { id: 'pac-while', lo: 46, hi: 72, ppf: 'passe', temps: 'pac', tap: true, f: function (n) {
      var b = deBanque(auHasard(ACTIVITES)), S = sujet(n), juste = groupe(S, b.V, 'pac');
      return item([{ t: 'While', r: 'i' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: (b.comp ? b.comp : '') + ',', r: 'c' },
        { t: auHasard(EVENEMENTS_COURTS), r: 'a' }], juste, fausses(S, b.V, ['pc', 'pp', 'fu'], juste), base(b.V),
        'While (pendant que) + une action du passé coupée par une autre → ' + NOMS.pac + ' : ' + juste + '.');
    } },
    { id: 'pac-heure', lo: 46, hi: 72, ppf: 'passe', temps: 'pac', tap: true, f: function (n) {
      var b = deBanque(auHasard(ACTIVITES)), S = sujet(n);
      return simple(S, b.V, b.comp, 'pac', auHasard(IND_HEURE_PASSEE).concat(['debut']), ['pc', 'pp', 'fu']);
    } },
    { id: 'cond1-suite', lo: 50, hi: 78, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), cond, P;
      if (alea() < 0.5) { P = pronom(S); cond = 'If ' + tx(S) + ' ' + avoir(S) + ' time this evening,'; }
      else { P = S; cond = auHasard(['If it rains tomorrow,', 'If the weather is nice on Saturday,']); }
      var juste = groupe(P, b.V, 'fu');
      return item([{ t: cond, r: 'i' }, { t: tx(P), r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }], juste,
        fausses(P, b.V, ['cond', 'pas', 'pp'], juste), base(b.V),
        'If + présent (situation possible) → l’autre partie au futur avec will (1er conditionnel) : ' + juste + '.');
    } },
    { id: 'cond1-if', lo: 50, hi: 78, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), P = pronom(S), H = verbe('have'), juste = groupe(S, H, 'ps');
      return item([{ t: 'If', r: 'i' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: 'time this evening,', r: 'c' },
        { t: P.t + ' will ' + b.V.f.b + (b.comp ? ' ' + b.comp : ''), r: 'a' }], juste, fausses(S, H, ['fu', 'cond', 'pas'], juste), 'have (avoir)',
        'Après if, pas de will : if + présent, puis will dans l’autre partie (1er conditionnel) : ' + juste + '.');
    } },
    // 66-80 : have been doing, had done, will be doing, 2e conditionnel
    { id: 'ppc-since', lo: 66, hi: 90, tap: true, f: function (n) {
      var b = deBanque(auHasard(DUREES)), S = sujet(n), ind = auHasard(IND_SINCE_HEURE);
      return simple(S, b.V, b.comp, 'ppc', [ind[0], ind[1] + ' : l’action dure encore', 'fin'], ['pc', 'ps', 'pas']);
    } },
    { id: 'pap', lo: 66, hi: 90, ppf: 'passe', temps: 'pap', ppfLo: 50, tap: true, f: function (n) {
      var b = deBanque(auHasard(ACCOMPLIS)), S = sujet(n), A = auHasard(AGENTS.filter(function (a) { return a !== S.t; }));
      var juste = groupe(S, b.V, 'pap');
      return item([{ t: 'By the time', r: 'i' }, { t: A + ' arrived,', r: 'a' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }],
        juste, fausses(S, b.V, ['pp', 'ps', 'fu'], juste), base(b.V),
        'By the time (quand… déjà) + passé : l’action était finie avant → ' + NOMS.pap + ' : ' + juste + '.');
    } },
    { id: 'fc', lo: 66, hi: 90, ppf: 'futur', temps: 'fc', ppfLo: 50, tap: true, f: function (n) {
      var b = deBanque(auHasard(ACTIVITES)), S = sujet(n);
      return simple(S, b.V, b.comp, 'fc', auHasard(IND_FC).concat(['debut']), ['pac', 'pp', 'ps']);
    } },
    { id: 'cond2-suite', lo: 68, hi: 92, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), P = pronom(S), juste = groupe(P, b.V, 'cond');
      return item([{ t: 'If ' + tx(S) + ' had more time,', r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }], juste,
        fausses(P, b.V, ['fu', 'pas', 'would+p'], juste), base(b.V),
        'If + passé (situation imaginaire) → would + verbe dans l’autre partie (2e conditionnel) : ' + juste + '.');
    } },
    { id: 'cond2-if', lo: 68, hi: 92, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), P = pronom(S), H = verbe('have'), juste = groupe(S, H, 'pas');
      return item([{ t: 'If', r: 'i' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: 'more time,', r: 'c' },
        { t: P.t + ' would ' + b.V.f.b + (b.comp ? ' ' + b.comp : ''), r: 'a' }], juste, fausses(S, H, ['ps', 'cond', 'fu'], juste), 'have (avoir)',
        'Situation imaginaire : if + passé, puis would dans l’autre partie (2e conditionnel) : ' + juste + '.');
    } },
    // 81-92 : 3e conditionnel, discours rapporté, will have done
    { id: 'cond3-suite', lo: 81, hi: 100, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), P = pronom(S), juste = groupe(P, b.V, 'ccond');
      return item([{ t: 'If ' + tx(S) + ' had had more time,', r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }], juste,
        fausses(P, b.V, ['fu', 'pap', 'fp'], juste), base(b.V),
        'If + had + participe passé (le passé ne peut plus changer) → would have + participe passé (3e conditionnel) : ' + juste + '.');
    } },
    { id: 'cond3-if', lo: 81, hi: 100, f: function (n) {
      var b = deBanque(auHasard(EVENEMENTS)), S = sujet(n), P = pronom(S), H = verbe('have'), juste = groupe(S, H, 'pap');
      return item([{ t: 'If', r: 'i' }, { t: tx(S), r: 's' }, { t: juste, r: 'v' }, { t: 'more time,', r: 'c' },
        { t: P.t + ' would have ' + b.V.f.pp + (b.comp ? ' ' + b.comp : ''), r: 'a' }], juste, fausses(S, H, ['pp', 'ccond', 'fu'], juste), 'have (avoir)',
        'Regret sur le passé : if + had + participe passé, puis would have dans l’autre partie (3e conditionnel) : ' + juste + '.');
    } },
    { id: 'rapporte', lo: 81, hi: 100, f: function (n) {
      // Le temps recule d'un cran (choix de la consigne : on applique toujours le recul, hypothèse à valider).
      var RECULS = [['ps', 'pas', ['ps', 'pap', 'cond']], ['pc', 'pac', ['pc', 'pas', 'pap']], ['pas', 'pap', ['pas', 'pp', 'cond']],
        ['pp', 'pap', ['pp', 'pas', 'ccond']], ['fu', 'cond', ['fu', 'ccond', 'pas']], ['can', 'could', ['can', 'couldp', 'fu']]];
      var R = auHasard(RECULS), b = deBanque(auHasard(R[0] === 'pc' ? ACTIVITES : EVENEMENTS)), L = auHasard(PARLEURS);
      var I = C.PRONOMS[0], P = C.PRONOMS.filter(function (p) { return p.t === L.p; })[0];
      var direct = groupe(I, b.V, R[0]), juste = groupe(P, b.V, R[1]);
      var comp = b.comp ? ' ' + b.comp : '';
      return item([{ t: L.t + ' said that', r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }], juste,
        fausses(P, b.V, R[2], juste), base(b.V),
        'Discours rapporté après « said » : le temps recule d’un cran, ' + direct + ' → ' + juste + '.',
        { source: L.t + ' said: “I ' + direct + comp + '.”', consigne: 'Discours rapporté : le temps du verbe recule d’un cran.' });
    } },
    { id: 'fp', lo: 81, hi: 100, f: function (n) {
      var b = deBanque(auHasard(ACCOMPLIS)), S = sujet(n);
      return simple(S, b.V, b.comp, 'fp', auHasard(IND_FP).concat(['debut']), ['pp', 'pap', 'pas']);
    } },
    // 93-100 : I wish / if only, conditionnel mixte
    { id: 'wish-present', lo: 93, hi: 100, f: function (n) {
      var b = deBanque(auHasard(SOUHAITS)), S = sujet(n), P = pronom(S), juste = groupe(P, b.V, 'pas');
      var debut = alea() < 0.3 ? 'If only' : tx(S) + ' ' + (troisSg(S) ? 'wishes' : 'wish');
      return item([{ t: debut, r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' }], juste,
        fausses(P, b.V, ['ps', 'fu', 'pp'], juste), base(b.V),
        debut.replace(/^.* wish(es)?$/, 'wish') + ' + un souhait pour maintenant (ce n’est pas vrai) → passé : ' + juste + '.');
    } },
    { id: 'wish-passe', lo: 93, hi: 100, f: function (n) {
      var b = deBanque(auHasard(REGRETS)), S = sujet(n), P = pronom(S), juste = groupe(P, b.V, 'pap');
      return item([{ t: tx(S) + ' ' + (troisSg(S) ? 'wishes' : 'wish'), r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: b.comp, r: 'c' },
        { t: auHasard(['yesterday', 'last night', 'last week']), r: 'a' }], juste, fausses(P, b.V, ['pp', 'ps', 'fu'], juste), base(b.V),
        'wish + un regret sur le passé → had + participe passé (past perfect) : ' + juste + '.');
    } },
    { id: 'mixte', lo: 93, hi: 100, f: function (n) {
      var m = auHasard(MIXTES), S = sujet(n), P = pronom(S), juste = 'would be';
      return item([{ t: 'If ' + tx(S) + ' ' + m[0] + ',', r: 'i' }, { t: P.t, r: 's' }, { t: juste, r: 'v' }, { t: m[1], r: 'c' }], juste,
        ['would have been', 'will be', 'had been'], 'be (être)',
        'Conditionnel mixte : une condition passée (if + had…) et un résultat maintenant (now) → would be.');
    } }
  ];

  // ---------- Phrase ----------
  function phrase(parts) {
    var t = parts.map(function (p) { return p.t; }).join(' ').replace(/\s+/g, ' ').trim();
    t = capPhrase(t);
    return /[.!?]$/.test(t) ? t : t + '.';
  }
  function avecTrou(o, extra) {
    var avant = [], apres = [], vu = false;
    o.parts.forEach(function (p) { if (p.r === 'v') vu = true; else (vu ? apres : avant).push(p); });
    var pre = avant.length ? capPhrase(avant.map(function (p) { return p.t; }).join(' ')) + ' ' : '';
    var post = apres.map(function (p) { return p.t; }).join(' ');
    post = (extra || '') + (post ? ' ' + post : '');
    if (!/[.!?]$/.test(post)) post += '.';
    return pre + '___' + post;
  }
  function avec(o, v) { return phrase(o.parts.map(function (p) { return p.r === 'v' ? { t: v, r: 'v' } : p; })); }

  // ---------- Cartes ----------
  function creer(outils) {
    alea = outils.alea || Math.random;
    function niveauEntre(bas, haut) { return bas + Math.floor(alea() * (haut - bas + 1)); }
    // Une situation et son item pour le niveau n (quelques essais : une banque peut ne pas donner 3 fausses réponses).
    function tirer(bas, haut, filtre, tap) {
      for (var essai = 0; essai < 12; essai++) {
        var n = niveauEntre(bas, haut);
        var pool = SITUATIONS.filter(function (s) { return filtre(s, n); });
        if (!pool.length) continue;
        var s = auHasard(pool), o = s.f(n, tap);
        if (o) { o.n = n; o.sit = s; return o; }
      }
      return null;
    }
    function dans(s, n) { return !s.seulPpf && n >= s.lo && n <= s.hi; }
    function commun(o, jeu) { return { jeuAnglais: jeu, niveauAnglais: o.n, sousAnglais: 'temps' }; }

    // ---- L'indice choisit le temps (Q) ----
    function carteIndice(bas, haut) {
      var o = tirer(bas, haut, dans);
      if (!o) return null;
      var c = commun(o, 'temps-indice');
      c.format = 'Q'; c.ortho = true; c.langOptions = 'en';
      c.consigne = o.consigne || 'Choisis le verbe au bon temps : regarde l’indice de temps.';
      if (o.source) c.phraseSource = o.source;
      c.phraseAnglaise = avecTrou(o); c.indice = o.base;
      c.options = melanger([o.juste].concat(o.fausses)); c.bonne = o.juste;
      c.explication = avec(o, o.juste) + ' — ' + o.expl;
      c.cle = 'en|temps-indice|' + o.sit.id + '|' + avec(o, o.juste);
      return c;
    }
    // ---- Le verbe entre parenthèses (O : clavier) ----
    function carteParentheses(bas, haut) {
      var o = tirer(bas, haut, dans);
      if (!o) return null;
      var c = commun(o, 'temps-parentheses'), plein = avec(o, o.juste);
      c.format = 'O'; c.ortho = true; c.exact = true;
      c.consigne = o.consigne ? o.consigne + ' Écris le verbe entre parenthèses.' : 'Écris le verbe entre parenthèses au bon temps.';
      if (o.source) c.phraseSource = o.source;
      c.phraseAnglaise = avecTrou(o, ' (' + o.base.replace(/ \(.*\)$/, '') + ')');
      c.indice = o.base;
      c.attendu = o.juste; c.bonne = o.juste + ' (' + plein + ')';
      c.explication = plein + ' — ' + o.expl;
      c.cle = 'en|temps-parentheses|' + o.sit.id + '|' + plein;
      return c;
    }
    // ---- Quelle phrase est juste ? (Q, 4 phrases entières) ----
    function cartePhraseJuste(bas, haut) {
      var o = tirer(bas, haut, dans);
      if (!o) return null;
      var c = commun(o, 'temps-phrase'), juste = avec(o, o.juste);
      c.format = 'Q'; c.ortho = true; c.langOptions = 'en'; c.longues = true;
      c.consigne = o.consigne ? o.consigne + ' Une seule phrase est juste : laquelle ?' : 'Une seule phrase emploie le bon temps : laquelle ?';
      if (o.source) c.phraseSource = o.source;
      c.options = melanger([juste].concat(o.fausses.map(function (f) { return avec(o, f); }))); c.bonne = juste;
      c.explication = o.expl;
      c.cle = 'en|temps-phrase|' + o.sit.id + '|' + juste;
      return c;
    }
    // ---- Toucher le mot indicateur (Q : la phrase en morceaux, dans l'ordre) ----
    // Quelques essais : une phrase peut avoir deux morceaux identiques (on ne saurait pas lequel est touché).
    function carteIndicateur(bas, haut) {
      for (var k = 0; k < 10; k++) { var c = essaiIndicateur(bas, haut); if (c) return c; }
      return null;
    }
    function essaiIndicateur(bas, haut) {
      var o = tirer(bas, haut, function (s, n) { return s.tap && dans(s, n); }, true);
      if (!o) return null;
      var morceaux = [], bonne = null;
      o.parts.forEach(function (p, k) {
        var t = p.t;
        if (p.r === 'v' && o.morceaux) { o.morceaux.forEach(function (m) { morceaux.push(m); if (m === o.adv) bonne = m; }); return; }
        if (p.r === 'i') bonne = t.replace(/,$/, '');
        morceaux.push(t);
      });
      // Majuscule au premier morceau, point final au dernier ; la virgule d'un indice en tête de phrase disparaît du bouton.
      morceaux = morceaux.map(function (m) { return m.replace(/,$/, '') === bonne ? bonne : m; });
      morceaux[0] = cap(morceaux[0]);
      if (/!$/.test(morceaux[0]) && morceaux[1]) morceaux[1] = cap(morceaux[1]); // Look! He is…
      if (bonne && bonne.toLowerCase() === morceaux[0].toLowerCase()) bonne = morceaux[0];
      var der = morceaux.length - 1;
      if (!/[.!?]$/.test(morceaux[der])) morceaux[der] += '.';
      if (morceaux[der].replace(/\.$/, '') === bonne) bonne = morceaux[der];
      var uniques = morceaux.filter(function (m, k) { return morceaux.indexOf(m) === k; });
      if (!bonne || uniques.length !== morceaux.length || morceaux.indexOf(bonne) < 0) return null;
      var c = commun(o, 'temps-indicateur');
      c.format = 'Q'; c.langOptions = 'en'; c.motsPhrase = true;
      c.consigne = 'Touche le mot (ou le groupe de mots) qui indique le temps du verbe.';
      c.options = morceaux; c.bonne = bonne;
      c.explication = phrase(o.parts) + ' — ' + o.expl;
      c.dire = phrase(o.parts);
      c.cle = 'en|temps-indicateur|' + o.sit.id + '|' + phrase(o.parts);
      return c;
    }
    // ---- Passé, présent ou futur ? (Q, 3 choix dans l'ordre) ----
    var MOMENTS = { passe: 'Passé', present: 'Présent', futur: 'Futur' };
    function cartePpf(bas, haut) {
      var o = tirer(bas, haut, function (s, n) { return s.ppf && n >= (s.ppfLo || s.lo) && n <= Math.max(s.hi, 60); });
      if (!o) return null;
      var c = commun(o, 'temps-ppf'), plein = phrase(o.parts), m = MOMENTS[o.sit.ppf];
      c.format = 'Q'; c.ortho = true;
      c.consigne = 'Cette phrase parle du passé, du présent ou du futur ?';
      c.phraseBase = plein;
      c.options = ['Passé', 'Présent', 'Futur']; c.bonne = m;
      c.explication = plein + ' — ' + o.expl.replace(/ → .*$/, '') + ' → ' + m.toLowerCase() + ' (' + NOMS[o.sit.temps] + ').';
      c.dire = plein;
      c.cle = 'en|temps-ppf|' + plein;
      return c;
    }
    return { indice: carteIndice, indicateur: carteIndicateur, parentheses: carteParentheses, 'phrase-juste': cartePhraseJuste, ppf: cartePpf };
  }

  var api = { SITUATIONS: SITUATIONS, NOMS: NOMS, groupe: groupe, pronom: pronom, creer: creer, phrase: phrase, avecTrou: avecTrou,
    BANQUES: { HABITUDES: HABITUDES, ACTIVITES: ACTIVITES, SONORES: SONORES, DUREES: DUREES, ETATS_DUREE: ETATS_DUREE, EVENEMENTS: EVENEMENTS,
      ACCOMPLIS: ACCOMPLIS, REGRETS: REGRETS, SOUHAITS: SOUHAITS } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisTemps = api;
})(this);
