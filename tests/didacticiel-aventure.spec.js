// Didacticiel de la première aventure (v11.92, demande du 26/12/2026, backlog lignes 838 à 841).
const { test, expect } = require('./base');
const { creerJoueurs } = require('./aide');

const racine = (page) => page.locator('#didacticiel');
const texte = (page) => page.locator('#dida-texte .dida-vh');
const suivant = (page) => page.locator('#dida-suite');

async function preparer(page) {
  await page.addInitScript(() => {
    window.AVENTURA_DIDA = true; window.AVENTURA_DIDA_VITESSE = 0; window.AVENTURA_PAUSE = 300; window.AVENTURA_INTRO = false;
  });
  await page.goto('./');
}

// Rien ne déborde : la bulle reste dans l'écran et la page ne défile pas de côté.
async function dansLEcran(page) {
  const vp = page.viewportSize();
  const b = await page.locator('#dida-bulle').boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(-1);
  expect(b.y).toBeGreaterThanOrEqual(-1);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 1);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
async function bulle(page, debut) {
  await expect(racine(page)).toBeVisible();
  await expect(texte(page)).toContainText(debut);
  await dansLEcran(page);
}
// Étape où l'on touche soi-même : sur petit écran la bulle peut couvrir le bouton, elle propose alors « Suivant ».
async function degager(page) {
  await page.waitForTimeout(150);
  if (await suivant(page).isVisible()) await suivant(page).click();
}
async function lire(page, ...debuts) {
  for (const d of debuts) { await bulle(page, d); await suivant(page).click(); }
}
const marque = (page) => page.evaluate(() => window.Recompenses.compte.etat.didaAventure);

async function jusquAuPlateau(page) {
  await page.locator('#btn-commencer').click();
  await bulle(page, 'première aventure');
  await degager(page);
  await page.locator('#btn-solo').click();
  await lire(page, 'tu peux changer de profil', 'Avec « Suivre ma progression »', 'Avec « Personnaliser »');
  await bulle(page, 'À toi de choisir');
  await degager(page);
  await page.locator('.cj-parcours-btn[data-parcours="suivre"]').click();
  await lire(page, 'Choisis ta matière');
  await page.locator('#suivre-matieres input[value="maths"]').check();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();
  await lire(page, 'Chaque aventure', 'Lis l’histoire', 'Voici l’objectif', 'Quand ton aventure');
  await expect(racine(page)).toBeHidden();
  await page.locator('#btn-lancer').click();
}

test('première aventure en solo : chaque écran est expliqué, jusqu’à la fin, une seule fois @smoke', async ({ page }) => {
  test.setTimeout(120000);
  await preparer(page);
  await jusquAuPlateau(page);
  await lire(page, 'Voici le plateau', '5 étapes', 'Voici ton pion', 'Au centre', 'Ce compteur', 'à qui c’est de jouer', 'Avec « Menu »');
  await bulle(page, 'Première question');
  await degager(page);
  await page.locator('#tour-actions button').click();
  await lire(page, 'Voici ta question', 'Tu veux l’entendre', 'Écris ou touche');
  // Mauvaise réponse : la correction est expliquée, puis le dé.
  await page.locator('#reponse-joueur').fill('999');
  await page.locator('#btn-valider-reponse').click();
  await lire(page, 'Pas grave');
  await page.getByRole('button', { name: /compris/ }).click();
  await lire(page, 'dé FORT, de 4 à 6');
  await bulle(page, 'Appuie sur le dé');
  await degager(page);
  await page.locator('#de-plateau').press('Enter');
  await lire(page, 'tes points s’ajoutent', 'Encore 4 étapes');
  await bulle(page, 'Question suivante');
  await degager(page);
  await page.locator('#tour-actions button').click();
  // Ludo se tait pendant le reste de la partie.
  for (let i = 0; i < 60 && !(await page.locator('#fin').isVisible()); i++) {
    const compris = page.getByRole('button', { name: /compris/ });
    const question = page.getByRole('button', { name: 'Question suivante' });
    if (await page.locator('#de-plateau[role="button"]').isVisible()) await page.locator('#de-plateau').press('Enter');
    else if (await compris.isVisible()) await compris.click();
    else if (await question.isVisible()) { await expect(racine(page)).toBeHidden(); await question.click(); }
    else if (await page.locator('#btn-valider-reponse').isVisible() && await page.locator('#reponse-joueur').isEnabled()) {
      await page.locator('#reponse-joueur').fill('999');
      await page.locator('#btn-valider-reponse').click();
    }
    await page.waitForTimeout(700);
  }
  await lire(page, 'Voilà le résultat', 'tu gagnes des étoiles');
  await bulle(page, 'Rejoue cette aventure');
  await suivant(page).click();
  await expect(racine(page)).toBeHidden();
  expect(await marque(page)).toBeTruthy();
  // Retour à l'accueil, nouvelle aventure : plus de didacticiel.
  await page.locator('#btn-fin-accueil').click();
  await page.locator('#btn-commencer').click();
  await page.waitForTimeout(700);
  await expect(racine(page)).toBeHidden();
});

