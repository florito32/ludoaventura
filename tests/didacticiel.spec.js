// Didacticiel de Ludo (v11.2, demande du 02/12/2026) : il démarre à la première connexion avec un compte, sur l'accueil.
//   Mon compte (premier joueur, matières, étoiles, coffres) puis les trois boutons de l'accueil, puis la pastille d'aide.
// Visuel retenu sur la page de test : voile noir à 62 %, zone à toucher en clair, flèche pleine jaune, bulle BD qui part de la bouche de Ludo.
const { test, expect } = require('./base');

// Ici, c'est le premier lancement qu'on teste : Ludo ne s'est pas encore présenté (les autres tests le supposent présenté).
test.use({ storageState: { cookies: [], origins: [] } });

const racine = (page) => page.locator('#didacticiel');
const texte = (page) => page.locator('#dida-texte');
const suivant = (page) => page.locator('#dida-suite');

// Hors navigateur réel : window.AVENTURA_DIDA simule « un vrai compte est connecté » ; le texte s'écrit d'un coup.
async function compteConnecte(page) {
  await page.addInitScript(() => { window.AVENTURA_DIDA = true; window.AVENTURA_DIDA_VITESSE = 0; });
}

const chevauche = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

// La zone claire entoure la cible, la flèche est au-dessus ou au-dessous (centrée sur la cible), la bulle ne cache ni la cible ni la flèche,
// la queue de la bulle finit sur la bouche de Ludo, et rien ne déborde de l'écran.
async function verifier(page, selecteur) {
  await expect(racine(page)).toBeVisible();
  await page.waitForTimeout(450); // la zone claire glisse d'une étape à l'autre (0,3 s)
  const cible = await page.locator(selecteur).first().boundingBox();
  const trou = await page.locator('#dida-trou').boundingBox();
  expect(trou.x, 'zone claire à gauche de la cible').toBeLessThanOrEqual(cible.x + 1);
  expect(trou.y).toBeLessThanOrEqual(cible.y + 1);
  expect(trou.x + trou.width).toBeGreaterThanOrEqual(cible.x + cible.width - 1);
  expect(trou.y + trou.height).toBeGreaterThanOrEqual(cible.y + cible.height - 1);
  expect(await page.locator('#dida-trou').evaluate((e) => getComputedStyle(e).boxShadow), 'voile noir à 62 %').toContain('rgba(0, 0, 0, 0.62)');
  const f = await page.locator('#dida-fleche').boundingBox();
  const fx = f.x + f.width / 2;
  expect(fx >= cible.x - f.width && fx <= cible.x + cible.width + f.width, 'flèche sur la cible').toBe(true);
  // Une zone plus haute que la moitié de l'écran (le formulaire du joueur sur téléphone carré) ne laisse pas de place libre :
  // la bulle et la flèche en couvrent une partie (limite connue, comme pour les questions de l'aide, ligne 91 du backlog).
  const vp = page.viewportSize(), grande = cible.height > vp.height * 0.45;
  if (!grande) expect(chevauche(f, cible), 'la flèche cache la cible').toBe(false);
  const b = await page.locator('#dida-bulle').boundingBox();
  if (!grande) expect(chevauche(b, cible), 'la bulle cache la cible').toBe(false);
  expect(chevauche(b, f), 'la bulle cache la flèche').toBe(false);
  const ludo = await page.locator('#dida-ludo').boundingBox();
  const bouche = await page.locator('#dida-queue polygon').evaluate((p) => p.getAttribute('points').trim().split(/\s+/)[1].split(',').map(Number));
  expect(bouche[0], 'la queue finit sur Ludo (x)').toBeGreaterThanOrEqual(ludo.x);
  expect(bouche[0]).toBeLessThanOrEqual(ludo.x + ludo.width);
  expect(bouche[1], 'la queue finit sur Ludo (y)').toBeGreaterThanOrEqual(ludo.y);
  expect(bouche[1]).toBeLessThanOrEqual(ludo.y + ludo.height * 0.5);
  for (const r of [b, ludo]) {
    expect(r.x).toBeGreaterThanOrEqual(-1);
    expect(r.x + r.width).toBeLessThanOrEqual(vp.width + 1);
    expect(r.y + r.height).toBeLessThanOrEqual(vp.height + 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'débordement horizontal').toBe(false);
}

test('premier lancement avec un compte : mon compte, joueur, matières, étoiles, coffres, trois boutons, pastille @smoke', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  // Accueil : Ludo se présente et montre « Mon compte ».
  await expect(texte(page)).toContainText('Bienvenue ! Je suis Ludo');
  await verifier(page, '#btn-compte');
  await expect(suivant(page)).toBeHidden(); // étape où l'on touche soi-même
  await page.locator('#btn-compte').click();

  // Mon compte : le crayon du premier joueur.
  await expect(texte(page)).toContainText('Touche le crayon');
  await verifier(page, '#joueurs-liste .joueur-carte [data-act="modifier"]');
  await page.locator('#joueurs-liste .joueur-carte [data-act="modifier"]').click();

  // Prénom et personnage ; Ludo dit qu'on pourra créer d'autres joueurs.
  await expect(texte(page)).toContainText('Écris ton prénom');
  await verifier(page, '#joueurs-liste .joueur-edition .joueur-form');
  await page.locator('#champ-edition').fill('Léa');
  await page.getByRole('button', { name: 'Enregistrer' }).click();

  // v11.74 : la couronne du joueur principal est expliquée, puis « Suivant ».
  await expect(texte(page)).toContainText('La couronne montre le joueur principal');
  await expect(texte(page)).toContainText('couronne grise');
  await verifier(page, '#joueurs-liste .joueur-carte .principal-btn');
  await suivant(page).click();

  // « Créer un joueur » : on pourra en créer d'autres pour faire des parties ensemble.
  await expect(texte(page)).toContainText('créer d’autres joueurs');
  await expect(texte(page)).toContainText('des parties ensemble dans l’aventure');
  await verifier(page, '#joueurs-liste .joueur-ajout');
  await suivant(page).click();

  // Statistiques : matières, étoiles, coffres.
  await expect(texte(page)).toContainText('Touche « Statistiques »');
  await verifier(page, '#joueurs-liste .joueur-carte .stats-btn');
  await page.locator('#joueurs-liste .joueur-carte .stats-btn').click();
  await expect(texte(page)).toContainText('Chaque matière a sa jauge de niveau');
  await expect(texte(page)).toContainText('« Évaluer »');
  await verifier(page, '#joueurs-liste .joueur-jauges');
  await suivant(page).click();
  await expect(texte(page)).toContainText('tes étoiles');
  await verifier(page, '#joueurs-liste .jt-etoiles');
  await suivant(page).click();
  await expect(texte(page)).toContainText('tes coffres');
  await verifier(page, '#joueurs-liste .js-resume .btn-icone');
  await suivant(page).click();

  // Retour à l'accueil, puis les trois boutons.
  await expect(texte(page)).toContainText('Touche « Accueil »');
  await verifier(page, '#ecran-compte [data-retour-accueil]');
  await page.locator('#ecran-compte [data-retour-accueil]').click();
  await expect(texte(page)).toContainText('Commencer l’aventure');
  await verifier(page, '#btn-commencer');
  await suivant(page).click();
  await expect(texte(page)).toContainText('Défi du jour');
  await verifier(page, '#btn-defi');
  await suivant(page).click();
  await expect(texte(page)).toContainText('Mini-jeux');
  await expect(texte(page)).toContainText('10 étoiles');
  await verifier(page, '#btn-minijeux');
  await suivant(page).click();

  // La pastille d'aide, puis la fin : le didacticiel ne revient plus.
  await expect(texte(page)).toContainText('touche-moi ici, en bas à gauche');
  await verifier(page, '#ludo-bouton');
  await expect(suivant(page)).toHaveText('Terminer ✔');
  await suivant(page).click();
  await expect(racine(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ludo-vu'))).toBe('1');
  expect(await page.evaluate(() => sessionStorage.getItem('ludo-dida'))).toBeNull();
  await page.reload();
  await page.waitForTimeout(700);
  await expect(racine(page)).toBeHidden();
});

test('didacticiel : le voile empêche de toucher ailleurs que dans la zone claire', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  // Le rouage « Paramètres » est sous le voile : un toucher dessus ne fait rien.
  const r = await page.locator('#btn-parametres').boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  await expect(page.locator('#ecran-compte')).toBeHidden();
  // Dans la zone claire (« Mon compte »), le toucher passe.
  await page.locator('#btn-compte').click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
});

test('didacticiel : une étape qui explique seulement bloque aussi sa zone ; « Suivant » avance', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  await page.locator('#btn-compte').click();
  await page.locator('#joueurs-liste .joueur-carte .stats-btn').waitFor();
  await page.locator('#joueurs-liste .joueur-carte [data-act="modifier"]').click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await suivant(page).click(); // v11.74 : la couronne du joueur principal
  await suivant(page).click(); // « Créer un joueur »
  await page.locator('#joueurs-liste .joueur-carte .stats-btn').click();
  await expect(texte(page)).toContainText('Chaque matière a sa jauge');
  // « Évaluer » est dans la zone, mais on ne peut pas le toucher pendant l'explication.
  const e = await page.locator('#joueurs-liste .btn-evaluer').first().boundingBox();
  await page.mouse.click(e.x + e.width / 2, e.y + e.height / 2);
  await expect(page.locator('#ecran-compte')).toBeVisible();
  await expect(texte(page)).toContainText('Chaque matière a sa jauge');
});

