// Visuel Aventura : accueil façon boîte, puis plateau avec les pions sur DÉPART.
// Formats testés : téléphone, téléphone carré, tablette, ordinateur (playwright.config.js).
const { test, expect } = require('@playwright/test');
const { lancerPartie } = require('./aide');

// Vérifie qu'une image est réellement chargée et affichée.
async function imageChargee(loc) {
  await expect(loc).toBeVisible();
  await expect.poll(() => loc.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
}

test('accueil : arche Aventura, aventurier et bouton pour commencer @smoke', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aventura');
  await imageChargee(page.getByRole('img', { name: /Aventura/ }));
  await imageChargee(page.locator('.perso'));
  await imageChargee(page.locator('.herbe'));
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
});

test('accueil : tout tient à l\'écran, sans défilement horizontal', async ({ page }) => {
  await page.goto('./');
  const vp = page.viewportSize();
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(vp.width);
  const btn = await page.getByRole('button', { name: 'Commencer l\'aventure' }).boundingBox();
  expect(btn.x).toBeGreaterThanOrEqual(0);
  expect(btn.x + btn.width).toBeLessThanOrEqual(vp.width);
  expect(btn.y + btn.height).toBeLessThanOrEqual(vp.height);
  // Le bouton ne doit pas être caché par l'aventurier ou les herbes.
  const dessus = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest('button')?.id,
    { x: btn.x + btn.width / 2, y: btn.y + btn.height / 2 });
  expect(dessus).toBe('btn-commencer');
});

test('plateau : illustration, 6 cases ; le 1er pion part de DÉPART et va sur la croix 1 @smoke', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // positions lues sans l'animation d'arrivée des pions
  await page.clock.install(); // horloge contrôlée : on voit le pion partir de DÉPART
  await lancerPartie(page, { joueurs: 4 });
  await expect(page.locator('.pion').nth(0)).toHaveAttribute('data-case', '0');
  await page.clock.runFor(600);
  await expect(page.locator('.pion').nth(0)).toHaveAttribute('data-case', '1');
  await imageChargee(page.getByRole('img', { name: /Plateau d'Aventura/ }));
  await expect(page.locator('#cases li')).toHaveCount(6);
  await expect(page.locator('#cases li').first()).toHaveText('DÉPART');
  await expect(page.locator('#cases li').last()).toContainText('ARRIVÉE');

  const pions = page.locator('.pion');
  await expect(pions).toHaveCount(4);
  const plateau = await page.locator('#plateau').boundingBox();
  // Point où le personnage pose les pieds (bas du pion, js/plateau.js + css .pion).
  const centre = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height * 0.94]; };
  const proche = async (pion, kase) => {
    const [cx, cy] = await centre(pion);
    const c = await page.locator('#cases li').nth(kase).boundingBox();
    return Math.hypot(cx - c.x, cy - c.y) < plateau.width * 0.08;
  };
  // Règle : le 1er joueur pose son pion sur la première croix, les autres attendent sur DÉPART.
  expect(await proche(pions.nth(0), 1)).toBe(true);
  for (let i = 1; i < 4; i++) expect(await proche(pions.nth(i), 0)).toBe(true);
  await expect(page.locator('.pion').nth(0)).toHaveAttribute('data-case', '1');
  await expect(page.locator('.pion').nth(1)).toHaveAttribute('data-case', '0');
});

test('plateau : points à 0 dans la pastille sous le parchemin ; plus d\'encadrés joueurs, dés, tas, ambiance', async ({ page }) => {
  await lancerPartie(page, { joueurs: 4 });
  await expect(page.locator('#points')).toHaveText('0');
  const boite = await page.locator('#points-plateau').boundingBox();
  const parch = await page.locator('#parchemin-cadre').boundingBox();
  const plateau = await page.locator('#plateau').boundingBox();
  // v11.18 : la pastille est juste sous le parchemin, au centre-bas du plateau (plus en haut à gauche).
  expect(boite.y).toBeGreaterThanOrEqual(parch.y + parch.height - 2);
  expect(boite.y).toBeLessThan(plateau.y + plateau.height * 0.86);
  expect(boite.x).toBeGreaterThan(plateau.x + plateau.width * 0.36);
  expect(boite.x + boite.width).toBeLessThan(plateau.x + plateau.width * 0.62);
  for (const absent of ['#joueurs', '#tas', '.de-btn', '.ambiance-btn']) await expect(page.locator(absent)).toHaveCount(0);
});

