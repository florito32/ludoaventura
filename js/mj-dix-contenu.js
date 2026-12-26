// Mots des mini-jeux « partie de 10 » (js/mj-dix.js). Demande de l'utilisateur du 26/12/2026.
// HYPOTHÈSE : listes écrites par Claude, à relire par l'utilisateur ; la difficulté des 10 niveaux n'est pas tirée d'un programme officiel.
(function (racine) {
  'use strict';

  var D = racine.MJDix, melanger = D.melanger;
  // « grand|petit haut|bas » → [['grand', 'petit'], ['haut', 'bas']] ; « _ » sépare les mots d'une expression.
  function paires(t) { return t.split(' ').map(function (x) { return x.split('|').map(function (m) { return m.replace(/_/g, ' '); }); }); }
  function planche(consigne, liste, n) { return { consigne: consigne, paires: melanger(liste).slice(0, n || 5) }; }

  // ---------- Contraires et synonymes (français) : une planche de contraires, une planche de synonymes ----------
  var CONTRAIRES = [
    'grand|petit chaud|froid haut|bas jour|nuit oui|non ouvert|fermé plein|vide',
    'gros|maigre rapide|lent monter|descendre devant|derrière propre|sale dur|mou riche|pauvre',
    'content|triste jeune|vieux entrer|sortir lourd|léger long|court rire|pleurer début|fin',
    'gentil|méchant acheter|vendre allumer|éteindre clair|sombre fort|faible sec|mouillé ami|ennemi',
    'courageux|peureux avancer|reculer ajouter|retirer poli|insolent large|étroit victoire|défaite gagner|perdre',
    'généreux|avare autoriser|interdire construire|démolir calme|agité épais|mince augmenter|diminuer présent|absent',
    'modeste|orgueilleux accepter|refuser ancien|moderne maximum|minimum remplir|vider intérieur|extérieur rare|fréquent',
    'optimiste|pessimiste apparaître|disparaître bénéfique|nuisible prudent|imprudent louer|blâmer hausse|baisse naturel|artificiel',
    'abondance|pénurie concis|bavard sincère|hypocrite temporaire|définitif enthousiaste|indifférent progresser|régresser humble|arrogant',
    'éphémère|durable prodigue|économe laconique|prolixe exhaustif|partiel altruiste|égoïste apogée|déclin clément|sévère'
  ].map(paires);
  var SYNONYMES = [
    'content|joyeux beau|joli vite|rapidement finir|terminer maison|habitation peur|frayeur gentil|aimable',
    'commencer|débuter content|ravi parler|discuter habit|vêtement docteur|médecin auto|voiture ami|copain',
    'bâtir|construire sauter|bondir calme|tranquille drôle|amusant chemin|sentier cadeau|présent regarder|observer',
    'fâché|furieux craindre|redouter énorme|gigantesque briller|scintiller dérober|voler songer|rêver fatigué|épuisé',
    'courageux|brave raconter|narrer demeure|logis cacher|dissimuler ravissant|charmant erreur|faute aider|secourir',
    'mensonge|tromperie ancien|antique apercevoir|distinguer péril|danger ennui|lassitude but|objectif habile|adroit',
    'obstiné|têtu dévoiler|révéler vacarme|tapage flâner|se_promener chagrin|peine prudent|avisé hardi|audacieux',
    'indolent|nonchalant fustiger|critiquer querelle|dispute loquace|bavard opulent|riche quérir|chercher austère|rigoureux',
    'pérenne|durable sagace|perspicace véhément|passionné fallacieux|trompeur parcimonieux|économe affable|courtois atermoyer|différer',
    'obséquieux|servile pusillanime|craintif acrimonie|aigreur sibyllin|énigmatique abscons|obscur prolégomènes|préambule vétille|broutille'
  ].map(paires);
  D.creer({
    module: 'MJContraires', id: 'mjco', nom: 'Contraires et synonymes', langue: 'fr', type: 'relier', detail: '10 paires à relier',
    questions: function (n) { return [planche('Relie les contraires', CONTRAIRES[n - 1]), planche('Relie les synonymes (même sens)', SYNONYMES[n - 1])]; }
  });

  // ---------- Opposites (anglais) : deux planches de contraires ----------
  var OPPOSITES = [
    'big|small hot|cold up|down yes|no day|night open|closed happy|sad good|bad in|out black|white boy|girl stop|go',
    'fast|slow old|new long|short full|empty clean|dirty left|right tall|little come|leave hard|soft wet|dry top|bottom first|last',
    'early|late near|far easy|difficult rich|poor strong|weak buy|sell push|pull love|hate laugh|cry summer|winter always|never under|over',
    'heavy|light quiet|noisy thick|thin safe|dangerous cheap|expensive win|lose begin|end before|after inside|outside give|take high|low true|false',
    'brave|cowardly wide|narrow deep|shallow arrive|depart remember|forget borrow|lend build|destroy polite|rude sharp|blunt success|failure east|west ask|answer',
    'accept|refuse increase|decrease ancient|modern lazy|hard-working generous|mean proud|ashamed allow|forbid appear|vanish smooth|rough tight|loose attack|defend question|reply',
    'victory|defeat entrance|exit permanent|temporary guilty|innocent modest|boastful shrink|grow praise|blame public|private rare|common advance|retreat major|minor include|exclude',
    'optimistic|pessimistic reward|punishment shortage|surplus reluctant|eager artificial|natural flexible|rigid harmless|harmful import|export maximum|minimum gather|scatter vague|precise hinder|help',
    'humble|arrogant scarce|plentiful thrive|wither conceal|reveal tedious|exciting hostile|friendly mandatory|optional compliment|insult gloomy|cheerful frugal|wasteful ascend|descend sincere|deceitful',
    'benevolent|malevolent ephemeral|everlasting verbose|concise candid|evasive lethargic|energetic obscure|renowned zenith|nadir gregarious|solitary meticulous|careless exacerbate|alleviate novice|veteran feasible|impossible'
  ].map(paires);
  D.creer({
    module: 'MJOpposites', id: 'mjop', nom: 'Opposites', langue: 'en', type: 'relier', detail: '10 paires de contraires anglais à relier',
    questions: function (n) {
      var m = melanger(OPPOSITES[n - 1]);
      return [{ consigne: 'Relie les contraires en anglais (1 sur 2)', paires: m.slice(0, 5) }, { consigne: 'Relie les contraires en anglais (2 sur 2)', paires: m.slice(5, 10) }];
    }
  });
  // ---------- Trie les mots (français) : 6 mots à classer (nom, verbe, adjectif), puis 4 noms (masculin ou féminin) ----------
  // Un niveau : noms | verbes | adjectifs | noms masculins | noms féminins. Aucun mot qui puisse aller dans deux paniers.
  function liste(t) { return t.split(' ').map(function (m) { return m.replace(/_/g, ' '); }); }
  var NATURES = [
    ['chien maison ballon arbre lapin', 'manger courir dormir sauter chanter', 'petit gentil joli lourd méchant', 'chat vélo gâteau sapin', 'lune pomme fleur chaise'],
    ['école voiture jardin oiseau cahier', 'jouer dessiner laver ouvrir tomber', 'grand propre heureux chaud long', 'soleil bateau crayon nuage', 'table pluie neige clé'],
    ['village cuisine montagne poisson fenêtre', 'écrire choisir apprendre répondre attendre', 'rapide ancien sucré léger poli', 'camion fromage tapis marteau', 'forêt chemise valise fourchette'],
    ['château voyage musique capitaine orage', 'construire découvrir raconter réfléchir obéir', 'curieux fragile immense timide joyeux', 'escalier miroir parapluie volcan', 'horloge échelle abeille usine'],
    ['sommeil bibliothèque tempête courage paysage', 'grandir nettoyer traverser promettre partager', 'silencieux généreux transparent prudent bruyant', 'ongle orteil hôtel avion', 'étoile assiette autoroute araignée'],
    ['aventure sagesse navire tristesse horizon', 'observer prétendre franchir éblouir protéger', 'mystérieux audacieux paisible robuste discret', 'éclair été ascenseur orchestre', 'agrafe ambulance enclume écharpe'],
    ['bienveillance crépuscule archipel stratégie vacarme', 'dissimuler s’évanouir entreprendre bâtir conquérir', 'sournois colossal limpide obstiné frugal', 'pétale obstacle ouragan équilibre', 'oasis hélice ébauche espèce'],
    ['persévérance équinoxe quiétude labyrinthe aubaine', 'atteindre feindre résoudre acquérir prévaloir', 'perspicace éphémère austère sibyllin affable', 'tentacule haltère antidote obélisque', 'omoplate icône apostrophe orbite'],
    ['mansuétude apanage prémices vicissitude gageure', 'fustiger exhorter louvoyer péricliter acquiescer', 'pusillanime obséquieux sagace prolixe idoine', 'hémisphère apogée intervalle planisphère', 'atmosphère ecchymose stalactite anagramme'],
    ['palimpseste thuriféraire acrimonie prolégomènes parangon', 'atermoyer obvier morigéner tergiverser subsumer', 'abscons apocryphe fallacieux pérenne matois', 'augure armistice astérisque exutoire', 'acoustique épitaphe apothéose immondice']
  ].map(function (n) { return n.map(liste); });
  D.creer({
    module: 'MJTrierFr', id: 'mjtf', nom: 'Trie les mots', langue: 'fr', type: 'trier', detail: 'nom, verbe ou adjectif, puis masculin ou féminin',
    questions: function (niveau) {
      var n = NATURES[niveau - 1], res = [];
      [0, 1, 2].forEach(function (bon) {
        melanger(n[bon]).slice(0, 2).forEach(function (mot) { res.push({ mot: mot, paniers: ['Nom', 'Verbe', 'Adjectif'], bon: bon, consigne: 'Nom, verbe ou adjectif ?' }); });
      });
      var genre = [];
      [3, 4].forEach(function (c, bon) { melanger(n[c]).slice(0, 2).forEach(function (mot) { genre.push({ mot: mot, paniers: ['Masculin', 'Féminin'], bon: bon, consigne: 'Ce nom est-il masculin ou féminin ?' }); }); });
      return melanger(res).concat(melanger(genre));
    }
  });

  // ---------- Trie les mots anglais : 3 paniers de thèmes par niveau ----------
  var THEMES = [
    [['Animals', 'dog cat rabbit bird horse'], ['Food', 'apple bread cake milk egg'], ['Colours', 'red blue green yellow black']],
    [['Family', 'mother father sister brother baby'], ['Body', 'hand head foot nose eye'], ['Clothes', 'hat shoe dress coat sock']],
    [['School', 'pencil ruler desk teacher lesson'], ['House', 'kitchen bedroom window door sofa'], ['Transport', 'bus train plane boat bicycle']],
    [['Weather', 'rain snow wind cloud storm'], ['Sports', 'football tennis swimming rugby cycling'], ['Jobs', 'doctor farmer nurse baker pilot']],
    [['Fruit', 'strawberry pineapple pear cherry peach'], ['Vegetables', 'carrot onion potato leek cabbage'], ['Drinks', 'water juice tea coffee lemonade']],
    [['Farm animals', 'cow sheep pig goat hen'], ['Sea animals', 'whale shark dolphin crab octopus'], ['Insects', 'bee ant butterfly ladybird wasp']],
    [['Kitchen', 'saucepan kettle fork oven toaster'], ['Bathroom', 'towel soap toothbrush shower bathtub'], ['Tools', 'hammer saw screwdriver ladder drill']],
    [['Feelings', 'angry proud worried jealous ashamed'], ['Appearance', 'slim bald freckled wrinkled bearded'], ['Personality', 'stubborn generous reliable selfish shy']],
    [['Landscape', 'valley cliff marsh meadow glacier'], ['Money', 'wage loan debt savings fee'], ['Health', 'cough sprain fever bruise rash']],
    [['Law', 'lawsuit verdict defendant bail statute'], ['Science', 'hypothesis molecule velocity nucleus genome'], ['Arts', 'sculpture sonnet fresco overture etching']]
  ];
  D.creer({
    module: 'MJTrierEn', id: 'mjte', nom: 'Trie les mots anglais', langue: 'en', type: 'trier', detail: 'range chaque mot anglais dans son panier',
    questions: function (niveau) {
      var t = THEMES[niveau - 1], paniers = t.map(function (x) { return x[0]; }), res = [];
      var tailles = melanger([4, 3, 3]);
      t.forEach(function (x, bon) { melanger(liste(x[1])).slice(0, tailles[bon]).forEach(function (mot) { res.push({ mot: mot, paniers: paniers, bon: bon, consigne: 'Dans quel panier ?' }); }); });
      return melanger(res);
    }
  });

  // Une question à choix : la bonne réponse et jusqu'à 3 fausses, mélangées.
  function question(q, bonne, fausses) {
    var vues = {}, l = [];
    vues[bonne] = 1;
    melanger(fausses).forEach(function (f) { if (l.length < 3 && f && !vues[f]) { vues[f] = 1; l.push(f); } });
    var choix = melanger([bonne].concat(l));
    q.choix = choix; q.bon = choix.indexOf(bonne);
    return q;
  }
  // 10 questions sans doublon, à partir d'un générateur.
  function dix(generer) {
    var res = [], vues = {};
    for (var e = 0; e < 600 && res.length < 10; e++) {
      var q = generer(e), cle = q.consigne + q.phrase;
      if (!vues[cle]) { vues[cle] = 1; res.push(q); }
    }
    return res;
  }
  function au(t) { return t[Math.floor(Math.random() * t.length)]; }

  // ---------- Le train des verbes (français) : formes fabriquées par js/conjugaison.js ----------
  var TRAIN_FR = [
    ['être avoir', 'present'], ['chanter parler jouer aimer danser regarder donner marcher', 'present'],
    ['chanter parler jouer aimer danser regarder donner marcher', 'futur'], ['être avoir chanter parler jouer', 'imparfait'],
    ['finir choisir grandir rougir obéir remplir réussir', 'present futur'], ['aller faire dire venir', 'present'],
    ['prendre pouvoir vouloir voir savoir', 'present futur'], ['chanter finir aller venir faire prendre', 'passe-compose'],
    ['être avoir aller faire voir prendre', 'conditionnel.present passe-simple'], ['être avoir aller faire pouvoir savoir vouloir', 'subjonctif.present']
  ];
  var NOMS_TEMPS = { 'indicatif.present': 'au présent', 'indicatif.futur': 'au futur', 'indicatif.imparfait': 'à l’imparfait',
    'indicatif.passe-compose': 'au passé composé', 'indicatif.passe-simple': 'au passé simple', 'conditionnel.present': 'au conditionnel présent',
    'subjonctif.present': 'au subjonctif présent' };
  function voyelle(t) { return /^[aeiouyhâàéèêîïôû]/i.test(t); }
  D.creer({
    module: 'MJTrainFr', id: 'mjtr', nom: 'Le train des verbes', langue: 'fr', type: 'choix', style: 'mjd-train', detail: '10 verbes à conjuguer : accroche le bon wagon',
    questions: function (niveau) {
      var C = racine.Conjugaison, l = TRAIN_FR[niveau - 1];
      var verbes = l[0].split(' ').filter(function (v) { return C.verbe(v); });
      var temps = l[1].split(' ').map(function (t) { return t.indexOf('.') < 0 ? 'indicatif.' + t : t; });
      return dix(function () {
        var v = au(verbes), t = au(temps), k = au(C.personnes(v, t));
        var bonnes = C.formes(v, t, k), bonne = bonnes[0], fausses = [];
        // Les autres personnes du même temps, puis la même personne à un autre temps.
        [0, 1, 2, 3, 4, 5].forEach(function (j) { var f = C.formes(v, t, j)[0]; if (f) fausses.push(f); });
        ['indicatif.present', 'indicatif.futur', 'indicatif.imparfait'].forEach(function (u) { var f = C.formes(v, u, k)[0]; if (u !== t && f) fausses.push(f); });
        fausses = fausses.filter(function (f) { return bonnes.indexOf(f) < 0 && voyelle(f) === voyelle(bonne); });
        var pronom = C.PRONOMS[k];
        if (t === 'subjonctif.present') pronom = (/^il/.test(pronom) ? 'qu’' : 'que ') + pronom;
        if (voyelle(bonne) && /je$/.test(pronom)) pronom = pronom.slice(0, -2) + 'j’';
        var debut = pronom + (/’$/.test(pronom) ? '' : ' ');
        return question({ consigne: v + ', ' + NOMS_TEMPS[t], phrase: debut + '___', correction: debut + bonne }, bonne, fausses);
      });
    }
  });

  // ---------- Le train des verbes anglais : [base, 3e personne, prétérit, participe passé, -ing] ----------
  function verbes(t) { return t.split(' ').map(function (x) { var p = x.split(','); return { b: p[0], s: p[1], p: p[2], pp: p[3], ing: p[4] }; }); }
  var REGULIERS = verbes('play,plays,played,played,playing like,likes,liked,liked,liking walk,walks,walked,walked,walking jump,jumps,jumped,jumped,jumping dance,dances,danced,danced,dancing watch,watches,watched,watched,watching study,studies,studied,studied,studying stop,stops,stopped,stopped,stopping cook,cooks,cooked,cooked,cooking open,opens,opened,opened,opening clean,cleans,cleaned,cleaned,cleaning carry,carries,carried,carried,carrying');
  var IRR1 = verbes('go,goes,went,gone,going eat,eats,ate,eaten,eating see,sees,saw,seen,seeing take,takes,took,taken,taking make,makes,made,made,making come,comes,came,come,coming give,gives,gave,given,giving run,runs,ran,run,running drink,drinks,drank,drunk,drinking write,writes,wrote,written,writing swim,swims,swam,swum,swimming sing,sings,sang,sung,singing');
  var IRR2 = verbes('buy,buys,bought,bought,buying think,thinks,thought,thought,thinking bring,brings,brought,brought,bringing catch,catches,caught,caught,catching teach,teaches,taught,taught,teaching speak,speaks,spoke,spoken,speaking break,breaks,broke,broken,breaking choose,chooses,chose,chosen,choosing drive,drives,drove,driven,driving fly,flies,flew,flown,flying know,knows,knew,known,knowing sleep,sleeps,slept,slept,sleeping');
  var IRR3 = verbes('bear,bears,bore,borne,bearing swear,swears,swore,sworn,swearing forbid,forbids,forbade,forbidden,forbidding forsake,forsakes,forsook,forsaken,forsaking weave,weaves,wove,woven,weaving cling,clings,clung,clung,clinging slay,slays,slew,slain,slaying strive,strives,strove,striven,striving tread,treads,trod,trodden,treading seek,seeks,sought,sought,seeking shrink,shrinks,shrank,shrunk,shrinking arise,arises,arose,arisen,arising');
  var SUJETS = ['I', 'You', 'He', 'She', 'We', 'They'];
  function il(s) { return s === 'He' || s === 'She'; }
  function be(s) { return s === 'I' ? 'am' : (il(s) ? 'is' : 'are'); }
  var TRAIN_EN = [
    { temps: 'be' }, { temps: 'have' }, { temps: 'present', v: REGULIERS.concat(IRR1) }, { temps: 'continu', v: REGULIERS.concat(IRR1) },
    { temps: 'passe', v: REGULIERS }, { temps: 'passe', v: IRR1 }, { temps: 'passe', v: IRR2 }, { temps: 'parfait', v: IRR1 },
    { temps: 'parfait', v: IRR2 }, { temps: 'parfait', v: IRR3 }
  ];
  D.creer({
    module: 'MJTrainEn', id: 'mjtn', nom: 'Le train des verbes anglais', langue: 'en', type: 'choix', style: 'mjd-train', detail: '10 verbes anglais : accroche le bon wagon',
    questions: function (niveau) {
      var n = TRAIN_EN[niveau - 1];
      return dix(function () {
        var s = au(SUJETS);
        if (n.temps === 'be' || n.temps === 'have') {
          var passe = Math.random() < 0.4, bonne;
          if (n.temps === 'be') bonne = passe ? (s === 'I' || il(s) ? 'was' : 'were') : be(s);
          else bonne = passe ? 'had' : (il(s) ? 'has' : 'have');
          return question({ consigne: 'to ' + n.temps + (passe ? ', au prétérit (hier)' : ', au présent'), phrase: s + ' ___' + (passe ? ' … yesterday.' : ' … today.'), correction: s + ' ' + bonne },
            bonne, n.temps === 'be' ? ['am', 'is', 'are', 'was', 'were', 'be'] : ['have', 'has', 'had', 'having', 'haves']);
        }
        var v = au(n.v), regulier = v.b + (/e$/.test(v.b) ? 'd' : 'ed'), c, b, f, ph;
        if (n.temps === 'present') { c = 'au présent simple'; b = il(s) ? v.s : v.b; ph = s + ' ___ every day.'; f = [v.b, v.s, v.ing, v.p]; }
        else if (n.temps === 'continu') { c = 'en train de le faire (présent en -ing)'; b = be(s) + ' ' + v.ing; ph = s + ' ___ right now.'; f = [be(s) + ' ' + v.b, (il(s) ? 'are ' : 'is ') + v.ing, v.ing, (il(s) ? v.s : v.b)]; }
        else if (n.temps === 'passe') { c = 'au prétérit'; b = v.p; ph = s + ' ___ yesterday.'; f = [v.b, v.s, v.ing, v.pp, regulier]; }
        else { c = 'au present perfect'; var h = il(s) ? 'has' : 'have'; b = h + ' ' + v.pp; ph = s + ' ___ already.'; f = [h + ' ' + v.p, h + ' ' + v.b, h + ' ' + regulier, h + ' ' + v.ing, (il(s) ? 'have ' : 'has ') + v.pp]; }
        f = f.filter(function (x) { return x !== b; });
        return question({ consigne: 'to ' + v.b + ', ' + c, phrase: ph, correction: ph.replace('___', b) }, b, f);
      });
    }
  });

  // ---------- Le bon homophone (français) : un niveau = les mots à choisir, puis « phrase à trou=bonne réponse » ----------
  var HOMOPHONES = [
    ['a à', 'Léa ___ un chat.=a', 'Il va ___ l’école.=à', 'Papa ___ une voiture.=a', 'Je pense ___ toi.=à', 'Tom ___ faim.=a', 'Elle joue ___ la balle.=à',
      'Mon chien ___ peur.=a', 'Nous partons ___ midi.=à', 'Il ___ sept ans.=a', 'Donne ce livre ___ Nina.=à', 'Elle ___ gagné.=a', 'La glace ___ la fraise est bonne.=à'],
    ['et est', 'Le ciel ___ bleu.=est', 'Un frère ___ une sœur.=et', 'La soupe ___ chaude.=est', 'Du pain ___ du beurre.=et', 'Mon ami ___ là.=est', 'Il court ___ il saute.=et',
      'Ma robe ___ rouge.=est', 'Le chat ___ le chien dorment.=et', 'Où ___ ton sac ?=est', 'Elle chante ___ elle danse.=et', 'La porte ___ ouverte.=est', 'Lundi ___ mardi, il a plu.=et'],
    ['son sont', 'Il prend ___ vélo.=son', 'Les enfants ___ partis.=sont', 'Elle range ___ cartable.=son', 'Mes chaussures ___ sales.=sont', 'Tom appelle ___ chien.=son', 'Ils ___ contents.=sont',
      'Léa lit ___ livre.=son', 'Les volets ___ fermés.=sont', 'Il aime ___ travail.=son', 'Où ___ les clés ?=sont', 'Elle met ___ manteau.=son', 'Les pommes ___ mûres.=sont'],
    ['on ont', '___ joue dans le jardin.=on', 'Les oiseaux ___ des ailes.=ont', '___ va à la plage.=on', 'Ils ___ un grand jardin.=ont', '___ frappe à la porte.=on', 'Mes amis ___ gagné.=ont',
      'Ce soir, ___ mange des crêpes.=on', 'Les élèves ___ fini.=ont', '___ a oublié le pain.=on', 'Elles ___ froid.=ont', 'Demain, ___ partira tôt.=on', 'Les chats ___ des moustaches.=ont'],
    ['ou où', 'Tu veux du lait ___ du jus ?=ou', '___ vas-tu ?=où', 'Pile ___ face ?=ou', 'Voici la ville ___ je suis né.=où', 'Une pomme ___ une poire ?=ou', 'Je sais ___ il se cache.=où',
      'Aujourd’hui ___ demain ?=ou', 'Dis-moi ___ tu habites.=où', 'Il a six ___ sept ans.=ou', 'La maison ___ elle vit est petite.=où', 'Rouge ___ bleu, choisis.=ou', 'Par ___ faut-il passer ?=où'],
    ['ce se', '___ chien aboie.=ce', 'Il ___ lave les mains.=se', 'Regarde ___ nuage.=ce', 'Elle ___ réveille tôt.=se', '___ matin, il pleut.=ce', 'Les enfants ___ cachent.=se',
      'J’adore ___ gâteau.=ce', 'Le chat ___ couche sur le lit.=se', '___ garçon court vite.=ce', 'Ils ___ parlent souvent.=se', 'Qui a fait ___ dessin ?=ce', 'Le soleil ___ lève.=se'],
    ['c’est s’est', '___ mon ami.=c’est', 'Il ___ blessé au genou.=s’est', '___ très joli.=c’est', 'Elle ___ assise près de moi.=s’est', 'Je crois que ___ fini.=c’est', 'Le chat ___ sauvé.=s’est',
      'Demain, ___ mon anniversaire.=c’est', 'Il ___ levé à sept heures.=s’est', '___ une bonne idée.=c’est', 'La porte ___ fermée toute seule.=s’est', 'Regarde, ___ lui !=c’est', 'Mon frère ___ perdu dans le magasin.=s’est'],
    ['mais mes', 'Je voudrais venir, ___ je suis malade.=mais', 'J’ai rangé ___ jouets.=mes', 'Il est petit ___ fort.=mais', 'Où sont ___ lunettes ?=mes', 'Elle a couru, ___ trop tard.=mais', 'J’invite ___ deux cousins.=mes',
      'Ce n’est pas rouge ___ orange.=mais', 'Voici ___ parents.=mes', 'J’ai faim, ___ c’est trop tôt.=mais', 'Je mets ___ chaussures.=mes', 'Il pleut, ___ nous sortons.=mais', 'Prends ___ crayons si tu veux.=mes'],
    ['la là l’a', 'Range ___ chaise.=la', 'Pose ton sac ___, près de moi.=là', 'Cette lettre, il ___ lue hier.=l’a', '___ lune est ronde.=la', 'Reste ___ sans bouger.=là', 'Son vélo ? Papa ___ réparé.=l’a',
      'Ferme ___ fenêtre.=la', 'Qui est ___ ?=là', 'Ma clé ? Tom ___ trouvée.=l’a', 'J’aime ___ musique.=la', 'C’est ___ que j’habite.=là', 'Le gâteau, elle ___ mangé.=l’a'],
    ['leur leurs', 'Je ___ parle doucement.=leur', 'Les enfants rangent ___ jouets.=leurs', 'Tu ___ diras merci.=leur', 'Ils ont mis ___ grandes bottes.=leurs', 'Il ___ donne du pain.=leur', 'Elles cherchent ___ lunettes.=leurs',
      'Nous ___ écrivons une carte.=leur', 'Les oiseaux ouvrent ___ deux ailes.=leurs', 'Je vais ___ montrer le chemin.=leur', 'Les voisins promènent ___ trois chiens.=leurs', 'On ___ a tout expliqué.=leur', 'Les arbres perdent ___ feuilles jaunes.=leurs']
  ];
  D.creer({
    module: 'MJHomophones', id: 'mjho', nom: 'Le bon homophone', langue: 'fr', type: 'choix', detail: '10 phrases à compléter : a ou à, et ou est…',
    questions: function (niveau) {
      var n = HOMOPHONES[niveau - 1], mots = n[0].split(' ');
      return melanger(n.slice(1)).slice(0, 10).map(function (x) {
        var p = x.split('='), debut = p[0].indexOf('___') === 0, bonne = p[1];
        function maj(m) { return debut ? m.charAt(0).toUpperCase() + m.slice(1) : m; }
        var choix = mots.map(maj);
        return { consigne: 'Quel mot faut-il ?', phrase: p[0], choix: choix, bon: choix.indexOf(maj(bonne)), correction: p[0].replace('___', maj(bonne)) };
      });
    }
  });

  // ---------- Écoute et touche (anglais) : niveaux 1 à 4, un mot entendu (4 images) ; niveaux 5 à 10, une devinette (6 images) ----------
  // Devinettes : « phrase entendue=mot de l'image » (mots du vocabulaire qui ont un pictogramme).
  var DEVINETTES = [
    ['It barks.=dog', 'It says meow.=cat', 'It gives us milk.=cow', 'It can fly and it sings.=bird', 'It lives in water and it swims.=fish', 'It is very long and has no legs.=snake', 'It makes honey.=bee', 'It says quack.=duck', 'It is the king of the animals.=lion', 'You can ride it.=horse', 'It has big ears and loves carrots.=rabbit', 'It is green and it jumps.=frog'],
    ['You wear it on your head.=hat', 'You wear them on your hands.=glove', 'You wear it around your neck in winter.=scarf', 'You use it when it rains.=umbrella', 'You sleep in it.=bed', 'You sit on it.=chair', 'You open the door with it.=key', 'You see your face in it.=mirror', 'You eat soup with it.=spoon', 'You wash your hands with it.=soap', 'You cut bread with it.=knife', 'You read it.=book'],
    ['It takes you to school with many children.=bus', 'It flies in the sky with passengers.=plane', 'It goes on rails.=train', 'It sails on the sea.=ship', 'It has two wheels and pedals.=bike', 'It flies to the moon.=spaceship', 'It carries heavy things on the road.=truck', 'It shines during the day.=sun', 'It falls from the clouds and it is wet.=rain', 'It is cold and white.=snow', 'You can see it at night.=moon', 'It is very hot and it burns.=fire'],
    ['This person helps you when you are ill.=doctor', 'This person works on a farm.=farmer', 'This person works at school.=teacher', 'This person flies a plane.=pilot', 'This person travels in space.=astronaut', 'This person makes meals.=cook', 'He wears a crown.=king', 'She is the daughter of a king.=princess', 'You take it when you go on holiday.=suitcase', 'You need it to get on the train.=ticket', 'It tells you the time on your wrist.=watch', 'You take photos with it.=camera'],
    ['People cross the river on it.=bridge', 'Sick people go there to get better.=hospital', 'Travellers sleep there for a few nights.=hotel', 'You keep your money there.=bank', 'Knights lived there long ago.=castle', 'It is a very tall and narrow building.=tower', 'Workers make things inside it.=factory', 'It is a stone figure of a person.=statue', 'It has black and white keys.=piano', 'It has strings and you play it with a bow.=violin', 'You hit it to make a rhythm.=drum', 'A game with a king, a queen and pawns.=chess'],
    ['It grows on a tree and turns red in autumn.=leaf', 'It is a flower with thorns.=rose', 'A very high place covered with snow at the top.=mountain', 'A hot and dry place with a lot of sand.=desert', 'A grey cloud close to the ground that hides everything.=fog', 'Loud noise and lightning during bad weather.=thunderstorm', 'You find it on the beach and hear the sea in it.=shell', 'It is light and covers a bird.=feather', 'You wind it to tie a boat.=rope', 'Its links are joined one after another.=chain', 'It gives light when you switch it on.=bulb', 'You turn it to hold two pieces of wood together.=screw']
  ];
  D.creer({
    module: 'MJEcouteTouche', id: 'mjet', nom: 'Écoute et touche', langue: 'en', type: 'choix', style: 'mjd-images', detail: 'écoute l’anglais et touche la bonne image',
    questions: function (niveau) {
      var A = racine.MJAnglais, V = racine.AnglaisVocabulaire;
      function img(m) { return { picto: 'img/twemoji/' + V.PICTOS[m.en] + '.svg', alt: m.fr }; }
      var tous = [], vus = {};
      for (var n = 1; n <= 4; n++) A.mots(n, function (m) { return m.picto; }).forEach(function (m) { if (!vus[m.en]) { vus[m.en] = m; tous.push(m); } });
      function carte(mot, audio, consigne, nb) {
        var autres = melanger(tous.filter(function (x) { return x.picto !== mot.picto; })), pris = {}, l = [mot];
        pris[mot.picto] = 1;
        autres.forEach(function (x) { if (l.length < nb && !pris[x.picto]) { pris[x.picto] = 1; l.push(x); } });
        l = melanger(l);
        return { consigne: consigne, phrase: '', audio: audio, choix: l.map(img), bon: l.indexOf(mot), correction: audio + ' → ' + mot.en };
      }
      if (niveau <= 4) {
        return melanger(A.mots(niveau, function (m) { return m.picto; })).slice(0, 10).map(function (m) { return carte(m, m.en, 'Touche l’image du mot entendu', 4); });
      }
      var res = [];
      melanger(DEVINETTES[niveau - 5]).forEach(function (x) {
        var p = x.split('='), m = vus[p[1]] || (V.PICTOS[p[1]] ? { en: p[1], fr: p[1], picto: 'img/twemoji/' + V.PICTOS[p[1]] + '.svg' } : null);
        if (m && res.length < 10) res.push(carte(m, p[0], 'Écoute la devinette et touche la bonne image', 6));
      });
      return res;
    }
  });
})(window);
