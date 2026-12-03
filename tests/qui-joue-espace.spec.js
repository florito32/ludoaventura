// v11.13 (demande du 03/12/2026) : dans la fenêtre « Qui joue ? », l'écart entre la dernière bulle joueur et « C'est parti »
// est le même qu'entre « C'est parti » et « Annuler ».
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs } = require('./aide');

test('Qui joue ? : même écart bulle joueur → « C’est parti » et « C’est parti » → « Annuler »', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="ajoute"]').first().click();
  const fenetre = page.getByRole('dialog', { name: 'Qui joue ?' });
  await fenetre.waitFor();
  const boite = async (sel) => fenetre.locator(sel).first().boundingBox();
  const ligne = await boite('.cj-ligne:last-of-type');
  const parti = await boite('#fenetre-joueurs-ok');
  const annuler = await boite('#fenetre-joueurs-annuler');
  const ecartHaut = parti.y - (ligne.y + ligne.height);
  const ecartBas = annuler.y - (parti.y + parti.height);
  expect(ecartHaut).toBeGreaterThan(3);
  expect(Math.abs(ecartHaut - ecartBas)).toBeLessThanOrEqual(1);
});
