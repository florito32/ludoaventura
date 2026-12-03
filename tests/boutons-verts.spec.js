// Demande du 03/12/2026 : boutons de validation verts (#418320, contraste ≥ 4,5:1 avec le texte blanc) et centrés.
const { test, expect } = require('@playwright/test');
const { rapide, versReglages } = require('./aide');

test('boutons de validation : verts et centrés, sans débordement', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  const b = page.locator('#btn-valider-reglages');
  await expect(b).toBeVisible();
  await expect(b).toHaveCSS('background-color', 'rgb(65, 131, 32)');
  await expect(b).toHaveCSS('color', 'rgb(255, 255, 255)');
  const r = await page.evaluate(() => {
    const rangee = document.querySelector('#btn-valider-reglages').closest('.etape-actions');
    const boutons = [...rangee.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect());
    const c = rangee.getBoundingClientRect();
    const gauche = Math.min(...boutons.map((x) => x.left)) - c.left, droite = c.right - Math.max(...boutons.map((x) => x.right));
    return { ecart: Math.abs(gauche - droite), deborde: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  expect(r.ecart).toBeLessThanOrEqual(2); // autant de marge à gauche qu'à droite
  expect(r.deborde).toBe(false);
});