test('« Arrêter » coupe tout ; « Revoir le didacticiel » dans le Menu reprend au plateau sans perdre la partie', async ({ page }) => {
  await preparer(page);
  await page.locator('#btn-commencer').click();
  await bulle(page, 'première aventure');
  await page.locator('#dida-arret').click();
  await expect(racine(page)).toBeHidden();
  expect(await marque(page)).toBeTruthy();
  await page.locator('#btn-solo').click();
  await page.waitForTimeout(700);
  await expect(racine(page)).toBeHidden();
  await page.locator('.cj-parcours-btn[data-parcours="suivre"]').click();
  await page.locator('#suivre-matieres input[value="maths"]').check();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();
  await page.locator('#btn-lancer').click();
  await page.locator('#tour-actions button').waitFor();
  await page.locator('#btn-menu').click();
  await page.locator('#btn-revoir-dida').click();
  await lire(page, 'Voici le plateau', '5 étapes');
  expect(await page.evaluate(() => window.Aventura.partie.ecran)).toBe('ecran-plateau');
});

test('multijoueur : textes propres (ajouter un joueur, poubelle)', async ({ page }) => {
  await preparer(page);
  await page.locator('#btn-commencer').click();
  await bulle(page, 'première aventure');
  await degager(page);
  await page.locator('#btn-multi').click();
  await lire(page, 'ajoute le bon, puis retire', 'Jusqu’à 4 joueurs', 'Avec « Suivre ma progression »', 'Avec « Personnaliser »');
  await bulle(page, 'À toi de choisir');
  await degager(page);
  await page.locator('.cj-parcours-btn[data-parcours="suivre"]').click();
  await lire(page, 'Choisis ta matière');
  await page.locator('#suivre-matieres input[value="maths"]').check();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();
  await bulle(page, 'Tout le monde est prêt');
  await degager(page);
  await page.locator('#btn-valider-joueurs').click();
  await bulle(page, 'Chaque aventure');
});

test('multijoueur à deux : « passe l’appareil » au premier tour, part de chacun à la fin', async ({ page }) => {
  test.setTimeout(150000);
  // Les bulles d'avant sont marquées vues pour aller vite : restent celles du tour à deux et de la fin.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('ludo-aventure')) sessionStorage.setItem('ludo-aventure', JSON.stringify(['mode', 'joueur', 'ajout', 'suivre', 'perso', 'parcours',
      'matieres', 'reglages', 'prets', 'liste', 'histoire', 'objectif', 'lancer', 'plateau', 'croix', 'pion', 'parchemin', 'compteur', 'tour', 'menu', 'premiere',
      'carte', 'ecouter', 'reponse', 'erreur', 'bravo', 'fortfaible', 'de', 'gain', 'suivant']));
  });
  await preparer(page);
  await creerJoueurs(page, 2);
  await page.locator('#btn-commencer').click();
  await page.locator('#btn-multi').click();
  await page.locator('[data-ajouter]').click();
  await page.locator('.cj-profil[data-choisir]:not([disabled])').first().click();
  for (const k of [0, 1]) {
    await page.locator('.cj-parcours-btn[data-parcours="suivre"][data-place="' + k + '"]').click();
    await page.locator('#suivre-matieres input[value="maths"]').check();
    await page.getByRole('button', { name: 'Valider', exact: true }).click();
  }
  await page.locator('#btn-valider-joueurs').click();
  await page.locator('#btn-lancer').click();
  let passe = false;
  for (let i = 0; i < 120 && !(await page.locator('#fin').isVisible()); i++) {
    const compris = page.getByRole('button', { name: /compris/ });
    const suite = page.locator('#tour-actions button', { hasText: /question/i });
    if (await racine(page).isVisible()) {
      if ((await texte(page).textContent()).includes('Passe l’appareil')) { passe = true; await dansLEcran(page); }
      await suivant(page).click();
    } else if (await page.locator('#de-plateau[role="button"]').isVisible()) await page.locator('#de-plateau').press('Enter');
    else if (await compris.isVisible()) await compris.click();
    // Une bulle peut surgir entre le test de visibilité et le clic : on abandonne vite, le tour de boucle suivant la lit.
    else if (await suite.isVisible()) await suite.click({ timeout: 2000 }).catch(() => {});
    else if (await page.locator('#btn-valider-reponse').isVisible() && await page.locator('#reponse-joueur').isEnabled()) {
      await page.locator('#reponse-joueur').fill('999');
      await page.locator('#btn-valider-reponse').click();
    }
    await page.waitForTimeout(600);
  }
  expect(passe).toBe(true);
  await lire(page, 'Voilà le résultat', 'tu gagnes des étoiles', 'la part de chacun');
  await bulle(page, 'Rejoue cette aventure');
});
