// Mini-jeux « Former des phrases » en français et en anglais (demande de l'utilisateur du 20/12/2026).
// Repris de l'exercice « Remettre les mots dans l'ordre » de l'Aventure (français : js/grammaire.js, js/grammaire-carte.js ;
// anglais : js/anglais-phrases.js) : les mots sont dans des bulles, on les touche pour les placer à la suite dans la phrase ;
// toucher un mot placé le renvoie parmi les bulles. Un bouton 🔊 dit la phrase à former (elle est aussi dite toute seule au début).
// Partie (choix de l'utilisateur du 20/12/2026) : niveau de 1 à 10 au choix, 5 phrases, 3 essais par phrase, puis la phrase est montrée ;
// fin = phrases bien formées (3 sur 5 pour gagner) et 10 étoiles, comme « Spelling Bee ».
// Niveaux : français = banque écrite à la main (HYPOTHÈSE, à relire par l'utilisateur) de 12 phrases par niveau, de 3 mots (niveau 1) à
// 13-15 mots (niveau 10) ; anglais = les phrases de js/anglais-phrases.js (échelle 1 à 100), le niveau N prenant celles des niveaux
// (N-1)×10+1 à N×10 de l'Aventure.
// Le mode Mini-jeux (js/minijeux.js) lance chaque jeu : window.MJPhrasesFrancais / window.MJPhrasesAnglais .monter(hote, { profil, fini(gagne, ligneHtml) }) → { detruire() }.
(function (racine) {
  'use strict';

  var NB = 5, ESSAIS = 3, NIVEAUX = 10;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function melanger(l) { var a = l.slice(), j, t; for (var i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Espace insécable avant ? ! : ; (typographie française) : la ponctuation reste collée à son mot, dans la même bulle.
  function typo(s) { return s.replace(/ ([?!:;])/g, '\u00a0$1'); }

  // ---------- Banque française : 12 phrases par niveau (10 niveaux) ----------
  var FR = [
    // 1 : 3 mots
    ['Le chat dort.', 'Le chien court.', 'Maman est là.', 'La lune brille.', 'Papa conduit vite.', 'Tom joue dehors.', 'Le bébé rit.',
      'L’oiseau chante bien.', 'Il fait beau.', 'Léa dessine beaucoup.', 'La soupe fume.', 'Le soleil brille.'],
    // 2 : 4 mots
    ['Le petit chat dort.', 'Léa mange une pomme.', 'Papa lit le journal.', 'Le chien aboie fort.', 'Nous jouons au ballon.', 'Tom range ses jouets.',
      'La fleur est rouge.', 'Ma sœur chante bien.', 'Il pleut ce matin.', 'Les enfants jouent dehors.', 'Je bois du lait.', 'Le lapin mange vite.'],
    // 3 : 5 mots
    ['Le gros chien dort dehors.', 'Maman prépare un bon gâteau.', 'Les oiseaux chantent dans l’arbre.', 'Papa range la voiture rouge.',
      'Mon frère joue avec Tom.', 'Nous mangeons une pizza ensemble.', 'La petite fille saute partout.', 'Le soleil brille sur nous.',
      'Léa lit un livre drôle.', 'Ils ont acheté du pain.', 'Les poissons nagent dans l’eau.', 'Tu viens jouer avec moi ?'],
    // 4 : 6 mots
    ['Le petit chat boit du lait.', 'Ma sœur mange une pomme rouge.', 'Le gros chien dort sur l’herbe.', 'Nous allons à l’école en bus.',
      'Les enfants jouent dans la cour.', 'Papa prépare le dîner ce soir.', 'Le vent souffle sur la colline.', 'J’ai perdu mon joli stylo bleu.',
      'Où est ton grand sac bleu ?', 'Les fleurs du jardin sentent bon.', 'Mamie tricote une écharpe très longue.', 'Tom a mangé tout son gâteau.'],
    // 5 : 7 mots
    ['Le petit garçon range ses jouets rouges.', 'Ma grand-mère prépare un gâteau au chocolat.', 'Les enfants courent dans le jardin fleuri.',
      'Nous irons à la plage cet été.', 'Le boulanger vend du bon pain chaud.', 'Pourquoi le ciel est-il si gris aujourd’hui ?',
      'Hier, Léa a joué avec sa cousine.', 'La maîtresse écrit les devoirs au tableau.', 'Le chat noir saute sur la table.',
      'Mon oncle conduit un grand camion bleu.', 'Les hirondelles reviennent chaque année au printemps.', 'Veux-tu un peu de chocolat bien chaud ?'],
    // 6 : 8 mots
    ['Tous les matins, mon père prépare le café.', 'Les élèves de la classe écoutent la maîtresse.', 'Après la pluie, un bel arc-en-ciel apparaît enfin.',
      'Le facteur dépose une lettre dans la boîte.', 'Nous avons ramassé des champignons dans la forêt.', 'Mon petit frère adore jouer avec ses cubes.',
      'Le soir, les étoiles brillent dans le ciel.', 'La fermière donne du grain à ses poules.', 'Le train arrive en gare à huit heures.',
      'Quand il neige, nous construisons un grand bonhomme.', 'Ma tante m’a offert un joli livre d’images.', 'Les pompiers arrivent vite avec leur grande échelle.'],
    // 7 : 9 mots
    ['Pendant les vacances, nous rendrons visite à nos grands-parents.', 'Le vieux pêcheur répare son filet sur le bateau.',
      'Mon cousin apprend à jouer de la guitare électrique.', 'Au printemps, les arbres se couvrent de fleurs roses.',
      'Le chat de la voisine saute par-dessus le mur.', 'Nous avons visité un grand musée avec notre classe.',
      'Ce matin, maman a préparé des crêpes pour nous.', 'Les enfants dessinent des animaux sur le grand tableau.',
      'Le boulanger se lève tôt pour faire le pain.', 'Pour aller à l’école, je prends le même chemin.',
      'Le samedi soir, nous regardons un film en famille.', 'Mon amie Zoé m’a invité à son anniversaire samedi.'],
    // 8 : 10 mots
    ['Le petit renard se cache derrière un gros buisson épineux.', 'Chaque matin, ma voisine promène son chien dans le parc.',
      'Les élèves rangent leurs affaires avant de quitter la classe.', 'Quand il fait très chaud, nous mangeons une glace dehors.',
      'Le jardinier arrose les fleurs pendant que le soleil descend.', 'Dimanche dernier, nous avons pique-niqué au bord de la rivière.',
      'Mon frère répare son vélo avec les outils de papa.', 'Les marins attendent le vent pour partir vers une île.',
      'La maîtresse nous a lu une histoire très drôle hier.', 'Samedi prochain, tous mes cousins viendront dîner à la maison.',
      'Le chat roux guette la souris près du vieux tonneau.', 'Après le dîner, papa nous raconte toujours une belle histoire.'],
    // 9 : 11 à 12 mots
    ['Le facteur traverse le village à vélo pour distribuer le courrier.', 'Les randonneurs fatigués s’arrêtent près du ruisseau pour boire un peu d’eau.',
      'Quand la cloche sonne, les élèves sortent dans la cour en courant.', 'Ma grand-mère cueille des pommes dans son verger et prépare une tarte.',
      'Au bord de la mer, les enfants construisent un château de sable.', 'Pendant que maman prépare le dîner, papa met la table du salon.',
      'Le petit garçon a perdu son ballon rouge dans le grand parc.', 'Hier après-midi, nous sommes allés à la bibliothèque pour emprunter des livres.',
      'Les oiseaux migrateurs quittent le pays en automne pour retrouver la chaleur.', 'Si tu ranges ta chambre avant le dîner, nous irons au cinéma.',
      'Le vieux pêcheur lance son filet dans la rivière et attend patiemment.', 'Notre professeur de musique nous apprend une chanson pour la fête.'],
    // 10 : 13 à 15 mots
    ['Quand j’étais petit, mon grand-père me racontait chaque soir une histoire extraordinaire avant de dormir.',
      'Les explorateurs ont traversé la jungle pendant plusieurs jours avant d’atteindre le sommet.',
      'Le vieux marin raconte une histoire étonnante que personne ne croit vraiment au village.',
      'Parce qu’il pleuvait beaucoup, nous sommes restés à la maison pour jouer aux cartes.',
      'La maîtresse a expliqué aux élèves que les baleines sont de grands mammifères.',
      'Lorsque le soleil se lève, les fermiers sortent leurs vaches dans le grand pré.',
      'Mes parents m’ont promis que nous irions visiter un château fort pendant les prochaines vacances.',
      'Le petit garçon qui habite à côté de chez nous collectionne des cailloux.',
      'Après avoir longtemps cherché dans toute la maison, Léa a enfin retrouvé sa petite clé.',
      'Si le temps le permet, nous organiserons un grand pique-nique dans la forêt.',
      'Les enfants ont écouté attentivement le conte que la bibliothécaire leur a lu ce matin.',
      'Malgré la fatigue, les alpinistes ont continué de grimper jusqu’au sommet de la haute montagne.']
  ].map(function (niveau) { return niveau.map(typo); });

  var NOMS = ['', 'Phrases très courtes', 'Phrases courtes', 'Phrases simples', 'Phrases de tous les jours', 'Phrases plus longues',
    'Phrases détaillées', 'Phrases riches', 'Phrases longues', 'Phrases très longues', 'Phrases expertes'];

  // ---------- Phrases d'un niveau ----------
  // Chaque phrase : { texte, astuce } ; l'astuce (anglais) explique la construction, elle est montrée une fois la phrase réussie.
  function phrasesFrancais(niveau) { return (FR[niveau - 1] || FR[0]).map(function (t) { return { texte: t, astuce: '' }; }); }
  function phrasesAnglais(niveau) {
    var A = racine.AnglaisPhrases, liste = A && A.PHRASES ? A.PHRASES : [];
    var bas = (niveau - 1) * 10 + 1, haut = niveau * 10;
    var dedans = liste.filter(function (e) { return e[0] <= haut && e[1] >= bas; });
    if (dedans.length < NB) { // peu de phrases à ce niveau : on complète avec les plus proches
      var milieu = (bas + haut) / 2;
      var autres = liste.filter(function (e) { return dedans.indexOf(e) < 0; }).sort(function (a, b) {
        return Math.abs((a[0] + a[1]) / 2 - milieu) - Math.abs((b[0] + b[1]) / 2 - milieu);
      });
      dedans = dedans.concat(autres.slice(0, NB - dedans.length));
    }
    return dedans.map(function (e) { return { texte: e[2], astuce: e[4] || '' }; });
  }
  function nbMots(t) { return t.split(' ').length; }
  function ecartMots(liste) {
    var n = liste.map(function (p) { return nbMots(p.texte); }), a = Math.min.apply(null, n), b = Math.max.apply(null, n);
    return a === b ? a + ' mots' : 'de ' + a + ' à ' + b + ' mots';
  }

  // ---------- Fabrique d'un mini-jeu ----------
  // cfg : { id (préfixe des champs), langue ('fr' | 'en'), nom, phrases(niveau), dire(texte) → vrai si la voix a parlé }
  function fabriquer(cfg) {
    var dernier = 1;   // niveau gardé pour « Rejouer »
    var courant = null; // partie en cours (tests)

    function monter(hote, opts) {
      opts = opts || {};
      var vivant = true, p = null, minuterie = null;
      var lang = cfg.langue === 'en' ? ' lang="en"' : '';

      function choix() {
        var h = '<section class="mjh mjh-choix mja-choix"><fieldset class="defi-choix"><legend>Niveau (1 à 10)</legend><div class="packs quiz-niveaux">';
        for (var n = 1; n <= NIVEAUX; n++) h += '<label class="pack"><input type="radio" name="' + cfg.id + '-niveau" value="' + n + '"' + (n === dernier ? ' checked' : '') + '><span>' + n + '</span></label>';
        h += '</div></fieldset><p class="quiz-info" id="' + cfg.id + '-info" role="status"></p><button type="button" class="btn btn-principal" id="' + cfg.id + '-lancer">Valider</button></section>';
        hote.innerHTML = h;
        var niveau = dernier;
        function info() {
          var e = hote.querySelector('#' + cfg.id + '-info');
          if (e) e.textContent = 'Niveau ' + niveau + ' : ' + NOMS[niveau] + ' (' + ecartMots(cfg.phrases(niveau)) + ') · ' + NB + ' phrases à former en écoutant';
        }
        info();
        hote.querySelectorAll('input[name="' + cfg.id + '-niveau"]').forEach(function (r) { r.addEventListener('change', function () { niveau = Number(r.value) || 1; info(); }); });
        hote.querySelector('#' + cfg.id + '-lancer').addEventListener('click', function () { demarrer(niveau); });
      }

      function demarrer(n) {
        dernier = n;
        p = { niveau: n, phrases: melanger(cfg.phrases(n)).slice(0, NB), k: 0, trouves: 0 };
        courant = p;
        phrase();
      }

      // Une phrase : les mots en bulles (mélangés, jamais déjà dans le bon ordre), la phrase en cours en haut.
      function phrase() {
        var f = p.phrases[p.k], mots = f.texte.split(' '), ordre = mots.map(function (m, i) { return i; }), essai = 0;
        do { ordre = melanger(ordre); essai++; } while (essai < 20 && ordre.every(function (k, i) { return mots[k] === mots[i]; }));
        p.mots = mots; p.ordre = ordre; p.pose = []; p.essais = 0; p.verrou = false; p.fini = false;
        var V = racine.Voix, muet = !(V && V.disponible && V.disponible());
        var h = '<section class="mja mjf"><div class="mjh-haut"><span class="mjf-num">Phrase ' + (p.k + 1) + ' / ' + p.phrases.length + '</span>' +
          '<button type="button" class="btn btn-bleu mjf-ecoute">🔊 Écoute la phrase</button>' +
          '<span class="mjf-droite"><span class="mjh-niv">Niveau ' + p.niveau + '</span> · <span class="mjf-essais">Essais : ' + ESSAIS + '</span></span></div>' +
          (muet ? '<p class="mjf-texte"' + lang + '>' + esc(f.texte) + '</p>' : '') + // sans voix sur l'appareil, la phrase s'écrit pour que le jeu reste jouable
          '<div class="mjf-bulles" role="group" aria-label="Mots à placer"></div>' +
          '<div class="mjf-ligne" role="group" aria-label="Ta phrase"></div>' +
          '<p class="mja-retour" role="status"></p>' +
          '<button type="button" class="btn btn-principal mjh-suite mjf-suite" hidden>' + (p.k === p.phrases.length - 1 ? 'Voir mon score' : 'Phrase suivante') + '</button></section>';
        hote.innerHTML = h;
        dessiner();
        cfg.dire(f.texte);
      }

      // Redessine la phrase en cours et les bulles restantes.
      function dessiner() {
        var ligne = hote.querySelector('.mjf-ligne'), bulles = hote.querySelector('.mjf-bulles'), h = '', i;
        for (i = 0; i < p.pose.length; i++) {
          var m = p.mots[p.ordre[p.pose[i]]];
          h += p.fini ? '<span class="mjf-bulle posee"' + lang + '>' + esc(m) + '</span>'
            : '<button type="button" class="mjf-bulle posee" data-p="' + i + '"' + lang + ' aria-label="Mot ' + esc(m) + ', position ' + (i + 1) + ', toucher pour le retirer">' + esc(m) + '</button>';
        }
        if (p.pose.length < p.mots.length) h += '<span class="mjf-vide" aria-hidden="true"></span>'; // la place du mot suivant
        ligne.innerHTML = h;
        h = '';
        if (!p.fini) p.ordre.forEach(function (k, t) { // phrase finie : plus de bulles, la place sert au message
          var pris = p.pose.indexOf(t) >= 0;
          h += pris ? '<span class="mjf-bulle trou" aria-hidden="true"' + lang + '>' + esc(p.mots[k]) + '</span>'
            : '<button type="button" class="mjf-bulle" data-t="' + t + '"' + lang + ' aria-label="Placer le mot ' + esc(p.mots[k]) + '"' + (p.verrou ? ' disabled' : '') + '>' + esc(p.mots[k]) + '</button>';
        });
        bulles.innerHTML = h;
      }

      function poser(t) {
        if (!p || !vivant || p.verrou || p.pose.indexOf(t) >= 0) return;
        p.pose.push(t);
        dessiner();
        if (p.pose.length === p.mots.length) verifier();
      }
      function retirer(i) {
        if (!p || !vivant || p.verrou || p.fini || i < 0 || i >= p.pose.length) return;
        p.pose.splice(i, 1);
        dessiner();
        var b = hote.querySelector('.mjf-bulle[data-t]'); if (b) b.focus({ preventScroll: true });
      }
      function verifier() {
        var f = p.phrases[p.k], ecrit = p.pose.map(function (t) { return p.mots[p.ordre[t]]; }).join(' '), r = hote.querySelector('.mja-retour');
        if (ecrit === f.texte) { p.trouves++; finPhrase(true); return; }
        p.essais++;
        hote.querySelector('.mjf-essais').textContent = 'Essais : ' + (ESSAIS - p.essais);
        if (p.essais >= ESSAIS) { finPhrase(false); return; }
        p.verrou = true;
        var l = hote.querySelector('.mjf-ligne'); l.classList.add('secoue');
        hote.querySelectorAll('.mjf-bulle[data-t]').forEach(function (b) { b.disabled = true; });
        r.className = 'mja-retour faux'; r.textContent = 'Pas tout à fait : écoute encore et réessaie.';
        minuterie = setTimeout(function () {
          minuterie = null; if (!p || !vivant) return;
          l.classList.remove('secoue'); r.className = 'mja-retour'; r.textContent = '';
          p.pose = []; p.verrou = false; dessiner();
        }, 700);
      }
      function finPhrase(juste) {
        var f = p.phrases[p.k], r = hote.querySelector('.mja-retour');
        p.verrou = true; p.fini = true;
        if (!juste) p.pose = p.mots.map(function (m, i) { return p.ordre.indexOf(i); }); // la bonne phrase est montrée
        dessiner();
        hote.querySelectorAll('.mjf-bulle[data-t]').forEach(function (b) { b.disabled = true; });
        hote.querySelector('.mjf-ligne').classList.add(juste ? 'juste' : 'montre');
        r.className = 'mja-retour ' + (juste ? 'juste' : 'faux');
        // La phrase est déjà montrée dans la ligne ; ici seulement un mot gentil et, en anglais, l'astuce sur la construction.
        r.innerHTML = (juste ? 'Bravo !' : 'Voici la bonne phrase.') + '<span class="visually-hidden"' + lang + '> ' + esc(f.texte) + '</span>' + (f.astuce ? ' ' + esc(f.astuce) : '');
        cfg.dire(f.texte);
        var s = hote.querySelector('.mjf-suite'); s.hidden = false; s.focus({ preventScroll: true });
      }
      function suite() {
        if (!p || !vivant) return;
        p.k++;
        if (p.k < p.phrases.length) { phrase(); return; }
        var fin = p; p = null; courant = null;
        var ligne = '<span class="quiz-contexte">' + esc(cfg.nom) + ' › niveau ' + fin.niveau + ' : ' + esc(NOMS[fin.niveau]) + '</span><br>Phrases bien formées : <strong class="quiz-score">' + fin.trouves + ' / ' + fin.phrases.length + '</strong>';
        if (opts.fini) opts.fini(fin.trouves * 2 >= fin.phrases.length, ligne);
      }

      hote.addEventListener('click', function (e) {
        var b = e.target.closest('.mjf-bulle[data-t]'), q = e.target.closest('.mjf-bulle[data-p]');
        if (b && hote.contains(b)) poser(Number(b.dataset.t));
        else if (q && hote.contains(q)) retirer(Number(q.dataset.p));
        else if (e.target.closest('.mjf-ecoute') && p) cfg.dire(p.phrases[p.k].texte);
        else if (e.target.closest('.mjf-suite')) suite();
      });
      choix();
      return { detruire: function () { vivant = false; p = null; courant = null; if (minuterie) clearTimeout(minuterie); if (racine.Voix && racine.Voix.taire) racine.Voix.taire(); } };
    }

    return { monter: monter, courant: function () { return courant; }, NB: NB, ESSAIS: ESSAIS, phrases: cfg.phrases }; // courant() : pour les tests
  }

  racine.MJPhrasesFrancais = fabriquer({
    id: 'mjpf', langue: 'fr', nom: 'Former des phrases',
    phrases: phrasesFrancais,
    dire: function (t) { var V = racine.Voix; return !!(V && V.lire && V.disponible() && (V.lire(t), true)); }
  });
  racine.MJPhrasesAnglais = fabriquer({
    id: 'mjpe', langue: 'en', nom: 'Former des phrases',
    phrases: phrasesAnglais,
    dire: function (t) { var V = racine.Voix; return !!(V && V.direAnglais && V.direAnglais(t)); }
  });
  racine.MJPhrasesDonnees = { FR: FR, NOMS: NOMS, NB: NB, ESSAIS: ESSAIS, phrasesFrancais: phrasesFrancais, phrasesAnglais: phrasesAnglais };
})(typeof window !== 'undefined' ? window : globalThis);
