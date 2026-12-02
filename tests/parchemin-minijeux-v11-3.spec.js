// v11.3 (demande du 02/12/2026) : page « Mini-jeux » : le parchemin reste fixe à la taille de l'écran, le contenu défile dedans (pas de déformation).
const { test, expect } = require('@playwright/test');

test('mini-jeux : parchemin fixe dans l\'écran, la liste défile à l\'intérieur @smoke', async ({ page }) => {
  await page.goto('./');
  await page.locator('#btn-minijeux').click();
  const carte = page.locator('#ecran-minijeux .carte-page.minijeux');
  await expect(carte).toBeVisible();
  await expect(carte.locator('.mj-ligne').first()).toBeVisible();
  const m = await page.evaluate(() => {
    const c = document.querySelector('#ecran-minijeux .carte-page.minijeux');
    const corps = document.getElementById('minijeux-corps');
    const r = c.getBoundingClientRect();
    return { haut: r.height, bas: r.bottom, vh: window.innerHeight, scrollInterne: c.scrollHeight > c.clientHeight + 2, corpsDefile: corps.scrollHeight > corps.clientHeight + 2,
             format: c.getAttribute('data-parchemin'), source: getComputedStyle(c).borderImageSource, l: r.width };
  });
  expect(m.bas).toBeLessThanOrEqual(m.vh + 1);      // la carte tient dans l'écran
  expect(m.haut).toBeLessThan(m.vh);                 // elle n'est pas plus haute que l'écran
  expect(m.scrollInterne).toBe(true);                // la liste est plus longue : elle défile dans la carte
  expect(m.corpsDefile).toBe(false);                 // le parchemin ne défile pas avec la page
  expect(m.format).toBe(m.l < m.haut * 1.02 ? 'v' : 'h');
  expect(m.source).toContain('parchemin-');
  // faire défiler la liste ne déplace pas la carte (donc pas le parchemin)
  const avant = await carte.boundingBox();
  await carte.evaluate((e) => { e.scrollTop = e.scrollHeight; });
  const apres = await carte.boundingBox();
  expect(Math.abs(apres.y - avant.y)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
