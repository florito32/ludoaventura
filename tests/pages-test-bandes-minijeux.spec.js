// Page de test « Bandes des mini-jeux » (demande du 03/12/2026) : outils/propositions-bandes-minijeux.html.
// Elle doit s'ouvrir sans erreur, ne jamais déborder de l'écran (4 formats), régler couleur et opacité de chaque bande, copier les choix.
const { test, expect } = require('@playwright/test');

async function sansDebordement(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

test('Bandes des mini-jeux : A actuel, B réglable (couleur, opacité, lien), texte copié', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./outils/propositions-bandes-minijeux.html');
  await sansDebordement(page);
  // A = jeu actuel, B = « Marquées » au départ
  await expect(page.locator('#sceneA')).toHaveCSS('--c1', 'rgba(63, 122, 70, 0.14)');
  await expect(page.locator('#sceneB')).toHaveCSS('--c1', 'rgba(63, 122, 70, 0.4)');
  await expect(page.locator('#sceneB .mj-ligne')).toHaveCount(4);
  // la bande de B est vraiment plus opaque que celle de A
  const alpha = async (sel) => (await page.locator(sel + ' .mj-ligne').first().evaluate((e) => getComputedStyle(e).backgroundColor)).match(/[\d.]+\)$/)[0];
  expect(parseFloat(await alpha('#sceneB'))).toBeGreaterThan(parseFloat(await alpha('#sceneA')));
  // les curseurs et couleurs ne changent que B
  await page.locator('#op2').fill('70');
  await expect(page.locator('#sceneB')).toHaveCSS('--c2', 'rgba(181, 101, 29, 0.7)');
  await page.locator('#coul1').fill('#1c3473');
  await expect(page.locator('#sceneB')).toHaveCSS('--c1', 'rgba(28, 52, 115, 0.4)');
  await expect(page.locator('#sceneA')).toHaveCSS('--c1', 'rgba(63, 122, 70, 0.14)');
  // opacité liée
  await page.locator('#lier').check();
  await page.locator('#op1').fill('55');
  await expect(page.locator('#o-op2')).toHaveText('55 %');
  // préréglage « Actuel »
  await page.getByRole('button', { name: 'Actuel (très transparent)' }).click();
  await expect(page.locator('#sceneB')).toHaveCSS('--c2', 'rgba(181, 101, 29, 0.12)');
  await page.locator('#commentaire').fill('bandes plus nettes');
  await expect(page.locator('#sortie')).toContainText('opacité 14 %');
  await expect(page.locator('#sortie')).toContainText('Commentaire : bandes plus nettes');
  await sansDebordement(page);
  await page.locator('#version').click();
  await expect(page.locator('#dlg')).toBeVisible();
  expect(erreurs).toEqual([]);
});
