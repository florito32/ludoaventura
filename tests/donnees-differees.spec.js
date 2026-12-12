// Données lourdes chargées après l'accueil (backlog ligne 752, v11.45) : js/donnees-differees.js.
const { test, expect } = require('./base');

const LOURDS = /js\/(histoire-(pre|mag|ren|mod|ant|xix|xx)|anglais-vocabulaire|cartes-geo)\.js/;

test('index.html : les fichiers lourds ne sont plus dans les scripts du lancement', async ({ request }) => {
  const html = await (await request.get('./')).text();
  const scripts = (html.match(/<script\b[^>]*src="[^"]+"/g) || []).join('\n');
  expect(scripts).not.toMatch(LOURDS);
  expect(scripts).toMatch(/js\/donnees-differees\.js/);
  expect(scripts).toMatch(/js\/histoire\.js/); // la liste des jeux d'Histoire reste au lancement
});

test('après l’accueil, toutes les données sont là (Histoire complète, vocabulaire, cartes)', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => window.DonneesDifferees && window.DonneesDifferees.pret())).toBe(true);
  const etat = await page.evaluate(() => ({
    mots: window.AnglaisVocabulaire ? window.AnglaisVocabulaire.MOTS.length : 0,
    cartes: window.CartesGeo ? Object.keys(window.CartesGeo.CARTES).length : 0,
    jeuxHistoire: window.Savoirs.jeuxDe('histoire').length,
  }));
  expect(etat.mots).toBeGreaterThan(9000);
  expect(etat.cartes).toBeGreaterThanOrEqual(3);
  expect(etat.jeuxHistoire).toBeGreaterThan(10);
  await expect(page.locator('.donnees-attente')).toHaveCount(0);
});

test('l’accueil s’affiche AVANT l’arrivée des données lourdes, et un bouton touché entre-temps est rejoué', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'telephone', 'vérifié une fois');
  let lacher;
  const retenue = new Promise((r) => { lacher = r; });
  await page.route(LOURDS, async (route) => { await retenue; await route.continue(); });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#btn-commencer')).toBeVisible();
  expect(await page.evaluate(() => window.DonneesDifferees.pret())).toBe(false);
  // Toucher « Commencer » pendant le chargement : rien ne part, un message s'affiche.
  await page.locator('#btn-commencer').click();
  await expect(page.locator('.donnees-attente')).toBeVisible();
  await expect(page.locator('.donnees-attente')).toHaveText('Chargement des questions…');
  const accueil = page.locator('#ecran-accueil');
  await expect(accueil).toBeVisible();
  // Les données arrivent : le message part et le geste est rejoué (on quitte l'accueil).
  lacher();
  await expect(page.locator('.donnees-attente')).toHaveCount(0);
  await expect(accueil).toBeHidden();
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(largeur).toBeLessThanOrEqual(0);
});

test('un fichier lourd en échec ne bloque pas le jeu', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ordinateur', 'vérifié une fois');
  await page.route(/js\/cartes-geo\.js/, (route) => route.abort());
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => window.DonneesDifferees.pret())).toBe(true);
  await page.locator('#btn-commencer').click();
  await expect(page.locator('#ecran-accueil')).toBeHidden();
});
