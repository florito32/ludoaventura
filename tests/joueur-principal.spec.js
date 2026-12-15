// v11.74 (demande du 15/12/2026) : le joueur principal. Pas forcément le premier créé ; couronne dans un cercle sur chaque profil
// (dorée = principal, grisée = les autres) ; toucher une couronne grise ouvre « Es-tu sûr… ? » ; le principal est proposé d'abord
// en solo, en mini-jeu, en partie rapide, en défi et en place n° 1 en multijoueur (choix de l'utilisateur : « partout »).
const { test, expect } = require('./base');
const A = require('./aide');
const J = require('../js/joueurs.js');
const C = require('../js/compte.js');

// ---------- Règles (logique pure) ----------
test('principal : sans choix, « Joueur 1 » (ou le premier) ; le choix est gardé et un joueur supprimé s\'efface @smoke', () => {
  const etat = { joueurs: [] };
  expect(J.principal(etat)).toBeNull();
  J.assurerPremier(etat);
  J.creer(etat, 'Tom', 'tom', undefined, 'j-tom');
  expect(J.principal(etat).id).toBe(J.ID_PREMIER);
  expect(J.estPrincipal(etat, 'j-tom')).toBe(false);
  expect(J.definirPrincipal(etat, 'j-tom').nom).toBe('Tom');
  expect(J.principal(etat).id).toBe('j-tom');
  expect(J.definirPrincipal(etat, 'inconnu')).toBeNull();
  expect(J.principal(etat).id).toBe('j-tom');
  J.supprimer(etat, 'j-tom');
  expect(etat.principal).toBeNull();
  expect(J.principal(etat).id).toBe(J.ID_PREMIER); // retour au repli
});

test('principal : à la fusion de deux appareils, le choix le plus récent gagne', () => {
  const vieux = { principal: 'j-1', principalT: '2026-12-15T08:00:00.000Z' };
  const recent = { principal: 'j-tom', principalT: '2026-12-15T09:00:00.000Z' };
  expect(J.fusionnerPrincipal(vieux, recent).principal).toBe('j-tom');
  expect(J.fusionnerPrincipal(recent, vieux).principal).toBe('j-tom');
  expect(J.fusionnerPrincipal({}, vieux).principal).toBe('j-1');
  expect(J.fusionnerPrincipal({}, {}).principal).toBeNull();
  const a = { v: 1, total: 0, joueurs: [{ id: 'j-1', nom: 'Léa', niv: {} }, { id: 'j-tom', nom: 'Tom', niv: {} }], principal: 'j-tom', principalT: recent.principalT };
  const d = { v: 1, total: 0, joueurs: [{ id: 'j-1', nom: 'Léa', niv: {} }, { id: 'j-tom', nom: 'Tom', niv: {} }], principal: 'j-1', principalT: vieux.principalT };
  expect(C.fusionner(a, d, {}).principal).toBe('j-tom');
  expect(C.fusionner(d, a, {}).principal).toBe('j-tom');
});

// ---------- Écran « Profils Joueurs » ----------
async function ouvrirProfils(page, joueurs = 3) {
  await A.rapide(page);
  await page.goto('./');
  await A.creerJoueurs(page, joueurs);
  await page.locator('#btn-compte').click();
  await expect(page.locator('.joueur-carte')).toHaveCount(joueurs);
}
const couronne = (page, nom) => page.locator('.joueur-carte', { has: page.locator('.joueur-nom', { hasText: new RegExp('^' + nom + '$') }) }).locator('[data-act="principal"]');

