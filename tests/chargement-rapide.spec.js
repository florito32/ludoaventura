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
  const sansDefer = scripts.filter((s) => / src=/.test(s) && !/\b(defer|async)\b/.test(s) && !/lancement-garde\.js/.test(s)); // async : js/lancement.js (v11.39) ; bloquant exprès : js/lancement-garde.js (v11.44, minuscule)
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

// Blocage signalé le 12/12/2026 (retour à l'accueil → rechargement) : le script du lancement s'exécutait avant que l'écran
// #lancement soit lu par le navigateur, ne le trouvait pas et le laissait à l'écran pour toujours, jauge vide.
// Ici on recrée exactement ce cas : le script est placé AVANT l'écran dans la page.
test('lancement : même si le script s’exécute avant que l’écran existe, l’écran finit par disparaître', async ({ page }) => {
  const js = await (await page.request.get('./js/lancement.js')).text();
  await page.route('**/test-lancement-tot', (r) => r.fulfill({ contentType: 'text/html', body:
    '<!DOCTYPE html><html><head><meta charset="utf-8"><script>' + js + '</script></head><body>' +
    '<div class="lancement" id="lancement"><img class="lancement-arche" alt=""><div class="lancement-barre"><i></i></div><p class="lancement-etape"></p></div>' +
    '<p id="contenu">prêt</p></body></html>' }));
  await page.goto('./test-lancement-tot');
  await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator('#contenu')).toBeVisible();
});

// Retour à l'accueil après une partie (recharge la page) : plusieurs rechargements de suite, réseau lent, l'écran ne reste jamais.
test('lancement : rechargements répétés sur réseau lent, l’écran disparaît à chaque fois', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name !== 'ordinateur', 'mesure réseau faite une fois, sur ordinateur (Chrome)');
  await page.goto('./');
  await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 15000 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 15000 });
    await expect(page.locator('#btn-commencer')).toBeVisible();
  }
});

// Choix de l'utilisateur (12/12/2026) : l'écran vert n'apparaît qu'à l'ouverture du jeu, jamais au retour à l'accueil après une partie.
const { repondre, lancerPartie, lancerLeDe } = require('./aide');
test('retour à l’accueil après une partie : pas de rechargement, donc pas d’écran de lancement', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await lancerPartie(page, { joueurs: 1 });
  for (let t = 0; t < 5; t++) {
    await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
    await repondre(page, true);
    await lancerLeDe(page);
  }
  await expect(page.locator('#fin-titre')).toHaveText('Aventure réussie !');
  // 14/12/2026 : le retour à l'accueil ne recharge plus la page (le plein écran serait perdu) : l'écran de lancement ne peut donc
  // pas revenir. On le surveille tout de même, et on pose un repère qu'un rechargement effacerait.
  await page.evaluate(() => {
    window.__repere = 1; window.__lancementVu = false;
    new MutationObserver(() => { const l = document.getElementById('lancement'); if (l && getComputedStyle(l).display !== 'none') window.__lancementVu = true; })
      .observe(document, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Retour à l’accueil' }).click();
  await expect(page.locator('#btn-commencer')).toBeVisible();
  expect(await page.evaluate(() => window.__repere), 'pas de rechargement').toBe(1);
  expect(await page.evaluate(() => window.__lancementVu)).toBe(false);
});
