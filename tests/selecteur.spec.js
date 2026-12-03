// v10.92 (demande du 02/12/2026, apparence D de la page de test outils/propositions-preparation.html) : la préparation de la partie
// personnalisée tient sur UN seul écran : « Ma matière », « Et plus précisément », « Mon niveau » (étoiles), puis « Valider ».
// Les cases rondes et leur logique (js/plateau.js) ne changent pas ; js/selecteur.js ne fait que l'affichage (boutons illustrés, étoiles).
// (Remplace les tests des onglets et bandeaux déroulants de la v10.13.)
const { test, expect } = require('@playwright/test');
const { rapide, versReglages, valider, cocher, choisir, creerJoueurs } = require('./aide');

// Rien ne déborde de l'écran ni de la zone des réglages.
async function sansDebordement(page) {
  const d = await page.evaluate(() => {
    const c = document.querySelector('#reglages-joueur');
    return Math.max(document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - document.documentElement.clientWidth, c.scrollHeight - c.clientHeight);
  });
  expect(d).toBeLessThanOrEqual(1);
}
// Toutes les images de boutons visibles sont chargées.
async function imagesChargees(page, selecteur) {
  const r = await page.locator(selecteur + ' .pack-img').evaluateAll((l) => l.filter((i) => i.offsetParent !== null).map((i) => i.complete && i.naturalWidth > 0));
  expect(r.length).toBeGreaterThan(0);
  expect(r.every(Boolean)).toBe(true);
}

test('mathématiques : matière, « Et plus précisément », niveau en étoiles, signes, puis « Valider »', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  // Au départ : seules les matières (6 boutons illustrés), ni séparateur ni niveau.
  await expect(page.locator('#matiere-titre')).toHaveText('Ma matière :');
  await expect(page.locator('#matieres .pack-img')).toHaveCount(6);
  await imagesChargees(page, '#matieres');
  await expect(page.locator('#sep-precis')).toBeHidden();
  await expect(page.locator('#reglage-niveau-prog')).toBeHidden();
  // Les noms restent lus par les lecteurs d'écran (texte caché à l'œil).
  await expect(page.locator('#matieres label', { hasText: 'Mathématiques' })).toHaveCount(1);
  // Mathématiques → « Et plus précisément : » et Calcul mental / Problèmes, sur le même écran.
  await choisir(page, '#matieres', 'Mathématiques');
  await expect(page.locator('#sep-precis')).toBeVisible();
  await expect(page.locator('#sep-precis')).toHaveText('Et plus précisément :');
  await expect(page.locator('#reglage-type-maths')).toBeVisible();
  await expect(page.locator('#matieres')).toBeVisible(); // les matières restent affichées (plus de bandeau qui se ferme)
  await imagesChargees(page, '#type-maths');
  await choisir(page, '#type-maths', 'Problèmes');
  await expect(page.locator('#type-maths input[value="probleme"]')).toBeChecked();
  // Le niveau : 10 étoiles ; celles jusqu'au niveau choisi sont dorées et le niveau est écrit dans l'étoile retenue.
  await expect(page.locator('#reglage-niveau-prog')).toBeVisible();
  await expect(page.locator('#niveau-prog .pack-etoile')).toHaveCount(10);
  await page.locator('#niveau-prog label').nth(3).click(); // niveau 4
  await expect(page.locator('#niveau-prog input[value="4"]')).toBeChecked();
  await expect(page.locator('#niveau-prog .pack-etoile.doree')).toHaveCount(4);
  await expect(page.locator('#niveau-prog input[value="4"] + span')).toHaveAttribute('data-n', '4');
  // Signes par calcul : sur le même écran.
  await expect(page.locator('#reglage-nb-signes')).toBeVisible();
  await choisir(page, '#nb-signes', '2');
  await sansDebordement(page);
  // On change d'avis : un autre niveau redore les étoiles, une autre matière fait disparaître ce qui ne la concerne pas.
  await page.locator('#niveau-prog label').nth(6).click();
  await expect(page.locator('#niveau-prog .pack-etoile.doree')).toHaveCount(7);
  // Un seul « Valider » ; il passe à l'écran suivant.
  await expect(page.getByRole('button', { name: 'Valider', exact: true })).toHaveCount(1);
  await valider(page);
  await expect(page.locator('#reglages-maths')).toBeVisible();
  expect(await page.evaluate(() => window.Aventura.partie.maths[0].type)).toBe('probleme');
});

test('français : Orthographe, Conjugaison, Grammaire illustrés ; Orthographe mène au choix des thèmes', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await choisir(page, '#matieres', 'Français');
  await expect(page.locator('#sep-precis')).toBeVisible();
  await expect(page.locator('#francais .pack-img')).toHaveCount(3);
  await imagesChargees(page, '#francais');
  await choisir(page, '#francais', 'Orthographe');
  await expect(page.locator('#reglage-niveau-prog')).toBeVisible();
  await expect(page.locator('#reglage-nb-signes')).toBeHidden(); // pas de signes en français
  await sansDebordement(page);
  await valider(page);
  await page.locator('#ortho-packs').waitFor();
});

test('géographie : Quiz et Normal illustrés ; l\'écran tient sans défiler', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await choisir(page, '#matieres', 'Géographie');
  await expect(page.locator('#sep-precis')).toBeVisible();
  await expect(page.locator('#reglage-mode-savoir')).toBeVisible();
  await expect(page.locator('#mode-savoir .pack-img')).toHaveCount(2);
  await imagesChargees(page, '#mode-savoir');
  await choisir(page, '#mode-savoir', 'Normal');
  await expect(page.locator('#mode-savoir input[value="normal"]')).toBeChecked();
  await expect(page.locator('#reglage-niveau-prog')).toBeVisible();
  await sansDebordement(page);
});

test('lettres : ni séparateur ni niveau (pas d\'exercice à préciser)', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await choisir(page, '#matieres', 'Lettres');
  await expect(page.locator('#sep-precis')).toBeHidden();
  await expect(page.locator('#reglage-niveau-prog')).toBeHidden();
  await sansDebordement(page);
});

test('« Suivre ma progression » : les 6 matières en boutons illustrés, mêmes images que la partie personnalisée', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  await page.locator('.cj-parcours-btn[data-parcours="suivre"][data-place="0"]').click();
  await expect(page.locator('#suivre-matieres .pack-img')).toHaveCount(6);
  await imagesChargees(page, '#suivre-matieres');
  await page.locator('#suivre-matieres label', { hasText: 'Français' }).click();
  await expect(page.locator('#suivre-matieres input[value="francais"]')).toBeChecked();
  const d = await page.evaluate(() => Math.max(document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  expect(d).toBeLessThanOrEqual(1);
});
