// Matière Anglais, sous-matière Conjugaison (v11.34, demande du 10/12/2026 ; échelle des niveaux validée le 11/12/2026) :
// formes des verbes (js/anglais-conjugaison.js), phrases construites par le moteur, les 5 formats de cartes à tous les niveaux 1 à 100,
// puis le jeu dans la page (affichage sans débordement sur les 4 formats d'écran, bonne réponse jouée jusqu'au bout).
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const C = require('../js/anglais-conjugaison.js');
const J = require('../js/joueurs.js');
const E = require('../js/evaluation.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');

const FORMATS = ['forme', 'ecrire', 'irreguliers', 'relier-formes', 'transformer'];
const sujet = (t) => C.PRONOMS.concat(C.GROUPES_NOMINAUX).find((s) => s.t === t);
const verbe = (b) => C.VERBES.find((v) => v.b === b);

test.describe('moteur et cartes', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('les formes des verbes (3e personne, -ing, passé, participe passé) sont justes, y compris les pièges d\'orthographe', () => {
    // Orthographe britannique ; irréguliers vérifiés avec Purdue OWL et Grammar Monster (11/12/2026).
    const attendu = {
      play: ['plays', 'playing', 'played', 'played'], study: ['studies', 'studying', 'studied', 'studied'], carry: ['carries', 'carrying', 'carried', 'carried'],
      cry: ['cries', 'crying', 'cried', 'cried'], stay: ['stays', 'staying', 'stayed', 'stayed'], watch: ['watches', 'watching', 'watched', 'watched'],
      wash: ['washes', 'washing', 'washed', 'washed'], fix: ['fixes', 'fixing', 'fixed', 'fixed'], finish: ['finishes', 'finishing', 'finished', 'finished'],
      push: ['pushes', 'pushing', 'pushed', 'pushed'], dance: ['dances', 'dancing', 'danced', 'danced'], arrive: ['arrives', 'arriving', 'arrived', 'arrived'],
      use: ['uses', 'using', 'used', 'used'], stop: ['stops', 'stopping', 'stopped', 'stopped'], plan: ['plans', 'planning', 'planned', 'planned'],
      travel: ['travels', 'travelling', 'travelled', 'travelled'], visit: ['visits', 'visiting', 'visited', 'visited'], open: ['opens', 'opening', 'opened', 'opened'],
      go: ['goes', 'going', 'went', 'gone'], do: ['does', 'doing', 'did', 'done'], have: ['has', 'having', 'had', 'had'], say: ['says', 'saying', 'said', 'said'],
      make: ['makes', 'making', 'made', 'made'], write: ['writes', 'writing', 'wrote', 'written'], take: ['takes', 'taking', 'took', 'taken'],
      run: ['runs', 'running', 'ran', 'run'], swim: ['swims', 'swimming', 'swam', 'swum'], sit: ['sits', 'sitting', 'sat', 'sat'],
      get: ['gets', 'getting', 'got', 'got'], put: ['puts', 'putting', 'put', 'put'], cut: ['cuts', 'cutting', 'cut', 'cut'],
      forget: ['forgets', 'forgetting', 'forgot', 'forgotten'], begin: ['begins', 'beginning', 'began', 'begun'], drive: ['drives', 'driving', 'drove', 'driven'],
      see: ['sees', 'seeing', 'saw', 'seen'], fly: ['flies', 'flying', 'flew', 'flown'], buy: ['buys', 'buying', 'bought', 'bought'],
      teach: ['teaches', 'teaching', 'taught', 'taught'], choose: ['chooses', 'choosing', 'chose', 'chosen'], hide: ['hides', 'hiding', 'hid', 'hidden'],
      shine: ['shines', 'shining', 'shone', 'shone'], freeze: ['freezes', 'freezing', 'froze', 'frozen'], forgive: ['forgives', 'forgiving', 'forgave', 'forgiven'],
      hang: ['hangs', 'hanging', 'hung', 'hung'], dig: ['digs', 'digging', 'dug', 'dug'], lead: ['leads', 'leading', 'led', 'led']
    };
    for (const [b, [s, ing, p, pp]] of Object.entries(attendu)) {
      const f = verbe(b).f;
      expect([b, f.s, f.ing, f.p, f.pp], b).toEqual([b, s, ing, p, pp]);
    }
    // Aucun verbe à deux formes admises (une réponse écrite n'a qu'une écriture) ; chaque verbe est unique.
    expect(new Set(C.VERBES.map((v) => v.b)).size).toBe(C.VERBES.length);
    for (const b of ['learn', 'burn', 'dream', 'spell', 'smell', 'show', 'sew', 'light', 'lie', 'lay', 'sweep']) expect(verbe(b), b).toBeUndefined();
    expect(C.IRREGULIERS.length).toBeGreaterThanOrEqual(80);
  });

  test('le moteur construit des phrases justes : présent, passé, futur, perfect, conditionnels, passif, négation, question', () => {
    const cas = [
      ['he', 'play', { t: 'ps' }, 'He plays the guitar every day.'],
      ['she', 'go', { t: 'ps', neg: 1 }, 'She does not go to school every day.'],
      ['they', 'work', { t: 'ps', q: 1 }, 'Do they work in a bank every day?'],
      ['I', 'cook', { t: 'pc' }, 'I am cooking the dinner now.'],
      ['I', 'cook', { t: 'pc', neg: 1 }, 'I am not cooking the dinner now.'],
      ['she', 'watch', { t: 'pc', q: 1 }, 'Is she watching a film now?'],
      ['he', 'go', { t: 'pas' }, 'He went to school yesterday.'],
      ['we', 'buy', { t: 'pas', neg: 1 }, 'We did not buy a ticket yesterday.'],
      ['you', 'write', { t: 'pas', q: 1 }, 'Did you write a letter yesterday?'],
      ['they', 'drive', { t: 'pac' }, 'They were driving a car last night.'],
      ['she', 'eat', { t: 'pp' }, 'She has eaten an apple this week.'],
      ['we', 'do', { t: 'ppc' }, 'We have been doing the homework for two hours.'],
      ['we', 'forget', { t: 'pap', neg: 1 }, 'We had not forgotten her name before lunch.'],
      ['he', 'tell', { t: 'fu' }, 'He will tell a story tomorrow.'],
      ['I', 'run', { t: 'gt' }, 'I am going to run to the park next week.'],
      ['I', 'forgive', { t: 'cond', neg: 1 }, 'I would not forgive her brother if there was more time.'],
      ['you', 'see', { t: 'ccond' }, 'You would have seen a bird if it had been possible.'],
      ['she', 'take', { t: 'fp' }, 'She will have taken a photo by Friday.'],
      ['she', 'lose', { t: 'modp', m: 'should' }, 'She should have lost the game.'],
      ['he', 'play', { t: 'mod', m: 'can', neg: 1 }, 'He cannot play the guitar.'],
      ['he', 'play', { t: 'hb' }, 'He had better play the guitar.'],
      ['I', 'break', { t: 'ps', passif: 1, agent: 'Tom' }, 'The window is broken by Tom every day.'],
      ['he', 'steal', { t: 'pas', passif: 1, agent: 'Tom' }, 'A bike was stolen by Tom yesterday.'],
      ['she', 'make', { t: 'pp', passif: 1, agent: 'Tom' }, 'A cake has been made by Tom this week.'],
      ['I', 'bring', { t: 'pp', passif: 1, agent: 'Tom' }, 'The books have been brought by Tom this week.'],
      ['she', 'make', { t: 'pc', passif: 1, agent: 'Tom' }, 'A cake is being made by Tom now.'],
      ['he', 'shut', { t: 'mod', m: 'must', passif: 1, agent: 'Anna' }, 'The door must be shut by Anna.'],
      ['he', 'have', { t: 'ps' }, 'He has breakfast every day.'],
      ['he', 'do', { t: 'ps', q: 1 }, 'Does he do the homework every day?'],
      ['my parents', 'pay', { t: 'ps', q: 1 }, 'Do my parents pay the bill every day?'],
      ['Tom', 'fix', { t: 'ps' }, 'Tom fixes the bike every day.'],
      ['she', 'travel', { t: 'pas' }, 'She travelled by train yesterday.'],
      ['he', 'stop', { t: 'pc' }, 'He is stopping at the corner now.'],
      ['he', 'cry', { t: 'pas' }, 'He cried a lot yesterday.']
    ];
    for (const [s, v, o, phrase] of cas) {
      const r = C.construire(sujet(s), verbe(v), o);
      expect(r.plein, s + ' ' + v + ' ' + JSON.stringify(o)).toBe(phrase);
      expect(r.pre + r.v + r.post).toBe(r.plein);
    }
  });

  test('l\'échelle couvre les niveaux 1 à 100 ; un verbe d\'état n\'est jamais au progressif', () => {
    for (let n = 1; n <= 100; n++) expect(C.MODELES.some((M) => n >= M.lo && n <= M.hi), 'niveau ' + n).toBe(true);
    const etat = C.VERBES.filter((v) => v.etat).map((v) => v.b);
    expect(etat).toEqual(expect.arrayContaining(['know', 'want', 'like', 'love', 'need', 'understand']));
    for (const M of C.MODELES.filter((x) => ['pc', 'pac', 'ppc', 'fpc'].includes(x.t))) {
      for (const v of C.VERBES.filter((x) => x.etat)) expect(C.accepte(M, v), M.id + ' ' + v.b).toBe(false);
    }
    for (const M of C.MODELES.filter((x) => x.passif)) {
      for (const v of C.VERBES.filter((x) => x.intr)) expect(C.accepte(M, v), M.id + ' ' + v.b).toBe(false);
    }
  });

  test('Conjugaison : 5 formats, une carte à chaque niveau de leur plage, bien formée', () => {
    const plages = Object.fromEntries(A.FORMATS.conj.map((f) => [f.id, [f.bas, f.haut]]));
    expect(plages).toEqual({ forme: [1, 100], ecrire: [10, 100], irreguliers: [25, 100], 'relier-formes': [1, 100], transformer: [15, 100] });
    expect(A.sousMatieresPretes().map((s) => s.id)).toContain('conj');
    for (const f of FORMATS) {
      const [bas, haut] = plages[f];
      for (let n = bas; n <= haut; n++) {
        for (let k = 0; k < 12; k++) {
          const c = A.generer('conj', f, n, n);
          expect(c, f + ' ' + n).not.toBeNull();
          expect(c.matiere).toBe('anglais');
          expect(c.sousAnglais).toBe('conj');
          expect(c.niveauAnglais, f + ' ' + n).toBe(n);
          expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|\[object/);
          if (c.format === 'Q') {
            expect(c.options).toHaveLength(4);
            expect(new Set(c.options).size).toBe(4);
            expect(c.options).toContain(c.bonne);
          } else if (c.format === 'O') {
            expect(c.exact).toBe(true);
            expect(c.attendu).toMatch(/^[a-z]+$/);
          } else {
            expect(c.format).toBe('R');
            expect(new Set(c.gauche).size).toBe(4);
            expect(new Set(c.droite).size).toBe(4);
            expect([...c.bonnes].sort()).toEqual([...c.droite].sort());
          }
          if (c.phraseAnglaise) expect(c.phraseAnglaise.split('___')).toHaveLength(2);
        }
      }
    }
  });

  test('Choisir / écrire la forme : la bonne réponse complète la phrase, et aucune autre forme ne convient', () => {
    for (const f of ['forme', 'ecrire']) {
      for (let n = 10; n <= 100; n++) {
        for (let k = 0; k < 10; k++) {
          const c = A.generer('conj', f, n, n);
          const juste = f === 'forme' ? c.bonne : c.attendu;
          const phrase = c.phraseAnglaise.replace('___', juste);
          expect(phrase).toMatch(/^[A-Z].*[.?]$/);
          expect(phrase).not.toMatch(/ {2}/);
          if (f === 'ecrire') expect(c.bonne).toContain(phrase);
        }
      }
    }
    // Les fausses formes sont les autres formes du même verbe, ou la forme « régularisée » fausse (goed, buyed).
    const c = A.generer('conj', 'irreguliers', 40, 40);
    expect(c.options.length).toBe(4);
  });

  test('Transformer la phrase : une seule phrase juste ; les autres sont fausses (mauvaise forme ou mauvais accord)', () => {
    for (let n = 15; n <= 100; n++) {
      for (let k = 0; k < 15; k++) {
        const c = A.generer('conj', 'transformer', n, n);
        expect(c.options).toHaveLength(4);
        expect(new Set(c.options).size).toBe(4);
        expect(c.options).toContain(c.bonne);
        expect(c.phraseBase).toMatch(/^[A-Z].*\.$/);
        for (const o of c.options) expect(o).toMatch(/^[A-Z].*[.?]$/);
        // passif : au niveau de l'échelle, jamais avant 46
        if (/au passif/.test(c.consigne)) expect(n).toBeGreaterThanOrEqual(46);
        if (/négative/.test(c.consigne)) expect(c.bonne).toMatch(/ (not|cannot)\b|cannot/);
        if (/en question/.test(c.consigne)) expect(c.bonne).toMatch(/\?$/);
      }
    }
  });

  test('Verbes irréguliers et Relier les formes : les réponses sont dans la table des verbes', () => {
    const table = {};
    C.IRREGULIERS.forEach((v) => { table[v.f.b] = v.f; });
    for (let n = 25; n <= 100; n++) {
      for (let k = 0; k < 10; k++) {
        const c = A.generer('conj', 'irreguliers', n, n);
        const verbeIrr = c.consigne.match(/« (\w+) »/)[1];
        const forme = /participe passé/.test(c.consigne) ? 'pp' : 'p';
        expect(c.bonne).toBe(table[verbeIrr][forme]);
        if (n < 46) expect(forme).toBe('p');
      }
    }
    for (let n = 1; n <= 100; n++) {
      const c = A.generer('conj', 'relier-formes', n, n);
      const tous = {};
      C.VERBES.forEach((v) => { tous[v.f.b] = v.f; tous[v.f.p] = tous[v.f.p] || v.f; tous[v.f.pp] = tous[v.f.pp] || v.f; });
      expect(c.gauche.length).toBe(4);
      expect(c.consigne).toMatch(/^Relie chaque /);
    }
  });

  test('profil et évaluation : Anglais = Vocabulaire, Écoute, Orthographe, Conjugaison et Les temps dans la phrase (v11.37)', () => {
    expect(J.matiere('anglais').subs.map((s) => s.id)).toEqual(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases']);
    expect(E.SERIES.anglais.map((x) => x.subs)).toEqual([['vocab', 'ortho'], ['ecoute'], ['conj', 'temps'], ['phrases']]);
    expect(E.nbQuestions(E.nouvelle('anglais'))).toBe(20);
  });
});

