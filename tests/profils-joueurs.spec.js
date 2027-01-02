// v11.62 (demande du 14/12/2026, backlog 788 et 789) : l'écran des profils s'appelle « Profils Joueurs » et la carte d'un joueur
// prend peu de place : une seule ligne quand la page est large, deux lignes quand elle est étroite (avant : 4 lignes).
const { test, expect } = require('./base');

async function ouvrir(page, w, h, joueurs = 2) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('./');
  await page.locator('#btn-compte').click();
  await expect(page.locator('#titre-compte')).toHaveText('Profils Joueurs');
  for (let i = 1; i < joueurs; i++) {
    await page.locator('[data-act="creer"]').click();
    await page.locator('#champ-edition').fill('Camille' + i);
    await page.locator('.joueur-form button[type="submit"]').click();
    await expect(page.locator('.joueur-carte')).toHaveCount(i + 1);
  }
}
const hauteurs = (page) => page.locator('.joueur-carte').evaluateAll((cs) => cs.map((c) => Math.round(c.getBoundingClientRect().height)));
const sansDebord = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('le titre de l’écran est « Profils Joueurs » ; le rouage garde « Paramètres » @smoke', async ({ page }) => {
  await page.goto('./');
  await page.locator('#btn-compte').click();
  await expect(page.getByRole('heading', { name: 'Profils Joueurs', level: 2 })).toBeVisible();
  // Le sous-titre « Profil et joueurs » ne double plus le titre (gardé pour les lecteurs d'écran seulement).
  await expect(page.getByText('Profil et joueurs', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /Accueil/ }).first().click();
  await page.locator('#btn-parametres').click();
  await expect(page.locator('#titre-compte')).toHaveText('Paramètres');
});

for (const f of [
  { nom: 'ordinateur', w: 1366, h: 800, lignes: 1 },
  { nom: 'téléphone en paysage', w: 915, h: 412, lignes: 1 },
  { nom: 'tablette en paysage', w: 1138, h: 712, lignes: 1 },
]) {
  test(`carte d'un profil sur ${f.nom} : une seule ligne (moins de 130 px), tout visible`, async ({ page }) => {
    await ouvrir(page, f.w, f.h);
    for (const h of await hauteurs(page)) expect(h, 'hauteur de la carte').toBeLessThan(130); // bandeaux sur les blasons : ~30 px de plus (choix du 02/01/2027)
    // Visage, nom, niveau, coffre, statistiques et poubelle sont sur la même ligne.
    const c = page.locator('.joueur-carte').first();
    const ys = [];
    for (const sel of ['.joueur-avatar', '.joueur-nom', '.blason-btn', '[data-act="stats"]', '[data-act="supprimer"]']) {
      const b = await c.locator(sel).boundingBox();
      ys.push(b.y + b.height / 2);
    }
    expect(Math.max(...ys) - Math.min(...ys), 'centres alignés (une ligne)').toBeLessThan(40);
    expect(await sansDebord(page)).toBe(true);
    // Statistiques : le panneau se déroule sous la ligne, la carte grandit.
    const avant = (await hauteurs(page))[0];
    await c.locator('[data-act="stats"]').click();
    await expect(c.locator('.joueur-stats')).toBeVisible();
    expect((await hauteurs(page))[0]).toBeGreaterThan(avant);
    const stats = await c.locator('.joueur-stats').boundingBox(), pied = await c.locator('[data-act="stats"]').boundingBox();
    expect(stats.y, 'statistiques sous la ligne du joueur').toBeGreaterThanOrEqual(pied.y + pied.height - 2);
  });
}

for (const f of [
  { nom: 'téléphone debout', w: 412, h: 800 },
  { nom: 'écran carré', w: 480, h: 480 },
]) {
  test(`carte d'un profil sur ${f.nom} : deux lignes au plus (moins de 190 px), rien ne dépasse`, async ({ page }) => {
    await ouvrir(page, f.w, f.h);
    for (const h of await hauteurs(page)) expect(h, 'hauteur de la carte').toBeLessThan(190);
    expect(await sansDebord(page)).toBe(true);
    const c = page.locator('.joueur-carte').first();
    for (const sel of ['[data-act="coffres"]', '[data-act="stats"]', '[data-act="supprimer"]']) {
      const b = await c.locator(sel).boundingBox();
      expect(b.x + b.width, sel + ' dans l\'écran').toBeLessThanOrEqual(f.w);
    }
    // Coffre, Statistiques et poubelle sont sur la même ligne.
    const bs = [];
    for (const sel of ['[data-act="coffres"]', '[data-act="stats"]', '[data-act="supprimer"]']) bs.push(await c.locator(sel).boundingBox());
    expect(Math.max(...bs.map((b) => b.y + b.height / 2)) - Math.min(...bs.map((b) => b.y + b.height / 2))).toBeLessThan(30);
  });
}

test('la page de modification garde sa largeur de formulaire et le retour dit « Profils Joueurs »', async ({ page }) => {
  await ouvrir(page, 1366, 800, 1);
  await page.locator('[data-act="modifier"]').first().click();
  const carte = await page.locator('.joueur-edition').boundingBox();
  expect(carte.width).toBeLessThanOrEqual(562);
  await expect(page.getByRole('button', { name: /Profils Joueurs/ })).toBeVisible();
});
