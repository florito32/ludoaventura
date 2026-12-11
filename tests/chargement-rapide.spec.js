// Chargement rapide au lancement (demande du 11/12/2026 : « le jeu met une dizaine de secondes à s'ouvrir sur mon téléphone »).
// Cause : depuis la v11.30, la Content-Security-Policy est dans une balise <meta> (audit M3). Chrome coupe alors son
// « préchargeur » (preload scanner) : les 94 scripts de fin de page étaient téléchargés un par un, l'un après l'autre.
// Mesuré en 4G simulée : 2,0 s avant la v11.30, 6,8 s après. Correctif : attribut defer sur chaque script ; l'analyseur
// HTML ne s'arrête plus à chaque script, il les demande tous d'un coup (même ordre d'exécution, avant DOMContentLoaded).
const { test, expect } = require('./base');

test('index.html : chaque script externe porte defer (ou async) (sinon, avec la CSP en <meta>, ils se téléchargent en série)', async ({ request }) => {
  const html = await (await request.get('./')).text();
  const scripts = html.match(/<script\b[^>]*>/g) || [];
  expect(scripts.length).toBeGreaterThan(50);
  const sansDefer = scripts.filter((s) => / src=/.test(s) && !/\b(defer|async)\b/.test(s)); // async : seulement js/lancement.js (v11.39)
  expect(sansDefer, 'scripts sans defer : ' + sansDefer.join(', ')).toEqual([]);
});

test('lancement : avec un réseau lent, les scripts du jeu partent en parallèle et l’accueil s’affiche', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name !== 'telephone', 'mesure réseau faite une fois, sur téléphone (Chrome)');
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  // 150 ms de latence par requête : en série, 94 scripts prendraient au moins 14 s ; en parallèle, bien moins de 3 s.
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: -1, uploadThroughput: -1 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#btn-commencer')).toBeVisible();
  const departs = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter((e) => e.initiatorType === 'script' && /\/js\/[^?]+\.js$/.test(e.name))
    .map((e) => e.startTime));
  expect(departs.length).toBeGreaterThan(50);
  const ecart = Math.max(...departs) - Math.min(...departs);
  expect(ecart, 'écart entre le premier et le dernier script demandé (ms)').toBeLessThan(3000);
});

// Écran de lancement (v11.39, backlog ligne 751 ; choix de l'utilisateur : « L'arche s'éclaire », pas d'écran si prêt en moins de
// 0,1 s, passage vers l'accueil en 0,4 s, barre de progression). Il ne fait jamais attendre et laisse passer les touchers.
test('lancement : l’arche s’affiche pendant le chargement, puis l’écran disparaît dès que le jeu est prêt', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name !== 'telephone', 'mesure réseau faite une fois, sur téléphone (Chrome)');
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: -1, uploadThroughput: -1 });
  await page.goto('./', { waitUntil: 'commit' });
  const ecran = page.locator('#lancement');
  // css/lancement.css arrivée (avant, la page n'est pas encore peinte) : l'écran recouvre tout, puis apparaît après 0,1 s.
  await expect.poll(() => ecran.evaluate((e) => getComputedStyle(e).position), { timeout: 10000 }).toBe('fixed');
  await expect.poll(() => ecran.evaluate((e) => +getComputedStyle(e).opacity), { timeout: 5000 }).toBeGreaterThan(0.5);
  await expect(ecran.locator('.lancement-arche')).toBeVisible();
  await expect(ecran).toHaveAttribute('aria-hidden', 'true');
  expect(await ecran.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  await expect(ecran).toHaveCount(0, { timeout: 20000 });           // retiré une fois le jeu prêt
  await expect(page.locator('#btn-commencer')).toBeVisible();
});

test('lancement : ne bloque pas l’accueil (on peut toucher « Commencer » tout de suite, pas de débordement)', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 5000 });
  await page.locator('#btn-commencer').click();
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(largeur).toBeLessThanOrEqual(0);
});
