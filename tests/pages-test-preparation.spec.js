// Page de test « Préparer la partie » (demande du 02/12/2026) : outils/propositions-preparation.html.
// 4 apparences jouables sur un seul écran ; elle doit s'ouvrir sans erreur, ne jamais déborder (4 formats),
// réagir aux réglages en direct, et copier les choix.
const { test, expect } = require('@playwright/test');

async function sansDebordement(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

test('Préparation : 4 apparences jouables, réglages en direct, texte copié', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./outils/propositions-preparation.html');
  await expect(page.locator('.demo')).toHaveCount(4);
  await expect(page.locator('#galerie')).toHaveCSS('--ombre', '0px'); // choix de l'utilisateur : ombre 0
  await sansDebordement(page);

  // A : matière, sous-choix, niveau, « C'est parti ! »
  const a = page.locator('.demo').nth(0);
  await a.getByRole('button', { name: 'Français', exact: false }).first().click();
  await a.getByRole('button', { name: 'Conjugaison' }).click();
  await a.getByRole('button', { name: 'Niveau 7' }).click();
  await a.getByRole('button', { name: "C'est parti !" }).click();
  await expect(a.locator('.msg')).toContainText('Français · Conjugaison · niveau 7');
  // Lettres : pas de niveau
  await a.getByRole('button', { name: 'Lettres', exact: false }).first().click();
  await expect(a.getByRole('button', { name: 'Niveau 7' })).toBeHidden();

  // C : la phrase se complète en touchant les trous
  const c = page.locator('.demo').nth(2);
  // le choix de la matière est ouvert au départ ; le niveau s'ouvre en touchant son trou
  await c.locator('.panneau-choix').first().getByRole('button', { name: 'Histoire', exact: false }).click();
  await expect(c.locator('.phrase')).toContainText('Histoire');
  await c.locator('.trou').nth(1).click();
  await c.getByRole('button', { name: 'Niveau 9' }).click();
  await expect(c.locator('.phrase .trou').nth(1)).toHaveText('9');

  // D : les étoiles fixent le niveau
  const d = page.locator('.demo').nth(3);
  await d.getByRole('button', { name: 'Niveau 4' }).click();
  await expect(d.locator('.etoile.on')).toHaveCount(4);

  // D : boutons illustrés (matière, type) + séparateur « Et plus précisément : »
  await expect(d.locator('.sep')).toHaveText('Et plus précisément :');
  await d.getByRole('button', { name: 'Français', exact: true }).click();
  for (const nom of ['Orthographe', 'Conjugaison', 'Grammaire']) await expect(d.locator('.btn-img[aria-label="' + nom + '"]')).toBeVisible();
  await expect(d.locator('.btn.texte-img')).toHaveCount(0); // plus aucun bouton de code en D
  await d.getByRole('button', { name: 'Géographie', exact: true }).click();
  await expect(d.getByRole('button', { name: 'Quiz', exact: true })).toBeVisible();
  await d.getByRole('button', { name: 'Normal', exact: true }).click();
  await expect(d.getByRole('button', { name: 'Normal', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const chargees = await d.locator('.btn-img img').evaluateAll((l) => l.every((i) => i.complete && i.naturalWidth > 0));
  expect(chargees).toBe(true);
  await expect(a.locator('.sep')).toHaveCount(0); // A est sur Lettres (pas de type)
  await a.getByRole('button', { name: 'Mathématiques', exact: false }).first().click();
  await expect(a.locator('.sep')).toHaveText('Et plus précisément :');
  // réglage « les 4 apparences » : plus aucun bouton de code pour les matières en A
  await page.locator('#s-img').selectOption('toutes');
  await expect(a.locator('.btn-img').first()).toBeVisible();
  await sansDebordement(page);
  await page.locator('#s-img').selectOption('d');
  // réglages en direct : arrondi, couleur, texte, préréglage
  await page.locator('#r-rayon').fill('30');
  await expect(page.locator('#galerie')).toHaveCSS('--rayon', '30px');
  await page.locator('#x-go').fill('On y va !');
  await page.locator('#x-prec').fill('Plus précisément :');
  await expect(a.locator('.sep')).toHaveText('Plus précisément :');
  await expect(a.getByRole('button', { name: 'On y va !' })).toBeVisible();
  await page.getByRole('button', { name: 'Plus sobre' }).click();
  await expect(page.locator('#galerie')).toHaveClass(/forme-carre/);
  await page.getByRole('button', { name: 'Charte du jeu' }).click();
  await expect(page.locator('#galerie')).toHaveCSS('--rayon', '14px');

  await expect(page.locator('#s-pref')).toHaveValue('D — Couleurs'); // choix par défaut de l'utilisateur
  await page.locator('#commentaire').fill('étoiles de D');
  await expect(page.locator('#sortie')).toContainText('Apparence préférée : D — Couleurs');
  await expect(page.locator('#sortie')).toContainText('Commentaire : étoiles de D');
  await sansDebordement(page);

  await page.locator('#version').click();
  await expect(page.locator('#dlg')).toBeVisible();
  expect(erreurs).toEqual([]);
});
