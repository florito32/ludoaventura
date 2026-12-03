// Questions uniques (demande du 03/12/2026) : dans une même partie, la même question n'est jamais posée deux fois
// (avant : tirage au hasard sans mémoire, une partie d'Antiquité a posé deux fois la même question).
const { test, expect } = require('@playwright/test');
const S = require('../js/savoirs.js');
require('../js/histoire.js');
const U = require('../js/questions-uniques.js');
const { rapide, versReglages, valider, lancer, ouvrirNeuf, cocher } = require('./aide');

test.describe('questions uniques (logique)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('une même question posée en Quiz, en question ouverte ou en vrai ou faux a la même clé', () => {
    const jeu = S.trouver('a01'), serie = jeu.series.find((s) => s.k === 'qcm' && s.ouverte);
    expect(serie, 'série de questions à choix de l\'Antiquité').toBeTruthy();
    const x = serie.niveaux.difficile[0];
    const cles = new Set();
    for (let k = 0; k < 400; k++) {
      for (const mode of ['quiz', 'normal']) {
        const c = S.generer({ jeux: ['a01'], niveau: 'difficile', mode }, 'histoire');
        if ((c.question || c.consigne) === x[0]) cles.add(U.cle(c));
      }
    }
    expect([...cles], 'toutes les façons de poser « ' + x[0] + ' »').toHaveLength(1);
  });

  test('deux questions différentes ont deux clés différentes, les propositions mélangées ne changent pas la clé', () => {
    const a = { type: 'savoir', format: 'Q', consigne: 'Qui ?', bonne: 'Zeus', options: ['Zeus', 'Héra', 'Arès', 'Hadès'] };
    const b = { ...a, options: ['Hadès', 'Arès', 'Zeus', 'Héra'] };
    const c = { ...a, bonne: 'Héra' };
    expect(U.cle(a)).toBe(U.cle(b));
    expect(U.cle(a)).not.toBe(U.cle(c));
  });

  test('les autres matières ont une clé : calcul, problème, conjugaison, grammaire, orthographe', () => {
    expect(U.cle({ type: 'calcul', formule: '7 × 8' })).not.toBe(U.cle({ type: 'calcul', formule: '8 × 7' }));
    expect(U.cle({ type: 'calcul', formule: '7 × 8' })).toBe(U.cle({ type: 'calcul', formule: '7 × 8' }));
    expect(U.cle({ type: 'conjugaison', verbe: 'chanter', temps: 'present', personne: 2 })).not.toBe(U.cle({ type: 'conjugaison', verbe: 'chanter', temps: 'present', personne: 3 }));
    expect(U.cle({ type: 'grammaire', cle: 'nom|facile|3' })).toBe('G|nom|facile|3');
    expect(U.cle({ pack: 'mots-simples', mot: 'LE', question: { id: 'ecrire' } })).not.toBe(U.cle({ pack: 'mots-simples', mot: 'LE', question: { id: 'pluriel' } }));
    expect(U.cle(null)).toBe('');
  });

  test('une partie entière : 80 cartes d\'Antiquité, jamais deux fois la même question (tous niveaux et modes)', () => {
    for (const mode of ['quiz', 'normal']) {
      for (const niveau of ['facile', 'moyen', 'difficile', 'expert']) {
        const vues = {}, cles = [];
        for (let k = 0; k < 80; k++) {
          const c = U.piocherUnique(vues, () => S.generer({ jeux: ['a01', 'a03', 'a05'], niveau, mode }, 'histoire'));
          cles.push(U.cle(c));
        }
        expect(new Set(cles).size, mode + ' ' + niveau).toBe(80);
      }
    }
  });

  test('sans la mémoire, le doublon arrivait vraiment (le test ci-dessus protège bien contre lui)', () => {
    let doublons = 0;
    for (let essai = 0; essai < 20; essai++) {
      const vus = new Set();
      for (let k = 0; k < 80; k++) {
        const c = S.generer({ jeux: ['a01', 'a03', 'a05'], niveau: 'facile', mode: 'quiz' }, 'histoire');
        const cle = U.cle(c);
        if (vus.has(cle)) { doublons++; break; }
        vus.add(cle);
      }
    }
    expect(doublons).toBeGreaterThan(0);
  });

  test('une carte refusée ne change rien : le tas et les compteurs sont rendus', () => {
    const vues = { 'B|a=1': true };
    const etat = { tas: [1, 2, 3], appels: 0 }, rendus = [];
    const piocher = () => { etat.appels++; etat.tas.pop(); return etat.appels < 4 ? { a: 1 } : { a: 2 }; };
    const avant = () => { const copie = etat.tas.slice(); return () => { etat.tas = copie.slice(); rendus.push(1); }; };
    const c = U.piocherUnique(vues, piocher, avant);
    expect(c).toEqual({ a: 2 });
    expect(rendus).toHaveLength(3);          // trois doublons refusés, tas rendu à chaque fois
    expect(etat.tas).toEqual([1, 2]);        // seule la carte gardée a quitté le tas
    expect(vues['B|a=2']).toBe(true);
  });

  test('toutes les questions déjà posées : un doublon est toléré, sans boucle infinie ni carte vide', () => {
    const vues = {}, une = { type: 'calcul', formule: '1 + 1' };
    U.noter(vues, une);
    const c = U.piocherUnique(vues, () => ({ ...une }));
    expect(c).toBeTruthy();
    expect(c.formule).toBe('1 + 1');
  });
});

async function versHistoire(page, { niveau = 'facile', jeux = ['a01'], mode = 'normal' } = {}) {
  await rapide(page);
  await ouvrirNeuf(page);
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'histoire');
  await cocher(page, '#niveau-savoir', niveau);
  await cocher(page, '#mode-savoir', mode);
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  for (const j of jeux) await page.locator('#savoir-liste input[value="' + j + '"]').check();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
}

test('une vraie partie d\'Antiquité : 60 questions piochées, aucune deux fois ; la mémoire survit au rechargement', async ({ page }) => {
  await versHistoire(page, { niveau: 'facile', jeux: ['a01'], mode: 'quiz' });
  const cles = await page.evaluate(() => {
    const A = window.Aventura, j = A.partie.joueurs[0], U = window.QuestionsUniques, r = [];
    for (let k = 0; k < 60; k++) r.push(U.cle(A.piocherUnique(j)));
    return r;
  });
  expect(new Set(cles).size).toBe(60);
  // Une question piochée par le bouton, puis rechargement : la partie reprend avec la même mémoire.
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  const avant = await page.evaluate(() => Object.keys(window.Aventura.partie.vues).length);
  expect(avant).toBeGreaterThanOrEqual(61);
  await page.reload();
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  const apres = await page.evaluate(() => Object.keys(window.Aventura.partie.vues).length);
  expect(apres).toBe(avant);
});

test('une nouvelle partie repart sans mémoire', async ({ page }) => {
  await versHistoire(page, { niveau: 'facile', jeux: ['a01'], mode: 'quiz' });
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  expect(await page.evaluate(() => Object.keys(window.Aventura.partie.vues).length)).toBe(1);
  await versHistoire(page, { niveau: 'facile', jeux: ['a01'], mode: 'quiz' });
  expect(await page.evaluate(() => Object.keys(window.Aventura.partie.vues).length)).toBe(0);
});
