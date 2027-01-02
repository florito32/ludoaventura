// v11.98 (demande du 02/01/2027) : les coffres sont les illustrations de l'utilisateur, avec la même animation d'ouverture.
const { test, expect } = require('@playwright/test');

const CAS = [['jour', 'bois'], ['simple', 'bois'], ['argent', 'argent'], ['or', 'or'], ['mega', 'mega']];

for (const [type, dessin] of CAS) {
  test('coffre ' + type + ' : dessin « ' + dessin + ' » fermé puis ouvert, sans débordement', async ({ page }) => {
    // Téléphone et tablette : le jeu se joue à l'horizontale (sinon l'écran « Tourne ton téléphone » recouvre tout).
    const { width, height } = page.viewportSize();
    if (height > width) await page.setViewportSize({ width: height, height: width });
    await page.addInitScript(() => { window.AVENTURA_DUREE_COFFRE = 0; });
    await page.goto('./');
    await page.waitForFunction(() => window.Recompenses);
    const invite = page.getByRole('button', { name: 'Jouer en invité' });
    if (await invite.isVisible()) await invite.click();
    await page.evaluate((t) => window.Recompenses.ouvrirCoffres([{ type: t, cle: 'test', niveau: t === 'jour' || t === 'mega' ? 0 : 2 }]), type);
    const ferme = page.locator('#coffre-img-ferme');
    const ouvert = page.locator('#coffre-img-ouvert');
    await expect(ferme).toHaveAttribute('src', 'img/coffres/' + dessin + '.webp');
    await expect(ouvert).toHaveAttribute('src', 'img/coffres/' + dessin + '-ouvert.webp');
    await expect(ouvert).toHaveCSS('opacity', '0');
    for (const img of [ferme, ouvert]) await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBe(270);
    const boite = await page.locator('#coffre').boundingBox();
    const dessinBoite = await page.locator('#coffre-grand').boundingBox();
    expect(dessinBoite.x).toBeGreaterThanOrEqual(boite.x);
    expect(dessinBoite.x + dessinBoite.width).toBeLessThanOrEqual(boite.x + boite.width);
    expect(await page.locator('#coffre').evaluate((d) => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
    await page.getByRole('button', { name: 'Ouvrir le coffre' }).click();
    await expect(page.locator('#coffre-scene')).toHaveClass(/ouvert/);
    await expect(ouvert).toHaveCSS('opacity', '1');
    await expect(ferme).toHaveCSS('opacity', '0');
    // Téléphone couché : le titre et le bouton tiennent dans la fenêtre, sans défiler.
    await expect(page.locator('#coffre-titre')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#btn-coffre-fermer')).toBeInViewport({ ratio: 1 });
  });
}
