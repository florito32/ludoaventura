// Matière Anglais, Vocabulaire, format « Expression en situation » (v11.42, reprise automatique du 12/12/2026 ; plage 15-100
// validée le 10/12/2026, échelle et textes = hypothèse à valider) : banque (js/anglais-expressions.js), cartes à chaque niveau
// de la plage, puis le jeu dans la page (situation en français, 4 expressions anglaises, sans débordement).
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const X = require('../js/anglais-expressions.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');

test.describe('banque et cartes', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('la banque est bien formée : plages, 3 fausses expressions distinctes, bonne absente des fausses, pas de doublon', () => {
    const bonnes = new Set();
    for (const [lo, hi, situation, ok, ko, expl] of X.EXPRESSIONS) {
      expect(lo >= 15 && hi <= 100 && lo < hi, ok).toBe(true);
      expect(situation, ok).toMatch(/^\S.*[.»]$/);
      expect(ko, ok).toHaveLength(3);
      expect(new Set(ko.concat([ok])).size, ok).toBe(4);
      expect(expl.length, ok).toBeGreaterThan(5);
      for (const t of [ok].concat(ko)) expect(t, ok).toMatch(/^[A-Z].*[.?!]$/);
      expect(bonnes.has(ok), 'doublon : ' + ok).toBe(false);
      bonnes.add(ok);
    }
    expect(X.EXPRESSIONS.length).toBeGreaterThanOrEqual(80);
    // Chaque niveau de la plage (15 à 100) a au moins 4 expressions possibles : les cartes varient.
    for (let n = 15; n <= 100; n++) expect(X.EXPRESSIONS.filter((e) => n >= e[0] && n <= e[1]).length, 'niveau ' + n).toBeGreaterThanOrEqual(4);
  });

  test('une carte juste à chaque niveau de la plage ; hors plage, au plus près de 15', () => {
    expect(A.format('vocab', 'expression')).toMatchObject({ bas: 15, haut: 100, pret: true });
    for (let n = 15; n <= 100; n++) {
      for (let k = 0; k < 6; k++) {
        const c = A.generer('vocab', 'expression', n, n);
        expect(c, 'niveau ' + n).toBeTruthy();
        expect(c).toMatchObject({ format: 'Q', matiere: 'anglais', sousAnglais: 'vocab', niveauAnglais: n, langOptions: 'en' });
        expect(c.options).toHaveLength(4);
        expect(new Set(c.options).size).toBe(4);
        expect(c.options).toContain(c.bonne);
        expect(c.enonce.length).toBeGreaterThan(10);
        expect(c.cle).toBe('en|expression|' + c.bonne);
        expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|\s{2}/);
      }
    }
    // Fenêtre 1-5 sous la plage : ramenée à 15-19 (au plus près de la limite basse).
    for (let k = 0; k < 20; k++) { const n = A.generer('vocab', 'expression', 1, 5).niveauAnglais; expect(n >= 15 && n <= 19, String(n)).toBe(true); }
  });

  test('le Vocabulaire a ses 5 jeux, Expression en situation en dernier', () => {
    expect(A.jeuxSavoirs().filter((j) => j.famille === 'vocab').map((j) => j.id))
      .toEqual(['en-vocab-image', 'en-vocab-traduction', 'en-vocab-relier', 'en-vocab-intrus', 'en-vocab-expression']);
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

// Niveaux 20 (politesse) et 95 (proverbes, les réponses les plus longues).
for (const niveau of [20, 95]) {
  test('Expression en situation (niveau ' + niveau + ') : situation en français, 4 expressions, sans débordement, jouable', async ({ page }) => {
    const erreurs = await ouvrir(page, ETAT(Object.fromEntries(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases'].map((s) => ['anglais.' + s, niveau]))));
    await versReglages(page, 1);
    await cocher(page, '#matieres', 'anglais');
    await valider(page);
    await page.locator('#savoir-jeux').waitFor();
    await page.locator('#btn-tout-savoir').click();
    await lancer(page);
    await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
    for (let tour = 0; tour < 2; tour++) {
      const suivante = page.getByRole('button', { name: /^(Première question|Question suivante)$/ });
      await expect(page.locator('#fin').or(suivante).first()).toBeVisible();
      if (await page.locator('#fin').isVisible()) await page.getByRole('button', { name: 'Rejouer cette aventure' }).click();
      await page.evaluate(() => { window.Aventura.partie.savoirs[0].anglais.jeux = ['en-vocab-expression']; });
      await suivante.click();
      await page.locator('#carte-piochee').waitFor();
      const c = await page.evaluate(() => window.Aventura.partie.carte);
      expect(c.jeu).toBe('en-vocab-expression');
      await expect(page.locator('#carte-titre')).toHaveText('Anglais · Expression en situation');
      await expect(page.locator('#carte-savoir .enonce-fr')).toHaveText(c.enonce);
      await expect(page.locator('#carte-savoir .btn-option[lang="en"]')).toHaveCount(4);
      const deborde = await page.evaluate(() => {
        const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
        if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
        b.querySelectorAll('button, img, span, p').forEach((e) => {
          const r = e.getBoundingClientRect();
          if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName);
        });
        return out.slice(0, 5);
      });
      expect(deborde).toEqual([]);
      await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
      await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
      await expect(page.locator('#carte-reponse')).toContainText(c.explication);
      await lancerLeDe(page);
    }
    expect(erreurs).toEqual([]);
  });
}
