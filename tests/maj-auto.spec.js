// v11.23 (demande du 10/12/2026) : mise à jour automatique sans bouton (js/maj-auto.js).
//  - version en ligne identique : aucun rechargement ;
//  - version en ligne plus récente : un seul rechargement (jamais de boucle) ;
//  - vérification impossible au lancement : elle est refaite à la première interaction.
const { test, expect } = require('./base');

// Backlog 768 : les tests coupent la mise à jour automatique (tests/base.js) ; ce fichier la remet, puisque c'est elle qu'il teste.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { window.AVENTURA_MAJ_AUTO = true; }); });
// Et sans ce drapeau, les autres tests ne voient jamais de rechargement, même si la version en ligne diffère.
test('tests : sans AVENTURA_MAJ_AUTO, la mise à jour automatique ne recharge pas la page', async ({ browser }) => {
  const ctx = await browser.newContext(); await ctx.addInitScript(() => { window.AVENTURA_TESTS_SANS_MAJ = true; window.AVENTURA_TESTS_SANS_FENETRE = true; });
  const page = await ctx.newPage(); let pages = 0, verifs = 0;
  await page.route('**/js/version.js?verif=*', (r) => { verifs++; return r.fulfill({ contentType: 'application/javascript', body: "var VERSION = '99.0';" }); });
  page.on('request', (q) => { if (q.isNavigationRequest() && q.frame() === page.mainFrame()) pages++; });
  await page.goto('./'); await page.waitForTimeout(1500);
  expect(pages).toBe(1); expect(verifs).toBe(0);
  await ctx.close();
});

const enLigne = (v) => (route) => route.fulfill({ contentType: 'application/javascript', body: "var VERSION = '" + v + "';" });

test('version identique : la page ne se recharge pas', async ({ page }) => {
  let navigations = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navigations++; });
  let verifs = 0;
  await page.route('**/js/version.js?verif=*', (r) => { verifs++; return r.continue(); });
  await page.goto('./');
  await expect.poll(() => verifs).toBe(1);
  await page.waitForTimeout(500);
  expect(navigations).toBe(1);
});

test('version en ligne plus récente : un seul rechargement, sans boucle', async ({ page }) => {
  let pages = 0, verifs = 0;
  await page.route('**/js/version.js?verif=*', (r) => { verifs++; return enLigne('99.0')(r); });
  page.on('request', (q) => { if (q.isNavigationRequest() && q.frame() === page.mainFrame()) pages++; });
  await page.goto('./');
  await expect.poll(() => pages).toBe(2);   // chargement + un rechargement
  await page.waitForTimeout(1500);
  expect(pages).toBe(2);                    // la version 99.0 n'existe pas vraiment : pas de deuxième tentative
  expect(verifs).toBe(2);
});

test('vérification impossible au lancement : refaite à la première interaction', async ({ page }) => {
  let verifs = 0, pages = 0;
  await page.route('**/js/version.js?verif=*', (r) => { verifs++; return verifs === 1 ? r.abort() : enLigne('99.0')(r); });
  page.on('request', (q) => { if (q.isNavigationRequest() && q.frame() === page.mainFrame()) pages++; });
  await page.goto('./');
  await expect.poll(() => verifs).toBe(1);
  expect(pages).toBe(1);
  await page.mouse.click(5, 5);             // première interaction
  await expect.poll(() => pages).toBe(2);
});
