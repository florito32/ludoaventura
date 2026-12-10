// Anglais, Orthographe : « Mots qui se prononcent pareil » (format validé le 10/12/2026, niveaux 20 à 100 ; BACKLOG ligne 719).
// Banque écrite par Claude (anglais britannique), à relire par l'utilisateur. Chaque groupe : niveau (1 à 100, paliers CECRL du
// doc « anglais-structure »), mots du groupe avec leur sens en français, phrases à trous (___) et le mot attendu.
// Prononciations : groupes homophones en anglais britannique standard (ex. which / witch, caught / court, route / root).
// affect / effect ne se prononcent que presque pareil : gardé parce que l'exemple de la page de test l'utilisait (niveau expert).
// Module de données : dans la page (window.AnglaisHomophones) et dans les tests Node.
(function (racine) {
  'use strict';
  // [niveau, [[mot, sens], …], [[phrase, mot attendu], …]]
  var GROUPES = [
    [20, [['see', 'voir'], ['sea', 'la mer']], [['I can ___ a bird in the tree.', 'see'], ['We swim in the ___ in summer.', 'sea'], ['Can you ___ my house?', 'see']]],
    [22, [['two', 'deux'], ['too', 'aussi, trop'], ['to', 'à, vers']], [['I have got ___ cats.', 'two'], ['I like apples ___.', 'too'], ['We go ___ school by bus.', 'to'], ['This tea is ___ hot.', 'too']]],
    [22, [['for', 'pour'], ['four', 'quatre']], [['This present is ___ you.', 'for'], ['A dog has got ___ legs.', 'four']]],
    [22, [['I', 'je'], ['eye', 'l’œil']], [['___ am ten years old.', 'I'], ['She has got something in her ___.', 'eye']]],
    [24, [['son', 'le fils'], ['sun', 'le soleil']], [['The ___ is hot today.', 'sun'], ['Their ___ is called Tom.', 'son']]],
    [26, [['hear', 'entendre'], ['here', 'ici']], [['Come ___, please!', 'here'], ['I can ___ the music.', 'hear']]],
    [26, [['right', 'droit, juste'], ['write', 'écrire']], [['Please ___ your name.', 'write'], ['Turn ___ at the shop.', 'right'], ['That answer is ___!', 'right']]],
    [28, [['know', 'savoir, connaître'], ['no', 'non, aucun']], [['I don’t ___ his name.', 'know'], ['There is ___ milk in the fridge.', 'no']]],
    [30, [['meet', 'rencontrer'], ['meat', 'la viande']], [['Let’s ___ at the park.', 'meet'], ['I don’t eat ___.', 'meat']]],
    [30, [['pair', 'la paire'], ['pear', 'la poire']], [['I need a new ___ of shoes.', 'pair'], ['She is eating a green ___.', 'pear']]],
    [30, [['eight', 'huit'], ['ate', 'a mangé']], [['My brother is ___.', 'eight'], ['We ___ pizza last night.', 'ate']]],
    [30, [['buy', 'acheter'], ['by', 'par, près de'], ['bye', 'au revoir']], [['I want to ___ a new bike.', 'buy'], ['We went there ___ train.', 'by'], ['___! See you tomorrow!', 'bye']]],
    [32, [['one', 'un'], ['won', 'a gagné']], [['I have got ___ sister.', 'one'], ['Our team ___ the match.', 'won']]],
    [32, [['hour', 'l’heure'], ['our', 'notre, nos']], [['This is ___ house.', 'our'], ['The film lasts one ___.', 'hour']]],
    [34, [['where', 'où'], ['wear', 'porter (un vêtement)']], [['___ do you live?', 'where'], ['I ___ a coat in winter.', 'wear']]],
    [34, [['night', 'la nuit'], ['knight', 'le chevalier']], [['The ___ rode a white horse.', 'knight'], ['Owls hunt at ___.', 'night']]],
    [34, [['new', 'nouveau, neuf'], ['knew', 'savait, connaissait']], [['I’ve got a ___ phone.', 'new'], ['She ___ the answer.', 'knew']]],
    [35, [['there', 'là, il y a'], ['their', 'leur, leurs'], ['they’re', 'ils sont, elles sont']], [['___ going to the park.', 'they’re'], ['The children love ___ teacher.', 'their'], ['Put the box over ___.', 'there'], ['___ is a cat on the roof.', 'there']]],
    [36, [['blue', 'bleu'], ['blew', 'a soufflé']], [['The sky is ___.', 'blue'], ['The wind ___ all night.', 'blew']]],
    [36, [['week', 'la semaine'], ['weak', 'faible']], [['There are seven days in a ___.', 'week'], ['After his illness, he felt ___.', 'weak']]],
    [36, [['which', 'lequel, quel, qui'], ['witch', 'la sorcière']], [['___ colour do you like?', 'which'], ['The ___ flew away on her broom.', 'witch']]],
    [38, [['your', 'ton, ta, tes, votre'], ['you’re', 'tu es, vous êtes']], [['Is this ___ bag?', 'your'], ['___ my best friend.', 'you’re']]],
    [40, [['flower', 'la fleur'], ['flour', 'la farine']], [['You need ___ to make bread.', 'flour'], ['She picked a red ___.', 'flower']]],
    [40, [['whole', 'entier, tout'], ['hole', 'le trou']], [['There is a ___ in my sock.', 'hole'], ['He ate the ___ cake!', 'whole']]],
    [40, [['red', 'rouge'], ['read', 'a lu, lu']], [['Yesterday I ___ a great book.', 'read'], ['Strawberries are ___.', 'red']]],
    [42, [['road', 'la route'], ['rode', 'a roulé, est monté (à vélo, à cheval)']], [['Look both ways before you cross the ___.', 'road'], ['She ___ her bike to school.', 'rode']]],
    [44, [['wood', 'le bois'], ['would', '(conditionnel)']], [['The table is made of ___.', 'wood'], ['___ you like some tea?', 'would']]],
    [45, [['its', 'son, sa, ses (d’une chose, d’un animal)'], ['it’s', 'c’est, il est, elle est']], [['___ raining again.', 'it’s'], ['The dog is wagging ___ tail.', 'its']]],
    [46, [['piece', 'le morceau'], ['peace', 'la paix']], [['Can I have a ___ of cake?', 'piece'], ['The two countries signed a ___ treaty.', 'peace']]],
    [46, [['sail', 'la voile, naviguer'], ['sale', 'la vente, les soldes']], [['These shoes were in the ___.', 'sale'], ['We’re going to ___ across the lake.', 'sail']]],
    [46, [['dear', 'cher, chère'], ['deer', 'le cerf, la biche']], [['___ Grandma, thank you for the present.', 'dear'], ['We saw a ___ in the forest.', 'deer']]],
    [48, [['tail', 'la queue (d’un animal)'], ['tale', 'le conte, l’histoire']], [['The cat has got a long ___.', 'tail'], ['Grandpa told us a fairy ___.', 'tale']]],
    [50, [['bear', 'l’ours'], ['bare', 'nu']], [['A brown ___ lives in the woods.', 'bear'], ['Don’t walk on the rocks in ___ feet.', 'bare']]],
    [50, [['plain', 'simple, uni'], ['plane', 'l’avion']], [['We flew to Spain by ___.', 'plane'], ['I like ___ yoghurt.', 'plain']]],
    [50, [['male', 'mâle, masculin'], ['mail', 'le courrier']], [['Has the ___ arrived yet?', 'mail'], ['The ___ lion has a big mane.', 'male']]],
    [52, [['break', 'casser, la pause'], ['brake', 'le frein, freiner']], [['Be careful, don’t ___ the glass!', 'break'], ['Press the ___ to stop the bike.', 'brake']]],
    [54, [['flu', 'la grippe'], ['flew', 'a volé (en avion, en l’air)']], [['She stayed in bed with the ___.', 'flu'], ['The bird ___ over the house.', 'flew']]],
    [55, [['through', 'à travers'], ['threw', 'a lancé']], [['He ___ the ball to his dog.', 'threw'], ['We walked ___ the forest.', 'through']]],
    [55, [['whose', 'à qui, dont'], ['who’s', 'qui est']], [['___ coat is this?', 'whose'], ['___ coming to the party?', 'who’s']]],
    [56, [['board', 'la planche, le tableau'], ['bored', 'qui s’ennuie']], [['The teacher wrote on the ___.', 'board'], ['I’m ___: there’s nothing to do.', 'bored']]],
    [58, [['weather', 'le temps (qu’il fait)'], ['whether', 'si (entre deux choix)']], [['The ___ is lovely today.', 'weather'], ['I don’t know ___ to stay or go.', 'whether']]],
    [58, [['caught', 'a attrapé'], ['court', 'le terrain (de tennis), le tribunal']], [['She ___ the ball with one hand.', 'caught'], ['They play tennis on a grass ___.', 'court']]],
    [60, [['allowed', 'permis, autorisé'], ['aloud', 'à voix haute']], [['Please read the poem ___.', 'aloud'], ['Dogs are not ___ in the shop.', 'allowed']]],
    [60, [['heard', 'a entendu'], ['herd', 'le troupeau']], [['A ___ of cows was crossing the field.', 'herd'], ['I ___ a strange noise.', 'heard']]],
    [60, [['cell', 'la cellule'], ['sell', 'vendre']], [['They ___ fresh bread at the market.', 'sell'], ['A ___ is the smallest part of a living thing.', 'cell']]],
    [62, [['waste', 'le gaspillage, gaspiller'], ['waist', 'la taille (du corps)']], [['Don’t ___ water.', 'waste'], ['The belt is too big for my ___.', 'waist']]],
    [62, [['fair', 'juste, la fête foraine'], ['fare', 'le prix du billet']], [['It isn’t ___: he got more than me!', 'fair'], ['The bus ___ is two pounds.', 'fare']]],
    [64, [['steal', 'voler (dérober)'], ['steel', 'l’acier']], [['The bridge is made of ___.', 'steel'], ['Someone tried to ___ my bike.', 'steal']]],
    [66, [['route', 'l’itinéraire, le trajet'], ['root', 'la racine']], [['The tree’s main ___ goes deep into the ground.', 'root'], ['Which ___ does the bus take?', 'route']]],
    [68, [['passed', 'a passé, a réussi'], ['past', 'le passé, devant, après']], [['She ___ her driving test.', 'passed'], ['It’s ten ___ four.', 'past']]],
    [68, [['sauce', 'la sauce'], ['source', 'la source']], [['Would you like some tomato ___?', 'sauce'], ['The sun is a ___ of energy.', 'source']]],
    [70, [['lead', 'le plomb'], ['led', 'a mené, a conduit']], [['The guide ___ us up the mountain.', 'led'], ['Old water pipes were made of ___.', 'lead']]],
    [70, [['there’s', 'il y a'], ['theirs', 'le leur, la leur']], [['That house is ___, not ours.', 'theirs'], ['___ a spider in the bath!', 'there’s']]],
    [72, [['course', 'le cours, le parcours'], ['coarse', 'grossier, rugueux']], [['This sand is very ___.', 'coarse'], ['She’s taking a cooking ___.', 'course']]],
    [72, [['rain', 'la pluie'], ['reign', 'le règne, régner'], ['rein', 'la rêne']], [['The queen’s ___ lasted seventy years.', 'reign'], ['Hold the ___ tightly when you ride.', 'rein'], ['Take an umbrella: it looks like ___.', 'rain']]],
    [74, [['cereal', 'les céréales'], ['serial', 'en série, le feuilleton']], [['I have ___ with milk for breakfast.', 'cereal'], ['Each phone has a ___ number.', 'serial']]],
    [75, [['practice', 'l’entraînement (nom)'], ['practise', 's’entraîner (verbe)']], [['I ___ the piano every day.', 'practise'], ['Football ___ is on Tuesday.', 'practice']]],
    [76, [['morning', 'le matin'], ['mourning', 'le deuil']], [['The whole town was in ___ after the accident.', 'mourning'], ['I get up early in the ___.', 'morning']]],
    [78, [['principal', 'principal, le directeur'], ['principle', 'le principe']], [['Honesty is an important ___.', 'principle'], ['The ___ reason was the cost.', 'principal']]],
    [78, [['storey', 'l’étage'], ['story', 'l’histoire']], [['They live in a three-___ house.', 'storey'], ['Tell me a ___ before bed.', 'story']]],
    [80, [['licence', 'le permis (nom)'], ['license', 'autoriser (verbe)']], [['You need a ___ to drive a car.', 'licence'], ['The council will ___ the new café to sell drinks.', 'license']]],
    [80, [['compliment', 'le compliment'], ['complement', 'le complément']], [['She paid me a lovely ___.', 'compliment'], ['The wine is a perfect ___ to the meal.', 'complement']]],
    [82, [['stationary', 'immobile, à l’arrêt'], ['stationery', 'les fournitures de bureau']], [['The bus was ___ at the lights.', 'stationary'], ['Pens and paper are in the ___ cupboard.', 'stationery']]],
    [85, [['draught', 'le courant d’air'], ['draft', 'le brouillon']], [['Close the window: there’s a ___.', 'draught'], ['This is only the first ___ of my essay.', 'draft']]],
    [85, [['affect', 'influer sur (verbe)'], ['effect', 'l’effet (nom)']], [['The weather can ___ our plans.', 'affect'], ['The medicine had a strange ___.', 'effect']]],
    [90, [['council', 'le conseil (assemblée)'], ['counsel', 'le conseil (avis), l’avocat']], [['The town ___ meets every month.', 'council'], ['He sought ___ from a lawyer.', 'counsel']]],
    [90, [['altar', 'l’autel'], ['alter', 'modifier']], [['Can you ___ these trousers for me?', 'alter'], ['Candles burned on the ___.', 'altar']]],
    [92, [['born', 'né'], ['borne', 'porté, supporté']], [['She was ___ in 2015.', 'born'], ['The costs will be ___ by the company.', 'borne']]],
    [95, [['discreet', 'discret'], ['discrete', 'distinct, séparé']], [['Please be ___: it’s a secret.', 'discreet'], ['The process has three ___ stages.', 'discrete']]]
  ];
  var api = { GROUPES: GROUPES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisHomophones = api;
})(this);