test('v11.17 : le plateau change avec l\'aventure choisie (Savane, puis Viking)', async ({ page }) => {
  await lancerPartie(page, { aventure: 'Savane' });
  await expect(page.locator('#plateau-img')).toHaveAttribute('src', 'img/plateaux/savane.webp');
  await lancerPartie(page, { aventure: 'Viking' });
  await expect(page.locator('#plateau-img')).toHaveAttribute('src', 'img/plateaux/viking.webp');
});

test('plateau : pas de défilement horizontal ; le menu remplace « ← Préparation » (v6.22)', async ({ page }) => {
  await lancerPartie(page, { joueurs: 4 });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(page.viewportSize().width);
  await expect(page.getByRole('button', { name: /Préparation/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
});

test('v11.18 : la flamme remplit le parchemin, la pastille de comptage est dessous, sans cacher les croix', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lancerPartie(page, { joueurs: 2, aventure: 'Mayas' });
  const parch = await page.locator('#parchemin-cadre').boundingBox();
  const image = await page.locator('#construction').boundingBox();
  const pastille = await page.locator('#points-plateau').boundingBox();
  // La construction remplit le cadre du parchemin (au liseré près) et la pastille est dessous, plus large que haute.
  expect(image.width).toBeGreaterThan(parch.width * 0.9);
  expect(image.height).toBeGreaterThan(parch.height * 0.9);
  expect(pastille.width).toBeGreaterThan(pastille.height * 3);
  // Le chiffre et la jauge tiennent dans la pastille (rien ne déborde).
  for (const sel of ['#points', '#jauge']) {
    const b = await page.locator(sel).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(pastille.x - 1);
    expect(b.x + b.width).toBeLessThanOrEqual(pastille.x + pastille.width + 1);
  }
  // Aucune croix (ni DÉPART, ni ARRIVÉE) n'est cachée par le parchemin ou la pastille.
  for (const li of await page.locator('#cases li').all()) {
    const c = await li.boundingBox();
    for (const r of [parch, pastille]) {
      expect(c.x >= r.x && c.x <= r.x + r.width && c.y >= r.y && c.y <= r.y + r.height).toBe(false);
    }
  }
  // Aucune écriture visible sur le parchemin : titre, unité et nom de l'aventure sont réservés aux lecteurs d'écran.
  for (const sel of ['#rouleau-nom', '#titre-points', '#objectif-texte']) {
    const b = await page.locator(sel).boundingBox();
    expect(b === null || (b.width <= 1 && b.height <= 1)).toBe(true);
  }
});

test('v11.18 : quand l\'objectif est atteint, la construction n\'a pas de contour doré', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lancerPartie(page, { joueurs: 2, aventure: 'Préhistoire' });
  await page.evaluate(() => { const p = window.Aventura.partie; window.Aventura.majConstruction(p.objectif); });
  // Toutes les étapes sont construites (flamme complète) …
  expect(await page.locator('#construction .etape.vue').count()).toBe(await page.locator('#construction .etape').count());
  // … mais aucune ombre dorée autour de l'image (la classe « complete » reste un simple repère, sans style).
  const ombre = await page.locator('#construction').evaluate((e) => getComputedStyle(e).boxShadow);
  expect(ombre).toBe('none');
  await expect(page.locator('#construction')).toHaveClass(/complete/);
  expect(await page.locator('#construction').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
});
