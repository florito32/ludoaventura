// Anglais, sous-matière « Structure des phrases » (v11.40 ; demande de l'utilisateur du 10/12/2026 : ordre et construction,
// des « a red car » aux inversions). Module sans interface : dans la page (window.AnglaisPhrases) et dans les tests Node.
// js/anglais.js l'appelle pour les 5 formats validés le 10/12/2026 :
//   ordre (F : remettre les mots dans l'ordre), erreur (Q : quelle phrase est fausse ?), manque (Q : le petit mot qui manque),
//   adjectifs (Q : place des adjectifs et adverbes), lien (Q : relier deux idées).
//
// Échelle des niveaux (HYPOTHÈSE de Claude, à valider par l'utilisateur ; paliers du doc « anglais-structure ») :
//   1-12 sujet-verbe-complément, adjectif devant le nom · 8-30 questions et négations (do / does, be), there is / are
//   20-45 adverbes de fréquence, did, prépositions de temps, comparatifs, deux compléments · 40-70 if + présent, tell, for / since,
//   questions indirectes, pronoms compléments · 60-80 propositions relatives, too / enough · 66-92 if + passé, passif, despite,
//   although, would rather, should have · 92-100 inversions (Never have I…, Not only did…, Had I known…).
// Les phrases sont écrites à la main (anglais britannique) : chaque entrée donne la bonne phrase et des phrases clairement fausses.
(function (racine) {
  'use strict';

  var alea = Math.random;
  function auHasard(t) { return t[Math.floor(alea() * t.length)]; }
  function melanger(t) {
    var r = t.slice();
    for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(alea() * (i + 1)); var x = r[i]; r[i] = r[j]; r[j] = x; }
    return r;
  }

  // ---------- Phrases entières : [niveau min, niveau max, phrase juste, [phrases fausses], explication] ----------
  // Servent à « Remettre les mots dans l'ordre » (la phrase juste) et à « Trouver l'erreur » (une fausse + trois justes).
  var PHRASES = [
    [1, 12, 'I have a red car.', ['I have a car red.', 'I a red car have.', 'Red I have a car.'], 'L’adjectif se place devant le nom : a red car.'],
    [1, 12, 'She likes big dogs.', ['She likes dogs big.', 'She big likes dogs.', 'She dogs big likes.'], 'Sujet, verbe, complément ; l’adjectif devant le nom.'],
    [1, 12, 'The cat is on the table.', ['The cat is the table on.', 'The cat on is the table.', 'The is cat on the table.'], 'Sujet, verbe be, puis le lieu : is on the table.'],
    [1, 12, 'My brother plays football.', ['My brother football plays.', 'Plays my brother football.', 'My brother plays my football.'], 'Sujet, verbe, complément : plays football.'],
    [1, 12, 'He has two small brothers.', ['He has two brothers small.', 'He two has small brothers.', 'He has small two brothers.'], 'Nombre, adjectif, nom : two small brothers.'],
    [3, 14, 'We eat an apple every day.', ['We eat every day an apple.', 'We every day eat an apple.', 'Every day we an apple eat.'], 'Le complément suit le verbe ; every day se place à la fin.'],
    [8, 25, 'Do you like pizza?', ['Do like you pizza?', 'Do you pizza like?', 'Like you pizza?'], 'Question au présent simple : Do + sujet + verbe.'],
    [8, 25, 'She does not play tennis.', ['She not does play tennis.', 'She does play not tennis.', 'She plays not tennis.'], 'Négation : sujet + does not + verbe de base.'],
    [8, 25, 'Where is the station?', ['Where the station is?', 'Is where the station?', 'Where station is the?'], 'Mot interrogatif + verbe + sujet : Where is the station?'],
    [8, 25, 'They do not live here.', ['They live not here.', 'They not do live here.', 'They do live not here.'], 'Négation : do not + verbe de base (jamais verbe + not).'],
    [10, 25, 'Does he speak French?', ['Does he speaks French?', 'Does he French speak?', 'Speaks he French?'], 'Après does, le verbe reste à la forme de base : speak (pas speaks).'],
    [10, 25, 'There are three books on the desk.', ['There three are books on the desk.', 'There is three books on the desk.', 'Three there are books on the desk.'], 'There are + nom au pluriel.'],
    [12, 25, 'What is your name?', ['What your name is?', 'What is name your?', 'Your name what is?'], 'What + verbe + sujet : What is your name?'],
    [12, 28, 'I can swim very well.', ['I can swim well very.', 'I can very swim well.', 'I very can swim well.'], 'Le verbe d’abord, puis very well (very devant well).'],
    [20, 45, 'She never eats meat.', ['She eats never meat.', 'She eats meat never.', 'Never she eats meat.'], 'L’adverbe de fréquence se place avant le verbe : never eats.'],
    [20, 45, 'He is always late.', ['He always is late.', 'He late is always.', 'Always is he late.'], 'Avec be, l’adverbe de fréquence se place après : is always late.'],
    [22, 45, 'Did you see Tom yesterday?', ['Did you saw Tom yesterday?', 'Saw you Tom yesterday?', 'Did you Tom see yesterday?'], 'Did + sujet + verbe de base : le passé est déjà dans did.'],
    [22, 45, 'I went to the cinema last Saturday.', ['I went the cinema to last Saturday.', 'I to the cinema went last Saturday.', 'Last Saturday went I to the cinema.'], 'Sujet, verbe, lieu, puis le moment.'],
    [26, 45, 'My mother is taller than my father.', ['My mother is more tall than my father.', 'My mother is taller that my father.', 'My mother taller is than my father.'], 'Comparatif d’un adjectif court : taller than.'],
    [26, 45, 'We were not at home on Sunday.', ['We not were at home on Sunday.', 'We were at not home on Sunday.', 'We were not at on Sunday home.'], 'Négation de be : were not, puis le lieu et le moment.'],
    [30, 48, 'Can I have some water, please?', ['Can I some water have, please?', 'Can some water I have, please?', 'Can have I some water, please?'], 'Demande polie : Can I + verbe + complément.'],
    [30, 48, 'He gave his sister a present.', ['He gave a present his sister.', 'He gave to his sister a present.', 'He his sister gave a present.'], 'Deux compléments : la personne d’abord (his sister), puis la chose.'],
    [40, 65, 'I will call you if I have time.', ['I will call you if I will have time.', 'I will call you if I would have time.', 'I will call you if have I time.'], 'Après if, le présent (pas will) : if I have time.'],
    [40, 65, 'She told me that she was tired.', ['She told to me that she was tired.', 'She said me that she was tired.', 'She told me that was she tired.'], 'tell + personne directement : told me (said me est faux).'],
    [46, 65, 'I have lived here for ten years.', ['I have lived here since ten years.', 'I have living here for ten years.', 'I have lived here ten for years.'], 'Present perfect + for (une durée) : have lived … for ten years.'],
    [46, 65, 'What time does the train leave?', ['What time the train leaves?', 'What time does the train leaves?', 'What time leaves the train?'], 'Mot interrogatif + does + sujet + verbe de base.'],
    [50, 70, 'I have never been to Scotland.', ['I have been never to Scotland.', 'Never I have been to Scotland.', 'I have never be to Scotland.'], 'never se place entre have et le participe passé.'],
    [50, 70, 'She gave it to him.', ['She gave to him it.', 'She gave him it to.', 'She it gave to him.'], 'Pronoms compléments : gave it to him.'],
    [55, 78, 'He asked me where I lived.', ['He asked me where did I live.', 'He asked me where I did live.', 'He asked where lived I.'], 'Question indirecte : pas d’inversion ni de do (where I lived).'],
    [60, 80, 'The man who lives next door is a doctor.', ['The man who he lives next door is a doctor.', 'The man lives who next door is a doctor.', 'The man which lives next door is a doctor.'], 'Relative : who (personne) remplace le sujet, sans he en plus.'],
    [60, 80, 'This is the book that I bought yesterday.', ['This is the book that I bought it yesterday.', 'This is the book what I bought yesterday.', 'This is the book that bought I yesterday.'], 'Relative : pas de pronom en plus (it) ; that / which pour une chose.'],
    [62, 80, 'I am too tired to go out tonight.', ['I am enough tired to go out tonight.', 'I am too tired for go out tonight.', 'I am tired too to go out tonight.'], 'too + adjectif + to + verbe.'],
    [62, 80, 'He is old enough to drive a car.', ['He is enough old to drive a car.', 'He is old enough for drive a car.', 'He is enough to drive old a car.'], 'enough se place après l’adjectif : old enough.'],
    [64, 80, 'I wonder where she has gone.', ['I wonder where has she gone.', 'I wonder where gone she has.', 'I wonder where she has go.'], 'Question indirecte : ordre direct (where she has gone).'],
    [66, 85, 'If I had more money, I would buy a house.', ['If I would have more money, I would buy a house.', 'If I have more money, I would buy a house.', 'If I had more money, I will buy a house.'], 'If + passé, would + verbe (jamais would après if).'],
    [66, 85, 'She asked if I was ready.', ['She asked if was I ready.', 'She asked if I ready was.', 'She asked me if was ready I.'], 'Question indirecte : if + sujet + verbe (pas d’inversion).'],
    [76, 92, 'Although it was raining, we went for a walk.', ['Although it was raining, but we went for a walk.', 'Despite it was raining, we went for a walk.', 'Although of the rain, we went for a walk.'], 'Although + proposition, sans but ensuite.'],
    [76, 92, 'The letter was written by my grandfather.', ['The letter was wrote by my grandfather.', 'The letter written was by my grandfather.', 'The letter was by my grandfather written.'], 'Passif : be + participe passé, puis by + auteur.'],
    [78, 92, 'Despite the rain, the match went ahead.', ['Despite of the rain, the match went ahead.', 'Despite it rained, the match went ahead.', 'Despite the rain, went ahead the match.'], 'Despite + nom, sans of.'],
    [78, 92, 'She has been working here since 2019.', ['She has been working here for 2019.', 'She is working here since 2019.', 'She has been working since here 2019.'], 'since + point de départ avec have been working.'],
    [80, 95, 'I would rather stay at home tonight.', ['I would rather to stay at home tonight.', 'I would rather staying at home tonight.', 'I rather would stay at home tonight.'], 'would rather + verbe sans to.'],
    [84, 100, 'You should have told me earlier.', ['You should have tell me earlier.', 'You should had told me earlier.', 'You have should told me earlier.'], 'should have + participe passé.'],
    [92, 100, 'Never have I seen such a beautiful place.', ['Never I have seen such a beautiful place.', 'Never have I saw such a beautiful place.', 'Never I saw such a beautiful place.'], 'Never en tête : inversion auxiliaire + sujet (have I seen).'],
    [92, 100, 'Not only did she win, but she also broke the record.', ['Not only she won, but she also broke the record.', 'Not only she did win, but she also broke the record.', 'Not only did she won, but she also broke the record.'], 'Not only en tête : did + sujet + verbe de base.'],
    [93, 100, 'Had I known, I would have told you.', ['Had I known, I will have told you.', 'Had known I, I would have told you.', 'Had I knew, I would have told you.'], 'Inversion à la place de if : Had I known = If I had known.'],
    [93, 100, 'Hardly had he arrived when it started to rain.', ['Hardly he had arrived when it started to rain.', 'Hardly had he arrived than it started to rain.', 'Hardly he arrived when it started to rain.'], 'Hardly en tête : had + sujet + participe, puis when.'],
    [93, 100, 'Only then did I understand the problem.', ['Only then I understood the problem.', 'Only then did I understood the problem.', 'Only then understood did I the problem.'], 'Only then en tête : did + sujet + verbe de base.'],
    [95, 100, 'Rarely do we see such talent.', ['Rarely we see such talent.', 'Rarely do we saw such talent.', 'Rarely see we such talent.'], 'Rarely en tête : do + sujet + verbe de base.']
  ];

  // ---------- Le petit mot qui manque : [min, max, phrase avec ___, mot juste, [3 mots faux], explication] ----------
  var MANQUE = [
    [1, 10, 'This is ___ apple.', 'an', ['a', 'some', 'two'], 'an devant un mot qui commence par une voyelle : an apple.'],
    [1, 10, 'I ___ nine years old.', 'am', ['is', 'are', 'be'], 'I am : be se conjugue avec I → am.'],
    [3, 25, 'She ___ a teacher.', 'is', ['are', 'am', 'be'], 'she → is.'],
    [3, 25, 'The book is ___ the table.', 'on', ['in', 'at', 'of'], 'sur la table → on the table.'],
    [5, 25, 'I ___ a dog.', 'have', ['has', 'am', 'do'], 'I have : have avec I.'],
    [5, 25, '___ you like tea?', 'Do', ['Does', 'Are', 'Is'], 'Question au présent simple avec you : Do.'],
    [8, 28, 'He ___ not like fish.', 'does', ['do', 'is', 'are'], 'he → does not.'],
    [10, 30, 'There ___ two cats in the garden.', 'are', ['is', 'be', 'am'], 'There are + pluriel.'],
    [12, 35, 'I get up ___ seven o’clock.', 'at', ['in', 'on', 'to'], 'at + heure.'],
    [12, 35, 'My birthday is ___ May.', 'in', ['on', 'at', 'to'], 'in + mois.'],
    [12, 35, 'We have a party ___ Saturday.', 'on', ['in', 'at', 'by'], 'on + jour.'],
    [15, 40, 'I am good ___ maths.', 'at', ['in', 'on', 'of'], 'good at + matière.'],
    [18, 45, 'She is ___ than her sister.', 'taller', ['more tall', 'tallest', 'the taller'], 'Comparatif d’un adjectif court : taller than.'],
    [20, 45, 'How ___ apples do you want?', 'many', ['much', 'few', 'lot'], 'many avec un nom qu’on compte (apples).'],
    [20, 45, 'I don’t have ___ money.', 'any', ['some', 'a', 'many'], 'Phrase négative : any.'],
    [25, 50, 'There is ___ milk in the fridge.', 'some', ['any', 'many', 'a'], 'Phrase affirmative, nom non comptable : some.'],
    [30, 55, 'I have lived here ___ 2015.', 'since', ['for', 'from', 'during'], 'since + point de départ.'],
    [30, 55, 'She has lived here ___ five years.', 'for', ['since', 'from', 'during'], 'for + durée.'],
    [35, 60, 'He is the ___ boy in the class.', 'tallest', ['taller', 'most tall', 'more tall'], 'Superlatif d’un adjectif court : the tallest.'],
    [40, 65, 'If it rains, we ___ stay at home.', 'will', ['would', 'are', 'did'], 'if + présent, will + verbe.'],
    [45, 70, 'The girl ___ lives next door is my friend.', 'who', ['which', 'whose', 'what'], 'who pour une personne.'],
    [45, 70, 'The film ___ we saw was great.', 'that', ['who', 'what', 'where'], 'that pour une chose.'],
    [50, 75, 'I am looking forward ___ seeing you.', 'to', ['for', 'at', 'of'], 'look forward to + -ing.'],
    [55, 80, 'She suggested ___ to the cinema.', 'going', ['to go', 'go', 'went'], 'suggest + verbe en -ing.'],
    [60, 85, 'He told me ___ to be late.', 'not', ['no', 'don’t', 'neither'], 'told me + not + to + verbe.'],
    [65, 90, 'I wish I ___ more time.', 'had', ['have', 'would have', 'has'], 'wish + passé : I wish I had.'],
    [70, 95, 'By the time we arrived, the film ___ already started.', 'had', ['has', 'have', 'was'], 'Avant un moment passé : had + participe passé.'],
    [80, 100, '___ I known, I would have helped you.', 'Had', ['Have', 'Did', 'Would'], 'Inversion : Had I known = If I had known.'],
    [88, 100, 'Seldom ___ he arrive on time.', 'does', ['do', 'is', 'has'], 'Seldom en tête : does + sujet + verbe de base.']
  ];

  // ---------- Relier deux idées : [min, max, phrase avec ___, mot de liaison juste, [3 faux], explication] ----------
  var LIEN = [
    [10, 30, 'I have a cat ___ a dog.', 'and', ['but', 'or', 'so'], 'and ajoute une idée.'],
    [10, 35, 'I like tea, ___ I don’t like coffee.', 'but', ['because', 'so', 'or'], 'but oppose deux idées.'],
    [10, 35, 'I was tired, ___ I went to bed.', 'so', ['but', 'because', 'although'], 'so donne la conséquence.'],
    [10, 35, 'I went to bed early ___ I was tired.', 'because', ['so', 'but', 'and'], 'because donne la raison.'],
    [10, 40, 'Do you want tea ___ coffee?', 'or', ['and', 'but', 'so'], 'or propose un choix.'],
    [15, 45, 'He is rich ___ he is not happy.', 'but', ['so', 'because', 'or'], 'but oppose deux idées.'],
    [25, 55, 'We stayed home ___ it was raining.', 'because', ['although', 'so', 'but'], 'because donne la raison.'],
    [30, 60, 'It was raining, ___ we took an umbrella.', 'so', ['although', 'because', 'but'], 'so donne la conséquence.'],
    [40, 65, '___ it was cold, we went swimming.', 'Although', ['Because', 'So', 'Despite'], 'Although + sujet + verbe : malgré le froid.'],
    [45, 70, 'I will call you ___ I arrive.', 'when', ['while', 'during', 'since'], 'when : au moment où.'],
    [50, 75, 'She waited ___ the bus came.', 'until', ['during', 'while', 'since'], 'until : jusqu’à ce que.'],
    [55, 80, 'He read a book ___ he was waiting.', 'while', ['during', 'until', 'despite'], 'while + sujet + verbe : pendant que.'],
    [60, 85, '___ the rain, we played outside.', 'Despite', ['Although', 'Because', 'However'], 'Despite + nom : malgré la pluie.'],
    [65, 90, 'He studied hard; ___, he failed the exam.', 'however', ['therefore', 'because', 'so'], 'however : opposition entre deux phrases.'],
    [65, 90, 'She was ill; ___, she stayed at home.', 'therefore', ['however', 'although', 'despite'], 'therefore : conséquence entre deux phrases.'],
    [70, 95, 'You can come ___ you are quiet.', 'as long as', ['unless', 'even if', 'whereas'], 'as long as : à condition que.'],
    [75, 100, 'I won’t go ___ you come with me.', 'unless', ['as long as', 'whereas', 'so that'], 'unless : à moins que.'],
    [80, 100, 'He works hard, ___ his brother is lazy.', 'whereas', ['unless', 'so that', 'as long as'], 'whereas : alors que (contraste).'],
    [85, 100, 'She left early ___ she could catch the train.', 'so that', ['unless', 'whereas', 'in spite of'], 'so that : pour que (but).'],
    [90, 100, '___ he was tired, he kept working.', 'Even though', ['As long as', 'Unless', 'Therefore'], 'Even though : bien que (contraste fort).'],
    [90, 100, 'It was an expensive hotel, ___ we stayed there.', 'nevertheless', ['unless', 'because', 'whereas'], 'nevertheless : pourtant, malgré cela.']
  ];

  // ---------- Place des adjectifs et adverbes : [min, max, phrase juste, [3 fausses], explication] ----------
  var ADJ = [
    [1, 12, 'She has a small white cat.', ['She has a white small cat.', 'She has a cat small white.', 'She has small a white cat.'], 'Taille avant couleur : a small white cat.'],
    [1, 12, 'I have a new blue bike.', ['I have a blue new bike.', 'I have a bike new blue.', 'I have new a blue bike.'], 'Âge avant couleur : a new blue bike.'],
    [5, 25, 'He speaks English well.', ['He speaks well English.', 'He well speaks English.', 'Well he speaks English.'], 'L’adverbe de manière se place après le complément.'],
    [8, 30, 'My sister is very tall.', ['My sister is tall very.', 'My sister very is tall.', 'Very my sister is tall.'], 'very se place devant l’adjectif.'],
    [12, 40, 'He often goes to the park.', ['He goes often to the park.', 'He goes to often the park.', 'Often goes he to the park.'], 'L’adverbe de fréquence se place avant le verbe.'],
    [15, 45, 'We have always lived here.', ['We have lived always here.', 'We lived have always here.', 'We always lived have here.'], 'always se place entre have et le participe passé.'],
    [25, 55, 'I bought a beautiful old house.', ['I bought an old beautiful house.', 'I bought a house beautiful old.', 'I bought old a beautiful house.'], 'L’opinion (beautiful) avant l’âge (old).'],
    [30, 60, 'She has long dark hair.', ['She has dark long hair.', 'She has hair long dark.', 'She has long hair dark.'], 'Longueur avant couleur : long dark hair.'],
    [35, 65, 'He quickly finished his homework.', ['He finished quickly his homework.', 'He his homework finished quickly.', 'He finished his quickly homework.'], 'quickly devant le verbe, ou à la fin : jamais entre le verbe et son complément.'],
    [40, 70, 'It is an extremely difficult question.', ['It is a difficult extremely question.', 'It is an difficult extremely question.', 'It is an extremely question difficult.'], 'extremely devant l’adjectif, tous deux devant le nom.'],
    [50, 80, 'She is a very talented young artist.', ['She is a young very talented artist.', 'She is a talented very young artist.', 'She is an artist very talented young.'], 'very devant son adjectif ; l’opinion (talented) avant l’âge (young).'],
    [60, 90, 'We stayed in a lovely small old stone cottage.', ['We stayed in a stone old small lovely cottage.', 'We stayed in a small lovely old stone cottage.', 'We stayed in a lovely stone small old cottage.'], 'Ordre : opinion, taille, âge, matière, nom.'],
    [70, 90, 'He almost never visits us.', ['He never almost visits us.', 'He visits almost never us.', 'Almost he never visits us.'], 'almost se place devant never.']
  ];

  // Les entrées dont la plage contient le niveau n ; sinon les plus proches (distance minimale à la plage).
  function autour(banque, n) {
    var dans = banque.filter(function (e) { return n >= e[0] && n <= e[1]; });
    if (dans.length) return dans;
    function dist(e) { return n < e[0] ? e[0] - n : n - e[1]; }
    var m = Math.min.apply(null, banque.map(dist));
    return banque.filter(function (e) { return dist(e) === m; });
  }
  function dist(e, n) { return n < e[0] ? e[0] - n : (n > e[1] ? n - e[1] : 0); }

  function creer(outils) {
    alea = outils.alea || Math.random;
    function niveauEntre(bas, haut) { return bas + Math.floor(alea() * (haut - bas + 1)); }
    function commun(n, jeu) { return { jeuAnglais: jeu, niveauAnglais: n, sousAnglais: 'phrases' }; }

    // ---- Remettre les mots dans l'ordre (F) ----
    function carteOrdre(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(PHRASES, n));
      var mots = e[2].split(' ');
      var elements = mots.slice(), essai = 0;
      do { elements = melanger(mots); essai++; } while (elements.join(' ') === e[2] && essai < 20);
      var c = commun(n, 'phrases-ordre');
      c.format = 'F';
      c.consigne = 'Remets les mots dans l’ordre pour faire une phrase juste.';
      c.sens = ['début de la phrase', 'fin de la phrase'];
      c.elements = elements; c.bonnes = mots; c.valeurs = mots.map(function () { return ''; });
      c.places = mots.map(function () { return null; });
      c.explication = e[2] + ' — ' + e[4];
      c.phraseDite = e[2]; // v11.89 : le bouton « Écouter la phrase » la dit en anglais
      c.cle = 'en|phrases-ordre|' + e[2];
      return c;
    }
    // ---- Trouver l'erreur (Q : une phrase fausse parmi quatre) ----
    function carteErreur(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(PHRASES, n));
      var proches = PHRASES.filter(function (x) { return x !== e; }).sort(function (a, b) { return dist(a, n) - dist(b, n) || alea() - 0.5; }).slice(0, 10);
      var justes = melanger(proches).slice(0, 3).map(function (x) { return x[2]; });
      var fausse = auHasard(e[3]);
      var c = commun(n, 'phrases-erreur');
      c.format = 'Q'; c.ortho = true; c.langOptions = 'en'; c.longues = true;
      c.consigne = 'Trois phrases sont justes, une contient une erreur : laquelle ?';
      c.options = melanger(justes.concat([fausse])); c.bonne = fausse;
      c.explication = 'Phrase juste : ' + e[2] + ' — ' + e[4];
      c.cle = 'en|phrases-erreur|' + fausse;
      return c;
    }
    // ---- Le petit mot qui manque / Relier deux idées (Q, 4 mots) ----
    function carteMot(banque, jeu, consigne) {
      return function (bas, haut) {
        var n = niveauEntre(bas, haut), e = auHasard(autour(banque, n));
        var c = commun(n, jeu);
        c.format = 'Q'; c.ortho = true; c.langOptions = 'en';
        c.consigne = consigne;
        c.phraseAnglaise = e[2];
        c.options = melanger([e[3]].concat(e[4])); c.bonne = e[3];
        c.explication = e[2].replace('___', e[3]) + ' — ' + e[5];
        c.cle = 'en|' + jeu + '|' + e[2];
        return c;
      };
    }
    // ---- Place des adjectifs et adverbes (Q, 4 phrases entières) ----
    function carteAdjectifs(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(ADJ, n));
      var c = commun(n, 'phrases-adjectifs');
      c.format = 'Q'; c.ortho = true; c.langOptions = 'en'; c.longues = true;
      c.consigne = 'Une seule phrase place bien les adjectifs et les adverbes : laquelle ?';
      c.options = melanger([e[2]].concat(e[3])); c.bonne = e[2];
      c.explication = e[2] + ' — ' + e[4];
      c.cle = 'en|phrases-adjectifs|' + e[2];
      return c;
    }
    return {
      ordre: carteOrdre, erreur: carteErreur,
      manque: carteMot(MANQUE, 'phrases-manque', 'Choisis le petit mot qui manque dans la phrase.'),
      adjectifs: carteAdjectifs,
      lien: carteMot(LIEN, 'phrases-lien', 'Choisis le mot qui relie bien les deux idées.')
    };
  }

  var api = { PHRASES: PHRASES, MANQUE: MANQUE, LIEN: LIEN, ADJ: ADJ, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisPhrases = api;
})(this);
