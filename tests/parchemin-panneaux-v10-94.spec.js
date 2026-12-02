// v10.94 (demande du 02/12/2026) : vrai parchemin sur les grandes surfaces + trois panneaux en bois sur l'accueil.
//  - les boutons « Commencer l'aventure », « Défi du jour » et « Mini-jeux » sont des images de panneaux (texte masqué pour les lecteurs d'écran) ;
//  - fenêtres, cartes des écrans et blocs de préparation utilisent l'image de parchemin ; les petits éléments gardent la couleur unie ;
//  - rien ne dépasse de l'écran (téléphone, carré, tablette, ordinateur).
const { test, expect } = require('@playwright/test');

async function accueil(page) {
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
}

test('accueil : trois panneaux en bois illustrés, nommés pour les lecteurs d\'écran, sans débordement @smoke', async ({ page }) => {
  await accueil(page);
  for (const [id, nom, image] of [['btn-commencer', "Commencer l'aventure", 'panneau-commencer'], ['btn-defi', 'Défi du jour', 'panneau-defi'], ['btn-minijeux', 'Mini-jeux', 'panneau-minijeux']]) {
    const bouton = page.locator('#' + id);
    await expect(bouton).toBeVisible();
    await expect(bouton).toContainText(nom);
    await expect(bouton.locator('img')).toHaveAttribute('src', new RegExp(image));
    // l'image est bien chargée (pas de lien cassé)
    expect(await bouton.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    await expect(bouton).toBeInViewport({ ratio: 1 });
  }
  await expect(page.locator('#btn-defi')).toContainText('étoiles ×3');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // les trois panneaux ne se chevauchent pas
  const r = await page.evaluate(() => ['btn-commencer', 'btn-defi', 'btn-minijeux'].map((i) => document.getElementById(i).getBoundingClientRect().toJSON()));
  expect(r[0].bottom).toBeLessThanOrEqual(r[1].top + 1);
  expect(r[1].bottom).toBeLessThanOrEqual(r[2].top + 1);
});

test('les panneaux de l\'accueil ouvrent toujours leurs écrans', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('#ecran-minijeux')).toBeVisible();
  await page.locator('#ecran-minijeux [data-retour-accueil]').first().click();
  await page.locator('#btn-commencer').click();
  await expect(page.locator('#ecran-preparation')).toBeVisible();
});

test('vrai parchemin : image sur les fenêtres, les cartes et les blocs ; couleur unie sur les petits éléments', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-defi').click(); // fenêtre « Défi du jour » (dialog.fin)
  const fenetre = page.locator('#fenetre-defi');
  await expect(fenetre).toBeVisible();
  expect(await fenetre.evaluate((e) => getComputedStyle(e).borderImageSource)).toContain('parchemin.webp');
  await fenetre.getByRole('button', { name: 'Annuler' }).click();

  await page.locator('#btn-commencer').click(); // bloc de préparation (fieldset.bloc)
  const bloc = page.locator('#ecran-preparation .bloc.etape:not([hidden])').first();
  await expect(bloc).toBeVisible();
  expect(await bloc.evaluate((e) => getComputedStyle(e).borderImageSource)).toContain('parchemin.webp');
  // l'image du parchemin est bien servie
  const rep = await page.request.get('img/parchemin.webp');
  expect(rep.ok()).toBe(true);
  // les petits éléments (pastilles de l'en-tête) n'ont pas l'image
  expect(await page.locator('#btn-parametres, .btn-retour').first().evaluate((e) => getComputedStyle(e).borderImageSource)).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
