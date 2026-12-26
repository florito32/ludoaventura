// v10.93 (demande du 02/12/2026) : la version n'est que dans Paramètres › Aide ; bouton plein écran qui ne passe plus sur les boutons de
// l'accueil ; mini-jeux sans phrase « 10 étoiles » ; « Qui joue ? » sans « Joueur 1 · pion rouge ».
const { test, expect } = require('./base');
const A = require('./aide');

const ADMIN = { access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email: 'auteur@example.com' } };
// Audit F3 (10/12/2026) : la base (est_admin, imitée ici) reconnaît l'auteur.
const estAdmin = (page) => page.route('https://qxaaqcivtnhikppwmgdh.supabase.co/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: new URL(route.request().url()).pathname === '/rest/v1/rpc/est_admin' ? 'true' : '[]' }));
const chevauche = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test('la version (même pour l’auteur) n’est visible nulle part sauf dans Paramètres › Aide, pas même sur le plateau @smoke', async ({ page }) => {
  await estAdmin(page);
  await page.addInitScript((s) => { try { localStorage.setItem('ludoaventura-session', JSON.stringify(s)); } catch (e) { /* */ } }, ADMIN);
  await page.addInitScript(() => { window.AVENTURA_DIDA = false; }); // compte imité : pas de didacticiel de l'aventure (v11.92)
  await A.lancerPartie(page, { joueurs: 1 });
  await expect(page.locator('#ecran-plateau')).toBeVisible();
  await expect(page.locator('footer.pied')).not.toContainText(/v\d+\.\d+/);
  await expect(page.locator('.pied .version-badge')).toHaveCount(0);
  await expect(page.locator('[data-version]')).toHaveCount(1); // un seul emplacement : Paramètres › Aide
  expect(await page.locator('[data-version]').evaluate((e) => !!e.closest('#panneau-aide'))).toBe(true);
});

test('accueil : le bouton plein écran ne passe sur aucun bouton', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  // Le bouton plein écran n'existe pas sur tous les navigateurs : on le montre comme le fait js/plein-ecran.js.
  await page.evaluate(() => { document.getElementById('btn-plein-ecran').hidden = false; });
  const f = await page.locator('#btn-plein-ecran').boundingBox();
  for (const b of await page.locator('.accueil-actions .btn').all()) {
    expect(chevauche(f, await b.boundingBox()), 'plein écran sur « ' + (await b.textContent()).trim() + ' »').toBe(false);
  }
});

test('mini-jeux : plus de phrase « choisis un mini-jeu… 10 étoiles » ; « Qui joue ? » sans « Joueur 1 · pion »', async ({ page }) => {
  await page.goto('./');
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
  await expect(page.locator('#ecran-minijeux')).not.toContainText('tu gagnes');
  await expect(page.locator('#ecran-minijeux')).not.toContainText('Choisis un mini-jeu');
  await page.locator('.minijeu-carte').first().click();
  await expect(page.getByRole('dialog', { name: 'Qui joue ?' })).toBeVisible();
  await expect(page.locator('#fenetre-joueurs .cj-etiq').first()).toBeHidden(); // libellé « Joueur 1 · pion rouge » masqué
  await expect(page.locator('#fenetre-joueurs')).not.toContainText(/pion/i, { useInnerText: true });
  await expect(page.locator('#fenetre-joueurs .cj-nom').first()).toBeVisible();
});
