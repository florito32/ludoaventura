// v11.5 (demande du 03/12/2026, backlog lignes 671 à 675) : « Commencer l'aventure » ouvre « Comment veux-tu jouer ? ».
//  - Solo : un seul joueur (un profil du compte, « Changer » possible, pas d'« Ajouter ») ; après sa préparation, on va
//    directement au choix de l'aventure, sans revenir à la préparation du joueur.
//  - Multijoueur : jusqu'à 4 joueurs ; après chaque joueur on revient à l'étape 1 ; « Choisir l'aventure » quand tous sont prêts.
const { test, expect } = require('@playwright/test');
const A = require('./aide');

async function ouvrirMode(page, joueurs) {
  await A.rapide(page);
  await page.goto('./');
  await A.creerJoueurs(page, joueurs);
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await expect(page.getByRole('heading', { name: 'Comment veux-tu jouer ?' })).toBeVisible();
}
async function pasDeDebordement(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

test('écran Solo / Multijoueur : deux boutons seulement, entièrement visibles, « Multijoueur » jamais coupé', async ({ page }) => {
  await ouvrirMode(page, 1);
  const solo = page.locator('#btn-solo'), multi = page.locator('#btn-multi');
  await expect(solo).toContainText('Solo');
  await expect(solo).toContainText('1 joueur');
  await expect(multi).toContainText('Multijoueur');
  await expect(multi).toContainText('2 à 4 joueurs');
  await expect(solo).toBeInViewport({ ratio: 1 });
  await expect(multi).toBeInViewport({ ratio: 1 });
  expect(await page.locator('.mode-choix button').count()).toBe(2);
  // Le mot « Multijoueur » tient sur une ligne, sans dépasser du panneau.
  const mot = await multi.locator('b').evaluate((b) => { const r = b.getBoundingClientRect(), p = b.closest('button').getBoundingClientRect(); return { h: r.height, ligne: parseFloat(getComputedStyle(b).lineHeight) || r.height, dedans: r.left >= p.left && r.right <= p.right }; });
  expect(mot.dedans).toBe(true);
  expect(mot.h).toBeLessThan(mot.ligne * 1.6);
  await pasDeDebordement(page);
});

test('« Accueil » du haut revient à l\'accueil', async ({ page }) => {
  await ouvrirMode(page, 1);
  await page.locator('#ecran-mode [data-retour-accueil]').click();
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
});

test('Solo : un seul joueur, sans « Ajouter un joueur », puis directement le choix de l\'aventure', async ({ page }) => {
  await ouvrirMode(page, 3);
  await page.locator('#btn-solo').click();
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 1 sur 3');
  await expect(page.locator('.cj-ligne')).toHaveCount(1);
  await expect(page.locator('[data-ajouter]')).toHaveCount(0);
  await expect(page.locator('.cj-retirer')).toHaveCount(0);
  // « Changer » propose les profils du compte : on prend le deuxième.
  await page.locator('[data-ouvrir="0"]').click();
  await page.locator('.cj-profil[data-choisir]:not([disabled])').first().click();
  await expect(page.locator('.cj-ligne')).toHaveCount(1);
  await A.suivreMaProgression(page, 0, 'maths');
  // Pas de retour à la préparation du joueur : on est au choix de l'aventure.
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 3 sur 3');
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeVisible();
  await pasDeDebordement(page);
});

test('Solo : « Personnaliser » aussi mène directement au choix de l\'aventure', async ({ page }) => {
  await ouvrirMode(page, 1);
  await page.locator('#btn-solo').click();
  await A.personnaliser(page, 0);
  await expect(page.locator('#prepa-progres')).toContainText('Étape 2 sur 3');
  await page.locator('#matieres input[value="maths"]').setChecked(true);
  await A.valider(page); // écran des réglages de calcul
  await page.getByRole('checkbox', { name: 'Additionner' }).click({ force: true });
  await page.locator('#nombres label', { hasText: /^\s*4\s*$/ }).click();
  await A.valider(page);
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 3 sur 3');
});

test('Multijoueur : on revient à l\'étape 1 pour le joueur suivant, « Choisir l\'aventure » quand tous sont prêts', async ({ page }) => {
  await ouvrirMode(page, 2);
  await page.locator('#btn-multi').click();
  await page.locator('[data-ajouter]').click();
  await page.locator('.cj-profil[data-choisir]:not([disabled])').first().click();
  await expect(page.locator('.cj-ligne')).toHaveCount(2);
  await A.suivreMaProgression(page, 0, 'maths');
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 1 sur 3'); // retour à la préparation : le joueur 2 doit se préparer
  await expect(page.locator('#btn-valider-joueurs')).toBeHidden();
  await A.suivreMaProgression(page, 1, 'maths');
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 1 sur 3');
  await page.locator('#btn-valider-joueurs').click();
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 3 sur 3');
});

test('Multijoueur : jusqu\'à 4 joueurs', async ({ page }) => {
  await ouvrirMode(page, 4);
  await page.locator('#btn-multi').click();
  for (let k = 1; k < 4; k++) {
    await page.locator('[data-ajouter]').click();
    await page.locator('.cj-profil[data-choisir]:not([disabled])').first().click();
  }
  await expect(page.locator('.cj-ligne')).toHaveCount(4);
  await expect(page.locator('[data-ajouter]')).toHaveCount(0);
});

test('« Retour » de la préparation ramène à « Comment veux-tu jouer ? » ; le mode choisi est conservé au rechargement', async ({ page }) => {
  await ouvrirMode(page, 2);
  await page.locator('#btn-solo').click();
  await page.reload();
  await expect(page.locator('#prepa-progres')).toHaveText('Étape 1 sur 3');
  await expect(page.locator('.cj-ligne')).toHaveCount(1);
  await expect(page.locator('[data-ajouter]')).toHaveCount(0);
  await page.locator('#btn-prepa-retour').click();
  await expect(page.getByRole('heading', { name: 'Comment veux-tu jouer ?' })).toBeVisible();
});
