// Matière Anglais, sous-matière « Les temps dans la phrase » (v11.37, demande du 10/12/2026 ; échelle des indices validée le 11/12/2026) :
// groupes verbaux (js/anglais-temps.js, moteur de la Conjugaison), les 5 formats à chaque niveau de leur plage, l'échelle
// (aucun indice avant son palier), la règle des fausses réponses (jamais un temps qui serait aussi juste), puis le jeu dans la page.
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const C = require('../js/anglais-conjugaison.js');
const T = require('../js/anglais-temps.js');
const J = require('../js/joueurs.js');
const E = require('../js/evaluation.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');

const FORMATS = ['indice', 'indicateur', 'parentheses', 'phrase-juste', 'ppf'];
const PLAGES = { indice: [10, 100], indicateur: [15, 80], parentheses: [10, 100], 'phrase-juste': [20, 100], ppf: [5, 60] };
const sujet = (t) => C.PRONOMS.concat(C.GROUPES_NOMINAUX).find((s) => s.t === t);
const verbe = (b) => C.VERBES.find((v) => v.b === b);
const SIT = Object.fromEntries(T.SITUATIONS.map((s) => [s.id, s]));
const situation = (c) => c.cle.split('|')[2];

test.describe('moteur et cartes', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('les groupes verbaux sont justes, y compris le futur continu et les erreurs classiques proposées', () => {
    const cas = [
      ['she', 'play', 'ps', null, 'plays'], ['they', 'play', 'ps', null, 'play'], ['he', 'swim', 'pc', null, 'is swimming'],
      ['I', 'go', 'pas', null, 'went'], ['we', 'write', 'pp', 'already', 'have already written'], ['he', 'eat', 'pp', 'just', 'has just eaten'],
      ['she', 'wait', 'ppc', null, 'has been waiting'], ['they', 'cook', 'pac', null, 'were cooking'], ['I', 'leave', 'pap', null, 'had left'],
      ['he', 'fly', 'fc', null, 'will be flying'], ['she', 'finish', 'fp', null, 'will have finished'], ['we', 'buy', 'cond', null, 'would buy'],
      ['I', 'take', 'ccond', null, 'would have taken'], ['he', 'have', 'ps', null, 'has'], ['he', 'have', 'pap', null, 'had had'],
      ['he', 'play', 'accord', null, 'play'], ['they', 'play', 'accord', null, 'plays'], ['she', 'cook', 'ing', null, 'cooking'],
      ['he', 'go', 'will+p', null, 'will went'], ['she', 'cut', 'will+p', null, 'will cuts'], ['I', 'play', 'would+p', null, 'would played'],
      ['I', 'play', 'can', null, 'can play'], ['she', 'play', 'could', null, 'could play'], ['she', 'play', 'couldp', null, 'could have played']
    ];
    for (const [s, b, t, adv, attendu] of cas) expect(T.groupe(sujet(s), verbe(b), t, adv), s + ' ' + b + ' ' + t).toBe(attendu);
    // Les banques n'utilisent que des verbes connus ; les temps en -ing jamais avec un verbe d'état (know, want…).
    for (const banque of Object.values(T.BANQUES)) for (const [b] of banque) expect(verbe(b), b).toBeTruthy();
    for (const nom of ['ACTIVITES', 'SONORES', 'DUREES']) for (const [b] of T.BANQUES[nom]) expect(verbe(b).etat, b).toBe(false);
  });

  test('chaque format donne une carte juste à chaque niveau de sa plage (phrase propre, une seule bonne réponse)', () => {
    for (const f of FORMATS) {
      const [lo, hi] = PLAGES[f];
      expect(A.format('temps', f)).toMatchObject({ bas: lo, haut: hi, pret: true });
      for (let n = lo; n <= hi; n++) {
        for (let k = 0; k < 8; k++) {
          const c = A.generer('temps', f, n, n);
          expect(c, f + ' ' + n).toBeTruthy();
          expect(c.sousAnglais).toBe('temps');
          expect(c.niveauAnglais).toBe(n);
          expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|\s{2}| ,|\s\./);
          if (c.format === 'Q') {
            expect(c.options).toContain(c.bonne);
            expect(new Set(c.options).size).toBe(c.options.length);
            if (f === 'indice' || f === 'phrase-juste') expect(c.options).toHaveLength(4);
          }
          if (c.phraseAnglaise) {
            expect(c.phraseAnglaise.split('___')).toHaveLength(2);
            expect(c.phraseAnglaise).toMatch(/^[A-Z_].*[.!?]$/);
          }
          if (f === 'phrase-juste') for (const o of c.options) expect(o).toMatch(/^[A-Z].*[.!?]$/);
          if (f === 'parentheses') {
            expect(c.format).toBe('O');
            expect(c.exact).toBe(true);
            expect(c.attendu).toMatch(/^[a-z ]+$/); // lettres et espaces seulement : le clavier du jeu suffit
            expect(c.phraseAnglaise).toMatch(/___ \([a-z]+( \+ [a-z]+)?\)/);
          }
        }
      }
    }
  });

  test('l\'échelle validée : aucun indice avant son palier', () => {
    const vus = {};
    for (let n = 5; n <= 100; n++) {
      for (let k = 0; k < 20; k++) {
        for (const f of FORMATS) {
          const [lo, hi] = PLAGES[f];
          if (n < lo || n > hi) continue;
          const c = A.generer('temps', f, n, n);
          const s = SIT[situation(c)] || null;
          if (f === 'ppf') continue;
          vus[s.id] = true;
          expect(n >= s.lo && n <= s.hi, s.id + ' au niveau ' + n).toBe(true);
          const txt = [c.phraseAnglaise || ''].concat(c.options || [], [c.attendu || '']).join(' | ');
          if (n < 46) expect(txt).not.toMatch(/\b(since|already|just|While|said that)\b/);
          if (n < 66) expect(txt).not.toMatch(/By the time|This time tomorrow|been \w+ing/);
          if (n < 81) expect(txt).not.toMatch(/had had|said that|By next Friday/);
          if (n < 93) expect(txt).not.toMatch(/\bwish|If only/);
        }
      }
    }
    // Toutes les situations (sauf going to, réservé à « Passé, présent ou futur ? ») sont tirées.
    expect(Object.keys(vus).sort()).toEqual(T.SITUATIONS.filter((s) => !s.seulPpf).map((s) => s.id).sort());
  });

  test('fausses réponses : jamais un temps qui serait aussi juste avec l\'indice', () => {
    for (let n = 10; n <= 100; n++) {
      for (let k = 0; k < 20; k++) {
        const c = A.generer('temps', 'indice', n, n);
        const s = situation(c), faux = c.options.filter((o) => o !== c.bonne);
        if (s === 'pas') expect(faux.join('|')).not.toMatch(/\b(was|were) \w+ing\b/); // was visiting yesterday est juste
        if (s === 'fu') expect(faux.join('|')).not.toMatch(/going to|\b(is|are|am) \w+ing\b/); // is visiting tomorrow est juste
        if (s === 'pp-since') expect(faux.join('|')).not.toMatch(/been \w+ing/); // has been living since… est juste
        if (s === 'ppc-since') expect(faux.join('|')).not.toMatch(/^(has|have) (?!been)\w+$/); // has waited since… est juste
        if (s === 'pac-heure') expect(faux.every((o) => /\s/.test(o))).toBe(true); // At 8 last night, she watched TV est juste
        if (s === 'pp-deja') expect(faux.join('|')).not.toMatch(/^(already|just) \w+ed$/); // already finished (américain) n'est pas proposé
        if (s === 'cond3-suite') expect(faux).not.toContain(T.groupe(sujet('I'), verbe('play'), 'cond')); // conditionnel mixte possible
        if (s === 'rapporte') expect(c.phraseSource).toMatch(/^(Tom|Anna|My brother|My sister) said: “I .*\.”$/);
      }
    }
  });

  test('Toucher le mot indicateur : les morceaux, dans l\'ordre, refont la phrase ; la bonne réponse est l\'indice', () => {
    for (let n = 15; n <= 80; n++) {
      for (let k = 0; k < 15; k++) {
        const c = A.generer('temps', 'indicateur', n, n);
        expect(c.motsPhrase).toBe(true);
        expect(c.options.join(' ').replace(/,/g, '')).toBe(c.dire.replace(/,/g, ''));
        expect(c.bonne.replace(/\.$/, '')).toMatch(/^(every|on Saturdays|twice|right now|at the moment|Look!|Listen!|yesterday|last|two days|three years|in 2015|tomorrow|next|in two days|since|already|just|While|At|This time|By the time)/i);
        expect(c.dire).toMatch(/^[A-Z].*[.!]$/);
      }
    }
  });

  test('Passé, présent ou futur ? : la réponse suit le temps du verbe, dans l\'ordre Passé, Présent, Futur', () => {
    for (let n = 5; n <= 60; n++) {
      for (let k = 0; k < 15; k++) {
        const c = A.generer('temps', 'ppf', n, n);
        expect(c.options).toEqual(['Passé', 'Présent', 'Futur']);
        const p = c.phraseBase;
        if (/\bwill\b|going to/.test(p)) expect(c.bonne).toBe('Futur');
        else if (/\b(is|am|are) \w+ing\b/.test(p) || /every|twice|Saturdays/.test(p)) expect(c.bonne).toBe('Présent');
        else expect(c.bonne).toBe('Passé');
        if (n < 26) expect(p).not.toMatch(/were|was \w+ing|going to/);
      }
    }
  });

  test('profil et évaluation : la série « Conjugaison et temps » alterne les deux sous-matières', () => {
    expect(J.matiere('anglais').subs.map((s) => s.id)).toEqual(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases']);
    expect(E.SERIES.anglais[2]).toMatchObject({ nom: 'Conjugaison et temps', subs: ['conj', 'temps'] });
    expect(E.nbQuestions(E.nouvelle('anglais'))).toBe(20);
    expect(A.familles().map((f) => f.id)).toEqual(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases']);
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
  for (const ch of mot) await page.locator(ch === ' ' ? '#clavier [data-cl="espace"]' : '#clavier-grille [data-cl="' + ch + '"]').click();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();
}

test('« Personnaliser » en Anglais : la famille Les temps dans la phrase a ses 5 jeux', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  const familles = page.locator('#savoir-liste .famille:not([hidden])');
  await expect(familles).toHaveCount(6); // v11.40 : + Structure des phrases
  await expect(familles.nth(4).locator('.famille-nom')).toContainText('Les temps dans la phrase');
  await expect(familles.nth(4).locator('.pack:not([hidden]) input')).toHaveCount(5);
  expect(erreurs).toEqual([]);
});

// Niveaux joués : 30 (habitudes, passé, futur) puis 85 (conditionnels, discours rapporté), pour voir les phrases longues.
for (const niveau of [30, 85]) {
  test('Les temps dans la phrase (niveau ' + niveau + ') : chaque format s\'affiche sans déborder et se joue jusqu\'au bout', async ({ page }) => {
    // Le niveau proposé dans « Personnaliser » est celui de la matière dans le profil (moyenne des sous-matières).
    const erreurs = await ouvrir(page, ETAT(Object.fromEntries(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases'].map((s) => ['anglais.' + s, niveau]))));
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
      await page.evaluate((id) => { window.Aventura.partie.savoirs[0].anglais.jeux = [id]; }, 'en-temps-' + f);
      await suivante.click();
      await page.locator('#carte-piochee').waitFor();
      const c = await page.evaluate(() => window.Aventura.partie.carte);
      expect(c.jeu).toBe('en-temps-' + f);
      if (f !== 'indicateur' && f !== 'ppf') expect(Math.abs(c.niveauAnglais - niveau)).toBeLessThanOrEqual(25); // niveau 1 à 10 de « Personnaliser »
      await expect(page.locator('#carte-titre')).toHaveText(/^Anglais · /);
      if (f === 'indice' || f === 'parentheses') await expect(page.locator('.phrase-anglaise .trou-mot')).toHaveCount(1);
      if (f === 'indicateur') await expect(page.locator('.savoir-options.mots-phrase .btn-option')).toHaveCount(c.options.length);
      if (f === 'ppf') await expect(page.locator('.phrase-anglaise')).toHaveText(c.phraseBase);
      if (c.phraseSource) await expect(page.locator('.phrase-source')).toHaveText(c.phraseSource);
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
      } else {
        await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
        await expect(page.locator('#carte-reponse')).toContainText(c.explication);
      }
      await lancerLeDe(page);
    }
    expect(erreurs).toEqual([]);
  });
}
