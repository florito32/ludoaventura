// Mini-jeux : bandes de fond des catégories (v11.x, demande du 03/12/2026, choix de l'utilisateur sur la page de test) :
// bandes impaires vert #3f7a46 à 25 %, paires ocre #b5651d à 22 % ; la liste ne déborde pas de l'écran.
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs } = require('./aide');

test('Mini-jeux : bandes plus marquées (vert 25 %, ocre 22 %) en alternance', async ({ page }) => {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne').first()).toBeVisible();
  const fonds = await page.locator('.mj-ligne').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor));
  expect(fonds.length).toBeGreaterThan(1);
  expect(fonds[0]).toBe('rgba(63, 122, 70, 0.25)');
  expect(fonds[1]).toBe('rgba(181, 101, 29, 0.22)');
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
});
