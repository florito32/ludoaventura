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
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  await expect(page.locator('#ecran-preparation')).toBeVisible();
});

test('vrai parchemin : image sur les fenêtres, les cartes et les blocs ; couleur unie sur les petits éléments', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-defi').click(); // fenêtre « Défi du jour » (dialog.fin)
  const fenetre = page.locator('#fenetre-defi');
  await expect(fenetre).toBeVisible();
  expect(await fenetre.evaluate((e) => getComputedStyle(e).borderImageSource)).toContain('parchemin-');
  await fenetre.getByRole('button', { name: 'Annuler' }).click();

  await page.locator('#btn-commencer').click(); // bloc de préparation (fieldset.bloc)
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  const bloc = page.locator('#ecran-preparation .bloc.etape:not([hidden])').first();
  await expect(bloc).toBeVisible();
  expect(await bloc.evaluate((e) => getComputedStyle(e).borderImageSource)).toContain('parchemin-');
  // l'image du parchemin est bien servie
  for (const f of ['img/parchemin-h.webp', 'img/parchemin-v.webp']) expect((await page.request.get(f)).ok(), f).toBe(true);
  // les petits éléments (pastilles de l'en-tête) n'ont pas l'image
  expect(await page.locator('#btn-parametres, .btn-retour').first().evaluate((e) => getComputedStyle(e).borderImageSource)).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

// v10.99 : parchemin vertical sur les surfaces plus hautes que larges (téléphone, tablette debout), horizontal sinon ; jamais étiré d'un format à l'autre.
test('parchemin : vertical ou horizontal selon la forme de la surface, bords sans défilement de l\'image', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-commencer').click();
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  const bloc = page.locator('#ecran-preparation .bloc.etape:not([hidden])').first();
  await expect(bloc).toBeVisible();
  const r = await bloc.boundingBox();
  const attendu = r.width < r.height * 1.02 ? 'v' : 'h';
  await expect(bloc).toHaveAttribute('data-parchemin', attendu);
  expect(await bloc.evaluate((e) => getComputedStyle(e).borderImageSource)).toContain(attendu === 'v' ? 'parchemin-v.webp' : 'parchemin-h.webp');
  // l'image du parchemin ne bouge pas quand le contenu défile : elle est portée par la bordure de la surface, pas par son contenu
  expect(await bloc.evaluate((e) => getComputedStyle(e).backgroundAttachment)).not.toBe('local');
});

test('parchemin : les fenêtres reçoivent aussi un format vertical ou horizontal', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-defi').click();
  const fenetre = page.locator('#fenetre-defi');
  await expect(fenetre).toBeVisible();
  await expect(fenetre).toHaveAttribute('data-parchemin', /^[vh]$/);
});
