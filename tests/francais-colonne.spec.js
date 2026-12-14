// v11.63 (demande du 14/12/2026, backlog 792) : les trois choix de Français (Orthographe, Conjugaison, Grammaire)
// sont l'un sous l'autre (et non plus en ligne), sans faire défiler l'écran de préparation.
const { test, expect } = require('./base');
const A = require('./aide');

const FORMATS = [
  { nom: 'téléphone en paysage', w: 915, h: 412 },
  { nom: 'petit téléphone en paysage', w: 667, h: 375 },
  { nom: 'écran carré', w: 480, h: 480 },
  { nom: 'téléphone debout', w: 390, h: 800 },
  { nom: 'ordinateur', w: 1366, h: 800 },
];

for (const f of FORMATS) {
  test(`Français sur ${f.nom} : Orthographe, Conjugaison et Grammaire en colonne, rien ne défile`, async ({ page }) => {
    await page.setViewportSize({ width: f.w, height: f.h });
    await A.rapide(page);
    await page.goto('./');
    await A.versReglages(page, 1);
    await page.locator('#matieres input[value="francais"]').check();
    await page.locator('#francais input[value="orthographe"]').check();
    const boites = [];
    for (const v of ['orthographe', 'conjugaison', 'grammaire']) {
      const b = await page.locator('#francais label.pack', { has: page.locator('input[value="' + v + '"]') }).boundingBox();
      expect(b, v + ' visible').not.toBeNull();
      boites.push(b);
    }
    // L'un sous l'autre : chaque choix commence sous le précédent, et ils se recouvrent horizontalement (même colonne).
    for (let i = 1; i < boites.length; i++) {
      expect(boites[i].y, 'sous le précédent').toBeGreaterThanOrEqual(boites[i - 1].y + boites[i - 1].height - 2);
      const gauche = Math.max(boites[i].x, boites[i - 1].x), droite = Math.min(boites[i].x + boites[i].width, boites[i - 1].x + boites[i - 1].width);
      expect(droite - gauche, 'même colonne').toBeGreaterThan(0);
    }
    // Tout est dans l'écran et la zone des choix n'a pas besoin de défiler.
    const bas = boites[2].y + boites[2].height;
    expect(bas).toBeLessThanOrEqual(f.h);
    const defile = await page.locator('.reglages-joueur').first().evaluate((e) => e.scrollHeight - e.clientHeight);
    expect(defile, 'pas de défilement dans la zone des choix').toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    // Le choix reste utilisable : Grammaire se coche et le niveau est toujours là.
    await page.locator('#francais label.pack', { has: page.locator('input[value="grammaire"]') }).click();
    await expect(page.locator('#francais input[value="grammaire"]')).toBeChecked();
  });
}
