// v11.70 (demande du 14/12/2026) : « Choisis ton aventure » en deux colonnes.
// À gauche la liste des aventures (elle défile), à droite l'aventure choisie : histoire courte, objectif,
// « Écouter l'histoire » (voix) et « Lancer la partie ». Rien ne déborde, sur les 4 formats.
const { test, expect } = require('./base');
const { versReglages, cocherTout } = require('./aide');

async function etape3(page, joueurs = 1) {
  await page.goto('./');
  await versReglages(page, joueurs);
  await cocherTout(page, joueurs);
  await expect(page.locator('#liste-aventures')).toBeVisible();
}

test('liste à gauche, résumé et bouton « Lancer la partie » à droite, sans débordement', async ({ page }) => {
  await etape3(page);
  const liste = await page.locator('#liste-aventures').boundingBox();
  const panneau = await page.locator('.aventure-panneau').boundingBox();
  expect(liste.x + liste.width).toBeLessThanOrEqual(panneau.x + 1); // la liste est bien à gauche du panneau
  const lancer = page.locator('#btn-lancer');
  await expect(lancer).toBeInViewport();
  const b = await lancer.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(panneau.x - 1); // le bouton est dans la colonne de droite
  expect(b.x + b.width).toBeLessThanOrEqual(panneau.x + panneau.width + 1);
  // Aucun défilement horizontal, ni sur la page ni dans l'étape.
  const mesures = await page.evaluate(() => {
    const c = document.querySelector('.etape-aventure');
    return { page: document.documentElement.scrollWidth - innerWidth, etape: c.scrollWidth - c.clientWidth, pageH: document.documentElement.scrollHeight - innerHeight };
  });
  expect(mesures.page).toBeLessThanOrEqual(0);
  expect(mesures.etape).toBeLessThanOrEqual(0);
  // Le résumé (nom, histoire, objectif) est visible dans la fenêtre.
  await expect(page.locator('#aventure-detail h3')).toContainText('Viking');
  await expect(page.locator('#aventure-detail .detail-objectif')).toBeInViewport();
  await expect(page.locator('#aventure-detail .aventure-histoire')).toBeInViewport();
});

test('la liste défile : on atteint la dernière aventure et le résumé suit', async ({ page }) => {
  await etape3(page);
  await expect(page.locator('.aventure')).toHaveCount(10);
  const incas = page.getByRole('radio', { name: /^Incas/ });
  await incas.check({ force: true });
  await page.locator('.aventure:has(input:checked)').scrollIntoViewIfNeeded();
  await expect(page.locator('#aventure-detail h3')).toContainText('Incas');
  await expect(page.locator('#aventure-detail')).toContainText('Difficile');
  await expect(page.locator('#aventure-detail')).toContainText('21 pierres à ajuster');
  await expect(page.locator('.aventure:has(input:checked)')).toBeInViewport({ ratio: 0.9 });
  // Le bouton reste visible quelle que soit l'aventure choisie.
  await expect(page.locator('#btn-lancer')).toBeInViewport();
});

test('« Écouter l’histoire » lit le nom, l’histoire et l’objectif ; caché si l’histoire est à venir', async ({ page }) => {
  await page.addInitScript(() => {
    window.__lu = [];
    // Voix de la page : on remplace la lecture pour vérifier le texte (la synthèse vocale n'existe pas en test).
    const garde = () => { if (window.Voix) { window.Voix.disponible = () => true; window.Voix.lire = (t) => { window.__lu.push(t); return true; }; window.Voix.taire = () => { window.__lu.push('<silence>'); }; } else setTimeout(garde, 20); };
    garde();
  });
  await etape3(page);
  // Le bouton lit le texte de l'aventure choisie (le 1er toucher lit).
  const ecouter = page.locator('#btn-ecouter-aventure');
  await expect(ecouter).toBeVisible();
  await page.evaluate(() => { window.Voix.disponible = () => true; });
  await ecouter.evaluate((b) => { b.disabled = false; });
  await ecouter.click();
  const lu = await page.evaluate(() => window.__lu.filter((t) => t !== '<silence>'));
  expect(lu).toHaveLength(1);
  expect(lu[0]).toContain('Viking.');
  expect(lu[0]).toContain('Ton pire ennemi, Ragnar'); // histoire en entier, version « tu » (seul)
  expect(lu[0]).toContain('Objectif de l’équipe : 15 troncs d’arbre à couper');
  // Changer d'aventure coupe la voix de l'histoire.
  await page.getByRole('radio', { name: /^Chevalier/ }).check({ force: true });
  expect(await page.evaluate(() => window.__lu.includes('<silence>'))).toBe(true);
  await expect(page.locator('#aventure-detail h3')).toContainText('Chevalier');
  // Égypte : histoire « à venir » → pas de bouton « Écouter l'histoire ».
  await page.getByRole('radio', { name: /^Égypte/ }).check({ force: true });
  await expect(page.locator('#aventure-detail')).toContainText('Histoire à venir.');
  await expect(ecouter).toBeHidden();
  await page.getByRole('radio', { name: /^Mayas/ }).check({ force: true });
  await expect(ecouter).toBeVisible();
});

test('« Lancer la partie » (colonne de droite) lance l’aventure choisie', async ({ page }) => {
  await etape3(page);
  await page.getByRole('radio', { name: /^Mayas/ }).check({ force: true });
  await page.locator('#btn-lancer').click();
  await expect(page.locator('#ecran-plateau')).toBeVisible();
  await expect(page.locator('#rouleau-nom')).toHaveText('Mayas');
});
