// Audit de sécurité E2 (10/12/2026) : le jeu ne fait plus d'exception pour les navigateurs automatisés.
// Avant : navigator.webdriver vrai (Playwright, Selenium, robots d'aspiration) → la fenêtre « Connecte-toi pour jouer » ne s'ouvrait pas.
// Maintenant : seuls les tests l'écartent, avec un drapeau injecté avant le chargement (tests/base.js, addInitScript).
// Ce fichier utilise volontairement @playwright/test SANS la base commune : il joue le rôle d'un robot ordinaire.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';

test('aucun fichier du jeu ne teste navigator.webdriver', () => {
  const dossier = path.join(__dirname, '..', 'js');
  for (const f of fs.readdirSync(dossier).filter((n) => n.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(dossier, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // les commentaires peuvent en parler
    expect(code, f).not.toMatch(/navigator\s*\.\s*webdriver/);
  }
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  expect(html).not.toMatch(/webdriver/);
});

test('un navigateur automatisé sans le drapeau des tests voit la fenêtre de connexion @smoke', async ({ page }) => {
  await page.route(SERVICE + '/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  // 13/12/2026 : formats téléphone et tablette en hauteur : sans ce drapeau, seul « Tourne ton téléphone » se verrait (js/paysage.js).
  await page.addInitScript(() => { window.AVENTURA_TESTS_PORTRAIT = true; });
  await page.goto('./');
  expect(await page.evaluate(() => navigator.webdriver)).toBe(true); // c'est bien un robot
  await expect(page.locator('#fenetre-compte')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Bienvenue dans Aventura !' })).toBeVisible();
});

test('avec le drapeau injecté par les tests, la fenêtre reste fermée', async ({ page }) => {
  await page.route(SERVICE + '/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript(() => { window.AVENTURA_TESTS_SANS_FENETRE = true; window.AVENTURA_TESTS_PORTRAIT = true; });
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  await expect(page.locator('#fenetre-compte')).toBeHidden();
});

test('tous les autres fichiers de test passent par la base commune (drapeau injecté)', () => {
  const autres = fs.readdirSync(__dirname).filter((n) => n.endsWith('.spec.js') && n !== path.basename(__filename));
  const directs = autres.filter((n) => /require\(['"]@playwright\/test['"]\)/.test(fs.readFileSync(path.join(__dirname, n), 'utf8')));
  expect(directs, 'remplacer require(\'@playwright/test\') par require(\'./base\')').toEqual([]);
});
