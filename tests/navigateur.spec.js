// Pas de copie hors ligne ni de service worker (v6.48, 12/11/2026) : l'ancienne est nettoyée. Depuis la v11.82 (18/12/2026) le jeu est
// de nouveau installable sur l'écran d'accueil (manifeste), sans service worker : il vient toujours du site en ligne.
const { test, expect } = require('./base');

test('installable sur téléphone et tablette : manifeste présent, mais toujours ni service worker ni copie hors ligne @smoke', async ({ page, request }) => {
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
  // v11.82 (18/12/2026) : le manifeste revient (Android, iPhone, iPad).
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  const rep = await request.get('manifest.webmanifest');
  expect(rep.status()).toBe(200);
  const m = await rep.json();
  expect(m.name).toBe('Aventura');
  // v11.86 : l'application installée s'ouvre directement en plein écran (repli : standalone si le téléphone ne sait pas).
  expect(m.display).toBe('fullscreen');
  expect(m.display_override).toEqual(['fullscreen', 'standalone']);
  expect(m.orientation).toBe('landscape');
  // Critères d'installation Android : nom, adresse de départ, icônes 192 et 512 qui existent.
  expect(m.start_url).toBeTruthy();
  const tailles = m.icons.map((i) => i.sizes);
  expect(tailles).toContain('192x192'); expect(tailles).toContain('512x512');
  for (const ic of m.icons) expect((await request.get(new URL(ic.src, page.url()).href)).ok()).toBeTruthy();
  const icone = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(new URL(icone, page.url()).href)).ok()).toBeTruthy();
});

test('aucun service worker n\'est enregistré', async ({ page }) => {
  await page.goto('./');
  await page.waitForLoadState('load');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0);
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(false);
});

test('l\'ancienne copie hors ligne est vidée à l\'ouverture', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(async () => { await (await caches.open('ludoaventura-v6.47')).put('ancien', new Response('x')); });
  await page.reload();
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([]);
});

test('un ancien service worker se nettoie et se désinscrit (sw.js)', async ({ page }) => {
  await page.goto('./');
  // Comme un appareil qui avait la version installable : copie hors ligne + service worker.
  await page.evaluate(async () => {
    await (await caches.open('ludoaventura-v6.47')).put('ancien', new Response('x'));
    await navigator.serviceWorker.register('sw.js');
  });
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length)), { timeout: 10000 }).toBe(0);
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([]);
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
});
