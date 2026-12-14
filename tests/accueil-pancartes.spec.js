// v11.61 (demande du 14/12/2026) : sur l'accueil, les pancartes sont décalées sur la droite et agrandies,
// pour qu'on voie bien Ludo et l'arche. Elles ne cachent ni Ludo, ni l'arche, ni le bouton plein écran, et tiennent dans l'écran.
const { test, expect } = require('./base');

const FORMATS = [
  { nom: 'téléphone paysage', w: 915, h: 412 },
  // Écran carré : Ludo prend déjà la moitié de la largeur, les pancartes gardent leur taille d'avant (facteur 0,95) sans le cacher.
  { nom: 'téléphone carré', w: 480, h: 480, facteur: 0.95 },
  { nom: 'tablette paysage', w: 1138, h: 712 },
  { nom: 'ordinateur', w: 1366, h: 800 },
  { nom: 'grand écran', w: 1920, h: 1080 },
];

const chevauche = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

for (const f of FORMATS) {
  test(`accueil ${f.nom} : pancartes à droite, plus grandes, sans cacher Ludo ni l'arche`, async ({ page }) => {
    await page.setViewportSize({ width: f.w, height: f.h });
    await page.goto('./');
    await expect(page.locator('#btn-commencer')).toBeVisible();
    await page.waitForTimeout(300);

    const scene = await page.locator('.scene').boundingBox();
    const S = scene.width;
    const bloc = await page.locator('.accueil-actions').boundingBox();
    const perso = await page.locator('.calque.perso').boundingBox();

    // Calées à droite de l'écran, entièrement visibles.
    expect(bloc.x + bloc.width, 'bord droit dans l\'écran').toBeLessThanOrEqual(f.w);
    expect(f.w - (bloc.x + bloc.width), 'collées au bord droit (moins de 5 %)').toBeLessThan(f.w * 0.05);
    expect(bloc.y, 'haut dans l\'écran').toBeGreaterThanOrEqual(0);
    expect(bloc.y + bloc.height, 'bas dans l\'écran').toBeLessThanOrEqual(f.h);

    // Plus grandes qu'avant (avant : 44 % du côté de la scène).
    expect(bloc.width, 'plus larges qu\'avant').toBeGreaterThan(S * 0.44 * (f.facteur || 1.15));

    // Ludo n'est pas caché (hors transparence de l'image : on garde 90 % de sa largeur utile).
    expect(bloc.x, 'à droite de Ludo').toBeGreaterThanOrEqual(perso.x + perso.width * 0.9);

    // L'arche n'est pas cachée : soit à droite de son bord visible, soit sous le pied de ses piliers.
    const droiteArche = scene.x + 0.87 * S;
    const piedArche = scene.y + 0.55 * S;
    expect(bloc.x >= droiteArche - 4 || bloc.y >= piedArche - 4, 'à droite ou sous l\'arche').toBe(true);

    // Les trois pancartes ne se chevauchent pas, et ne cachent pas le bouton plein écran.
    const pancartes = [];
    for (const id of ['#btn-commencer', '#btn-defi', '#btn-minijeux']) pancartes.push(await page.locator(id).boundingBox());
    for (let i = 0; i < pancartes.length; i++) for (let j = i + 1; j < pancartes.length; j++) expect(chevauche(pancartes[i], pancartes[j]), 'pancartes superposées').toBe(false);
    const plein = page.locator('#btn-plein-ecran');
    if (await plein.isVisible()) {
      const p = await plein.boundingBox();
      for (const b of pancartes) expect(chevauche(p, b), 'bouton plein écran caché').toBe(false);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'pas de défilement horizontal').toBe(false);
  });
}

test('accueil : les trois pancartes restent cliquables (Mini-jeux ouvre la page des jeux)', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('#ecran-minijeux')).toBeVisible();
});
