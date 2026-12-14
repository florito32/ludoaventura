// Demande du 14/12/2026 : « Retour à l'accueil » (menu de la partie) ne recharge plus la page — un rechargement fait quitter le plein
// écran. Le jeu doit pourtant repartir comme à l'ouverture : on compare l'accueil, la préparation et l'état de la partie d'une
// page neuve à ceux d'une page où l'on vient de jouer puis de revenir à l'accueil.
const { test, expect } = require('./base');
const { rapide, lancerPartie, versReglages, cocherTout } = require('./aide');

// Instantané « visible » : écrans affichés, classes de <body>, états des champs de la préparation, état de la partie.
async function instantane(page) {
  return page.evaluate(() => {
    const ecrans = [...document.querySelectorAll('.ecran')].map((e) => e.id + ':' + (e.hidden ? 'cache' : 'visible'));
    const champs = [...document.querySelectorAll('#form-preparation input, #form-preparation select')].map((c) => (c.name || c.id) + '=' + (c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value));
    const ouverts = [...document.querySelectorAll('dialog[open]')].map((d) => d.id);
    const p = window.Aventura.partie;
    // (« ecran » vaut 'ecran-accueil' après un retour ; sur une page neuve il est absent : même chose pour le jeu)
    const etat = JSON.stringify(p, (k, v) => (k === 'aventure' ? v && v.id : k === 'ecran' && v === 'ecran-accueil' ? undefined : v));
    return { ecrans, classesBody: document.body.className, champs, ouverts, etat, plateau: document.getElementById('ecran-plateau').className };
  });
}

test('retour à l\'accueil : la page n\'est pas rechargée et le jeu repart comme une page neuve', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { sessionStorage.removeItem('ludoaventura-partie'); } catch (e) { /* */ } });
  await page.goto('/');
  await page.locator('#ecran-accueil').waitFor();
  const neuf = await instantane(page);

  await lancerPartie(page, { joueurs: 2 }); // (l'aide recharge la page au départ)
  // Repère posé sur la page : il disparaîtrait au moindre rechargement.
  await page.evaluate(() => { window.__sansRechargement = 42; });
  await page.locator('#btn-menu').click();
  await page.locator('#btn-accueil').click();
  await page.locator('#btn-confirmer-oui').click();
  await page.locator('#ecran-accueil').waitFor();

  expect(await page.evaluate(() => window.__sansRechargement), 'la page n\'a pas été rechargée').toBe(42);
  const apres = await instantane(page);
  expect(apres).toEqual(neuf);

  // Une deuxième partie se lance comme la première, SANS recharger (mêmes gestes que lancerPartie), puis un second retour est propre.
  await versReglages(page, 1);
  await cocherTout(page, 1);
  await page.getByRole('radio', { name: /^Viking/ }).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  await page.locator('#btn-menu').click();
  await page.locator('#btn-accueil').click();
  await page.locator('#btn-confirmer-oui').click();
  await page.locator('#ecran-accueil').waitFor();
  expect(await page.evaluate(() => window.__sansRechargement)).toBe(42);
  expect(await instantane(page)).toEqual(neuf);
});

test('retour à l\'accueil : l\'état de plein écran n\'est pas touché', async ({ page }) => {
  await rapide(page);
  await page.goto('/');
  const possible = await page.evaluate(() => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen));
  test.skip(!possible, 'plein écran indisponible dans ce navigateur de test');
  await lancerPartie(page, { joueurs: 1 });
  await page.evaluate(() => document.documentElement.requestFullscreen());
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.locator('#btn-menu').click();
  await page.locator('#btn-accueil').click();
  await page.locator('#btn-confirmer-oui').click();
  await page.locator('#ecran-accueil').waitFor();
  expect(await page.evaluate(() => !!document.fullscreenElement), 'toujours en plein écran sur l\'accueil').toBe(true);
});
