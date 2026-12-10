// Lecture à voix haute des cartes (synthèse vocale du navigateur, Web Speech API), sans aucune dépendance.
// v9.5 (demande du 17/11/2026) : un seul point d'entrée, Voix.lire(texte), utilisé par tous les boutons « Écouter »
// (maths, problèmes, français, histoire, géographie, Baby jeux). Avant d'être dit, le texte passe par preparer() :
//  - écritures que les voix lisent mal (× ÷ °C %, « av. J.-C. », siècles et rois en chiffres romains, 50 000…) ;
//  - micro-pauses (« : » devient « … », les mots entre « » sont détachés par des virgules) ;
//  - découpage en phrases, chacune avec son intonation (question un peu plus haute, nombres un peu plus lents).
//    Découper évite aussi la coupure des longues lectures de Chrome (environ 15 s) et le bug des voix Google
//    sous Windows qui s'arrêtent après la première phrase.
// La meilleure voix française de l'appareil est choisie une seule fois (puis gardée en mémoire) : fr-FR d'abord,
// en privilégiant les voix « Natural / Neural » (Microsoft), « Premium / Enhanced » (Apple), puis Google ;
// repli : n'importe quelle voix française, sinon la voix par défaut avec la langue fr-FR demandée.
(function (racine) {
  'use strict';

  var synthese = racine.speechSynthesis;
  var LETTRE = 'A-Za-zÀ-ÖØ-öø-ÿŒœ'; // pour les limites de mots (\b ne connaît pas les accents)

  function disponible() {
    return !!(synthese && racine.SpeechSynthesisUtterance);
  }

  // ---------- Choix de la voix ----------

  // Note d'une voix : 0 = pas française (écartée). Le reste départage les voix françaises.
  function noteVoix(v) {
    var lang = String(v.lang || '').replace('_', '-'), nom = String(v.name || '');
    if (!/^fr\b/i.test(lang)) return 0;
    var n = /^fr-FR$/i.test(lang) ? 100 : 40; // France d'abord, puis Canada, Belgique, Suisse…
    if (/natural|neural|naturelle/i.test(nom)) n += 60;   // Microsoft « Denise Online (Natural) »…
    else if (/premium/i.test(nom)) n += 55;                // Apple, qualité la plus haute
    else if (/enhanced|améliorée?/i.test(nom)) n += 50;    // Apple « Thomas (Enhanced) », « Amélie (améliorée) »
    else if (/google/i.test(nom)) n += 45;                 // Chrome « Google français »
    else if (/microsoft/i.test(nom)) n += 10;              // voix Microsoft classiques (Hortense, Julie, Paul)
    if (/compact|espeak/i.test(nom)) n -= 20;              // voix de dépannage, très robotiques
    if (v.default) n += 2;                                 // à égalité : la voix choisie par le système
    return n;
  }

  var voixRetenue; // undefined = pas encore cherchée ; null = aucune voix française
  function meilleureVoix() {
    if (voixRetenue !== undefined) return voixRetenue;
    var liste = synthese && synthese.getVoices ? synthese.getVoices() : [];
    var meilleure = null, note = 0;
    for (var i = 0; i < liste.length; i++) {
      var n = noteVoix(liste[i]);
      if (n > note) { note = n; meilleure = liste[i]; }
    }
    // Liste encore vide (Chrome la charge après la page) : on ne mémorise rien, on réessaiera.
    if (liste.length) voixRetenue = meilleure;
    return meilleure;
  }

  if (disponible()) {
    // La liste des voix arrive parfois après le chargement (événement « voiceschanged ») : on oublie le choix.
    var oublier = function () { voixRetenue = undefined; voixAnglaise = undefined; };
    if (synthese.addEventListener) synthese.addEventListener('voiceschanged', oublier);
    else synthese.onvoiceschanged = oublier;
    try { synthese.getVoices(); } catch (e) { /* demande anticipée : la voix sera prête au premier clic */ }
  }

  // ---------- Voix anglaise (v11.24, matière Anglais : anglais britannique, choix de l'utilisateur du 10/12/2026) ----------
  // Même barème que la voix française, mais pour l'anglais : en-GB d'abord, puis les autres anglais (US, Australie…).
  // La voix dépend de l'appareil (synthèse vocale du navigateur) ; sans voix anglaise, la langue en-GB est demandée quand même.
  function noteVoixAnglaise(v) {
    var lang = String(v.lang || '').replace('_', '-'), nom = String(v.name || '');
    if (!/^en\b/i.test(lang)) return 0;
    var n = /^en-GB$/i.test(lang) ? 100 : 40;
    if (/natural|neural/i.test(nom)) n += 60;
    else if (/premium/i.test(nom)) n += 55;
    else if (/enhanced/i.test(nom)) n += 50;
    else if (/google/i.test(nom)) n += 45;
    else if (/microsoft/i.test(nom)) n += 10;
    if (/compact|espeak/i.test(nom)) n -= 20;
    if (v.default) n += 2;
    return n;
  }
  var voixAnglaise; // undefined = pas encore cherchée ; null = aucune voix anglaise
  function meilleureVoixAnglaise() {
    if (voixAnglaise !== undefined) return voixAnglaise;
    var liste = synthese && synthese.getVoices ? synthese.getVoices() : [];
    var meilleure = null, note = 0;
    for (var i = 0; i < liste.length; i++) {
      var n = noteVoixAnglaise(liste[i]);
      if (n > note) { note = n; meilleure = liste[i]; }
    }
    if (liste.length) voixAnglaise = meilleure;
    return meilleure;
  }
  // Dit un mot ou une courte phrase en anglais (voix en-GB, vitesse 0,9 : choix du 10/12/2026). Renvoie false si l'appareil
  // ne sait pas lire.
  function direAnglais(texte) {
    if (!disponible()) return false;
    texte = String(texte == null ? '' : texte).trim();
    if (!texte) return false;
    Voix.dernier = texte; Voix.derniereLangue = 'en-GB';
    numeroDire++;
    synthese.cancel();
    if (synthese.paused && synthese.resume) synthese.resume();
    var voix = meilleureVoixAnglaise(), u = new racine.SpeechSynthesisUtterance(texte);
    u.lang = voix && /^en-GB$/i.test(String(voix.lang).replace('_', '-')) ? voix.lang : 'en-GB';
    if (voix) u.voice = voix;
    u.rate = 0.9; u.pitch = 1;
    u.volume = racine.Sons ? racine.Sons.volumeVoix() : 1;
    enCours = [u];
    synthese.speak(u);
    return true;
  }

  // ---------- Préparation du texte (ponctuation et prononciation) ----------

  var ORDINAUX = ['', 'premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième',
    'neuvième', 'dixième', 'onzième', 'douzième', 'treizième', 'quatorzième', 'quinzième', 'seizième', 'dix-septième',
    'dix-huitième', 'dix-neuvième', 'vingtième', 'vingt et unième'];

  // Chiffres romains I à XXXIX (siècles, rois) → nombre ; 0 si ce n'en est pas un.
  function romain(r) {
    var m = /^(X{0,3})(IX|IV|V?I{0,3})$/.exec(r);
    if (!r || !m) return 0;
    var u = { '': 0, I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
    return m[1].length * 10 + u[m[2]];
  }

  // Corrige ce que les voix lisent mal, sans rien changer au sens.
  function prononcer(t) {
    var fin = '(?![' + LETTRE + '’\'])';
    return t
      .replace(/[   ]/g, ' ')                        // espaces insécables → espaces
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1')                       // 50 000 → 50000 (sinon « cinquante… zéro zéro zéro »)
      .replace(/\bav\. J\.-C\./g, 'avant Jésus-Christ')
      .replace(/\bapr\. J\.-C\./g, 'après Jésus-Christ')
      .replace(/\bJ\.-C\./g, 'Jésus-Christ')
      .replace(/(^|[\s(])[−-](?=\d)/g, '$1moins ')                  // −89 → moins 89
      .replace(/ ?°C\b/g, ' degrés')
      .replace(/ ?%/g, ' pour cent')
      .replace(/km²/g, 'kilomètres carrés').replace(/m²/g, 'mètres carrés')
      .replace(/(\d) ?× ?(?=\d)/g, '$1 fois ')
      .replace(/(\d) ?÷ ?(?=\d)/g, '$1 divisé par ')
      .replace(/(\d) ?\+ ?(?=\d)/g, '$1 plus ')
      .replace(/(\d) ?− ?(?=\d)/g, '$1 moins ')
      .replace(/(\d) ?= ?\?/g, '$1 égale combien ?')
      .replace(/(\d) ?= ?(?=\d)/g, '$1 égale ')
      // Ier / Ire : premier, première (François Ier, Ire République).
      .replace(new RegExp('(^|[^' + LETTRE + '])Ier' + fin, 'g'), '$1premier')
      .replace(new RegExp('(^|[^' + LETTRE + '])Ire' + fin, 'g'), '$1première')
      // XIXe siècle, Ve République… → dix-neuvième siècle, cinquième République.
      .replace(new RegExp('(^|[^' + LETTRE + '])([IVX]+)e (?=siècles?|millénaire|République|Empire|Reich|dynastie|croisade|arrondissement)', 'g'),
        function (tout, avant, r) { var n = romain(r); return n && ORDINAUX[n] ? avant + ORDINAUX[n] + ' ' : tout; })
      // Louis XIV, Napoléon III → Louis 14, Napoléon 3 (les voix disent « quatorze », « trois »).
      .replace(new RegExp('([A-ZÉ][' + LETTRE + '-]+) ([IVX]{1,6})' + fin, 'g'),
        function (tout, nom, r) { var n = romain(r); return n ? nom + ' ' + n : tout; })
      // Mots entre guillemets : détachés par de courtes pauses (« la nature du mot, chat, dans la phrase »).
      .replace(/\s*«\s*/g, ', ').replace(/\s*»/g, ',')
      // Deux-points : une pause plus marquée avant ce qui suit ; en fin de phrase, un point.
      .replace(/\s*:\s*$/g, '.')
      .replace(/\s*:\s+/g, '… ')
      // Ménage : espaces et ponctuation en double.
      .replace(/\s+/g, ' ')
      .replace(/^[\s,]+/, '')
      .replace(/,\s*(?=[,.!?…])/g, '')
      .replace(/…\s*,/g, '…')
      .replace(/\s+([,.!?…])/g, '$1')
      .replace(/([!?])\s*\./g, '$1')
      .trim();
  }

  // Découpe une phrase trop longue (plus de 180 signes) à la virgule la plus proche du milieu.
  function couper(phrase) {
    if (phrase.length <= 180) return [phrase];
    var milieu = phrase.length / 2, best = -1;
    for (var i = phrase.indexOf(', '); i >= 0; i = phrase.indexOf(', ', i + 1)) {
      if (best < 0 || Math.abs(i - milieu) < Math.abs(best - milieu)) best = i;
    }
    if (best < 0) return [phrase];
    return couper(phrase.slice(0, best + 1)).concat(couper(phrase.slice(best + 2)));
  }

  // Silences (ms) autour de la cible dite deux fois (« Touche la lettre. B. B. ») : à régler à l'oreille.
  var PAUSE_AVANT_CIBLE = 600;   // entre la consigne et la 1re fois
  var PAUSE_ENTRE_CIBLES = 900;  // entre la 1re et la 2e fois

  // Texte brut → morceaux à dire, chacun avec son intonation : [{ texte, hauteur (pitch), vitesse (rate) }].
  function preparer(texte) {
    var t = prononcer(String(texte == null ? '' : texte));
    if (!t) return [];
    if (!/[.!?…]$/.test(t)) t += '.'; // une fin de phrase : la voix baisse le ton au lieu de rester en suspens
    var phrases = t.match(/[^.!?]+(?:[.!?]+|$)/g) || [t];
    var morceaux = [];
    phrases.forEach(function (p) {
      p = p.trim();
      if (!p || /^[.!?…,]+$/.test(p)) return;
      couper(p).forEach(function (m) { morceaux.push(m); });
    });
    var precedentCourt = false;
    return morceaux.map(function (m, i) {
      // Groupe de lettres seul, en minuscules (« fo. », « fga. ») : dit comme un mot, pas épelé.
      var seul = /^([a-zà-ÿœ]{2,})([.!?…]+)$/.exec(m), court = false;
      if (seul) { court = seul[1].length <= 3; m = groupeLu(seul[1]) + seul[2]; }
      var question = /\?$/.test(m);
      // v11.5 (demande du 03/12/2026) : la lettre, la syllabe ou le son à trouver est dit à part, un peu après la consigne ;
      // sa 2e fois arrive encore un peu plus tard (silence en ms avant ce morceau, voir lire()).
      var tresCourt = court || m.replace(/[.!?…,\s]/g, '').length <= 3;
      var pause = i > 0 && tresCourt ? (precedentCourt ? PAUSE_ENTRE_CIBLES : PAUSE_AVANT_CIBLE) : 0;
      precedentCourt = tresCourt;
      return {
        texte: m,
        pause: pause,
        // Légère variation d'une phrase à l'autre (évite la lecture monotone) ; une question monte un peu.
        hauteur: question ? 1.08 : (i % 2 ? 1.03 : 1),
        // Un peu plus lent que la normale pour les enfants, et encore un peu plus quand il y a des nombres.
        // Un tout petit morceau (« U. », « mi. », « in. ») est une lettre, une syllabe ou un son à faire entendre : plus lent.
        vitesse: court || m.replace(/[.!?…,\s]/g, '').length <= 3 ? 0.7 : /\d/.test(m) ? 0.85 : 0.92
      };
    });
  }


  // ---------- Groupes de lettres (syllabes, mots inventés) ----------
  // v11.1 (demande du 02/12/2026) : une syllabe (« fo ») ou un mot inventé (« fga ») est lu comme un mot, jamais épelé.
  // Les voix épellent les petits mots qu'elles ne connaissent pas (« F, O »). Deux remèdes, appliqués seulement à un morceau
  // en minuscules qui est un groupe de lettres seul (pas aux vrais mots dans une phrase) :
  //  1. une syllabe (consonne + voyelle) est remplacée par un vrai mot qui se prononce pareil (fo → « faux », mo → « mot ») ;
  //  2. deux consonnes qui ne se prononcent pas ensemble en français sont séparées par un « e » muet (fga → « fega »).
  // Hypothèse à valider à l'oreille : l'écriture seule ne dit rien du son réel sur chaque appareil, voir backlog.
  var HOMOPHONES = {
    ba: 'bas', bo: 'beau', di: 'dit', do: 'dos', fi: 'fit', fo: 'faux', fu: 'fut', li: 'lit', lo: 'lot', mi: 'mie', mo: 'mot',
    ni: 'nid', no: 'nos', pa: 'pas', pi: 'pie', po: 'pot', ra: 'rat', ri: 'riz', ro: 'rot', ru: 'rue', so: 'sot',
    ta: 'tas', to: 'tôt', vi: 'vie', vo: 'veau'
  };
  // Paires de consonnes qui se prononcent ensemble en français (br, tr, ch, gn…, ou « r », « l », « s »… suivi d'une consonne).
  var PAIRE_OK = /^(?:[bcdfgpvtk][lr]|ch|ph|th|gn|sh|qu|ps|pn|s[cpktmnlqbdf]|[rlnm][bcdfgjklmnpqrstvxz]|ct|pt|cs|ts|ck|ng|nc|bs|bt|ds|dm|xp|xc|xt|pf)$/;
  var CONSONNES = 'bcdfghjklmnpqrstvwxz';

  // Sépare par un « e » muet les consonnes qui ne vont pas ensemble. Après c et g, le « e » ne doit pas les adoucir : k, gue.
  // ch, ph, th, gn, sh, qu comptent pour une seule consonne ; r, l, n, s, t peuvent précéder « ch » (tch, sch, nch).
  function casser(suite) {
    var unites = suite.match(/ch|ph|th|gn|sh|qu|./g), sortie = unites[0];
    for (var i = 1; i < unites.length; i++) {
      var a = unites[i - 1], b = unites[i], ok;
      if (a === b) ok = true;
      else if (b.length === 2) ok = /^[rlnst]$/.test(a);                    // tch, sch, nch, rch, lch
      else if (a.length === 2) ok = /^[rl]$/.test(b);                       // chr, thr, phl…
      else ok = PAIRE_OK.test(a + b);
      if (!ok) {
        if (a.length === 2) sortie += 'e';                                    // digraphe : che, phe…
        else sortie = sortie.slice(0, -1) + (a === 'c' ? 'ke' : a === 'g' ? 'gue' : a + 'e');
      }
      sortie += b;
    }
    return sortie;
  }

  // Texte d'un groupe de lettres tel qu'il doit être dit. Tout ce qui n'est pas un groupe de lettres est rendu tel quel.
  function groupeLu(groupe) {
    var t = String(groupe == null ? '' : groupe).trim();
    var m = t.toLocaleLowerCase('fr-FR');
    if (!/^[a-zà-ÿœ]{2,}$/.test(m)) return t;
    if (HOMOPHONES[m]) return HOMOPHONES[m];
    return m.replace(new RegExp('[' + CONSONNES + ']{2,}', 'g'), casser);
  }

  // ---------- Lecture ----------

  var enCours = []; // garde les phrases en mémoire pendant la lecture (sinon Chrome peut les perdre en route)

  // Lit le texte tout de suite (arrête une lecture déjà en cours). Renvoie false si l'appareil ne sait pas lire.
  function lire(texte) {
    if (!disponible()) return false;
    Voix.dernier = String(texte == null ? '' : texte); // texte demandé, avant préparation (utile aux tests)
    Voix.derniereLangue = 'fr-FR';
    var morceaux = preparer(texte);
    numeroDire++; // une coupure de dire() encore en attente ne doit pas couper cette lecture
    synthese.cancel();
    if (synthese.paused && synthese.resume) synthese.resume(); // Chrome reste parfois bloqué en pause
    var voix = meilleureVoix(), jeton = numeroDire;
    enCours = [];
    function creer(m) {
      var u = new racine.SpeechSynthesisUtterance(m.texte);
      u.lang = voix && /^fr-FR$/i.test(String(voix.lang).replace('_', '-')) ? voix.lang : 'fr-FR';
      if (voix) u.voice = voix;
      u.rate = m.vitesse;
      u.volume = racine.Sons ? racine.Sons.volumeVoix() : 1; // v10.61 : volume réglé dans Paramètres › Sons
      u.pitch = m.hauteur;
      enCours.push(u); // garde la phrase en mémoire (Chrome peut la perdre en route)
      return u;
    }
    // Les morceaux sans silence sont mis en file d'un coup (pas d'attente entre eux). Un morceau précédé d'un silence
    // (v11.5 : la cible d'un jeu de sons) attend la fin du groupe précédent, puis `pause` ms. Si la voix n'envoie pas
    // d'événement « end », un minuteur de secours (durée estimée) prend le relais.
    function groupe(debut) {
      if (jeton !== numeroDire || debut >= morceaux.length) return;
      var fin = debut + 1;
      while (fin < morceaux.length && !morceaux[fin].pause) fin++;
      var dernier = null;
      for (var k = debut; k < fin; k++) { dernier = creer(morceaux[k]); synthese.speak(dernier); }
      if (fin >= morceaux.length) return;
      var suite = false, pause = morceaux[fin].pause;
      function continuer() {
        if (suite || jeton !== numeroDire) return;
        suite = true;
        setTimeout(function () { groupe(fin); }, pause);
      }
      dernier.onend = continuer; dernier.onerror = continuer;
      var lettres = 0;
      for (var q = debut; q < fin; q++) lettres += morceaux[q].texte.length / morceaux[q].vitesse;
      setTimeout(continuer, 1500 + lettres * 90);
    }
    groupe(0);
    return morceaux.length > 0;
  }

  // Dit un texte très court (un son, une syllabe) et coupe la voix après `ms` millisecondes (v10.60 : 500 ms pour un phonème).
  // Le compte commence quand la voix démarre vraiment (événement « start »), pas au clic : la voix met parfois un instant à partir.
  // Sans événement « start » (certaines voix), la coupure arrive au plus tard 2 s après le clic. Renvoie false si l'appareil ne sait pas lire.
  function dire(texte, ms) {
    if (!disponible()) return false;
    texte = String(texte == null ? '' : texte).trim();
    if (!texte) return false;
    Voix.dernier = texte;
    synthese.cancel();
    if (synthese.paused && synthese.resume) synthese.resume();
    var voix = meilleureVoix(), u = new racine.SpeechSynthesisUtterance(texte), coupe = false, jeton = ++numeroDire;
    u.lang = voix && /^fr-FR$/i.test(String(voix.lang).replace('_', '-')) ? voix.lang : 'fr-FR';
    if (voix) u.voice = voix;
    u.rate = 0.9; u.pitch = 1;
    u.volume = racine.Sons ? racine.Sons.volumeVoix() : 1; // v10.61
    function couper() { if (!coupe && jeton === numeroDire) { coupe = true; synthese.cancel(); enCours = []; } }
    u.onstart = function () { setTimeout(couper, ms == null ? 500 : ms); };
    setTimeout(couper, 2000 + (ms == null ? 500 : ms)); // filet : pas d'événement « start »
    enCours = [u];
    synthese.speak(u);
    return true;
  }
  var numeroDire = 0; // un nouveau son annule la coupure du précédent

  // Arrête la lecture.
  function taire() {
    numeroDire++;
    if (disponible()) synthese.cancel();
    enCours = [];
  }

  // Texte à prononcer pour une carte : la question tirée, puis le mot en minuscules
  // (en majuscules, certaines voix l'épellent comme un sigle). Les lettres seules ne sont pas dites.
  function texteCarte(carte) {
    if (carte.lettre) return 'Quelle est cette lettre ?';
    if (carte.type === 'grammaire') return carte.oral; // v6.54 : texte préparé par js/grammaire.js (sans donner la réponse)
    if (carte.type === 'calcul' || carte.type === 'conjugaison') return carte.oral; // « Combien font 3 plus 4 multiplié par 2 ? »
    var mot = carte.mot.replace(/(\.\.\.|…)/g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('fr-FR');
    var q = carte.question, Q = racine.Questions;
    var consigne = q ? (Q ? Q.consigne(q, carte.mot, null, carte.params) : q.consigne) : 'Épelle le mot :';
    // Mot mélangé (v6.17) : dire le mot donnerait la réponse, on ne lit que la consigne.
    if (q && q.voixSansMot) return consigne;
    // Dictée (v6.31) : le mot, une phrase d'exemple, puis le mot encore (« Écris le mot : cheval. Le cheval galope… Cheval. »).
    var phrase = q && q.dictee && racine.Phrases ? racine.Phrases[carte.mot] : null;
    if (phrase) return consigne + ' ' + mot + '. ' + phrase + ' ' + mot.charAt(0).toLocaleUpperCase('fr-FR') + mot.slice(1) + '.';
    return consigne + ' ' + mot + '.';
  }

  // Phrase d'exemple d'une carte d'orthographe (v6.40, demande du 10/11/2026), proposée après « Écouter ».
  // Pas de phrase quand elle donnerait la réponse : Mot mélangé (le mot), Le ou la ? (l'article devant le mot),
  // Au pluriel si la phrase contient déjà le pluriel ; ni pour la dictée, qui la lit déjà.
  function phraseExemple(carte) {
    var q = carte && carte.question, P = racine.Phrases;
    if (!q || !P || carte.lettre || q.voixSansMot || q.dictee || q.id === 'genre') return null;
    var phrase = P[carte.mot];
    if (!phrase) return null;
    var info = racine.Cartes && racine.Cartes.INFOS[carte.mot];
    if (q.id === 'pluriel' && info && info.pluriel && phrase.toLocaleUpperCase('fr-FR').indexOf(info.pluriel) >= 0) return null;
    return phrase;
  }

  var Voix = {
    disponible: disponible, lire: lire, dire: dire, taire: taire, direAnglais: direAnglais, noteVoixAnglaise: noteVoixAnglaise, preparer: preparer, meilleureVoix: meilleureVoix, noteVoix: noteVoix, groupeLu: groupeLu,
    texteCarte: texteCarte, phraseExemple: phraseExemple, dernier: '', derniereLangue: ''
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Voix; // tests Node
  else racine.Voix = Voix;
})(typeof window !== 'undefined' ? window : this || {});
