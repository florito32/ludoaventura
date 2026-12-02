// v10.91 (demande du 02/12/2026) : accueil épuré.
//  - plus de version ni de pied de page sur l'accueil (la version est dans Paramètres › Aide) : de la place en bas de l'écran ;
//  - plus de bouton « Didacticiel avec Ludo » : la pastille de Ludo reste en bas à gauche, comme sur chaque page ;
//  - un petit coffre qui remue dans l'angle de « Mon compte » quand un coffre attend d'être ouvert, rien sinon ;
//  - sur téléphone, le bonhomme de « Mon compte » est au centre de la pastille.
const { test, expect } = require('@playwright/test');

// Ludo s'est déjà présenté (premier démarrage passé) : pas de bulle sur l'accueil.
async function accueil(page, options = {}) {
  await page.addInitScript((o) => {
    try {
      localStorage.setItem('ludo-vu', '1');
      if (o.session) localStorage.setItem('ludoaventura-session', JSON.stringify(o.session));
    } catch (e) { /* stockage bloqué */ }
  }, options);
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
}

const chevauche = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test('accueil : ni version, ni pied de page, ni « Didacticiel » ; la pastille de Ludo reste en bas à gauche @smoke', async ({ page }) => {
  // Compte de l'auteur : c'est lui qui voyait la version dans le pied de l'accueil.
  await accueil(page, { session: { access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email: 'fborel64@gmail.com' } } });
  await expect(page.locator('.pied p')).toBeHidden();
  await expect(page.locator('#ecran-accueil .version-badge')).toHaveCount(0);
  expect(await page.locator('footer.pied').evaluate((f) => f.getBoundingClientRect().height)).toBe(0); // plus de bandeau vert en bas
  await expect(page.getByRole('button', { name: 'Didacticiel avec Ludo' })).toHaveCount(0);

  const vp = page.viewportSize();
  const ludo = page.getByRole('button', { name: /Ludo, ton guide/ });
  await expect(ludo).toBeVisible();
  const l = await ludo.boundingBox();
  expect(l.x, 'à gauche').toBeLessThan(20);
  expect(vp.height - (l.y + l.height), 'tout en bas').toBeLessThan(20);
  expect(l.y + l.height).toBeLessThanOrEqual(vp.height);
  for (const b of await page.locator('.accueil-actions .btn').all()) {
    expect(chevauche(l, await b.boundingBox()), 'la pastille de Ludo cache « ' + (await b.textContent()).trim() + ' »').toBe(false);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  // Toucher la pastille : l'aide de l'accueil.
  await ludo.click();
  await expect(page.locator('#ludo-texte')).toContainText('Commencer l’aventure');
});

test('accueil : en quittant l’accueil, le pied de page (et la pastille de Ludo dedans) revient', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-parametres').click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
  await expect(page.locator('footer.pied')).toBeVisible();
  expect(await page.locator('footer.pied').evaluate((f) => f.getBoundingClientRect().height)).toBeGreaterThan(20);
  await expect(page.getByRole('button', { name: /Ludo, ton guide/ })).toBeVisible();
});

test('Paramètres › Aide : la version y est, pour tout le monde (cliquable pour l’auteur, voir version.spec.js)', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-parametres').click();
  await page.locator('#onglet-aide').click();
  await expect(page.locator('#aide-version')).toHaveText(/^v\d+\.\d+$/);
  await expect(page.locator('#panneau-aide .version-badge')).toHaveCount(0);
});

test('« Mon compte » : le bonhomme est au centre de la pastille ronde (téléphones et tablette) @smoke', async ({ page }) => {
  await accueil(page);
  const b = await page.locator('#btn-compte').boundingBox();
  if (b.width > 60) test.skip(); // ordinateur : pastille allongée avec le texte « Mon compte »
  const i = await page.locator('#btn-compte > svg.ico').boundingBox();
  expect(Math.abs((i.x + i.width / 2) - (b.x + b.width / 2)), 'décalage horizontal').toBeLessThanOrEqual(1);
  expect(Math.abs((i.y + i.height / 2) - (b.y + b.height / 2)), 'décalage vertical').toBeLessThanOrEqual(1);
});

test('« Mon compte » : un coffre qui remue dans l’angle tant qu’un coffre attend, rien sinon @smoke', async ({ page }) => {
  await accueil(page);
  const coffre = page.locator('#compte-coffre');
  // Un nouveau joueur a toujours son coffre du jour à ouvrir.
  await expect(coffre).toBeVisible();
  await expect(page.locator('#compte-coffre-aide')).toHaveText(/un coffre t’attend/);
  expect(await coffre.locator('svg').evaluate((e) => getComputedStyle(e).animationName)).not.toBe('none'); // il remue
  // Il est dans un angle de la pastille (bas droite), sans sortir de l'écran ni cacher le bonhomme.
  const p = await page.locator('#btn-compte').boundingBox(), c = await coffre.boundingBox(), vp = page.viewportSize();
  expect(c.x + c.width / 2, 'à droite').toBeGreaterThan(p.x + p.width * 0.6);
  expect(c.y + c.height / 2, 'en bas').toBeGreaterThan(p.y + p.height * 0.6);
  expect(c.x).toBeGreaterThanOrEqual(0);
  expect(c.y + c.height).toBeLessThanOrEqual(vp.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);

  // Tous les coffres du compte ouverts : plus de coffre sur la pastille.
  await page.evaluate(() => {
    const R = window.Recompenses;
    window.Joueurs.duCompte().forEach((j) => { const v = R.compte.pourJoueur(j.id); v.coffresAOuvrir().forEach((k) => v.ouvrir(k, () => 0.5)); });
    R.majTout();
  });
  await expect(coffre).toBeHidden();
  await expect(page.locator('#compte-coffre-aide')).toBeHidden();
  // Après un rechargement : toujours rien (le coffre du jour est ouvert).
  await page.reload();
  await expect(page.locator('#btn-commencer')).toBeVisible();
  await expect(coffre).toBeHidden();
});

test('« Mon compte » : le coffre revient quand un joueur gagne un niveau (coffre de niveau à ouvrir)', async ({ page }) => {
  await accueil(page);
  await page.evaluate(() => {
    const R = window.Recompenses;
    window.Joueurs.duCompte().forEach((j) => { const v = R.compte.pourJoueur(j.id); v.coffresAOuvrir().forEach((k) => v.ouvrir(k, () => 0.5)); });
    R.majTout();
  });
  await expect(page.locator('#compte-coffre')).toBeHidden();
  await page.evaluate(() => {
    const R = window.Recompenses, j = window.Joueurs.duCompte()[0], v = R.compte.pourJoueur(j.id);
    v.gagner(500); // plusieurs niveaux d'un coup : des coffres de niveau attendent
    R.compte.ecrire();
    R.majTout();
  });
  await expect(page.locator('#compte-coffre')).toBeVisible();
});
