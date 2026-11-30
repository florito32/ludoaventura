// Pages de test « Bordures » et « Boutons » (demande du 30/11/2026, backlog lignes 574 et 575) :
// outils/propositions-bordures.html et outils/propositions-boutons.html.
// Elles doivent s'ouvrir sans erreur, ne jamais déborder de l'écran (4 formats), réagir aux réglages et copier les choix.
const { test, expect } = require('@playwright/test');

async function sansDebordement(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

test('Bordures : préréglage, curseur, scène A/B, texte copié', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./outils/propositions-bordures.html');
  await sansDebordement(page);
  // A = jeu actuel (3 px), B = préréglage « Fin » (2 px) au départ
  await expect(page.locator('#sceneA')).toHaveCSS('--cb', '3px');
  await expect(page.locator('#sceneB')).toHaveCSS('--cb', '2px');
  await page.getByRole('button', { name: 'Sans traits (relief doux)' }).click();
  await expect(page.locator('#sceneB')).toHaveCSS('--cb', '0px');
  await expect(page.locator('#sceneB')).toHaveClass(/sans-cadre/);
  await expect(page.locator('#sceneA')).toHaveCSS('--cb', '3px');
  // un curseur change B seulement
  await page.locator('#r-cb').fill('1.5');
  await expect(page.locator('#sceneB')).toHaveCSS('--cb', '1.5px');
  // chaque scène s'affiche sans débordement
  for (const nom of ['Qui joue ?', 'Question', 'Mini-jeux', 'Mon compte', 'Fenêtre', 'Accueil']) {
    await page.locator('#scenes').getByRole('button', { name: nom, exact: true }).click();
    await expect(page.locator('#sceneB .btn').first()).toBeVisible();
    await sansDebordement(page);
  }
  await page.locator('#commentaire').fill('cadres sans trait');
  await expect(page.locator('#sortie')).toContainText('Contour des boutons : 1,5 px');
  await expect(page.locator('#sortie')).toContainText('Commentaire : cadres sans trait');
  await page.locator('#version').click();
  await expect(page.locator('#dlg')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('Boutons : 8 styles, réglages en direct, choix par famille, texte copié', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./outils/propositions-boutons.html');
  await sansDebordement(page);
  await expect(page.locator('#galerie .carte')).toHaveCount(8);
  await page.locator('#curseurs input').first().fill('8');
  await expect(page.locator('html')).toHaveCSS('--prof', '8px');
  // la pastille « i » reste ronde dans l'aperçu mixte
  const r = await page.locator('#ecran .rond').first().boundingBox();
  expect(Math.abs(r.width - r.height)).toBeLessThan(1);
  await page.locator('#assignation select').first().selectOption('3');
  await expect(page.locator('#ecran .cadre').first().locator('.bt.rouge')).toHaveClass(/st3/);
  await expect(page.locator('#sortie')).toContainText('Principal (rouge) : style 3 « Bonbon brillant »');
  await expect(page.locator('#sortie')).toContainText('profondeur d\'ombre 8 px');
  await sansDebordement(page);
  expect(erreurs).toEqual([]);
});
