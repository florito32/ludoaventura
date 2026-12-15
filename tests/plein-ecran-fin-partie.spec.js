// v11.78 (demande du 15/12/2026) : à la fin d'une aventure, « Retour à l'accueil » ne recharge plus la page, pour rester en
// plein écran (Android), comme au retour d'un mini-jeu. Même chose pour « Retour à l'accueil » du menu de la partie.
const { test, expect } = require('./base');
const { repondre, lancerPartie, lancerLeDe } = require('./aide');

const plein = (page) => page.evaluate(() => !!(document.fullscreenElement || document.webkitFullscreenElement));

async function gagnerEnPleinEcran(page) {
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await lancerPartie(page, { joueurs: 1 });
  const possible = await page.evaluate(() => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled));
  test.skip(!possible, 'plein écran indisponible dans ce navigateur de test');
  await page.evaluate(() => { window.__sansRechargement = true; }); // disparaît si la page se recharge
  await page.locator('#btn-plein-ecran').click();
  await expect.poll(() => plein(page)).toBe(true);
  for (let t = 0; t < 5; t++) {
    await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
    await repondre(page, true);
    await lancerLeDe(page);
  }
  await expect(page.locator('#fin-titre')).toHaveText('Aventure réussie !');
  return page.evaluate(() => window.Aventura.partie.regles.points);
}

test('fin d\'aventure → « Retour à l’accueil » : on reste en plein écran, sans recharger, avec l\'envol des étoiles', async ({ page }) => {
  const pts = await gagnerEnPleinEcran(page);
  await page.getByRole('button', { name: 'Retour à l’accueil' }).click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  expect(await page.evaluate(() => window.__sansRechargement === true)).toBe(true);
  expect(await plein(page)).toBe(true);
  await expect(page.locator('.gain-accueil')).toHaveText('+' + pts + ' étoiles');
  await expect(page.locator('.gain-accueil')).toHaveCount(0, { timeout: 8000 });
  expect(await page.evaluate(() => window.Recompenses.compte.etat.total)).toBe(pts);
  // La partie est effacée : plus de règles en mémoire ni dans l'onglet, et une nouvelle aventure repart de zéro.
  const etat = await page.evaluate(() => ({ regles: window.Aventura.partie.regles, joueurs: window.Aventura.partie.joueurs.length,
    sauve: JSON.parse(sessionStorage.getItem('ludoaventura-partie') || '{}').jeu || null }));
  expect(etat).toEqual({ regles: null, joueurs: 0, sauve: null });
  await page.locator('#btn-commencer').click();
  await expect(page.locator('#ecran-mode')).toBeVisible();
  expect(await plein(page)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('menu de la partie → « Retour à l’accueil » : on reste en plein écran, sans recharger', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await lancerPartie(page, { joueurs: 1 });
  const possible = await page.evaluate(() => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled));
  test.skip(!possible, 'plein écran indisponible dans ce navigateur de test');
  await page.evaluate(() => { window.__sansRechargement = true; });
  await page.locator('#btn-plein-ecran').click();
  await expect.poll(() => plein(page)).toBe(true);
  await page.locator('#btn-menu').click();
  await page.locator('#btn-accueil').click();
  await page.locator('#btn-confirmer-oui').click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  expect(await page.evaluate(() => window.__sansRechargement === true)).toBe(true);
  expect(await plein(page)).toBe(true);
  expect(await page.evaluate(() => window.Aventura.partie.regles)).toBeNull();
});
