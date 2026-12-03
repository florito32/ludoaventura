// v10.70 (demande du 30/11/2026) :
//  1. le bouton « plein écran » est en bas à droite sur TOUTES les pages (accueil, compte, mini-jeux, préparation, plateau) ;
//  2. sur ordinateur seulement, le plateau n'est plus plaqué en haut : il est centré en hauteur.
const { test, expect } = require('@playwright/test');
const { rapide, lancerPartie, creerJoueurs } = require('./aide');

// Le bouton est caché si le navigateur ne sait pas faire de plein écran (ex. iPhone) : on ne teste que s'il le sait.
async function plein(page) {
  return page.evaluate(() => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled));
}
// Le bouton est visible, calé en bas à droite de l'écran, et la page ne déborde pas.
async function verifierBouton(page, nom) {
  const b = page.locator('#btn-plein-ecran');
  await expect(b, nom).toBeVisible();
  const g = await page.evaluate(() => {
    const r = document.getElementById('btn-plein-ecran').getBoundingClientRect();
    return { droite: innerWidth - r.right, bas: innerHeight - r.bottom };
  });
  expect(g.droite, nom + ' : à droite').toBeGreaterThanOrEqual(0);
  expect(g.droite, nom + ' : à droite').toBeLessThanOrEqual(24);
  expect(g.bas, nom + ' : en bas').toBeGreaterThanOrEqual(0);
  expect(g.bas, nom + ' : en bas').toBeLessThanOrEqual(24);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), nom + ' : pas de débordement').toBe(true);
}

test('bouton plein écran : présent dès l\'accueil et sur les autres pages', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('/');
  test.skip(!(await plein(page)), 'plein écran indisponible dans ce navigateur de test');
  await page.locator('#ecran-accueil').waitFor();
  await verifierBouton(page, 'accueil');

  await page.locator('#btn-compte').click();
  await page.locator('#ecran-compte').waitFor();
  await verifierBouton(page, 'compte');
  await page.locator('#ecran-compte [data-retour-accueil]').first().click();
  await page.locator('#ecran-accueil').waitFor();

  await creerJoueurs(page, 1); // le bouton « Mini-jeux » n'apparaît qu'avec un profil de joueur
  await page.locator('#btn-minijeux').click();
  await page.locator('#ecran-minijeux').waitFor();
  await verifierBouton(page, 'mini-jeux');
  await page.locator('#ecran-minijeux .btn-retour').first().click();
  await page.locator('#ecran-accueil').waitFor();

  await page.locator('#btn-commencer').click();
  await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
  await page.locator('#ecran-preparation').waitFor();
  await verifierBouton(page, 'préparation');
});

test('bouton plein écran : toujours présent sur le plateau', async ({ page }) => {
  await rapide(page);
  await lancerPartie(page, { joueurs: 1 });
  test.skip(!(await plein(page)), 'plein écran indisponible dans ce navigateur de test');
  await verifierBouton(page, 'plateau');
});

test('ordinateur : le plateau est centré en hauteur, pas plaqué en haut', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'ordinateur seulement');
  await rapide(page);
  await lancerPartie(page, { joueurs: 1 });
  const g = await page.evaluate(() => {
    const p = document.getElementById('plateau').getBoundingClientRect(), t = document.querySelector('.table').getBoundingClientRect();
    return { haut: p.top - t.top, bas: t.bottom - p.bottom, hauteur: p.height, tableHaut: t.height };
  });
  expect(g.haut, 'marge au-dessus du plateau').toBeGreaterThan(12);
  expect(Math.abs(g.haut - g.bas), 'marges haut et bas égales').toBeLessThanOrEqual(3);
  expect(g.hauteur, 'le plateau reste grand').toBeGreaterThan(g.tableHaut * 0.85);
  // Le bouton Menu reste visible et touchable.
  await expect(page.locator('#btn-menu')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
});

test('téléphone et tablette : le plateau reste calé en haut (inchangé)', async ({ page }) => {
  test.skip(test.info().project.name === 'ordinateur', 'pas sur ordinateur');
  await rapide(page);
  await lancerPartie(page, { joueurs: 1 });
  const haut = await page.evaluate(() => document.getElementById('plateau').getBoundingClientRect().top - document.querySelector('.table').getBoundingClientRect().top);
  expect(haut).toBeLessThanOrEqual(3);
});