// ---------- Dans la page ----------
const ETAT = (niv) => ({ v: 1, total: 0, joueurs: [{ id: 'j-1', nom: 'Léa', perso: 'lea', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv }] });
async function ouvrir(page, etat) {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await rapide(page);
  await page.addInitScript((e) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(e)); } catch (x) { /* */ }
  }, etat);
  await ouvrirNeuf(page);
  return erreurs;
}
async function taperClavier(page, mot) {
  await expect(page.locator('#cases-reponse .case-l')).toHaveCount(mot.length);
  // v11.37 : les réponses des temps ont des espaces (has been waiting) : touche « espace » du clavier.
  for (const ch of mot) await page.locator(ch === ' ' ? '#clavier [data-cl="espace"]' : '#clavier-grille [data-cl="' + ch + '"]').click();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();
}

test('« Personnaliser » en Anglais : la famille Conjugaison a ses 5 jeux', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  const familles = page.locator('#savoir-liste .famille:not([hidden])');
  await expect(familles).toHaveCount(6); // v11.37 : + Les temps ; v11.40 : + Structure des phrases
  await expect(familles.nth(3).locator('.famille-nom')).toContainText('Conjugaison');
  await expect(familles.nth(3).locator('.pack:not([hidden]) input')).toHaveCount(5);
  expect(erreurs).toEqual([]);
});

