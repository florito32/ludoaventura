// v11.15 (demande du 03/12/2026) : la carte « Tour de jeu » est le parchemin lui-même, avec ses bords irréguliers.
//  - plus de bulle rectangulaire aux coins arrondis, plus de liseré de couleur, plus d'ombre rectangulaire ;
//  - le parchemin est un cadre « border-image » (comme les autres grandes surfaces), sur téléphone, carré, tablette et ordinateur ;
//  - rien ne dépasse de l'écran.
const { test, expect } = require('@playwright/test');
const { rapide, versReglages, maths, lancer } = require('./aide');

test('Tour de jeu : parchemin aux bords irréguliers, sans bulle arrondie ni liseré, sans débordement @smoke', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await maths(page, { signes: ['plus'], nombres: [2, 3], niveau: 'facile' });
  await lancer(page);
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await expect(page.locator('#carte-mot')).toBeVisible();

  const tour = page.locator('.bloc.tour');
  await expect(tour).toBeVisible();
  const s = await tour.evaluate((e) => {
    const c = getComputedStyle(e);
    return { image: c.borderImageSource, rayon: c.borderTopLeftRadius, ombre: c.boxShadow, fond: c.backgroundImage, gauche: c.borderLeftColor };
  });
  expect(s.image).toContain('parchemin-'); // le parchemin est le cadre
  expect(s.rayon).toBe('0px');             // plus de coins arrondis
  expect(s.ombre).toBe('none');            // plus d'ombre rectangulaire (drop-shadow qui suit la forme)
  expect(s.fond).toBe('none');             // plus d'image de fond recadrée dans une bulle
  expect(await tour.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)'); // aucune couleur ne dépasse des coins déchirés
  expect(s.gauche).toBe('rgba(0, 0, 0, 0)'); // plus de liseré de couleur à gauche
  // « À Léa de jouer » a sa pastille claire : le contraste est mesuré sur du parchemin (audit axe), pas sur le vert du fond
  const fondNom = await page.locator('.tour-joueur > p').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(fondNom).toMatch(/^rgba\(246, 238, 219, 0\.9\)$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const r = await tour.evaluate((e) => e.getBoundingClientRect().toJSON());
  const vp = page.viewportSize();
  expect(r.left).toBeGreaterThanOrEqual(-1);
  expect(r.right).toBeLessThanOrEqual(vp.width + 1);
  await page.screenshot({ path: 'test-results/tour-parchemin-' + test.info().project.name + '.png' });
});
