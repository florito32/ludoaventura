// Anglais, sous-matière « Vocabulaire », format « Expression en situation » (reprise automatique du 12/12/2026 ; format et plage
// 15-100 validés le 10/12/2026, la banque d'expressions restait à écrire). Module sans interface : dans la page
// (window.AnglaisExpressions) et dans les tests Node.
// Carte Q : une situation décrite en français, 4 expressions anglaises ; une seule convient. Les mauvaises réponses sont de
// vraies expressions anglaises (ou des calques du français) qui ne conviennent pas à la situation.
//
// Échelle des niveaux (HYPOTHÈSE de Claude, à valider par l'utilisateur ; paliers du doc « anglais-structure ») :
//   15-30 politesse et phrases toutes faites (Hello, Thank you, Sorry, Bless you…) · 25-50 situations de tous les jours
//   (magasin, table, invitation) · 45-70 expressions courantes (It's up to you, Fingers crossed, Keep me posted) ·
//   60-90 expressions imagées (a piece of cake, under the weather, break a leg) · 80-100 expressions et proverbes avancés.
// Textes écrits à la main (anglais britannique). Entrée : [niveau min, niveau max, situation, bonne expression, [3 fausses], explication].
(function (racine) {
  'use strict';

  var alea = Math.random;
  function auHasard(t) { return t[Math.floor(alea() * t.length)]; }
  function melanger(t) {
    var r = t.slice();
    for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(alea() * (i + 1)); var x = r[i]; r[i] = r[j]; r[j] = x; }
    return r;
  }

  var EXPRESSIONS = [
    // ---- 15-30 : politesse et phrases toutes faites ----
    [15, 25, 'Tu veux connaître le prénom d’un camarade.', 'What’s your name?', ['How are you?', 'Where are you from?', 'How old are you?'], 'What’s your name? = Comment t’appelles-tu ?'],
    [15, 25, 'Tu dis que tu as faim.', 'I’m hungry.', ['I’m thirsty.', 'I’m tired.', 'I’m cold.'], 'hungry = qui a faim (thirsty = qui a soif).'],
    [15, 30, 'Tu croises ton voisin le matin.', 'Good morning!', ['Good night!', 'Goodbye!', 'Happy birthday!'], 'Good morning = bonjour le matin ; Good night se dit au moment d’aller se coucher.'],
    [15, 30, 'Quelqu’un t’offre un cadeau.', 'Thank you very much!', ['You’re welcome!', 'Excuse me!', 'Bless you!'], 'Thank you very much = merci beaucoup ; You’re welcome répond à un merci.'],
    [15, 30, 'Tu marches sur le pied de quelqu’un sans le faire exprès.', 'Sorry!', ['Cheers!', 'Well done!', 'Help yourself!'], 'Sorry = pardon, désolé.'],
    [15, 30, 'Ton ami éternue.', 'Bless you!', ['Thank you!', 'Good luck!', 'Nice to meet you!'], 'Bless you! = À tes souhaits !'],
    [15, 30, 'C’est l’anniversaire de ta sœur.', 'Happy birthday!', ['Merry Christmas!', 'Get well soon!', 'Good night!'], 'Happy birthday! = Joyeux anniversaire !'],
    [15, 30, 'Tu vas te coucher et tu le dis à tes parents.', 'Good night!', ['Good morning!', 'Good afternoon!', 'Hello!'], 'Good night = bonne nuit.'],
    [15, 30, 'Tu demandes l’heure.', 'What time is it?', ['How old are you?', 'What colour is it?', 'Where is it?'], 'What time is it? = Quelle heure est-il ?'],
    [15, 30, 'Le professeur te demande comment tu vas : tu vas bien.', 'I’m fine, thank you.', ['I’m nine, thank you.', 'I’m hungry, thank you.', 'I’m late, thank you.'], 'I’m fine = je vais bien.'],
    [15, 30, 'Ton ami part, tu le reverras dans l’après-midi.', 'See you later!', ['See you yesterday!', 'Good morning!', 'Nice to meet you!'], 'See you later! = À plus tard !'],
    [18, 32, 'Quelqu’un te dit « Thank you! ».', 'You’re welcome.', ['Sorry.', 'Bless you.', 'Good luck.'], 'You’re welcome = de rien (réponse à un merci).'],
    [18, 32, 'C’est le 25 décembre.', 'Merry Christmas!', ['Happy Easter!', 'Happy birthday!', 'Good night!'], 'Merry Christmas! = Joyeux Noël !'],
    [18, 32, 'Tu veux savoir comment va ton ami.', 'How are you?', ['How old are you?', 'Where are you?', 'Who are you?'], 'How are you? = Comment vas-tu ?'],
    [20, 35, 'Tu rencontres quelqu’un pour la première fois.', 'Nice to meet you.', ['See you later.', 'Sleep well.', 'Never mind.'], 'Nice to meet you = enchanté(e).'],
    [20, 35, 'Tu veux passer, mais quelqu’un bloque le couloir.', 'Excuse me.', ['Thank you.', 'Well done.', 'Cheers.'], 'Excuse me = excusez-moi (pour demander le passage ou attirer l’attention).'],
    [20, 35, 'Ton ami a un contrôle demain.', 'Good luck!', ['Well done!', 'Bless you!', 'Get well soon!'], 'Good luck! = Bonne chance !'],
    [20, 35, 'Ton ami a gagné la course.', 'Well done!', ['Good luck!', 'Sorry!', 'Bless you!'], 'Well done! = Bravo !'],
    [20, 35, 'Tu rassures un ami : « ne t’inquiète pas ».', 'Don’t worry!', ['Don’t move!', 'Don’t forget!', 'Don’t touch!'], 'Don’t worry! = Ne t’inquiète pas !'],
    // ---- 25-50 : situations de tous les jours ----
    [22, 40, 'Dans un magasin, tu veux connaître le prix d’un objet.', 'How much is it?', ['How old is it?', 'What time is it?', 'Where is it?'], 'How much is it? = Combien ça coûte ?'],
    [22, 40, 'Ton ami est malade.', 'Get well soon!', ['Well done!', 'Have fun!', 'Happy birthday!'], 'Get well soon! = Bon rétablissement !'],
    [22, 40, 'Tu arrives en retard en classe.', 'Sorry I’m late.', ['Sorry I’m early.', 'Thank you for coming.', 'See you later.'], 'Sorry I’m late = désolé d’être en retard.'],
    [25, 40, 'Tu tends un objet à quelqu’un.', 'Here you are.', ['Thank you.', 'Excuse me.', 'You’re welcome.'], 'Here you are = tiens, voilà (en donnant quelque chose).'],
    [25, 45, 'Tu n’as pas compris ce que le professeur a dit.', 'Sorry, can you repeat that, please?', ['Sorry, can you open the window, please?', 'Sorry, I’m late.', 'Can I go to the toilet, please?'], 'Can you repeat that, please? = Pouvez-vous répéter, s’il vous plaît ?'],
    [25, 45, 'Tu proposes à boire à un invité.', 'Would you like a drink?', ['Can I have a drink?', 'I’m thirsty.', 'Where is the kitchen?'], 'Would you like…? = Voudrais-tu… ? (pour proposer).'],
    [25, 45, 'Tu es perdu et tu cherches la gare.', 'Excuse me, where is the station?', ['Excuse me, what time is it?', 'Excuse me, is this your bag?', 'Excuse me, can I sit here?'], 'Where is the station? = Où est la gare ?'],
    [25, 45, 'Dans un café, tu commandes un jus d’orange.', 'Can I have an orange juice, please?', ['Here you are.', 'Keep the change.', 'Would you like an orange juice?'], 'Can I have…, please? = Je voudrais…, s’il vous plaît.'],
    [25, 45, 'Tu dis que tu dois attendre un instant.', 'Just a moment, please.', ['Hurry up, please.', 'Go away, please.', 'Sit down, please.'], 'Just a moment = un instant.'],
    [28, 45, 'Tu veux dire « je vois, j’ai compris ».', 'I see.', ['I look.', 'I watch.', 'I’m seen.'], 'I see = je vois (je comprends).'],
    [28, 48, 'Il faut se dépêcher.', 'Hurry up!', ['Wake up!', 'Give up!', 'Calm down!'], 'Hurry up! = Dépêche-toi !'],
    [30, 50, 'Ton ami part en voyage.', 'Have a nice trip!', ['Nice to meet you!', 'Get well soon!', 'Bless you!'], 'Have a nice trip! = Bon voyage !'],
    [30, 50, 'Tu acceptes une invitation avec plaisir.', 'I’d love to!', ['I’d rather not.', 'No, thanks.', 'I’m afraid I can’t.'], 'I’d love to! = Avec plaisir !'],
    [30, 50, 'Tu refuses poliment une deuxième part de gâteau.', 'No, thank you. I’m full.', ['Yes, please. I’m starving.', 'Help yourself.', 'Can I have some more?'], 'I’m full = je n’ai plus faim.'],
    [30, 50, 'À table, tu invites tes amis à se servir.', 'Help yourself!', ['Bless you!', 'Get well soon!', 'Take care!'], 'Help yourself! = Sers-toi !'],
    [32, 50, 'Au début du repas, tu souhaites « bon appétit ».', 'Enjoy your meal!', ['Have a nice trip!', 'Sleep well!', 'Well done!'], 'Enjoy your meal! = Bon appétit !'],
    [35, 55, 'Un ami te demande s’il peut emprunter ton vélo : tu es d’accord.', 'Sure, go ahead.', ['Sure, go away.', 'No way.', 'Get out.'], 'Go ahead = vas-y.'],
    [35, 55, 'Ton ami a oublié de te rendre ton stylo : ce n’est pas grave.', 'Never mind.', ['Mind your head.', 'Well done.', 'Good luck.'], 'Never mind = ce n’est pas grave.'],
    [38, 58, 'Dans un magasin, tu regardes seulement, tu ne veux rien acheter.', 'I’m just looking, thanks.', ['I’m just watching, thanks.', 'I’m just seeing, thanks.', 'I’m just buying, thanks.'], 'I’m just looking = je regarde seulement.'],
    [40, 60, 'Tu ne peux pas venir à la fête, tu t’excuses poliment.', 'I’m afraid I can’t come.', ['I’m afraid of coming.', 'I can’t wait to come!', 'I’d love to come!'], 'I’m afraid I can’t… = je suis désolé, je ne peux pas… (pas « j’ai peur »).'],
    [40, 60, 'Ton ami a l’air triste : tu lui demandes ce qui ne va pas.', 'What’s wrong?', ['What’s the time?', 'What’s your name?', 'What’s the weather like?'], 'What’s wrong? = Qu’est-ce qui ne va pas ?'],
    [40, 60, 'Tu dis que tu dois partir.', 'I’ve got to go.', ['I’ve got to stay.', 'I’ve got it.', 'I’ve gone.'], 'I’ve got to go = je dois y aller.'],
    [40, 60, 'Quelqu’un te remercie de ton aide : ce n’était rien.', 'Don’t mention it.', ['Don’t forget it.', 'Don’t touch it.', 'Don’t be late.'], 'Don’t mention it = il n’y a pas de quoi.'],
    // ---- 45-70 : expressions courantes ----
    [45, 65, 'Tu ne sais pas quel film choisir : ton ami décide.', 'It’s up to you.', ['It’s on me.', 'I can’t stand it.', 'It’s a piece of cake.'], 'It’s up to you = c’est toi qui vois.'],
    [45, 65, 'Au restaurant, tu proposes de payer pour tout le monde.', 'It’s on me.', ['It’s up to you.', 'It’s not my cup of tea.', 'Keep the change.'], 'It’s on me = c’est moi qui paie.'],
    [45, 65, 'Tu as hâte de partir en vacances.', 'I can’t wait!', ['I can’t stand it!', 'I can’t help it!', 'I can’t make it!'], 'I can’t wait! = J’ai hâte !'],
    [45, 65, 'Tu espères que tout va bien se passer : « croisons les doigts ».', 'Fingers crossed!', ['Cross my heart!', 'Hands off!', 'Thumbs down!'], 'Fingers crossed! = Croisons les doigts !'],
    [45, 65, 'Des amis ont eu un bébé.', 'Congratulations!', ['Bless you!', 'Good luck!', 'Cheers!'], 'Congratulations! = Félicitations !'],
    [45, 65, 'Tu trinques avec des amis.', 'Cheers!', ['Bless you!', 'Ouch!', 'Excuse me!'], 'Cheers! = Santé ! (et, au Royaume-Uni, aussi « merci »).'],
    [50, 70, 'Tu préviens quelqu’un qui passe sous une poutre basse.', 'Mind your head!', ['Never mind!', 'Use your head!', 'Mind your own business!'], 'Mind your head! = Attention à ta tête ! (Use your head = réfléchis).'],
    [50, 70, 'Tu jures que tu dis la vérité : « promis, juré ».', 'Cross my heart!', ['Cross your fingers!', 'Break a leg!', 'Mind your head!'], 'Cross my heart! = Croix de bois, croix de fer !'],
    [50, 70, 'Au téléphone, tu demandes à quelqu’un de patienter.', 'Hold on, please.', ['Hang up, please.', 'Give up, please.', 'Take off, please.'], 'Hold on = ne quittez pas (hang up = raccrocher).'],
    [50, 70, 'Tu demandes à un ami de te tenir au courant.', 'Keep me posted.', ['Keep the change.', 'Keep off the grass.', 'Keep calm.'], 'Keep me posted = tiens-moi au courant.'],
    [50, 70, 'Ton ami ne peut pas venir ce soir : ce n’est pas grave.', 'Don’t worry about it.', ['Don’t count on it.', 'Don’t push it.', 'Don’t hold your breath.'], 'Don’t worry about it = ne t’en fais pas.'],
    [55, 75, 'Tu acceptes l’avis de quelqu’un, même si tu n’es pas tout à fait d’accord.', 'Fair enough.', ['Enough is enough.', 'Not fair!', 'Far from it.'], 'Fair enough = d’accord, c’est juste.'],
    [55, 75, 'Tu dis que tu ne supportes pas le bruit.', 'I can’t stand the noise.', ['I can’t wait for the noise.', 'I can’t make the noise.', 'I can’t hear the noise.'], 'I can’t stand… = je ne supporte pas…'],
    [55, 75, 'Tu en as assez, tu es exaspéré.', 'I’m fed up.', ['I’m over the moon.', 'I’m full.', 'I’m fine.'], 'I’m fed up = j’en ai marre.'],
    [55, 75, 'Tu veux poser une question pendant que deux personnes parlent.', 'Sorry to interrupt, but can I ask a question?', ['Sorry I’m late, can I sit down?', 'Thanks for having me.', 'Nice talking to you.'], 'Sorry to interrupt = désolé de vous interrompre.'],
    [55, 75, 'Tu quittes une fête et tu remercies ceux qui t’ont invité.', 'Thanks for having me.', ['Thanks for nothing.', 'Thanks for coming.', 'Help yourself.'], 'Thanks for having me = merci de m’avoir reçu (Thanks for coming, c’est l’hôte qui le dit).'],
    // ---- 60-90 : expressions imagées ----
    [60, 80, 'Tu remontes le moral d’un ami : « courage, garde le moral ».', 'Chin up!', ['Hands up!', 'Give up!', 'Hold up!'], 'Chin up! = Courage ! (mot à mot : le menton levé).'],
    [60, 80, 'Le contrôle était très facile.', 'It was a piece of cake.', ['It was my cup of tea.', 'It was raining cats and dogs.', 'It was a pain in the neck.'], 'a piece of cake = du gâteau, très facile.'],
    [60, 80, 'Tu te sens un peu malade aujourd’hui.', 'I’m feeling under the weather.', ['I’m over the moon.', 'I’m on cloud nine.', 'I’m in hot water.'], 'under the weather = patraque.'],
    [60, 80, 'Tu es fou de joie.', 'I’m over the moon!', ['I’m under the weather.', 'I’m feeling blue.', 'I’m fed up.'], 'over the moon = aux anges.'],
    [60, 80, 'Il pleut très fort.', 'It’s raining cats and dogs.', ['It’s a piece of cake.', 'It’s a dog’s life.', 'It’s not my cup of tea.'], 'raining cats and dogs = il pleut des cordes.'],
    [60, 80, 'Ce sport, ce n’est pas trop ton truc.', 'It’s not my cup of tea.', ['It’s a piece of cake.', 'It’s on me.', 'It’s up to you.'], 'not my cup of tea = pas mon truc.'],
    [60, 80, 'Ce téléphone coûte vraiment très cher.', 'It costs an arm and a leg.', ['It’s a piece of cake.', 'It’s a bargain.', 'It’s on me.'], 'cost an arm and a leg = coûter les yeux de la tête.'],
    [65, 85, 'Ton ami monte sur scène ce soir : tu lui souhaites bonne chance, comme au théâtre.', 'Break a leg!', ['You’re pulling my leg!', 'It costs an arm and a leg!', 'Get well soon!'], 'Break a leg! = Merde ! (bonne chance au théâtre).'],
    [65, 85, 'Ton ami te raconte une histoire incroyable : tu crois qu’il te fait marcher.', 'You’re pulling my leg!', ['Break a leg!', 'You’re on the ball!', 'You’re over the moon!'], 'pull someone’s leg = faire marcher quelqu’un.'],
    [65, 85, 'Tu te sens triste aujourd’hui.', 'I’m feeling blue.', ['I’m over the moon.', 'I’m full of beans.', 'I’m on the ball.'], 'feel blue = avoir le cafard.'],
    [65, 85, 'Tu ne peux pas t’empêcher de rire.', 'I can’t help it!', ['I can’t wait!', 'I can’t make it!', 'I can’t stand it!'], 'I can’t help it = je ne peux pas m’en empêcher.'],
    [70, 90, 'Ce nom te dit quelque chose.', 'That rings a bell.', ['That breaks the ice.', 'That’s the last straw.', 'That’s a piece of cake.'], 'ring a bell = dire quelque chose, rappeler un souvenir.'],
    [70, 90, 'Tu as des ennuis, tu es dans le pétrin.', 'I’m in hot water.', ['I’m over the moon.', 'I’m on cloud nine.', 'I’m full of beans.'], 'in hot water = dans le pétrin.'],
    [70, 90, 'Tu attrapes le bus juste à temps.', 'Just in the nick of time!', ['Just out of the blue!', 'Just once in a blue moon!', 'Just a piece of cake!'], 'in the nick of time = juste à temps.'],
    [70, 90, 'Ton ami est très vif et attentif aujourd’hui.', 'You’re on the ball today!', ['You’re in hot water today!', 'You’re under the weather today!', 'You’re on thin ice today!'], 'on the ball = vif, réactif.'],
    [75, 95, 'Ton ami est plein d’énergie ce matin.', 'He’s full of beans.', ['He’s in hot water.', 'He’s under the weather.', 'He’s sitting on the fence.'], 'full of beans = plein d’énergie.'],
    [75, 95, 'Tu dis qu’une chose arrive très rarement.', 'Once in a blue moon.', ['Over the moon.', 'Out of the blue.', 'Once upon a time.'], 'once in a blue moon = tous les trente-six du mois.'],
    [75, 95, 'Une nouvelle arrive d’un coup, sans prévenir.', 'It came out of the blue.', ['It came once in a blue moon.', 'It came in the nick of time.', 'It came full circle.'], 'out of the blue = à l’improviste.'],
    [75, 95, 'C’en est trop : c’est la goutte d’eau qui fait déborder le vase.', 'That’s the last straw!', ['That rings a bell!', 'That’s a piece of cake!', 'That’s on me!'], 'the last straw = la goutte d’eau qui fait déborder le vase.'],
    [75, 95, 'Il est tard, tout le monde est fatigué : tu proposes d’arrêter le travail pour aujourd’hui.', 'Let’s call it a day.', ['Let’s break the ice.', 'Let’s face it.', 'Let’s hit the road.'], 'call it a day = s’arrêter là pour aujourd’hui.'],
    [75, 95, 'Au début d’une fête, personne ne se parle : un petit jeu va mettre tout le monde à l’aise.', 'It will break the ice.', ['It will ring a bell.', 'It will cost an arm and a leg.', 'It will be the last straw.'], 'break the ice = briser la glace.'],
    [75, 95, 'Ton ami se moque du professeur : il prend un gros risque.', 'He’s skating on thin ice.', ['He’s on the ball.', 'He’s over the moon.', 'He’s full of beans.'], 'skate on thin ice = jouer avec le feu.'],
    // ---- 80-100 : expressions et proverbes avancés ----
    [80, 100, 'Ton ami a trouvé exactement la cause du problème.', 'You’ve hit the nail on the head.', ['You’ve let the cat out of the bag.', 'You’ve got cold feet.', 'You’ve bitten the bullet.'], 'hit the nail on the head = mettre le doigt dessus.'],
    [80, 100, 'Tu as révélé un secret sans le vouloir.', 'I let the cat out of the bag.', ['I hit the nail on the head.', 'I got cold feet.', 'I bit the bullet.'], 'let the cat out of the bag = vendre la mèche.'],
    [80, 100, 'Au dernier moment, tu as eu peur et tu as renoncé.', 'I got cold feet.', ['I got the sack.', 'I broke the ice.', 'I let the cat out of the bag.'], 'get cold feet = se dégonfler (get the sack = être renvoyé).'],
    [80, 100, 'Inutile de regretter ce qui est fait.', 'There’s no use crying over spilt milk.', ['There’s no smoke without fire.', 'There’s no place like home.', 'There’s no time like the present.'], 'Ce qui est fait est fait.'],
    [80, 100, 'Il ne faut pas juger les gens sur leur apparence.', 'Don’t judge a book by its cover.', ['Don’t bite the hand that feeds you.', 'Don’t put all your eggs in one basket.', 'Don’t make a mountain out of a molehill.'], 'L’habit ne fait pas le moine.'],
    [80, 100, 'Ton ami fait toute une histoire d’un tout petit problème.', 'You’re making a mountain out of a molehill.', ['You’re barking up the wrong tree.', 'You’re sitting on the fence.', 'You’re pulling my leg.'], 'make a mountain out of a molehill = en faire une montagne.'],
    [82, 100, 'Ton ami ne dit pas clairement ce qu’il veut : tu lui demandes d’aller droit au but.', 'Stop beating around the bush!', ['Stop crying over spilt milk!', 'Stop burning the midnight oil!', 'Stop getting cold feet!'], 'beat around the bush = tourner autour du pot.'],
    [85, 100, 'Tu dois faire une chose désagréable mais nécessaire : tu te décides avec courage.', 'I’ll bite the bullet.', ['I’ll beat around the bush.', 'I’ll sit on the fence.', 'I’ll call it a day.'], 'bite the bullet = serrer les dents et y aller.'],
    [85, 100, 'Deux amis se disputent : tu ne veux prendre le parti d’aucun des deux.', 'I’m sitting on the fence.', ['I’m on the ball.', 'I’m in hot water.', 'I’m under the weather.'], 'sit on the fence = ne pas prendre parti.'],
    [85, 100, 'Tu as travaillé tard dans la nuit pour finir ton exposé.', 'I’ve been burning the midnight oil.', ['I’ve been sitting on the fence.', 'I’ve been crying over spilt milk.', 'I’ve been feeling blue.'], 'burn the midnight oil = travailler tard la nuit.'],
    [85, 100, 'Ton ami accuse la mauvaise personne.', 'You’re barking up the wrong tree.', ['You’re making a mountain out of a molehill.', 'You’re on the ball.', 'You’re full of beans.'], 'bark up the wrong tree = se tromper de cible.'],
    [85, 100, 'En un seul trajet, tu as fait les courses et rendu un livre à la bibliothèque.', 'I killed two birds with one stone.', ['I let the cat out of the bag.', 'I hit the nail on the head.', 'I bit the bullet.'], 'kill two birds with one stone = faire d’une pierre deux coups.'],
    [88, 100, 'Pour réussir, il faut s’y mettre tôt.', 'The early bird catches the worm.', ['Birds of a feather flock together.', 'Curiosity killed the cat.', 'Don’t count your chickens before they hatch.'], 'L’avenir appartient à ceux qui se lèvent tôt.'],
    [88, 100, 'Ton ami fête sa victoire avant même la fin du match.', 'Don’t count your chickens before they hatch.', ['The early bird catches the worm.', 'Don’t put all your eggs in one basket.', 'Don’t cry over spilt milk.'], 'Il ne faut pas vendre la peau de l’ours avant de l’avoir tué.'],
    [88, 100, 'Tu conseilles de ne pas tout miser sur une seule chose.', 'Don’t put all your eggs in one basket.', ['Don’t count your chickens before they hatch.', 'Don’t bite the hand that feeds you.', 'Don’t judge a book by its cover.'], 'Ne pas mettre tous ses œufs dans le même panier.'],
    [90, 100, 'Tu remarques que les gens qui se ressemblent finissent souvent ensemble.', 'Birds of a feather flock together.', ['The early bird catches the worm.', 'Kill two birds with one stone.', 'A bird in the hand is worth two in the bush.'], 'Qui se ressemble s’assemble.']
  ];

  // Les entrées dont la plage contient le niveau n ; sinon les plus proches (distance minimale à la plage).
  function dist(e, n) { return n < e[0] ? e[0] - n : (n > e[1] ? n - e[1] : 0); }
  function autour(n) {
    var dans = EXPRESSIONS.filter(function (e) { return n >= e[0] && n <= e[1]; });
    if (dans.length) return dans;
    var m = Math.min.apply(null, EXPRESSIONS.map(function (e) { return dist(e, n); }));
    return EXPRESSIONS.filter(function (e) { return dist(e, n) === m; });
  }

  function creer(outils) {
    alea = (outils && outils.alea) || Math.random;
    function niveauEntre(bas, haut) { return bas + Math.floor(alea() * (haut - bas + 1)); }
    // ---- Expression en situation (Q, 4 expressions anglaises) : la situation est écrite en français ----
    function carteExpression(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(n));
      return {
        format: 'Q', jeuAnglais: 'expression', niveauAnglais: n, ortho: true, langOptions: 'en', longues: true,
        consigne: 'Que dit-on en anglais dans cette situation ?',
        enonce: e[2],
        options: melanger([e[3]].concat(e[4])), bonne: e[3],
        explication: e[3] + ' — ' + e[5],
        cle: 'en|expression|' + e[3]
      };
    }
    return { expression: carteExpression };
  }

  var api = { EXPRESSIONS: EXPRESSIONS, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisExpressions = api;
})(this);
