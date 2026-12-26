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
})(window);
