// Installer Aventura sur l'écran d'accueil (v11.82, demande du 18/12/2026, js/installer.js).
// Carte « Installer l'application » dans Paramètres › Aide : cachée sur ordinateur et dans l'application installée ;
// Android : bouton qui ouvre la fenêtre du navigateur (événement beforeinstallprompt) ; iPhone / iPad : les étapes à suivre.
const { test, expect, sansFenetre } = require('./base');

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'ordinateur', 'écrans créés par le test : un seul passage suffit'); });

const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

async function ouvrirAide(page) {
  await page.goto('./');
  await page.evaluate(() => document.getElementById('btn-parametres').click());
  await page.evaluate(() => document.getElementById('panneau-aide').removeAttribute('hidden'));
}

async function ecran(browser, { ua, tactile = true, width = 800, height = 400 }) {
  const ctx = await browser.newContext({ userAgent: ua, viewport: { width, height }, isMobile: tactile, hasTouch: tactile });
  await sansFenetre(ctx);
  return ctx;
}

test('ordinateur : la carte « Installer l\'application » reste cachée', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: undefined, tactile: false, width: 1280, height: 800 });
  const page = await ctx.newPage();
  await ouvrirAide(page);
  await expect(page.locator('#installer-carte')).toBeHidden();
  await ctx.close();
});

test('Android : le bouton ouvre la fenêtre d\'installation du navigateur (beforeinstallprompt)', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_ANDROID });
  const page = await ctx.newPage();
  await ouvrirAide(page);
  // Sans l'événement, la carte donne les étapes du menu, pas de bouton.
  await expect(page.locator('#installer-carte')).toBeVisible();
  await expect(page.locator('#installer-texte')).toContainText('Installer l’application');
  await expect(page.locator('#btn-installer')).toBeHidden();
  // Le navigateur propose l'installation : le bouton apparaît et ouvre la fenêtre.
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    window.__prompt = 0;
    e.prompt = () => { window.__prompt++; return Promise.resolve(); };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
  });
  await expect(page.locator('#btn-installer')).toBeVisible();
  await page.locator('#btn-installer').click();
  expect(await page.evaluate(() => window.__prompt)).toBe(1);
  await expect(page.locator('#btn-installer')).toBeHidden(); // un événement ne sert qu'une fois
  await ctx.close();
});

test('iPhone : la carte explique « Partager › Sur l\'écran d\'accueil », sans bouton', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_IPHONE });
  const page = await ctx.newPage();
  await ouvrirAide(page);
  await expect(page.locator('#installer-carte')).toBeVisible();
  await expect(page.locator('#installer-texte')).toContainText('Sur l’écran d’accueil');
  await expect(page.locator('#btn-installer')).toBeHidden();
  await ctx.close();
});

test('application déjà installée (mode application) : la carte est cachée', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_ANDROID });
  await ctx.addInitScript(() => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  });
  const page = await ctx.newPage();
  await ouvrirAide(page);
  await expect(page.locator('#installer-carte')).toBeHidden();
  await ctx.close();
});

test('application installée en plein écran (display-mode fullscreen) : la carte est cachée', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_ANDROID });
  await ctx.addInitScript(() => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*fullscreen/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  });
  const page = await ctx.newPage();
  await ouvrirAide(page);
  await expect(page.locator('#installer-carte')).toBeHidden();
  await ctx.close();
});

test('« Tourne ton téléphone » : bouton d\'installation sur Android si le jeu n\'est pas installé, caché sinon', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_ANDROID, width: 412, height: 839 });
  await ctx.addInitScript(() => { window.AVENTURA_TESTS_TOURNE = true; window.__invites = 0; });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Tourne ton téléphone' })).toBeVisible();
  // v11.89 : Android, pas encore d'événement du navigateur : le bouton est là tout de suite et montre les étapes du menu.
  await expect(page.locator('#btn-installer-tourne')).toBeVisible();
  await expect(page.locator('#installer-tourne-aide')).toBeHidden();
  await page.locator('#btn-installer-tourne').click();
  await expect(page.locator('#installer-tourne-aide')).toBeVisible();
  // Chrome signale que le jeu est installable : le bouton apparaît, et un toucher ouvre la fenêtre du navigateur.
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => { window.__invites++; return Promise.resolve(); };
    e.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(e);
  });
  await expect(page.locator('#installer-tourne-aide')).toBeHidden();
  await page.locator('#btn-installer-tourne').click();
  expect(await page.evaluate(() => window.__invites)).toBe(1);
  // Après un refus, l'événement est consommé : le bouton reste et ne montre plus que les étapes du menu.
  await expect(page.locator('#btn-installer-tourne')).toBeVisible();
  await ctx.close();
});

test('« Tourne ton téléphone » : pas de bouton d\'installation quand le jeu est déjà installé', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_ANDROID, width: 412, height: 839 });
  await ctx.addInitScript(() => {
    window.AVENTURA_TESTS_TOURNE = true;
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*fullscreen/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
  });
  const page = await ctx.newPage();
  await page.goto('./');
  await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })));
  await expect(page.locator('#btn-installer-tourne')).toBeHidden();
  await ctx.close();
});

test('« Tourne ton téléphone » : iPhone, pas de bouton d\'installation', async ({ browser }) => {
  const ctx = await ecran(browser, { ua: UA_IPHONE, width: 390, height: 844 });
  await ctx.addInitScript(() => { window.AVENTURA_TESTS_TOURNE = true; });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Tourne ton téléphone' })).toBeVisible();
  await expect(page.locator('#btn-installer-tourne')).toBeHidden();
  await ctx.close();
});

