// Conjugaison d'anglais (demande de l'utilisateur du 10/12/2026 ; échelle des niveaux 1 à 100 validée par l'utilisateur le 11/12/2026).
// Module sans interface : dans la page (window.AnglaisConj) et dans les tests Node. js/anglais.js l'appelle pour fabriquer les cartes
// des 5 formats : bonne forme (Q), écrire la forme (O), verbes irréguliers (Q), relier les formes (R), transformer la phrase (Q).
//
// Principe : un petit « moteur de phrases » construit une phrase anglaise correcte à partir d'un sujet, d'un verbe et d'un temps
// (affirmatif, négatif, question, actif, passif). Les cartes s'en servent pour cacher le verbe (le trou) ou pour fabriquer les
// phrases fausses (mauvaise forme du verbe, mauvais accord de l'auxiliaire).
// Anglais britannique (travelled, got). Les verbes à deux formes admises (learnt / learned, shown / showed…) sont absents : une
// réponse écrite n'a ainsi qu'une seule écriture exacte.
(function (racine) {
  'use strict';

  // ---------- Verbes ----------
  // [infinitif, français, passé, participe passé, complément, options]
  //   passé et participe passé vides = verbe régulier (-ed) ; complément : 'the letter' = objet (le verbe a un passif), 'the books*' = objet
  //   pluriel, '~to school' = pas d'objet (pas de passif) ; options : d = consonne finale doublée (stop → stopping, stopped ;
  //   travel → travelling, travelled en anglais britannique), e = verbe d'état (pas de forme en -ing : « I am knowing » est faux).
  var VERBES_BRUTS = [
    // Irréguliers
    ['go', 'aller', 'went', 'gone', '~to school', ''],
    ['come', 'venir', 'came', 'come', '~home', ''],
    ['see', 'voir', 'saw', 'seen', 'a bird', 'e'],
    ['eat', 'manger', 'ate', 'eaten', 'an apple', ''],
    ['drink', 'boire', 'drank', 'drunk', 'the milk', ''],
    ['take', 'prendre', 'took', 'taken', 'a photo', ''],
    ['make', 'fabriquer', 'made', 'made', 'a cake', ''],
    ['give', 'donner', 'gave', 'given', 'a present', ''],
    ['get', 'recevoir', 'got', 'got', '~a letter', 'd'],
    ['find', 'trouver', 'found', 'found', 'the keys*', ''],
    ['know', 'savoir, connaître', 'knew', 'known', 'the answer', 'e'],
    ['think', 'penser', 'thought', 'thought', '~about it', ''],
    ['tell', 'raconter', 'told', 'told', 'a story', ''],
    ['buy', 'acheter', 'bought', 'bought', 'a ticket', ''],
    ['bring', 'apporter', 'brought', 'brought', 'the books*', ''],
    ['build', 'construire', 'built', 'built', 'a house', ''],
    ['catch', 'attraper', 'caught', 'caught', 'the ball', ''],
    ['teach', 'enseigner', 'taught', 'taught', 'English', ''],
    ['write', 'écrire', 'wrote', 'written', 'a letter', ''],
    ['speak', 'parler', 'spoke', 'spoken', '~English', ''],
    ['break', 'casser', 'broke', 'broken', 'the window', ''],
    ['drive', 'conduire', 'drove', 'driven', 'a car', ''],
    ['fly', 'voler dans les airs', 'flew', 'flown', '~to Paris', ''],
    ['swim', 'nager', 'swam', 'swum', '~in the sea', 'd'],
    ['sing', 'chanter', 'sang', 'sung', 'a song', ''],
    ['run', 'courir', 'ran', 'run', '~to the park', 'd'],
    ['begin', 'commencer', 'began', 'begun', 'the lesson', 'd'],
    ['sit', 's’asseoir', 'sat', 'sat', '~on the chair', 'd'],
    ['stand', 'se tenir debout', 'stood', 'stood', '~by the door', ''],
    ['sleep', 'dormir', 'slept', 'slept', '~all night', ''],
    ['feel', 'se sentir', 'felt', 'felt', '~tired', ''],
    ['keep', 'garder', 'kept', 'kept', 'the secret', ''],
    ['leave', 'quitter', 'left', 'left', 'the house', ''],
    ['lose', 'perdre', 'lost', 'lost', 'the game', ''],
    ['meet', 'rencontrer', 'met', 'met', 'the teacher', ''],
    ['pay', 'payer', 'paid', 'paid', 'the bill', ''],
    ['send', 'envoyer', 'sent', 'sent', 'an email', ''],
    ['spend', 'dépenser', 'spent', 'spent', 'the money', ''],
    ['hold', 'tenir', 'held', 'held', 'the baby', ''],
    ['hear', 'entendre', 'heard', 'heard', 'a noise', 'e'],
    ['win', 'gagner', 'won', 'won', 'the match', 'd'],
    ['wear', 'porter un vêtement', 'wore', 'worn', 'a red hat', ''],
    ['choose', 'choisir', 'chose', 'chosen', 'a book', ''],
    ['forget', 'oublier', 'forgot', 'forgotten', 'her name', 'd'],
    ['fall', 'tomber', 'fell', 'fallen', '~off the bike', ''],
    ['grow', 'faire pousser', 'grew', 'grown', 'the vegetables*', ''],
    ['draw', 'dessiner', 'drew', 'drawn', 'a picture', ''],
    ['throw', 'lancer', 'threw', 'thrown', 'the ball', ''],
    ['steal', 'dérober', 'stole', 'stolen', 'a bike', ''],
    ['hide', 'cacher', 'hid', 'hidden', 'the key', ''],
    ['ride', 'monter à vélo ou à cheval', 'rode', 'ridden', 'a horse', ''],
    ['shake', 'secouer', 'shook', 'shaken', 'the bottle', ''],
    ['ring', 'sonner', 'rang', 'rung', 'the bell', ''],
    ['bite', 'mordre', 'bit', 'bitten', 'the apple', ''],
    ['blow', 'souffler', 'blew', 'blown', 'the candles*', ''],
    ['cut', 'couper', 'cut', 'cut', 'the cake', 'd'],
    ['put', 'mettre', 'put', 'put', 'the book', 'd'],
    ['hit', 'frapper', 'hit', 'hit', 'the ball', 'd'],
    ['set', 'mettre la table', 'set', 'set', 'the table', 'd'],
    ['shut', 'fermer', 'shut', 'shut', 'the door', 'd'],
    ['hurt', 'faire mal à', 'hurt', 'hurt', 'his leg', ''],
    ['lend', 'prêter', 'lent', 'lent', 'some money', ''],
    ['bend', 'plier', 'bent', 'bent', 'the wire', ''],
    ['dig', 'creuser', 'dug', 'dug', 'a hole', 'd'],
    ['hang', 'accrocher', 'hung', 'hung', 'the picture', ''],
    ['shoot', 'tirer, shooter', 'shot', 'shot', 'the ball', ''],
    ['shine', 'briller', 'shone', 'shone', '~brightly', ''],
    ['tear', 'déchirer', 'tore', 'torn', 'the paper', ''],
    ['spread', 'étaler', 'spread', 'spread', 'the butter', ''],
    ['understand', 'comprendre', 'understood', 'understood', 'the rules*', 'e'],
    ['forgive', 'pardonner', 'forgave', 'forgiven', 'her brother', ''],
    ['freeze', 'congeler', 'froze', 'frozen', 'the meat', ''],
    ['sink', 'couler', 'sank', 'sunk', 'the boat', ''],
    ['rise', 'se lever, pour le soleil', 'rose', 'risen', '~early', ''],
    ['fight', 'se battre', 'fought', 'fought', '~with his brother', ''],
    ['feed', 'nourrir', 'fed', 'fed', 'the cat', ''],
    ['lead', 'mener', 'led', 'led', 'the team', ''],
    ['do', 'faire', 'did', 'done', 'the homework', ''],
    ['have', 'avoir, prendre un repas', 'had', 'had', '~breakfast', ''],
    ['say', 'dire', 'said', 'said', '~hello', ''],
    ['read', 'lire', 'read', 'read', 'a book', ''],
    // Réguliers
    ['play', 'jouer', '', '', 'the guitar', ''],
    ['watch', 'regarder', '', '', 'a film', ''],
    ['walk', 'marcher', '', '', '~to school', ''],
    ['talk', 'parler', '', '', '~to her friend', ''],
    ['work', 'travailler', '', '', '~in a bank', ''],
    ['clean', 'nettoyer', '', '', 'the kitchen', ''],
    ['open', 'ouvrir', '', '', 'the window', ''],
    ['close', 'fermer', '', '', 'the door', ''],
    ['cook', 'cuisiner', '', '', 'the dinner', ''],
    ['wash', 'laver', '', '', 'the car', ''],
    ['help', 'aider', '', '', 'his mother', ''],
    ['want', 'vouloir', '', '', '~a new bike', 'e'],
    ['like', 'aimer', '', '', '~pizza', 'e'],
    ['love', 'adorer', '', '', '~music', 'e'],
    ['live', 'habiter', '', '', '~in London', ''],
    ['study', 'étudier', '', '', '~English', ''],
    ['try', 'essayer', '', '', 'the cake', ''],
    ['carry', 'porter', '', '', 'the bags*', ''],
    ['cry', 'pleurer', '', '', '~a lot', ''],
    ['stop', 's’arrêter', '', '', '~at the corner', 'd'],
    ['plan', 'planifier', '', '', 'a trip', 'd'],
    ['travel', 'voyager', '', '', '~by train', 'd'],
    ['visit', 'rendre visite à', '', '', 'his aunt', ''],
    ['listen', 'écouter', '', '', '~to music', ''],
    ['start', 'démarrer', '', '', 'the car', ''],
    ['finish', 'finir', '', '', 'the work', ''],
    ['use', 'utiliser', '', '', 'a computer', ''],
    ['move', 'déplacer', '', '', 'the table', ''],
    ['arrive', 'arriver', '', '', '~late', ''],
    ['dance', 'danser', '', '', '~at the party', ''],
    ['jump', 'sauter', '', '', '~over the fence', ''],
    ['ask', 'demander', '', '', 'a question', ''],
    ['answer', 'répondre à', '', '', 'the phone', ''],
    ['paint', 'peindre', '', '', 'the wall', ''],
    ['kick', 'donner un coup de pied à', '', '', 'the ball', ''],
    ['follow', 'suivre', '', '', 'the guide', ''],
    ['invite', 'inviter', '', '', 'her friends*', ''],
    ['wait', 'attendre', '', '', '~for the bus', ''],
    ['stay', 'rester', '', '', '~at home', ''],
    ['need', 'avoir besoin de', '', '', '~some help', 'e'],
    ['fix', 'réparer', '', '', 'the bike', ''],
    ['push', 'pousser', '', '', 'the door', ''],
    ['pull', 'tirer', '', '', 'the rope', ''],
    ['count', 'compter', '', '', 'the money', '']
  ];
  // Verbes dont la 3e personne du singulier n'est pas régulière.
  var TROISIEME = { have: 'has' };
  // Niveau (1 à 100) d'un verbe qui n'est pas dans la liste du Vocabulaire (be, have, do).
  var NIVEAU_PAR_DEFAUT = { be: 5, have: 8, 'do': 10 };

  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // Les cinq formes d'un verbe : infinitif, 3e personne, passé, participe passé, forme en -ing ; plus la forme « régularisée » fausse
  // (goed, buyed) que les cartes proposent comme erreur classique.
  function formesDe(b, r, d) {
    var fin = b.charAt(b.length - 1);
    var s = TROISIEME[b] || (/(s|x|z|ch|sh|o)$/.test(b) ? b + 'es' : (/[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's'));
    // -ing : die → dying ; make → making (le e final tombe, sauf see → seeing) ; stop → stopping (consonne doublée).
    var ing = /ie$/.test(b) ? b.slice(0, -2) + 'ying' : (/[^e]e$/.test(b) ? b.slice(0, -1) + 'ing' : b + (d ? fin : '') + 'ing');
    var reg = /e$/.test(b) ? b + 'd' : (/[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + (d ? fin : '') + 'ed');
    return { b: b, s: s, p: r[0] || reg, pp: r[1] || reg, ing: ing, reg: reg };
  }
  var VERBES = VERBES_BRUTS.map(function (r) {
    var comp = r[4], intr = comp.charAt(0) === '~', pl = false;
    if (intr) comp = comp.slice(1);
    else if (/\*$/.test(comp)) { pl = true; comp = comp.slice(0, -1); }
    var opt = r[5] || '', irr = !!r[2];
    var f = formesDe(r[0], [r[2], r[3]], opt.indexOf('d') >= 0);
    return { b: r[0], fr: r[1], irr: irr, c: comp, intr: intr, pl: pl, etat: opt.indexOf('e') >= 0, f: f, pass: !intr };
  });
  var IRREGULIERS = VERBES.filter(function (v) { return v.irr; });

  // ---------- Sujets ----------
  var PRONOMS = [
    { t: 'I', p: 1, pl: false, o: 'me' }, { t: 'you', p: 2, pl: false, o: 'you' }, { t: 'he', p: 3, pl: false, o: 'him' },
    { t: 'she', p: 3, pl: false, o: 'her' }, { t: 'we', p: 1, pl: true, o: 'us' },
    { t: 'they', p: 3, pl: true, o: 'them' }
  ];
  var GROUPES_NOMINAUX = [
    { t: 'the boy', p: 3, pl: false, o: 'the boy' }, { t: 'my sister', p: 3, pl: false, o: 'my sister' },
    { t: 'Tom', p: 3, pl: false, o: 'Tom' }, { t: 'Anna', p: 3, pl: false, o: 'Anna' },
    { t: 'the children', p: 3, pl: true, o: 'the children' }, { t: 'my parents', p: 3, pl: true, o: 'my parents' }
  ];
  var AGENTS = ['Tom', 'Anna', 'my mother', 'the teacher', 'the children'];
  function troisSg(S) { return S.p === 3 && !S.pl; }
  function etre(S) { return S.p === 1 && !S.pl ? 'am' : (troisSg(S) ? 'is' : 'are'); }
  function etrePasse(S) { return (S.p === 1 && !S.pl) || troisSg(S) ? 'was' : 'were'; }
  function avoir(S) { return troisSg(S) ? 'has' : 'have'; }
  function faire(S) { return troisSg(S) ? 'does' : 'do'; }

  // ---------- Moteur de phrases ----------
  var MARQUEURS = {
    ps: 'every day', pc: 'now', pas: 'yesterday', pac: 'last night', pp: 'this week', ppc: 'for two hours', pap: 'before lunch', fu: 'tomorrow',
    gt: 'next week', cond: 'if there was more time', ccond: 'if it had been possible', fp: 'by Friday', fpc: 'for two hours by Friday'
  };
  var NOMS_TEMPS = {
    ps: 'présent simple', pc: 'présent continu', pas: 'passé simple (past simple)', pac: 'passé continu', pp: 'present perfect',
    ppc: 'present perfect continu', pap: 'past perfect', fu: 'futur avec will', gt: 'futur avec going to', cond: 'conditionnel (would)',
    ccond: 'conditionnel passé (would have)', mod: 'verbe modal', modp: 'modal au passé (should have, must have)', fp: 'future perfect',
    fpc: 'future perfect continu', hb: 'had better', wr: 'would rather', fc: 'futur continu (will be + -ing)'
  };
  // Mots placés avant le verbe principal (auxiliaires), pour un sujet (ou un sujet de passif) P, à l'affirmatif.
  // Renvoie { aux: [...], vf: 'b' | 's' | 'p' | 'pp' | 'ing' } : vf est la forme du verbe principal.
  function groupeVerbal(o, P) {
    var be = etre(P), was = etrePasse(P), have = avoir(P), m = o.m || 'can', t = o.t;
    if (o.passif) {
      switch (t) {
        case 'ps': return { aux: [be], vf: 'pp' };
        case 'pas': return { aux: [was], vf: 'pp' };
        case 'pc': return { aux: [be, 'being'], vf: 'pp' };
        case 'pac': return { aux: [was, 'being'], vf: 'pp' };
        case 'pp': return { aux: [have, 'been'], vf: 'pp' };
        case 'pap': return { aux: ['had', 'been'], vf: 'pp' };
        case 'fu': return { aux: ['will', 'be'], vf: 'pp' };
        case 'gt': return { aux: [be, 'going to', 'be'], vf: 'pp' };
        case 'cond': return { aux: ['would', 'be'], vf: 'pp' };
        case 'ccond': return { aux: ['would', 'have', 'been'], vf: 'pp' };
        case 'mod': return { aux: [m, 'be'], vf: 'pp' };
        case 'modp': return { aux: [m, 'have', 'been'], vf: 'pp' };
        case 'fp': return { aux: ['will', 'have', 'been'], vf: 'pp' };
      }
    } else {
      switch (t) {
        case 'ps': return { aux: [], vf: troisSg(P) ? 's' : 'b' };
        case 'pas': return { aux: [], vf: 'p' };
        case 'pc': return { aux: [be], vf: 'ing' };
        case 'pac': return { aux: [was], vf: 'ing' };
        case 'pp': return { aux: [have], vf: 'pp' };
        case 'ppc': return { aux: [have, 'been'], vf: 'ing' };
        case 'pap': return { aux: ['had'], vf: 'pp' };
        case 'fu': return { aux: ['will'], vf: 'b' };
        case 'gt': return { aux: [be, 'going to'], vf: 'b' };
        case 'cond': return { aux: ['would'], vf: 'b' };
        case 'ccond': return { aux: ['would', 'have'], vf: 'pp' };
        case 'mod': return { aux: [m], vf: 'b' };
        case 'modp': return { aux: [m, 'have'], vf: 'pp' };
        case 'fp': return { aux: ['will', 'have'], vf: 'pp' };
        case 'fpc': return { aux: ['will', 'have', 'been'], vf: 'ing' };
        case 'fc': return { aux: ['will', 'be'], vf: 'ing' }; // v11.37 : Les temps dans la phrase (this time tomorrow)
        case 'hb': return { aux: ['had', 'better'], vf: 'b' };
        case 'wr': return { aux: ['would', 'rather'], vf: 'b' };
      }
    }
    throw new Error('temps inconnu : ' + t);
  }
  // Construit une phrase. o = { t (temps), m (modal), passif, neg, q, agent }. Renvoie { pre, v, post, vf, plein } :
  // la phrase est pre + v + post ; v est le verbe principal, à la forme vf (b, s, p, pp, ing).
  function construire(S, V, o) {
    var P = o.passif ? { t: V.c, p: 3, pl: V.pl } : S;
    var g = groupeVerbal(o, P), aux = g.aux.slice(), vf = g.vf, avant, apres = [];
    var sujet = P.t;
    if (!o.neg && !o.q) {
      avant = [sujet].concat(aux);
    } else {
      var op;
      if (aux.length) op = aux.shift(); else { op = o.t === 'pas' ? 'did' : faire(P); vf = 'b'; }
      if (o.neg) avant = [sujet, op === 'can' ? 'cannot' : op + ' not'].concat(aux);
      else avant = [cap(op), sujet].concat(aux);
    }
    var queue = o.passif ? ' by ' + (o.agent || 'Tom') : (V.c ? ' ' + V.c : '');
    var marque = MARQUEURS[o.t] || '';
    var post = queue + (marque ? ' ' + marque : '') + (o.q ? '?' : '.');
    var pre = cap(avant.join(' ') + ' '), v = V.f[vf];
    return { pre: pre, v: v, post: post, vf: vf, plein: pre + v + post };
  }

  // ---------- Échelle des niveaux (validée le 11/12/2026) ----------
  // Chaque modèle : id, plage de niveaux, temps (t), modal (m), passif, neg, q, restriction du sujet (suj).
  // spe = gap particulier (be, have, bepas, were) : le trou est l'auxiliaire lui-même.
  var MODELES = [
    // 1-10 : be, have, présent des verbes simples
    { id: 'be', lo: 1, hi: 14, spe: 'be' }, { id: 'have', lo: 1, hi: 14, spe: 'have' },
    { id: 'ps-pl', lo: 3, hi: 14, t: 'ps', suj: 'pl' },
    // 11-25 : he plays, do/does, -ing, can
    { id: 'ps-3', lo: 11, hi: 32, t: 'ps', suj: '3' }, { id: 'ps-neg', lo: 13, hi: 35, t: 'ps', neg: true },
    { id: 'ps-q', lo: 15, hi: 35, t: 'ps', q: true }, { id: 'pc', lo: 12, hi: 32, t: 'pc' }, { id: 'can', lo: 15, hi: 35, t: 'mod', m: 'can' },
    // 26-45 : passé, will, going to, must
    { id: 'bepas', lo: 26, hi: 42, spe: 'bepas' }, { id: 'pas', lo: 26, hi: 50, t: 'pas' }, { id: 'pas-neg', lo: 28, hi: 50, t: 'pas', neg: true },
    { id: 'pas-q', lo: 30, hi: 50, t: 'pas', q: true }, { id: 'fu', lo: 28, hi: 50, t: 'fu' }, { id: 'gt', lo: 30, hi: 50, t: 'gt' },
    { id: 'must', lo: 32, hi: 52, t: 'mod', m: 'must' },
    // 46-65 : present perfect, passé continu, passif simple, should / might
    { id: 'pp', lo: 46, hi: 72, t: 'pp' }, { id: 'pac', lo: 46, hi: 68, t: 'pac' }, { id: 'ps-passif', lo: 48, hi: 70, t: 'ps', passif: true },
    { id: 'pas-passif', lo: 50, hi: 72, t: 'pas', passif: true }, { id: 'should', lo: 46, hi: 70, t: 'mod', m: 'should' },
    { id: 'might', lo: 50, hi: 72, t: 'mod', m: 'might' }, { id: 'pp-neg', lo: 50, hi: 72, t: 'pp', neg: true },
    // 66-80 : past perfect, have been doing, conditionnel, passif aux autres temps
    { id: 'pap', lo: 66, hi: 88, t: 'pap' }, { id: 'ppc', lo: 66, hi: 88, t: 'ppc' }, { id: 'cond', lo: 66, hi: 90, t: 'cond' },
    { id: 'fu-passif', lo: 68, hi: 90, t: 'fu', passif: true }, { id: 'pp-passif', lo: 68, hi: 90, t: 'pp', passif: true },
    { id: 'pc-passif', lo: 70, hi: 92, t: 'pc', passif: true },
    // 81-92 : would have done, passif avec modaux, subjonctif
    { id: 'ccond', lo: 81, hi: 100, t: 'ccond' }, { id: 'mod-passif', lo: 81, hi: 100, t: 'mod', m: 'must', passif: true },
    { id: 'modp', lo: 82, hi: 100, t: 'modp', m: 'should' }, { id: 'were', lo: 81, hi: 96, spe: 'were' },
    { id: 'pap-passif', lo: 84, hi: 100, t: 'pap', passif: true }, { id: 'pac-passif', lo: 86, hi: 100, t: 'pac', passif: true },
    // 93-100 : future perfect, had better, would rather, formes rares
    { id: 'fp', lo: 93, hi: 100, t: 'fp' }, { id: 'fpc', lo: 93, hi: 100, t: 'fpc' }, { id: 'hb', lo: 93, hi: 100, t: 'hb' },
    { id: 'wr', lo: 93, hi: 100, t: 'wr' }, { id: 'ccond-passif', lo: 93, hi: 100, t: 'ccond', passif: true },
    { id: 'modp-passif', lo: 93, hi: 100, t: 'modp', m: 'must', passif: true }
  ];
  // Temps progressifs (be + -ing) : un verbe d'état (know, want, like…) ne les accepte pas.
  var PROGRESSIFS = { pc: 1, pac: 1, ppc: 1, fpc: 1, fc: 1 };
  // Temps qui ont un passif dans le moteur de phrases.
  var PASSIF_OK = { ps: 1, pas: 1, pc: 1, pac: 1, pp: 1, pap: 1, fu: 1, gt: 1, cond: 1, ccond: 1, mod: 1, modp: 1, fp: 1 };
  // Un modèle accepte-t-il ce verbe ? (passif : verbe à objet ; progressif : pas de verbe d'état)
  function accepte(M, V) {
    if (M.passif && !V.pass) return false;
    if (PROGRESSIFS[M.t] && V.etat) return false;
    return true;
  }

  // ---------- Fabrication des cartes ----------
  function creer(outils) {
    var auHasard = outils.auHasard, melanger = outils.melanger, niveauMot = outils.niveauMot;

    function niveauVerbe(V) { return V.niv || (V.niv = niveauMot(V.b) || 20); }
    function sujetPour(M, n) {
      var pool = PRONOMS;
      if (M.suj === 'pl') pool = PRONOMS.filter(function (s) { return !troisSg(s); });
      else if (M.suj === '3') pool = PRONOMS.filter(troisSg).concat(n > 20 ? GROUPES_NOMINAUX.filter(troisSg) : []);
      else if (n > 15) pool = PRONOMS.concat(GROUPES_NOMINAUX);
      return auHasard(pool);
    }
    // Un verbe pour le niveau n : les verbes courants d'abord ; aux niveaux élevés, de préférence des irréguliers (leurs formes sont les pièges).
    function verbePour(M, n, irreguliers) {
      var base = (irreguliers ? IRREGULIERS : VERBES).filter(function (V) { return accepte(M, V); });
      var plafond = Math.max(30, n + 15), pool = base.filter(function (V) { return niveauVerbe(V) <= plafond; });
      if (pool.length < 8) pool = base;
      if (n >= 60 && !irreguliers && M.t && /^(pas|pp|pap|ccond|modp|fp)/.test(M.t)) {
        var irr = pool.filter(function (V) { return V.irr; });
        if (irr.length >= 6 && outils.alea() < 0.7) pool = irr;
      }
      return auHasard(pool);
    }
    function modelesA(n) { return MODELES.filter(function (M) { return n >= M.lo && n <= M.hi; }); }
    function niveauEntre(bas, haut) { return bas + Math.floor(outils.alea() * (haut - bas + 1)); }

    // Formes proposées : la bonne + 3 autres formes du même verbe (y compris la forme « régularisée » fausse : goed, buyed).
    function optionsForme(V, juste) {
      var f = V.f, vues = {}, autres = [];
      vues[juste] = true;
      [f.b, f.s, f.p, f.pp, f.ing, f.reg].forEach(function (x) { if (!vues[x]) { vues[x] = true; autres.push(x); } });
      autres = melanger(autres).slice(0, 3);
      return melanger([juste].concat(autres));
    }
    var NOMS_FORMES = { b: 'infinitif', s: 'troisième personne (-s)', p: 'passé simple', pp: 'participe passé', ing: 'forme en -ing' };
    function libelle(M) {
      if (M.spe === 'be') return 'verbe be au présent';
      if (M.spe === 'bepas') return 'verbe be au passé';
      if (M.spe === 'have') return 'verbe have au présent';
      if (M.spe === 'were') return 'subjonctif après if (if I were)';
      return NOMS_TEMPS[M.t] + (M.m && M.t === 'mod' ? ' (' + M.m + ')' : '') + (M.passif ? ', passif' : '') + (M.neg ? ', négation' : '') + (M.q ? ', question' : '');
    }

    var PRED_BE = ['at school', 'in the garden', 'very happy', 'ten years old', 'tall'];
    var PRED_BE_PAS = ['at the cinema', 'in the kitchen', 'very tired', 'at the park', 'late'];
    var OBJ_HAVE = ['a dog', 'two brothers', 'a red bike', 'blue eyes', 'a big house'];
    // Cas où le trou est l'auxiliaire lui-même (be, have, were) : phrase à trou + formes proposées. Un repère de temps (now, yesterday)
    // empêche qu'une autre forme soit aussi juste (I was / I am).
    function carteAuxiliaire(M, S) {
      var pre = cap(S.t) + ' ', post, juste, faux, expl, verbe;
      if (M.spe === 'be') {
        juste = etre(S); post = ' ' + auHasard(PRED_BE) + ' now.'; faux = ['am', 'is', 'are', 'was', 'were', 'be']; verbe = 'be (être)';
        expl = 'now = maintenant, donc le présent. Avec « ' + S.t + ' », be devient ' + juste + '.';
      } else if (M.spe === 'bepas') {
        juste = etrePasse(S); post = ' ' + auHasard(PRED_BE_PAS) + ' yesterday.'; faux = ['am', 'is', 'are', 'was', 'were', 'been']; verbe = 'be (être)';
        expl = 'yesterday = hier, donc le passé. Avec « ' + S.t + ' », be devient ' + juste + '.';
      } else if (M.spe === 'have') {
        juste = avoir(S); post = ' ' + auHasard(OBJ_HAVE) + ' now.'; faux = ['have', 'has', 'had', 'having']; verbe = 'have (avoir)';
        expl = 'now = maintenant, donc le présent. Avec « ' + S.t + ' », have devient ' + juste + '.';
      } else { // were : « If I were you » (forme soignée du subjonctif)
        var V = auHasard(VERBES.filter(function (x) { return !x.intr && x.b !== 'have' && x.b !== 'do'; }));
        pre = 'If I '; juste = 'were'; post = ' you, I would ' + V.f.b + ' ' + V.c + '.'; faux = ['were', 'am', 'is', 'are', 'be']; verbe = 'be (être)';
        expl = 'Après « If I » (situation imaginaire), on emploie were : If I were you… (forme soignée).';
      }
      var autres = melanger(faux.filter(function (x) { return x !== juste; })).slice(0, 3);
      return { juste: juste, pre: pre, post: post, options: melanger([juste].concat(autres)), expl: expl, verbe: verbe };
    }

    // ---- Format 1 et 2 : bonne forme (choix) / écrire la forme (clavier) ----
    function carteForme(bas, haut, ecrire) {
      var n = niveauEntre(bas, haut), ms = modelesA(n);
      if (!ms.length) return null;
      var M = auHasard(ms), S = sujetPour(M, n), c;
      if (M.spe) {
        var a = carteAuxiliaire(M, S);
        c = {
          format: ecrire ? 'O' : 'Q', jeuAnglais: ecrire ? 'conj-ecrire' : 'conj-forme', ortho: true, langOptions: 'en',
          consigne: ecrire ? 'Écris la forme qui manque (' + libelle(M) + ').' : 'Choisis la forme qui manque (' + libelle(M) + ').',
          phraseAnglaise: a.pre + '___' + a.post, indice: a.verbe, explication: a.expl,
          niveauAnglais: n, sousAnglais: 'conj', cle: 'en|conj|' + M.id + '|' + a.pre + '_' + a.post
        };
        if (ecrire) { c.exact = true; c.attendu = a.juste; c.bonne = a.juste + ' (' + a.pre + a.juste + a.post + ')'; delete c.langOptions; }
        else { c.options = a.options; c.bonne = a.juste; }
        return c;
      }
      var V = verbePour(M, n, false);
      if (!V) return null;
      var ph = construire(S, V, { t: M.t, m: M.m, passif: M.passif, neg: M.neg, q: M.q, agent: auHasard(AGENTS) });
      var juste = ph.v;
      c = {
        format: ecrire ? 'O' : 'Q', jeuAnglais: ecrire ? 'conj-ecrire' : 'conj-forme', ortho: true,
        consigne: (ecrire ? 'Écris la forme du verbe qui manque' : 'Choisis la bonne forme du verbe') + ' (' + libelle(M) + ').',
        phraseAnglaise: ph.pre + '___' + ph.post, indice: V.f.b + ' (' + V.fr + ')',
        explication: ph.plein + ' — ' + V.f.b + ' : ' + NOMS_FORMES[ph.vf] + ' = ' + juste + '.',
        niveauAnglais: n, sousAnglais: 'conj', cle: 'en|conj|' + M.id + '|' + ph.plein
      };
      if (ecrire) { c.exact = true; c.attendu = juste; c.bonne = juste + ' (' + ph.plein + ')'; }
      else { c.langOptions = 'en'; c.options = optionsForme(V, juste); c.bonne = juste; }
      return c;
    }

    // ---- Format 3 : verbes irréguliers (choix) ----
    function carteIrreguliers(bas, haut) {
      var n = niveauEntre(bas, haut);
      var pool = IRREGULIERS.filter(function (V) { return niveauVerbe(V) <= Math.max(35, n + 15); });
      if (pool.length < 8) pool = IRREGULIERS;
      var V = auHasard(pool), f = V.f;
      // Au début, seulement le passé ; ensuite aussi le participe passé (quand il diffère, pour que la question ait un sens).
      var forme = n >= 46 && f.pp !== f.p && outils.alea() < 0.6 ? 'pp' : 'p';
      var juste = f[forme], autre = forme === 'p' ? f.pp : f.p;
      var vues = {}; vues[juste] = true;
      var fausses = [];
      [autre, f.reg, f.b, f.s, f.ing].forEach(function (x) { if (!vues[x]) { vues[x] = true; fausses.push(x); } });
      fausses = fausses.slice(0, 3);
      var nom = forme === 'p' ? 'passé simple (past simple)' : 'participe passé';
      return {
        format: 'Q', jeuAnglais: 'conj-irreguliers', ortho: true, langOptions: 'en',
        consigne: 'Quel est le ' + nom + ' du verbe irrégulier « ' + f.b + ' » (' + V.fr + ') ?',
        options: melanger([juste].concat(fausses)), bonne: juste,
        explication: f.b + ' – ' + f.p + ' – ' + f.pp + ' : le ' + nom + ' de ' + f.b + ' est ' + juste + '.',
        niveauAnglais: n, sousAnglais: 'conj', cle: 'en|conj-irr|' + f.b + '|' + forme
      };
    }

    // ---- Format 4 : relier les formes (4 paires) ----
    var RELATIONS = {
      s: { cle: 's', gauche: 'b', droite: 's', phrase: 'Relie chaque verbe à sa forme avec he / she (3e personne du singulier).', ex: 'play → plays' },
      ing: { cle: 'ing', gauche: 'b', droite: 'ing', phrase: 'Relie chaque verbe à sa forme en -ing.', ex: 'play → playing' },
      p: { cle: 'p', gauche: 'b', droite: 'p', phrase: 'Relie chaque verbe à son passé simple (past simple).', ex: 'play → played' },
      pp: { cle: 'pp', gauche: 'b', droite: 'pp', phrase: 'Relie chaque verbe à son participe passé.', ex: 'play → played' },
      ppp: { cle: 'ppp', gauche: 'p', droite: 'pp', phrase: 'Relie chaque passé simple à son participe passé.', ex: 'went → gone' },
      inv: { cle: 'inv', gauche: 'pp', droite: 'b', phrase: 'Relie chaque participe passé à son infinitif.', ex: 'gone → go' }
    };
    function carteRelier(bas, haut) {
      var n = niveauEntre(bas, haut), R, pool;
      if (n <= 25) R = auHasard([RELATIONS.s, RELATIONS.ing]);
      else if (n <= 45) R = RELATIONS.p;
      else if (n <= 65) R = RELATIONS.pp;
      else R = auHasard([RELATIONS.ppp, RELATIONS.inv, RELATIONS.pp]);
      var irrOnly = R.cle === 'ppp' || R.cle === 'inv' || (R.cle === 'pp' && n > 55) || (R.cle === 'p' && n > 36);
      pool = (irrOnly ? IRREGULIERS : VERBES).filter(function (V) { return niveauVerbe(V) <= Math.max(35, n + 15) && V.f[R.gauche] !== V.f[R.droite]; });
      if (pool.length < 4) pool = (irrOnly ? IRREGULIERS : VERBES).filter(function (V) { return V.f[R.gauche] !== V.f[R.droite]; });
      var choix = [], g = {}, d = {};
      melanger(pool).forEach(function (V) {
        var a = V.f[R.gauche], b = V.f[R.droite];
        if (choix.length < 4 && !g[a] && !d[b]) { g[a] = d[b] = true; choix.push(V); }
      });
      if (choix.length < 4) return null;
      return {
        format: 'R', jeuAnglais: 'conj-relier', consigne: R.phrase,
        gauche: choix.map(function (V) { return V.f[R.gauche]; }), droite: melanger(choix.map(function (V) { return V.f[R.droite]; })),
        bonnes: choix.map(function (V) { return V.f[R.droite]; }), image: null, liens: [null, null, null, null], choisi: 0,
        niveauAnglais: n, sousAnglais: 'conj', cle: 'en|conj-relier|' + R.cle + '|' + choix.map(function (V) { return V.f.b; }).sort().join('|')
      };
    }

    // ---- Format 5 : transformer la phrase (choix de la phrase juste parmi 4) ----
    // Phrases fausses : mauvaise forme du verbe principal, mauvais accord de l'auxiliaire, ou les deux à la fois.
    var ACCORDS = { am: 'is', do: 'does', does: 'do', is: 'are', are: 'is', was: 'were', were: 'was', has: 'have', have: 'has' };
    function fausses(ph, V, passif) {
      var vus = {}; vus[ph.plein] = true;
      var f = V.f, formes = [f.b, f.s, f.p, f.pp, f.ing, f.reg].filter(function (x) { return x !== ph.v; });
      // « He is not gone to school » est une phrase possible : avec be + forme en -ing, on n'écrit pas de faux participe passé.
      if (!passif && (ph.vf === 'ing')) formes = formes.filter(function (x) { return x !== f.pp && x !== f.p; });
      var par = { v: [], a: [], av: [] };
      function noter(cat, t) { if (!vus[t]) { vus[t] = true; par[cat].push(t); } }
      melanger(formes).forEach(function (x) { noter('v', ph.pre + x + ph.post); });
      var mots = ph.pre.trim().split(' ');
      for (var k = 0; k < mots.length; k++) {
        var w = mots[k].toLowerCase();
        if (ACCORDS[w]) {
          var m2 = mots.slice(); m2[k] = k === 0 ? cap(ACCORDS[w]) : ACCORDS[w];
          noter('a', m2.join(' ') + ' ' + ph.v + ph.post);
          melanger(formes).slice(0, 2).forEach(function (x) { noter('av', m2.join(' ') + ' ' + x + ph.post); });
          break;
        }
      }
      var res = [];
      if (par.a.length) res.push(par.a[0]);
      if (par.av.length) res.push(par.av[0]);
      par.v.concat(par.a, par.av).forEach(function (x) { if (res.length < 3 && res.indexOf(x) < 0) res.push(x); });
      return res.slice(0, 3);
    }
    var TRANSFORMS = [
      { id: 'neg', lo: 15, hi: 100, nom: 'à la forme négative' }, { id: 'q', lo: 15, hi: 100, nom: 'en question' },
      { id: 'passif', lo: 46, hi: 100, nom: 'au passif' }
    ];
    // Temps utilisables, avec leur plage de niveaux (échelle validée le 11/12/2026).
    var TEMPS_TRANSFORM = [
      { t: 'ps', lo: 15, hi: 40 }, { t: 'pas', lo: 26, hi: 60 }, { t: 'fu', lo: 28, hi: 60 }, { t: 'gt', lo: 30, hi: 60 },
      { t: 'mod', m: 'can', lo: 20, hi: 45 }, { t: 'pc', lo: 20, hi: 60 }, { t: 'pp', lo: 46, hi: 85 }, { t: 'pac', lo: 46, hi: 80 },
      { t: 'mod', m: 'should', lo: 46, hi: 85 }, { t: 'pap', lo: 66, hi: 100 }, { t: 'cond', lo: 66, hi: 100 }, { t: 'ppc', lo: 66, hi: 100 },
      { t: 'ccond', lo: 81, hi: 100 }, { t: 'modp', m: 'should', lo: 82, hi: 100 }, { t: 'fp', lo: 93, hi: 100 }
    ];
    function carteTransformer(bas, haut) {
      var n = niveauEntre(bas, haut), T = auHasard(TRANSFORMS.filter(function (x) { return n >= x.lo && n <= x.hi; }));
      var passif = T.id === 'passif';
      var tps = TEMPS_TRANSFORM.filter(function (x) { return n >= x.lo && n <= x.hi && (!passif || PASSIF_OK[x.t]); });
      if (!tps.length) return null;
      var TP = auHasard(tps), V = verbePour({ t: TP.t, passif: passif }, n, false), S = sujetPour({}, n);
      if (!V) return null;
      var base = construire(S, V, { t: TP.t, m: TP.m }),
          cible = construire(S, V, { t: TP.t, m: TP.m, neg: T.id === 'neg', q: T.id === 'q', passif: passif, agent: S.o });
      var autres = fausses(cible, V, passif);
      if (autres.length < 3) { if (outils.debug) outils.debug(base.plein, cible.plein, autres); return null; }
      return {
        format: 'Q', jeuAnglais: 'conj-transformer', ortho: true, langOptions: 'en', longues: true,
        consigne: 'Mets cette phrase ' + T.nom + ', sans changer de temps.', phraseBase: base.plein,
        options: melanger([cible.plein].concat(autres)), bonne: cible.plein,
        explication: base.plein + ' → ' + cible.plein + ' (' + NOMS_TEMPS[TP.t] + (TP.m ? ' : ' + TP.m : '') + ', ' + T.nom + ').',
        niveauAnglais: n, sousAnglais: 'conj', cle: 'en|conj-transformer|' + T.id + '|' + base.plein
      };
    }

    return {
      forme: function (bas, haut) { return carteForme(bas, haut, false); },
      ecrire: function (bas, haut) { return carteForme(bas, haut, true); },
      irreguliers: carteIrreguliers, 'relier-formes': carteRelier, transformer: carteTransformer
    };
  }

  var api = {
    VERBES: VERBES, IRREGULIERS: IRREGULIERS, MODELES: MODELES, PRONOMS: PRONOMS, GROUPES_NOMINAUX: GROUPES_NOMINAUX,
    NIVEAU_PAR_DEFAUT: NIVEAU_PAR_DEFAUT, formesDe: formesDe, construire: construire, creer: creer, accepte: accepte,
    // v11.37 : utilisés par « Les temps dans la phrase » (js/anglais-temps.js).
    groupeVerbal: groupeVerbal, NOMS_TEMPS: NOMS_TEMPS, PROGRESSIFS: PROGRESSIFS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisConj = api;
})(this);