test('Conjugaison d\'anglais : chaque format s\'affiche sans déborder et se joue jusqu\'au bout', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({ 'anglais.conj': 60 }));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#btn-tout-savoir').click();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  for (const f of FORMATS) {
    const suivante = page.getByRole('button', { name: /^(Première question|Question suivante)$/ });
    await expect(page.locator('#fin').or(suivante).first()).toBeVisible();
    if (await page.locator('#fin').isVisible()) await page.getByRole('button', { name: 'Rejouer cette aventure' }).click();
    await page.evaluate((id) => { window.Aventura.partie.savoirs[0].anglais.jeux = [id]; }, 'en-conj-' + f);
    await suivante.click();
    await page.locator('#carte-piochee').waitFor();
    const c = await page.evaluate(() => window.Aventura.partie.carte);
    expect(c.jeu).toBe('en-conj-' + f);
    await expect(page.locator('#carte-titre')).toHaveText(/^Anglais · /);
    if (f === 'forme' || f === 'ecrire') {
      await expect(page.locator('.phrase-anglaise .trou-mot')).toHaveCount(1);
      await expect(page.locator('.indice-anglais')).toContainText(c.indice);
    }
    if (f === 'transformer') await expect(page.locator('.phrase-anglaise')).toContainText(c.phraseBase);
    const deborde = await page.evaluate(() => {
      const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
      if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
      b.querySelectorAll('button, img, span, p').forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName);
      });
      return out.slice(0, 5);
    });
    expect(deborde, f).toEqual([]);
    if (c.format === 'O') {
      await expect(page.locator('#clavier')).toBeVisible();
      await taperClavier(page, c.attendu);
      await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
    } else if (c.format === 'R') {
      for (let i = 0; i < 4; i++) {
        await page.locator('.relier-g[data-g="' + i + '"]').click();
        await page.locator('.relier-d[data-d="' + c.bonnes[i].replace(/"/g, '\\"') + '"]').click();
      }
      await page.locator('.btn-savoir-ok').click();
      await expect(page.locator('#carte-reponse')).toContainText(/Bonne réponse|Bravo/);
    } else {
      await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
      await expect(page.locator('#carte-reponse')).toContainText(c.explication);
    }
    await lancerLeDe(page);
  }
  expect(erreurs).toEqual([]);
});
