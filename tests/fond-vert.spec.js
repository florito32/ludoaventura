// v10.95 (demande du 02/12/2026) : nouveau fond vert feuillage derrière les écrans du jeu.
//  - l'image img/fond-vert.webp est le fond fixe de la page (derrière le contenu) ;
//  - elle se charge vraiment (pas de fichier manquant) ;
//  - aucun débordement horizontal sur la préparation de partie, aux 4 formats.
const { test, expect } = require('@playwright/test');

test('fond vert : image chargée, fixe, derrière le contenu, sans débordement @smoke', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* stockage bloqué */ } });
  await page.goto('./');
  await page.locator('#btn-commencer').click();
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  const fond = await page.evaluate(() => {
    const s = getComputedStyle(document.body, '::before');
    return { position: s.position, z: s.zIndex, image: s.backgroundImage, taille: s.backgroundSize };
  });
  expect(fond.position).toBe('fixed');
  expect(Number(fond.z)).toBeLessThan(0);
  expect(fond.image).toContain('fond-vert.webp');
  expect(fond.taille).toBe('cover');
  const rep = await page.request.get('img/fond-vert.webp');
  expect(rep.ok()).toBe(true);
  expect(rep.headers()['content-type']).toContain('image/webp');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'débordement horizontal').toBe(false);
});
