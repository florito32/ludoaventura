// Numéro de version + historique au clic, réservés au compte de l'auteur (v9.5, 17/11/2026).
// Audit de sécurité F3 (10/12/2026) : ce n'est plus l'adresse e-mail (écrite dans le code public) qui décide, mais la base :
// fonction est_admin() de Supabase, appelée avec le jeton du joueur. Ici le service Supabase est imité (aucun appel réel).
const { test, expect } = require('./base');
const fs = require('fs');
const path = require('path');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';
// Session enregistrée comme le fait js/compte.js (jetons factices).
function session(email) {
  return { access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email } };
}
// Service imité : est_admin() répond « admin » ; on compte les demandes.
async function service(page, admin) {
  const appels = { estAdmin: 0 };
  await page.route(SERVICE + '/**', (route) => {
    const chemin = new URL(route.request().url()).pathname;
    if (chemin === '/rest/v1/rpc/est_admin') { appels.estAdmin++; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(admin) }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  return appels;
}
async function avecSession(page, s) {
  await page.addInitScript((x) => { try { localStorage.setItem('ludoaventura-session', JSON.stringify(x)); localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } }, s);
}
async function ouvrirAide(page) {
  await page.locator('#btn-parametres').click();
  await page.locator('#onglet-aide').click();
  await expect(page.locator('#aide-version')).toHaveText(/^v\d+\.\d+$/);
}

test('aucune adresse e-mail dans js/version.js ; le rôle vient de la base (est_admin)', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'version.js'), 'utf8');
  expect(code).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  expect(code).toMatch(/rpc\('est_admin'/);
  // Aucun fichier publié (scripts, pages, données) ne contient l'adresse personnelle de l'auteur.
  const racine = path.join(__dirname, '..');
  const fichiers = (d) => fs.readdirSync(path.join(racine, d), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (['node_modules', '.git', 'tests', 'test-results'].includes(e.name) ? [] : fichiers(path.join(d, e.name)))
      : /\.(js|html|json|css|txt)$/.test(e.name) ? [path.join(d, e.name)] : []);
  for (const f of fichiers('.')) expect(fs.readFileSync(path.join(racine, f), 'utf8'), f).not.toMatch(/fborel64/i);
});

test('un joueur sans compte ne voit pas la version, et la base n’est pas interrogée @smoke', async ({ page }) => {
  const appels = await service(page, true);
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  await ouvrirAide(page);
  await expect(page.locator('.version-badge')).toHaveCount(0);
  expect(appels.estAdmin).toBe(0);
});

test('un compte que la base ne reconnaît pas comme auteur ne voit pas l’historique, quelle que soit son adresse @smoke', async ({ page }) => {
  const appels = await service(page, false);
  await avecSession(page, session('auteur@example.com'));
  await page.goto('./');
  await ouvrirAide(page);
  await expect.poll(() => appels.estAdmin).toBeGreaterThan(0);
  await expect(page.locator('.version-badge')).toHaveCount(0);
  await expect(page.locator('#aide-version')).toBeVisible();
});

test('session inventée (jeton refusé par la base) : pas d’historique', async ({ page }) => {
  await page.route(SERVICE + '/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{"message":"JWT invalide"}' }));
  await avecSession(page, session('n-importe@example.com'));
  await page.goto('./');
  await ouvrirAide(page);
  await page.waitForTimeout(300);
  await expect(page.locator('.version-badge')).toHaveCount(0);
});

test('le compte reconnu par la base voit la version dans Paramètres › Aide et ouvre l’historique au clic @smoke', async ({ page }) => {
  await service(page, true);
  await avecSession(page, session('joueur@example.com'));
  await page.goto('./');
  // v10.91 (demande du 02/12/2026) : l'accueil n'a plus de pied de page, donc plus de version.
  await expect(page.locator('#ecran-accueil .version-badge, .pied p')).toBeHidden();
  await page.locator('#btn-parametres').click();
  await page.locator('#onglet-aide').click();
  const badge = page.locator('#panneau-aide .version-badge');
  await expect(badge).toBeVisible();
  await expect(page.locator('#aide-version')).toBeHidden(); // le badge prend la place du numéro simple
  await expect(badge).toHaveText(/^v\d+\.\d+ — historique des versions$/);

  await badge.click();
  const dialog = page.getByRole('dialog', { name: 'Historique des versions' });
  await expect(dialog).toBeVisible();
  // La version affichée est bien la première entrée de l'historique.
  const version = (await badge.textContent()).match(/v\d+\.\d+/)[0];
  await expect(dialog.locator('.version-list > li').first().locator('h3')).toContainText(version);

  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await expect(dialog).toBeHidden();
});
