// Matière Anglais, sous-matière « Structure des phrases » (v11.40, demande du 10/12/2026 ; échelle des niveaux = hypothèse à valider) :
// banques de phrases (js/anglais-phrases.js), les 5 formats à chaque niveau de leur plage, une seule bonne réponse, puis le jeu dans la page.
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const P = require('../js/anglais-phrases.js');
const J = require('../js/joueurs.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');

const FORMATS = ['ordre', 'erreur', 'manque', 'adjectifs', 'lien'];
const PLAGES = { ordre: [5, 100], erreur: [15, 100], manque: [5, 100], adjectifs: [1, 90], lien: [10, 100] };

test.describe('banques et cartes', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('les banques sont bien formées : plages, 3 fausses réponses distinctes, mot juste absent des fausses', () => {
    for (const [lo, hi, ok, ko, expl] of P.PHRASES.concat(P.ADJ)) {
      expect(lo >= 1 && hi <= 100 && lo < hi, ok).toBe(true);
      expect(ko, ok).toHaveLength(3);
      expect(new Set(ko.concat([ok])).size, ok).toBe(4);
      expect(expl.length, ok).toBeGreaterThan(5);
      expect(ok).toMatch(/^[A-Z].*[.?]$/);
      for (const k of ko) expect(k).toMatch(/^[A-Z].*[.?]$/);
    }
    for (const [lo, hi, t, ok, ko, expl] of P.MANQUE.concat(P.LIEN)) {
      expect(lo >= 1 && hi <= 100 && lo < hi, t).toBe(true);
      expect(t.split('___'), t).toHaveLength(2);
      expect(ko, t).toHaveLength(3);
      expect(new Set(ko.concat([ok])).size, t).toBe(4);
      expect(expl.length, t).toBeGreaterThan(5);
    }
    // Chaque niveau 1 à 100 est couvert par chaque banque (ou presque : l'écart au plus proche reste petit).
    for (const b of [P.PHRASES, P.MANQUE, P.LIEN]) for (let n = 1; n <= 100; n++) {
      const d = Math.min(...b.map((e) => (n < e[0] ? e[0] - n : n > e[1] ? n - e[1] : 0)));
      expect(d, 'niveau ' + n).toBeLessThanOrEqual(10);
    }
  });

  test('chaque format donne une carte juste à chaque niveau de sa plage', () => {
    for (const f of FORMATS) {
      const [lo, hi] = PLAGES[f];
      expect(A.format('phrases', f)).toMatchObject({ bas: lo, haut: hi, pret: true });
      for (let n = lo; n <= hi; n++) {
        for (let k = 0; k < 6; k++) {
          const c = A.generer('phrases', f, n, n);
          expect(c, f + ' ' + n).toBeTruthy();
          expect(c.sousAnglais).toBe('phrases');
          expect(c.niveauAnglais).toBe(n);
          expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|\s{2}/);
          if (f === 'ordre') {
            expect(c.format).toBe('F');
            expect([...c.elements].sort()).toEqual([...c.bonnes].sort());
            expect(c.elements.join(' ')).not.toBe(c.bonnes.join(' '));
            expect(c.places.every((p) => p === null)).toBe(true);
            expect(c.bonnes.join(' ')).toMatch(/^[A-Z].*[.?]$/);
          } else {
            expect(c.format).toBe('Q');
            expect(c.options).toHaveLength(4);
            expect(new Set(c.options).size).toBe(4);
            expect(c.options).toContain(c.bonne);
          }
          if (f === 'manque' || f === 'lien') expect(c.phraseAnglaise.split('___')).toHaveLength(2);
          if (f === 'erreur') {
            // La phrase fausse est la seule qui ne soit pas dans la banque des phrases justes.
            const justes = new Set(P.PHRASES.map((e) => e[2]));
            expect(c.options.filter((o) => !justes.has(o))).toEqual([c.bonne]);
          }
          if (f === 'adjectifs') expect(P.ADJ.map((e) => e[2])).toContain(c.bonne);
        }
      }
    }
  });

  test('profil : Structure des phrases rejoint la jauge ; la famille a ses 5 jeux', () => {
    expect(J.matiere('anglais').subs.map((s) => s.id)).toEqual(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases']);
    expect(A.sousMatieresPretes().map((x) => x.id)).toContain('phrases');
    expect(A.formatsPrets('phrases').map((f) => f.id)).toEqual(FORMATS);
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


test('« Personnaliser » en Anglais : la famille Structure des phrases a ses 5 jeux', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  const familles = page.locator('#savoir-liste .famille:not([hidden])');
  await expect(familles).toHaveCount(6);
  await expect(familles.nth(5).locator('.famille-nom')).toContainText('Structure des phrases');
  await expect(familles.nth(5).locator('.pack:not([hidden]) input')).toHaveCount(5);
  expect(erreurs).toEqual([]);
});

// Niveaux joués : 30 (questions, adverbes) puis 95 (inversions), pour voir les phrases les plus longues.
for (const niveau of [30, 95]) {
  test('Structure des phrases (niveau ' + niveau + ') : chaque format s\'affiche sans déborder et se joue jusqu\'au bout', async ({ page }) => {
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
      await page.evaluate((id) => { window.Aventura.partie.savoirs[0].anglais.jeux = [id]; }, 'en-phrases-' + f);
      await suivante.click();
      await page.locator('#carte-piochee').waitFor();
      const c = await page.evaluate(() => window.Aventura.partie.carte);
      expect(c.jeu).toBe('en-phrases-' + f);
      await expect(page.locator('#carte-titre')).toHaveText(/^Anglais · /);
      if (f === 'manque' || f === 'lien') await expect(page.locator('.phrase-anglaise .trou-mot')).toHaveCount(1);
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
      if (c.format === 'F') {
        // Les mots touchés dans l'ordre, un par un (un mot qui revient : le premier encore libre).
        for (const mot of c.bonnes) await page.locator('#carte-savoir .ordre-el:not([data-pris])').filter({ hasText: new RegExp('^' + mot.replace(/[.?]/g, '\\$&') + '$') }).first().click();
        await page.locator('#carte-savoir .btn-savoir-ok').click();
        await expect(page.locator('#carte-reponse')).toContainText('bon ordre');
      } else {
        await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
        await expect(page.locator('#carte-reponse')).toContainText(c.explication);
      }
      await lancerLeDe(page);
    }
    expect(erreurs).toEqual([]);
  });
}

// v11.89 (demande du 20/12/2026) : « Remettre les mots dans l'ordre » a son bouton « Écouter la phrase » (voix anglaise).
test('Remettre les mots dans l\'ordre : le bouton « Écouter la phrase » dit la phrase anglaise, avant comme après la réponse', async ({ page }) => {
  await page.addInitScript(() => {
    // Voix simulée : direAnglais garde le texte demandé.
    const muette = { speak() {}, cancel() {}, getVoices() { return []; }, addEventListener() {}, paused: false };
    Object.defineProperty(window, 'speechSynthesis', { value: muette, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  });
  const erreurs = await ouvrir(page, ETAT(Object.fromEntries(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases'].map((s) => ['anglais.' + s, 30]))));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#btn-tout-savoir').click();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  await page.evaluate(() => { window.Aventura.partie.savoirs[0].anglais.jeux = ['en-phrases-ordre']; });
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  const c = await page.evaluate(() => window.Aventura.partie.carte);
  expect(c.format).toBe('F');
  expect(c.phraseDite).toBe(c.bonnes.join(' '));
  const bouton = page.locator('#carte-savoir .ordre-ecoute-phrase');
  await expect(bouton).toBeVisible();
  await expect(bouton).toHaveText(/Écouter la phrase/);
  await bouton.click();
  expect(await page.evaluate(() => window.Voix.dernier)).toBe(c.phraseDite);
  expect(await page.evaluate(() => window.Voix.derniereLangue)).toBe('en-GB');
  // Le bouton ne place aucun mot.
  await expect(page.locator('#carte-savoir .ordre-case:not(.vide)')).toHaveCount(0);
  for (const mot of c.bonnes) await page.locator('#carte-savoir .ordre-el:not([data-pris])').filter({ hasText: new RegExp('^' + mot.replace(/[.?]/g, '\\$&') + '$') }).first().click();
  await page.locator('#carte-savoir .btn-savoir-ok').click();
  await expect(page.locator('#carte-reponse')).toContainText('bon ordre');
  // Après la réponse, il redit la phrase.
  await page.evaluate(() => { window.Voix.dernier = ''; });
  await page.locator('#carte-savoir .ordre-ecoute-phrase').click();
  expect(await page.evaluate(() => window.Voix.dernier)).toBe(c.phraseDite);
  expect(erreurs).toEqual([]);
});