test('didacticiel : « Arrêter » le ferme, il ne revient plus après un rechargement', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await expect(racine(page)).toBeHidden();
  await page.reload();
  await page.waitForTimeout(700);
  await expect(racine(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ludo-vu'))).toBe('1');
});

test('didacticiel : rechargement en cours de route, il reprend à l’étape où il en était', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  await page.locator('#btn-compte').click();
  await expect(texte(page)).toContainText('Touche le crayon');
  await page.reload();
  // Le jeu rouvre l'écran où l'on était : Ludo reprend à la même étape.
  await expect(texte(page)).toContainText('Touche le crayon');
  await expect(racine(page)).toBeVisible();
});

test('sans compte connecté, ou après le premier lancement : le didacticiel ne démarre pas', async ({ page }) => {
  await page.goto('./'); // pas de compte réel
  await page.waitForTimeout(800);
  await expect(racine(page)).toBeHidden();
  await compteConnecte(page);
  await page.evaluate(() => localStorage.setItem('ludo-vu', '1'));
  await page.reload();
  await page.waitForTimeout(800);
  await expect(racine(page)).toBeHidden();
});

test('didacticiel : Échap l’arrête', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(racine(page)).toBeHidden();
});

test('didacticiel : la pastille de Ludo ne double pas la bulle pendant le didacticiel', async ({ page }) => {
  await compteConnecte(page);
  await page.goto('./');
  await expect(racine(page)).toBeVisible();
  await page.evaluate(() => window.Ludo.aider());
  await expect(page.locator('#ludo-bulle')).toBeHidden();
});
