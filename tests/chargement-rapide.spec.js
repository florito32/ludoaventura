// Chargement rapide au lancement (demande du 11/12/2026 : « le jeu met une dizaine de secondes à s'ouvrir sur mon téléphone »).
// Cause : depuis la v11.30, la Content-Security-Policy est dans une balise <meta> (audit M3). Chrome coupe alors son
// « préchargeur » (preload scanner) : les 94 scripts de fin de page étaient téléchargés un par un, l'un après l'autre.
// Mesuré en 4G simulée : 2,0 s avant la v11.30, 6,8 s après. Correctif : attribut defer sur chaque script ; l'analyseur
// HTML ne s'arrête plus à chaque script, il les demande tous d'un coup (même ordre d'exécution, avant DOMContentLoaded).
const { test, expect } = require('./base');

test('index.html : chaque script externe porte defer (sinon, avec la CSP en <meta>, ils se téléchargent en série)', async ({ request }) => {
  const html = await (await request.get('./')).text();
  const scripts = html.match(/<script\b[^>]*>/g) || [];
  expect(scripts.length).toBeGreaterThan(50);
  const sansDefer = scripts.filter((s) => / src=/.test(s) && !/\bdefer\b/.test(s));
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
