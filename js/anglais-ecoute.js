// Anglais, sous-matière « Écoute » : les 4 formats qui s'ajoutent à « J'entends → je touche l'image » (v11.41 ; demande de
// l'utilisateur du 10/12/2026). Module sans interface : dans la page (window.AnglaisEcoute) et dans les tests Node.
// La voix anglaise (en-GB) dit le texte ; il n'est JAMAIS écrit avant la réponse (sauf « Le mot qui manque », où la phrase est
// écrite avec un trou et la voix dit la phrase complète). Formats : son-traduction (Q), son-vf (Q, Vrai / Faux), dialogue (Q),
// mot-manquant (Q).
//
// Échelle des niveaux (HYPOTHÈSE de Claude, à valider par l'utilisateur ; paliers du doc « anglais-structure ») :
//   5-25 phrases très courtes (I like…, It is…, présent simple) · 20-45 vie quotidienne, passé simple, futur · 40-65 phrases
//   plus longues, present perfect, conditionnel simple · 60-80 phrases à plusieurs idées, temps variés · 80-100 expressions,
//   nuances, implicite.
// Les textes sont écrits à la main (anglais britannique). Chaque entrée commence par [niveau min, niveau max, …].
(function (racine) {
  'use strict';

  var alea = Math.random;
  function auHasard(t) { return t[Math.floor(alea() * t.length)]; }
  function melanger(t) {
    var r = t.slice();
    for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(alea() * (i + 1)); var x = r[i]; r[i] = r[j]; r[j] = x; }
    return r;
  }

  // ---------- Phrase entendue → traduction : [min, max, phrase anglaise, traduction, [3 traductions fausses]] ----------
  var TRADUCTION = [
    [10, 25, 'I like apples.', 'J’aime les pommes.', ['Je mange une pomme.', 'Je n’aime pas les pommes.', 'Il aime les pommes.']],
    [10, 25, 'The cat is under the table.', 'Le chat est sous la table.', ['Le chat est sur la table.', 'Le chien est sous la table.', 'Le chat est derrière la table.']],
    [10, 25, 'She has two brothers.', 'Elle a deux frères.', ['Elle a deux sœurs.', 'Il a deux frères.', 'Elle a trois frères.']],
    [10, 25, 'We are at school.', 'Nous sommes à l’école.', ['Nous allons à l’école.', 'Ils sont à l’école.', 'Nous sommes à la maison.']],
    [10, 25, 'Open the door, please.', 'Ouvre la porte, s’il te plaît.', ['Ferme la porte, s’il te plaît.', 'Ouvre la fenêtre, s’il te plaît.', 'La porte est ouverte.']],
    [10, 25, 'My name is Tom.', 'Je m’appelle Tom.', ['Il s’appelle Tom.', 'J’ai Tom.', 'Tom est mon ami.']],
    [10, 25, 'He is eight years old.', 'Il a huit ans.', ['Il a six ans.', 'Elle a huit ans.', 'Il est à huit heures.']],
    [10, 30, 'I do not like fish.', 'Je n’aime pas le poisson.', ['J’aime le poisson.', 'Je ne mange pas de viande.', 'Il n’aime pas le poisson.']],
    [10, 30, 'The bus is late today.', 'Le bus est en retard aujourd’hui.', ['Le bus est en avance aujourd’hui.', 'Le train est en retard aujourd’hui.', 'Le bus était en retard hier.']],
    [15, 35, 'Can you help me, please?', 'Peux-tu m’aider, s’il te plaît ?', ['Veux-tu venir, s’il te plaît ?', 'Je peux t’aider.', 'Peux-tu m’appeler plus tard ?']],
    [15, 35, 'It is raining, so I take my umbrella.', 'Il pleut, alors je prends mon parapluie.', ['Il neige, alors je prends mon manteau.', 'Il pleut, alors je reste à la maison.', 'Il ne pleut pas, je prends mon parapluie.']],
    [15, 35, 'They are playing football in the garden.', 'Ils jouent au football dans le jardin.', ['Ils jouent au tennis dans le jardin.', 'Ils jouaient au football hier.', 'Ils regardent le football à la télévision.']],
    [15, 35, 'What time does the film start?', 'À quelle heure commence le film ?', ['Où se passe le film ?', 'À quelle heure finit le film ?', 'Quel film veux-tu voir ?']],
    [15, 35, 'My mother works in a hospital.', 'Ma mère travaille dans un hôpital.', ['Mon père travaille dans un hôpital.', 'Ma mère travaille dans une école.', 'Ma mère est malade à l’hôpital.']],
    [20, 40, 'Yesterday we went to the beach.', 'Hier, nous sommes allés à la plage.', ['Demain, nous irons à la plage.', 'Hier, nous sommes allés à la montagne.', 'Nous allons à la plage tous les jours.']],
    [20, 40, 'I am going to visit my grandparents on Saturday.', 'Je vais rendre visite à mes grands-parents samedi.', ['J’ai rendu visite à mes grands-parents samedi dernier.', 'Je vais rendre visite à mes cousins samedi.', 'Je rends visite à mes grands-parents tous les dimanches.']],
    [20, 40, 'There are three books on the shelf.', 'Il y a trois livres sur l’étagère.', ['Il y a trois livres sur la table.', 'Il y a deux livres sur l’étagère.', 'Il y avait trois livres sur l’étagère.']],
    [20, 40, 'She never eats breakfast.', 'Elle ne prend jamais de petit-déjeuner.', ['Elle prend toujours son petit-déjeuner.', 'Elle ne prend jamais de dîner.', 'Il ne prend jamais de petit-déjeuner.']],
    [25, 45, 'Could you tell me where the station is?', 'Pourriez-vous me dire où est la gare ?', ['Pourriez-vous me dire quand part le train ?', 'Je sais où est la gare.', 'Pourriez-vous m’accompagner à la gare ?']],
    [25, 45, 'I lost my keys, so I could not open the door.', 'J’ai perdu mes clés, donc je n’ai pas pu ouvrir la porte.', ['J’ai trouvé mes clés, donc j’ai ouvert la porte.', 'J’ai perdu mon portable, donc je n’ai pas pu appeler.', 'J’ai oublié mes clés, mais la porte était ouverte.']],
    [25, 45, 'My brother is taller than me.', 'Mon frère est plus grand que moi.', ['Mon frère est plus petit que moi.', 'Mon frère est aussi grand que moi.', 'Ma sœur est plus grande que moi.']],
    [25, 45, 'We had dinner at a restaurant last night.', 'Nous avons dîné au restaurant hier soir.', ['Nous dînerons au restaurant demain soir.', 'Nous avons déjeuné au restaurant hier.', 'Nous dînons chez nous ce soir.']],
    [30, 50, 'If it is sunny tomorrow, we will have a picnic.', 'S’il fait beau demain, nous ferons un pique-nique.', ['S’il faisait beau, nous ferions un pique-nique.', 'S’il pleut demain, nous resterons à la maison.', 'Il faisait beau hier, nous avons fait un pique-nique.']],
    [30, 50, 'I have lived in this town since 2019.', 'J’habite dans cette ville depuis 2019.', ['J’ai habité dans cette ville en 2019.', 'J’habite dans cette ville depuis dix ans.', 'Je vais habiter dans cette ville en 2019.']],
    [30, 50, 'Have you ever been to London?', 'Es-tu déjà allé à Londres ?', ['Vas-tu aller à Londres ?', 'Es-tu allé à Londres hier ?', 'Habites-tu à Londres ?']],
    [35, 55, 'He asked me if I wanted to come with him.', 'Il m’a demandé si je voulais venir avec lui.', ['Il m’a demandé de venir avec lui demain.', 'Il m’a dit qu’il voulait venir avec moi.', 'Il se demande si je viendrai.']],
    [35, 55, 'The film was so boring that I fell asleep.', 'Le film était si ennuyeux que je me suis endormi.', ['Le film était si drôle que j’ai beaucoup ri.', 'Le film était trop long pour moi.', 'Je me suis endormi avant le début du film.']],
    [40, 60, 'You should have told me about the problem earlier.', 'Tu aurais dû me parler du problème plus tôt.', ['Tu devrais me parler du problème demain.', 'Tu m’as parlé du problème trop tard.', 'Tu n’as pas besoin de me parler du problème.']],
    [40, 60, 'I would travel more if I had more money.', 'Je voyagerais plus si j’avais plus d’argent.', ['J’ai voyagé plus parce que j’avais de l’argent.', 'Je voyagerai plus quand j’aurai de l’argent.', 'Je voyage beaucoup parce que j’ai de l’argent.']],
    [45, 65, 'The window was broken by a football.', 'La fenêtre a été cassée par un ballon de football.', ['La fenêtre a cassé le ballon de football.', 'La fenêtre sera réparée par un ouvrier.', 'Un ballon de football est tombé près de la fenêtre.']],
    [45, 65, 'Although it was late, she kept working.', 'Bien qu’il fût tard, elle a continué à travailler.', ['Comme il était tard, elle a arrêté de travailler.', 'Il était tard parce qu’elle travaillait.', 'Elle travaille tard tous les soirs.']],
    [50, 70, 'I am not used to getting up so early.', 'Je n’ai pas l’habitude de me lever si tôt.', ['Je ne veux pas me lever si tôt.', 'Je me lève toujours très tôt.', 'Je n’aime pas me coucher si tard.']],
    [50, 70, 'She has been waiting for the bus for twenty minutes.', 'Elle attend le bus depuis vingt minutes.', ['Elle a attendu le bus pendant vingt minutes hier.', 'Elle attendra le bus vingt minutes.', 'Elle a pris le bus il y a vingt minutes.']],
    [55, 75, 'Had I known about the traffic, I would have left earlier.', 'Si j’avais su pour les embouteillages, je serais parti plus tôt.', ['Si je pars plus tôt, j’éviterai les embouteillages.', 'Je suis parti tôt, mais il y avait des embouteillages.', 'Je sais qu’il y a des embouteillages, alors je pars tôt.']],
    [60, 80, 'The meeting has been put off until next Thursday.', 'La réunion a été repoussée à jeudi prochain.', ['La réunion a été avancée à jeudi prochain.', 'La réunion a eu lieu jeudi dernier.', 'La réunion est annulée définitivement.']],
    [60, 80, 'He pretended not to notice that I was upset.', 'Il a fait semblant de ne pas remarquer que j’étais contrarié.', ['Il n’a pas remarqué que j’étais contrarié.', 'Il a remarqué que j’étais contrarié et m’a consolé.', 'Il était contrarié que je ne remarque rien.']],
    [65, 85, 'Not only did she win the race, but she also broke the record.', 'Non seulement elle a gagné la course, mais elle a aussi battu le record.', ['Elle a perdu la course, mais elle a battu le record.', 'Elle a gagné la course, mais elle n’a pas battu le record.', 'Elle a battu le record l’année précédente.']],
    [70, 90, 'I wish I had paid more attention in class.', 'J’aimerais avoir fait plus attention en classe.', ['Je fais plus attention en classe maintenant.', 'J’aimerais être dans une autre classe.', 'J’ai fait très attention en classe.']],
    [75, 95, 'Hardly had we sat down when the lights went out.', 'À peine nous étions-nous assis que les lumières se sont éteintes.', ['Nous nous sommes assis après que les lumières se sont éteintes.', 'Nous sommes restés debout quand les lumières se sont éteintes.', 'Les lumières ne s’éteignent presque jamais.']],
    [80, 100, 'She is under the weather, so she will not be coming in today.', 'Elle est patraque, donc elle ne viendra pas aujourd’hui.', ['Elle est sous la pluie, donc elle viendra en retard.', 'Elle est en colère, donc elle ne viendra pas.', 'Elle est en vacances, donc elle viendra demain.']],
    [80, 100, 'It is no use crying over spilt milk.', 'Ça ne sert à rien de pleurer sur le lait renversé : ce qui est fait est fait.', ['Il ne faut jamais gaspiller de nourriture.', 'Les enfants ne devraient pas pleurer pour du lait.', 'Il vaut mieux prévenir que guérir.']],
    [85, 100, 'Little did he know that the surprise party was for him.', 'Il était loin de se douter que la fête surprise était pour lui.', ['Il savait très bien que la fête était pour lui.', 'Il connaissait peu de monde à la fête.', 'Il a organisé la fête surprise pour un ami.']],
    [90, 100, 'Were it not for your help, we would never have finished on time.', 'Sans ton aide, nous n’aurions jamais terminé à temps.', ['Grâce à ton aide, nous avons terminé en avance.', 'Si tu nous aides, nous terminerons à temps.', 'Nous n’avons pas fini à temps malgré ton aide.']]
  ];

  // ---------- Vrai ou faux : [min, max, phrase anglaise entendue, phrase française VRAIE (traduction), phrase française FAUSSE] ----------
  // La voix dit la phrase anglaise ; la carte écrit une phrase en français : vrai si elle dit la même chose que ce qu'on a entendu.
  var VRAI_FAUX = [
    [5, 25, 'The sky is blue.', 'Le ciel est bleu.', 'Le ciel est vert.'],
    [5, 25, 'I have a dog.', 'J’ai un chien.', 'J’ai un chat.'],
    [5, 25, 'She is happy.', 'Elle est contente.', 'Elle est triste.'],
    [5, 25, 'It is Monday today.', 'Aujourd’hui, c’est lundi.', 'Aujourd’hui, c’est dimanche.'],
    [5, 25, 'The apple is red.', 'La pomme est rouge.', 'La pomme est jaune.'],
    [5, 25, 'We have four chairs.', 'Nous avons quatre chaises.', 'Nous avons six chaises.'],
    [5, 25, 'He drinks milk.', 'Il boit du lait.', 'Il boit du jus d’orange.'],
    [5, 25, 'The bird can fly.', 'L’oiseau peut voler.', 'L’oiseau peut nager.'],
    [10, 30, 'My father is a teacher.', 'Mon père est professeur.', 'Mon père est médecin.'],
    [10, 30, 'The shop opens at nine.', 'Le magasin ouvre à neuf heures.', 'Le magasin ferme à neuf heures.'],
    [10, 30, 'There is a cat on the sofa.', 'Il y a un chat sur le canapé.', 'Il y a un chat sous le canapé.'],
    [10, 30, 'It is cold and snowy today.', 'Il fait froid et il neige aujourd’hui.', 'Il fait chaud et ensoleillé aujourd’hui.'],
    [10, 30, 'I get up at seven o’clock.', 'Je me lève à sept heures.', 'Je me couche à sept heures.'],
    [10, 30, 'The children are in the park.', 'Les enfants sont dans le parc.', 'Les enfants sont à la piscine.'],
    [15, 40, 'Anna likes swimming but she does not like running.', 'Anna aime nager mais elle n’aime pas courir.', 'Anna aime courir mais elle n’aime pas nager.'],
    [15, 40, 'We are going to the cinema tomorrow.', 'Nous allons au cinéma demain.', 'Nous sommes allés au cinéma hier.'],
    [15, 40, 'He was ill, so he stayed in bed.', 'Il était malade, alors il est resté au lit.', 'Il était malade, alors il est allé courir.'],
    [15, 40, 'The train to Leeds leaves at half past ten.', 'Le train pour Leeds part à dix heures et demie.', 'Le train pour Leeds part à onze heures et demie.'],
    [20, 45, 'I bought a new bike last week.', 'J’ai acheté un nouveau vélo la semaine dernière.', 'J’achèterai un nouveau vélo la semaine prochaine.'],
    [20, 45, 'My sister is older than me.', 'Ma sœur est plus âgée que moi.', 'Ma sœur est plus jeune que moi.'],
    [20, 45, 'The museum is closed on Mondays.', 'Le musée est fermé le lundi.', 'Le musée est ouvert le lundi.'],
    [25, 50, 'She has lived in Paris for three years.', 'Elle habite à Paris depuis trois ans.', 'Elle habite à Paris depuis treize ans.'],
    [25, 50, 'They missed the bus, so they walked home.', 'Ils ont raté le bus, alors ils sont rentrés à pied.', 'Ils ont raté le bus, alors ils ont pris un taxi.'],
    [30, 55, 'If you heat ice, it melts.', 'Si on chauffe de la glace, elle fond.', 'Si on chauffe de la glace, elle gèle.'],
    [30, 55, 'I will call you as soon as I arrive.', 'Je t’appellerai dès que j’arriverai.', 'Je t’ai appelé dès que je suis arrivé.'],
    [40, 65, 'He said that he had already finished his homework.', 'Il a dit qu’il avait déjà fini ses devoirs.', 'Il a dit qu’il n’avait pas encore commencé ses devoirs.'],
    [40, 65, 'The concert was cancelled because of the storm.', 'Le concert a été annulé à cause de l’orage.', 'Le concert a eu lieu malgré l’orage.'],
    [50, 75, 'Neither of my parents speaks German.', 'Aucun de mes parents ne parle allemand.', 'Mes deux parents parlent allemand.'],
    [50, 75, 'I would have called you if I had had your number.', 'Je t’aurais appelé si j’avais eu ton numéro.', 'Je t’ai appelé parce que j’avais ton numéro.'],
    [60, 85, 'The book, which I borrowed from a friend, was far better than the film.', 'Le livre, que j’ai emprunté à un ami, était bien meilleur que le film.', 'Le livre, que j’ai emprunté à un ami, était bien moins bon que le film.'],
    [70, 90, 'Unless you hurry, you will miss your flight.', 'À moins que tu te dépêches, tu rateras ton vol.', 'Si tu te dépêches, tu rateras ton vol.'],
    [80, 100, 'She barely had time to catch her breath before the next question.', 'Elle avait à peine le temps de reprendre son souffle avant la question suivante.', 'Elle avait tout le temps de se reposer avant la question suivante.'],
    [85, 100, 'Far from being pleased, he was furious about the delay.', 'Loin d’être content, il était furieux du retard.', 'Très content, il était ravi du retard.']
  ];

  // ---------- Petit dialogue → question : [min, max, dialogue (répliques séparées par « | »), question, bonne réponse, [3 fausses], explication] ----------
  var DIALOGUE = [
    [20, 40, 'Hi, Sam! Are you coming to the party? | I would love to, but I have to look after my little sister.', 'Pourquoi Sam ne vient-il pas à la fête ?', 'Il doit garder sa petite sœur.', ['Il est malade.', 'Il travaille.', 'Il n’aime pas les fêtes.'], 'Sam dit qu’il doit garder sa petite sœur (look after = s’occuper de).'],
    [20, 40, 'Excuse me, how much is this T-shirt? | It is twelve pounds. | Oh, that is cheap. I will take it.', 'Que fait le client ?', 'Il achète le T-shirt.', ['Il trouve le T-shirt trop cher.', 'Il rend le T-shirt.', 'Il demande une autre taille.'], 'Le T-shirt coûte douze livres : « cheap » (pas cher), donc « I will take it » (je le prends).'],
    [20, 40, 'What would you like to drink? | A glass of orange juice, please. | And for you? | Just water, thanks.', 'Que boit la deuxième personne ?', 'De l’eau.', ['Du jus d’orange.', 'Du thé.', 'Du lait.'], 'La première personne prend du jus d’orange ; la deuxième, « just water » (juste de l’eau).'],
    [20, 40, 'Is there a bank near here? | Yes, go straight on and turn left at the traffic lights. It is next to the post office.', 'Où est la banque ?', 'Tout droit, puis à gauche aux feux, à côté de la poste.', ['Tout droit, puis à droite, à côté de la poste.', 'À gauche tout de suite, en face de la poste.', 'Derrière la poste, à droite des feux.'], 'Straight on = tout droit, turn left = tournez à gauche, next to = à côté de.'],
    [25, 45, 'You look tired, Mum. | I know. I did not sleep well last night. | Why not? | The neighbours had a party.', 'Pourquoi la maman est-elle fatiguée ?', 'Les voisins ont fait la fête.', ['Elle a beaucoup travaillé.', 'Elle est malade.', 'Elle a regardé un film.'], 'Elle n’a pas bien dormi parce que les voisins avaient une fête (party).'],
    [25, 45, 'What are you doing this weekend? | I am going to visit my cousins in Bristol. We are going to play tennis. | Sounds great!', 'Que fera la personne ce week-end ?', 'Elle ira voir ses cousins et jouera au tennis.', ['Elle restera chez elle.', 'Elle ira à Bristol voir un film.', 'Elle jouera au tennis avec ses amis à l’école.'], 'Visit my cousins in Bristol + play tennis.'],
    [25, 45, 'Hello, I would like to book a table for four people. | For what time? | Half past seven, on Friday. | I am sorry, we are full on Friday. How about Saturday?', 'Pourquoi le restaurant propose-t-il samedi ?', 'Il est complet le vendredi.', ['Il est fermé le week-end.', 'Il n’a plus de tables pour quatre le samedi.', 'Il ouvre seulement le samedi.'], '« We are full on Friday » : complet vendredi, donc il propose samedi.'],
    [30, 50, 'Why are you wearing a coat? It is warm today. | I have a cold, and I feel freezing. | You should go home and rest.', 'Que conseille-t-on à la personne ?', 'De rentrer se reposer.', ['De mettre un manteau plus chaud.', 'D’aller chez le médecin tout de suite.', 'De sortir au soleil.'], '« You should go home and rest » = tu devrais rentrer et te reposer.'],
    [30, 50, 'Did you watch the match last night? | No, I missed it. I was at my grandmother’s house. | You missed a great game. We won three–two!', 'Qu’est-ce qui s’est passé hier soir ?', 'L’équipe a gagné trois à deux.', ['L’équipe a perdu trois à deux.', 'Le match a été annulé.', 'Les deux amis ont regardé le match ensemble.'], 'We won three–two = nous avons gagné 3 à 2 ; l’un des deux était chez sa grand-mère.'],
    [30, 50, 'Can I speak to Mr Brown, please? | I am afraid he is out of the office. Can I take a message? | Yes. Please ask him to call me back before five.', 'Que demande la personne qui appelle ?', 'Que M. Brown la rappelle avant cinq heures.', ['De passer au bureau avant cinq heures.', 'De laisser un message à M. Brown demain.', 'D’annuler le rendez-vous de cinq heures.'], 'Call me back = rappelez-moi ; before five = avant cinq heures.'],
    [35, 55, 'I have lost my phone. | When did you last use it? | At lunch, in the canteen. | Let us go and look there. | Wait, it is in my bag!', 'Où était le téléphone ?', 'Dans le sac de la personne.', ['À la cantine.', 'Chez un ami.', 'Dans la poche d’un manteau.'], 'Il le cherchait à la cantine, mais « it is in my bag » : il est dans mon sac.'],
    [35, 55, 'Shall we take the train or drive? | The train is quicker, but it is more expensive. | I think we should drive. We can save money. | Fine, but you are driving!', 'Comment vont-ils voyager ?', 'En voiture, pour économiser.', ['En train, parce que c’est plus rapide.', 'En bus, parce que c’est moins cher.', 'À pied.'], 'Le train est plus rapide mais plus cher ; ils choisissent la voiture pour économiser (save money).'],
    [40, 60, 'How was your interview? | Not bad, but I was nervous. They asked me why I wanted the job. | And what did you say? | That I love working with children.', 'Qu’a répondu la personne à la question sur son choix de travail ?', 'Qu’elle adore travailler avec des enfants.', ['Qu’elle avait besoin d’argent.', 'Qu’elle voulait voyager.', 'Qu’elle ne savait pas.'], '« I love working with children » : j’adore travailler avec des enfants.'],
    [40, 60, 'I am thinking of joining a gym. | Really? You hate exercise! | I know, but my doctor says I need to be more active. | Then try swimming. It is more fun.', 'Que propose le deuxième interlocuteur ?', 'De faire de la natation.', ['De s’inscrire dans une salle de sport.', 'De changer de médecin.', 'D’arrêter le sport.'], 'Il conseille « swimming » (la natation), plus amusante que la salle de sport.'],
    [40, 60, 'The film starts at eight. | I thought it started at half past seven! | No, that is when the doors open. | Then we have plenty of time.', 'À quelle heure commence le film ?', 'À huit heures.', ['À sept heures et demie.', 'À huit heures et demie.', 'À sept heures.'], 'Sept heures et demie : ouverture des portes ; le film commence à huit heures.'],
    [45, 65, 'Would you mind opening the window? | Not at all. It is quite stuffy in here. | Thanks. Oh, and could you turn the heating down too? | Of course.', 'Que demande la personne ?', 'D’ouvrir la fenêtre et de baisser le chauffage.', ['De fermer la fenêtre et d’éteindre la lumière.', 'D’ouvrir la porte et de monter le chauffage.', 'De changer de pièce.'], 'Open the window = ouvrir la fenêtre ; turn the heating down = baisser le chauffage.'],
    [50, 70, 'I am sorry I am late. The trains were delayed again. | That is the third time this week! | I know. I have decided to cycle to work from now on. | Good idea, as long as it does not rain.', 'Que va faire la personne à l’avenir ?', 'Aller au travail à vélo.', ['Prendre un taxi.', 'Partir plus tôt en train.', 'Changer de travail.'], '« I have decided to cycle to work » : j’ai décidé d’aller travailler à vélo.'],
    [50, 70, 'Did you enjoy the exhibition? | Honestly, I expected more. The paintings were fine, but the tickets were far too expensive. | I agree. I would not go again.', 'Que pensent les deux personnes de l’exposition ?', 'Elles sont déçues, surtout par le prix.', ['Elles l’ont adorée et veulent y retourner.', 'Elles l’ont trouvée trop courte.', 'Elles n’y sont pas allées.'], 'I expected more = je m’attendais à mieux ; tickets too expensive ; would not go again.'],
    [55, 75, 'The manager wants the report by Friday. | But that is impossible! I still have not got the figures from the sales team. | I will chase them up this afternoon. | Thanks, that would be a huge help.', 'Quel est le problème ?', 'Le rapport est demandé pour vendredi mais les chiffres manquent.', ['Le rapport est déjà fini mais perdu.', 'Le directeur est absent jusqu’à vendredi.', 'L’équipe des ventes a refusé de travailler.'], 'Il manque les chiffres de l’équipe des ventes ; l’autre personne va les relancer (chase them up).'],
    [60, 80, 'I would have come earlier, but my flight was cancelled. | What a nightmare! How did you get here in the end? | I had to rent a car and drive through the night. | You must be exhausted.', 'Comment la personne est-elle arrivée ?', 'En voiture de location, après l’annulation de son vol.', ['En avion, avec retard.', 'En train de nuit.', 'Un ami est venu la chercher.'], 'Vol annulé → location d’une voiture et route de nuit.'],
    [60, 80, 'Do you think we should accept their offer? | It is tempting, but I am not sure it is as generous as it sounds. | What do you mean? | The salary is higher, but we would lose some of our holidays.', 'Pourquoi hésite-t-on à accepter l’offre ?', 'Le salaire est plus haut mais il y aurait moins de congés.', ['Le salaire est plus bas.', 'L’entreprise est trop loin.', 'L’offre expire demain.'], 'Higher salary, but fewer holidays : il y a un inconvénient caché.'],
    [70, 90, 'I could not help overhearing your conversation. | Oh, I am sorry. Were we talking too loudly? | Not at all. It is just that I know the area very well and I might be able to help. | That is extremely kind of you.', 'Que fait la personne qui intervient ?', 'Elle propose son aide parce qu’elle connaît bien la région.', ['Elle se plaint du bruit.', 'Elle demande de l’argent.', 'Elle dit qu’elle ne connaît pas la région.'], '« I know the area very well and I might be able to help » : elle propose son aide.'],
    [80, 100, 'Honestly, I am at the end of my tether with this project. | Do not give up now. We are nearly there. | Easy for you to say. You have not been working late every night. | Fair enough. Let me take the next shift, and you get some rest.', 'Que propose la deuxième personne à la fin ?', 'De prendre le prochain tour pour que l’autre se repose.', ['D’abandonner le projet.', 'De demander plus de temps au directeur.', 'De travailler ensemble toute la nuit.'], 'At the end of my tether = à bout de nerfs ; l’autre propose de prendre la prochaine tâche (shift).'],
    [85, 100, 'I was rather hoping you would say that. | You were? I thought you would be against the idea. | Quite the contrary. I have been meaning to suggest it myself for weeks. | Then we are in agreement.', 'Que pensait la première personne de l’idée ?', 'Elle la soutenait déjà depuis longtemps.', ['Elle y était opposée.', 'Elle l’avait oubliée.', 'Elle ne la comprenait pas.'], '« Quite the contrary » : bien au contraire ; elle voulait elle-même proposer l’idée.']
  ];

  // ---------- Le mot qui manque : [min, max, phrase avec ___ (la voix dit la phrase complète), mot juste, [3 mots faux], explication] ----------
  // Les mots faux ne sonnent jamais comme le mot juste (jamais deux homophones) : c'est ce qu'on entend qui décide.
  var MANQUE = [
    [15, 35, 'I drink a glass of ___ every morning.', 'milk', ['bread', 'books', 'butter'], 'milk = lait.'],
    [15, 35, 'The ___ is shining and the sky is blue.', 'sun', ['moon', 'rain', 'wind'], 'sun = soleil.'],
    [15, 35, 'My brother plays the ___ in a band.', 'guitar', ['garden', 'ticket', 'window'], 'guitar = guitare.'],
    [15, 35, 'We go to school by ___.', 'bus', ['bed', 'bag', 'box'], 'bus = autobus.'],
    [15, 35, 'Please close the ___ ; it is cold.', 'window', ['water', 'wallet', 'winter'], 'window = fenêtre.'],
    [15, 35, 'I am hungry. Let us have some ___.', 'lunch', ['light', 'leaves', 'ladders'], 'lunch = déjeuner.'],
    [15, 35, 'She wears a red ___ on her head.', 'hat', ['hand', 'house', 'horse'], 'hat = chapeau.'],
    [15, 35, 'It is very ___ today, so I wear a coat.', 'cold', ['cool', 'cake', 'cat'], 'cold = froid.'],
    [20, 40, 'Our teacher gives us a lot of ___ every week.', 'homework', ['housework', 'holidays', 'hobbies'], 'homework = devoirs.'],
    [20, 40, 'Could you ___ me the way to the station?', 'show', ['sow', 'shop', 'shout'], 'show = montrer.'],
    [20, 40, 'I usually ___ my teeth before I go to bed.', 'brush', ['bring', 'break', 'bruise'], 'brush = brosser.'],
    [20, 40, 'The shop is ___ the corner of the street.', 'on', ['in', 'at', 'of'], '« on the corner » = au coin.'],
    [20, 40, 'Yesterday I ___ a letter to my aunt.', 'wrote', ['write', 'written', 'wrapped'], 'wrote = passé de write.'],
    [25, 45, 'We were late because there was a lot of ___ on the road.', 'traffic', ['trouble', 'trains', 'treasure'], 'traffic = circulation.'],
    [25, 45, 'Can you ___ the dog while I am away?', 'look after', ['look for', 'look at', 'look up'], 'look after = s’occuper de.'],
    [25, 45, 'He is ___ than his sister, but she is faster.', 'stronger', ['strong', 'strongest', 'string'], 'stronger = plus fort (comparatif).'],
    [25, 45, 'I have never ___ sushi before.', 'tried', ['tired', 'trying', 'trade'], 'tried = goûté / essayé.'],
    [30, 50, 'She is afraid ___ spiders.', 'of', ['off', 'for', 'at'], 'afraid of = avoir peur de.'],
    [30, 50, 'If I ___ rich, I would buy a big house.', 'were', ['was', 'am', 'will be'], 'If I were… : conditionnel.'],
    [30, 50, 'Please ___ the lights when you leave the room.', 'turn off', ['turn on', 'turn up', 'turn into'], 'turn off = éteindre.'],
    [30, 50, 'The film was so ___ that everybody cried.', 'sad', ['said', 'sat', 'sand'], 'sad = triste.'],
    [35, 55, 'I am looking forward to ___ you next week.', 'seeing', ['see', 'seen', 'saw'], 'look forward to + -ing.'],
    [35, 55, 'It was ___ expensive for us to buy.', 'too', ['so', 'enough', 'much'], 'too expensive = trop cher.'],
    [35, 55, 'He suggested ___ a walk after dinner.', 'taking', ['take', 'to take', 'took'], 'suggest + -ing.'],
    [40, 60, 'You must ___ your passport at the airport.', 'show', ['share', 'shine', 'shape'], 'show = montrer, présenter.'],
    [40, 60, 'The weather forecast says it will ___ all weekend.', 'rain', ['ring', 'rest', 'rise'], 'rain = pleuvoir.'],
    [40, 60, 'I ___ my homework by the time my mother came home.', 'had finished', ['have finished', 'finish', 'will finish'], 'past perfect : avant un autre moment du passé.'],
    [40, 60, 'We missed the train, so we had to ___ for the next one.', 'wait', ['weigh', 'wear', 'walk'], 'wait for = attendre.'],
    [45, 65, 'The thief was ___ by the police last night.', 'arrested', ['arrived', 'attacked', 'asked'], 'arrested = arrêté.'],
    [45, 65, 'I do not mind ___ early if the work is interesting.', 'getting up', ['get up', 'to get up', 'got up'], 'mind + -ing.'],
    [45, 65, 'She asked me ___ I had finished the report.', 'whether', ['which', 'what', 'where'], 'whether = si (question indirecte).'],
    [50, 70, 'He apologised ___ being late.', 'for', ['of', 'to', 'at'], 'apologise for = s’excuser de.'],
    [50, 70, 'The new law will come into ___ next month.', 'effect', ['effort', 'echo', 'edge'], 'come into effect = entrer en vigueur.'],
    [50, 70, 'I would rather ___ at home tonight.', 'stay', ['stays', 'staying', 'to stay'], 'would rather + base verbale.'],
    [55, 75, 'The company decided to ___ the project because of the cost.', 'abandon', ['absorb', 'adopt', 'admire'], 'abandon = abandonner.'],
    [55, 75, 'She is ___ of the best students in the school.', 'one', ['once', 'none', 'some'], 'one of the best = l’un des meilleurs.'],
    [60, 80, 'Hardly ___ the film started when the power went off.', 'had', ['has', 'did', 'was'], 'Hardly had… when… : à peine… que…'],
    [60, 80, 'We are fed up ___ waiting. Let us go.', 'with', ['to', 'from', 'by'], 'fed up with = en avoir assez de.'],
    [65, 85, 'There is no point ___ about it any more.', 'worrying', ['worry', 'to worry', 'worried'], 'There is no point in + -ing.'],
    [65, 85, 'You have been working all day, so you ___ be exhausted.', 'must', ['can', 'need', 'would'], 'must = déduction : tu dois être épuisé.'],
    [70, 90, 'The scientist was ___ for her discovery.', 'praised', ['proved', 'priced', 'pressed'], 'praised = félicitée.'],
    [70, 90, 'Rarely ___ such a beautiful sunset.', 'have I seen', ['I have seen', 'I seen', 'seen I have'], 'Rarely + inversion (auxiliaire avant le sujet).'],
    [75, 95, 'She is the person ___ I borrowed the book from.', 'whom', ['who’s', 'whose', 'which'], 'whom : complément d’une préposition (from).'],
    [80, 100, 'I would not have told him ___ I known he would be upset.', 'had', ['have', 'would', 'did'], 'Inversion : had I known = if I had known.'],
    [80, 100, 'It is high ___ we left; the last bus goes soon.', 'time', ['tide', 'type', 'town'], 'It is high time + passé : il est grand temps.'],
    [85, 100, 'Despite the heavy rain, the match went ___ as planned.', 'ahead', ['about', 'ago', 'alone'], 'go ahead = avoir lieu / aller de l’avant.'],
    [90, 100, 'Little ___ she know that her friends were planning a surprise.', 'did', ['does', 'had', 'was'], 'Little did she know : inversion avec did.']
  ];

  // Les entrées dont la plage contient le niveau n ; sinon les plus proches (distance minimale à la plage).
  function dist(e, n) { return n < e[0] ? e[0] - n : (n > e[1] ? n - e[1] : 0); }
  function autour(banque, n) {
    var dans = banque.filter(function (e) { return n >= e[0] && n <= e[1]; });
    if (dans.length) return dans;
    var m = Math.min.apply(null, banque.map(function (e) { return dist(e, n); }));
    return banque.filter(function (e) { return dist(e, n) === m; });
  }

  function creer(outils) {
    alea = outils.alea || Math.random;
    function niveauEntre(bas, haut) { return bas + Math.floor(alea() * (haut - bas + 1)); }
    function commun(n, jeu) { return { jeuAnglais: jeu, niveauAnglais: n, sousAnglais: 'ecoute', ecouteAnglais: true, ortho: true }; }

    // ---- Phrase entendue → traduction (Q) ----
    function carteTraduction(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(TRADUCTION, n));
      var c = commun(n, 'ecoute-traduction');
      c.format = 'Q'; c.longues = true;
      c.consigne = 'Écoute la phrase en anglais, puis choisis sa traduction.';
      c.options = melanger([e[3]].concat(e[4])); c.bonne = e[3];
      c.dire = e[2];
      c.explication = 'On entendait : « ' + e[2] + ' » = ' + e[3];
      c.cle = 'en|ecoute-traduction|' + e[2];
      return c;
    }
    // ---- Vrai ou faux (Q à deux boutons) : la phrase française écrite dit-elle ce qu'on a entendu ? ----
    function carteVraiFaux(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(VRAI_FAUX, n));
      var vrai = alea() < 0.5;
      var c = commun(n, 'ecoute-vf');
      c.format = 'Q';
      c.consigne = 'Écoute la phrase en anglais. La phrase écrite dit-elle la même chose ?';
      c.enonce = vrai ? e[3] : e[4];
      c.options = ['Vrai', 'Faux']; c.bonne = vrai ? 'Vrai' : 'Faux';
      c.dire = e[2];
      c.explication = 'On entendait : « ' + e[2] + ' » = ' + e[3] + (vrai ? '' : ' (et non : ' + e[4] + ')');
      c.cle = 'en|ecoute-vf|' + e[2] + '|' + (vrai ? 1 : 0);
      return c;
    }
    // ---- Petit dialogue → question (Q) ----
    function carteDialogue(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(DIALOGUE, n));
      var c = commun(n, 'ecoute-dialogue');
      c.format = 'Q'; c.longues = true;
      c.consigne = 'Écoute le petit dialogue, puis réponds à la question.';
      c.enonce = e[3];
      c.options = melanger([e[4]].concat(e[5])); c.bonne = e[4];
      c.dire = e[2].replace(/ \| /g, ' ');
      c.explication = e[2].replace(/ \| /g, ' — ') + ' → ' + e[6];
      c.cle = 'en|ecoute-dialogue|' + e[2];
      return c;
    }
    // ---- Le mot qui manque (Q, 4 mots anglais) : la phrase est écrite avec un trou, la voix dit la phrase complète ----
    function carteMotManquant(bas, haut) {
      var n = niveauEntre(bas, haut), e = auHasard(autour(MANQUE, n));
      var c = commun(n, 'ecoute-mot-manquant');
      c.format = 'Q'; c.langOptions = 'en';
      c.consigne = 'Écoute la phrase : quel mot manque ?';
      c.phraseAnglaise = e[2];
      c.options = melanger([e[3]].concat(e[4])); c.bonne = e[3];
      c.dire = e[2].replace('___', e[3]);
      c.explication = e[2].replace('___', e[3]) + ' — ' + e[5];
      c.cle = 'en|ecoute-mot-manquant|' + e[2];
      return c;
    }
    return { 'son-traduction': carteTraduction, 'son-vf': carteVraiFaux, dialogue: carteDialogue, 'mot-manquant': carteMotManquant };
  }

  var api = { TRADUCTION: TRADUCTION, VRAI_FAUX: VRAI_FAUX, DIALOGUE: DIALOGUE, MANQUE: MANQUE, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.AnglaisEcoute = api;
})(this);
