// Charte v10.63 (demande du 30/11/2026, backlog lignes 574 à 576) : bordures « très fin » et boutons Bois / Relief doux dans tout le jeu.
// Les épaisseurs viennent des variables de css/site.css (--contour, --contour-fin, --ombre, --bouton-trait) ; rien ne doit déborder.
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs } = require('./aide');

test('Charte : variables fines, boutons bois et relief doux, mini-jeux sans débordement', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  const racine = page.locator('html');
  await expect(racine).toHaveCSS('--contour', '1.5px');
  await expect(racine).toHaveCSS('--contour-fin', '1px');
  await expect(racine).toHaveCSS('--ombre', '1px');
  // « Commencer l'aventure » : bois (texture en fond), trait fin, ombre de 1 px
  const bois = await page.locator('#btn-commencer').evaluate((e) => { const s = getComputedStyle(e); return { trait: parseFloat(s.borderTopWidth), fond: s.backgroundImage, ombre: s.boxShadow }; });
  expect(bois.trait).toBeLessThanOrEqual(1);
  expect(bois.fond).toContain('url(');
  expect(bois.ombre).toContain('1px');
  // « Didacticiel » : relief doux (dégradé), trait fin
  const doux = await page.locator('#btn-didacticiel').evaluate((e) => { const s = getComputedStyle(e); return { trait: parseFloat(s.borderTopWidth), fond: s.backgroundImage }; });
  expect(doux.trait).toBeLessThanOrEqual(1);
  expect(doux.fond).toContain('linear-gradient');
  // Plus aucun contour de 3 px sur les boutons de l'accueil
  for (const id of ['#btn-commencer', '#btn-defi', '#btn-minijeux', '#btn-didacticiel']) {
    const w = await page.locator(id).evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth));
    expect(w, id).toBeLessThan(2);
  }
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
});