test('couronne : dorée pour le principal (le premier au départ), grisée pour les autres, sans débordement @smoke', async ({ page }) => {
  await ouvrirProfils(page);
  await expect(couronne(page, 'Léa')).toHaveAttribute('aria-pressed', 'true');
  await expect(couronne(page, 'Léa')).toHaveClass(/actif/);
  for (const n of ['Tom', 'Nour']) {
    await expect(couronne(page, n)).toHaveAttribute('aria-pressed', 'false');
    await expect(couronne(page, n)).not.toHaveClass(/actif/);
  }
  // Rond (32 px) avec une couronne dedans, accessible au lecteur d'écran.
  await expect(couronne(page, 'Tom')).toHaveAttribute('aria-label', 'Choisir Tom comme joueur principal');
  await expect(couronne(page, 'Léa')).toHaveAttribute('aria-label', 'Léa est le joueur principal');
  const b = await couronne(page, 'Tom').boundingBox();
  expect(Math.round(b.width)).toBe(32);
  expect(Math.round(b.height)).toBe(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  // Chaque carte reste entièrement dans l'écran (rien ne sort à droite).
  const sortie = await page.locator('.joueur-carte').evaluateAll((cs) => cs.filter((c) => c.scrollWidth > c.clientWidth + 1).length);
  expect(sortie).toBe(0);
});

test('couronne : « Annuler » ne change rien ; « Oui » fait de Tom le joueur principal, et ça reste après rechargement @smoke', async ({ page }) => {
  await ouvrirProfils(page);
  await couronne(page, 'Tom').click();
  const fenetre = page.getByRole('dialog', { name: 'Changer de joueur principal ?' });
  await expect(fenetre).toBeVisible();
  await expect(fenetre).toContainText('Es-tu sûr de vouloir que Tom soit le joueur principal ?');
  await fenetre.getByRole('button', { name: 'Annuler' }).click();
  await expect(fenetre).toBeHidden();
  await expect(couronne(page, 'Léa')).toHaveAttribute('aria-pressed', 'true');
  await expect(couronne(page, 'Tom')).toHaveAttribute('aria-pressed', 'false');

  await couronne(page, 'Tom').click();
  await fenetre.getByRole('button', { name: 'Oui', exact: true }).click();
  await expect(fenetre).toBeHidden();
  await expect(couronne(page, 'Tom')).toHaveAttribute('aria-pressed', 'true');
  await expect(couronne(page, 'Léa')).toHaveAttribute('aria-pressed', 'false');
  await expect(couronne(page, 'Tom')).toBeFocused();
  // Toucher la couronne du principal ne rouvre rien.
  await couronne(page, 'Tom').click();
  await expect(fenetre).toBeHidden();

  // Rechargement : le choix est gardé (le jeu rouvre l'écran où l'on était, ou l'accueil).
  await page.reload();
  const nom = await page.evaluate(() => { const c = window.Recompenses.compte; return window.Joueurs.principal(c.etat).nom; });
  expect(nom).toBe('Tom');
  if (await page.locator('#btn-compte').isVisible()) await page.locator('#btn-compte').click();
  await expect(couronne(page, 'Tom')).toHaveAttribute('aria-pressed', 'true');
  await expect(couronne(page, 'Léa')).toHaveAttribute('aria-pressed', 'false');
});

// ---------- Où le principal est proposé ----------
async function faireDeTomLePrincipal(page) {
  await couronne(page, 'Tom').click();
  await page.getByRole('dialog', { name: 'Changer de joueur principal ?' }).getByRole('button', { name: 'Oui', exact: true }).click();
  await expect(couronne(page, 'Tom')).toHaveAttribute('aria-pressed', 'true');
}

test('solo : le joueur principal est proposé (même si ce n\'est pas le premier créé) ; « Changer » reste possible @smoke', async ({ page }) => {
  await ouvrirProfils(page);
  await faireDeTomLePrincipal(page);
  await page.getByRole('button', { name: /Accueil/ }).first().click();
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await page.locator('#btn-solo').click();
  const ligne = page.locator('#choix-joueurs .cj-ligne').first();
  await expect(ligne.locator('.cj-nom')).toHaveText('Tom');
  await expect(page.locator('#choix-joueurs .cj-ligne')).toHaveCount(1);
  // Changer reste possible : le bouton « Changer » ouvre la liste des joueurs du compte.
  await ligne.locator('[data-ouvrir]').click();
  await page.locator('.cj-profil[data-choisir]', { hasText: 'Nour' }).click();
  await expect(page.locator('#choix-joueurs .cj-ligne').first().locator('.cj-nom')).toHaveText('Nour');
});

test('multijoueur : le joueur principal est en place n° 1', async ({ page }) => {
  await ouvrirProfils(page);
  await faireDeTomLePrincipal(page);
  await page.getByRole('button', { name: /Accueil/ }).first().click();
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await page.locator('#btn-multi').click();
  await expect(page.locator('#choix-joueurs .cj-ligne').first().locator('.cj-nom')).toHaveText('Tom');
});

test('mini-jeu : « Qui joue ? » propose d\'abord le joueur principal', async ({ page }) => {
  await ouvrirProfils(page);
  await faireDeTomLePrincipal(page);
  await page.getByRole('button', { name: /Accueil/ }).first().click();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="fabrique"]').first().click();
  const fenetre = page.getByRole('dialog', { name: 'Qui joue ?' });
  await expect(fenetre.locator('.cj-ligne').first().locator('.cj-nom')).toHaveText('Tom');
});

test('défi du jour : le joueur principal est coché au départ', async ({ page }) => {
  await ouvrirProfils(page);
  await faireDeTomLePrincipal(page);
  await page.getByRole('button', { name: /Accueil/ }).first().click();
  await page.locator('#btn-defi').click();
  const fenetre = page.getByRole('dialog', { name: 'Défi du jour' });
  await fenetre.waitFor();
  const coches = fenetre.locator('.dj-ligne[aria-pressed="true"]');
  await expect(coches).toHaveCount(1);
  await expect(coches.first()).toContainText('Tom');
});
