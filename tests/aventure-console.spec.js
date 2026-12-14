// v11.66 (demande du 14/12/2026, backlog 794) : l'Aventure des multiplications se joue « comme sur console » : l'écran du jeu garde ses proportions
// (5:3, le soleil reste rond), la croix se glisse du pouce de ◀ à ▶, une vraie manette marche aussi.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (await page.locator('#btn-minijeux').isVisible()) await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte', { hasText: 'Aventure des multiplications' }).first().click();
  await quiJoue(page);
  await page.locator('.mj-aventure [data-toutes]').click();
  await page.locator('[data-jouer]').click();
  await expect(page.locator('[data-cible]')).not.toHaveText('?');
}
const etat = (page) => page.evaluate(() => window.__mjAventure.etat());

test('l’image du jeu n’est jamais étirée : boîte 5:3, grille de dessin 5:3, tout dans l’écran', async ({ page }) => {
  await lancer(page);
  const m = await page.locator('[data-canvas]').evaluate((c) => {
    const r = c.getBoundingClientRect();
    return { w: r.width, h: r.height, gw: c.width, gh: c.height, cw: c.clientWidth, ch: c.clientHeight, iw: window.innerWidth, ih: window.innerHeight, bas: r.bottom, droite: r.right };
  });
  // La grille de dessin a exactement les proportions du jeu (400 × 240) ; la boîte à l'écran, à quelques pixels près (bordure).
  expect(Math.abs(m.gw / m.gh - 400 / 240)).toBeLessThan(0.01);
  expect(Math.abs(m.cw / m.ch - 400 / 240)).toBeLessThan(0.03);
  expect(m.droite).toBeLessThanOrEqual(m.iw + 1);
  expect(m.bas).toBeLessThanOrEqual(m.ih + 1);
  // Le jeu est grand : au moins la moitié de la largeur de l'écran en paysage.
  if (m.iw > m.ih) expect(m.w).toBeGreaterThan(m.iw * 0.4);
});

test('la croix se glisse du doigt : appui à gauche puis glissé à droite sans lever le pouce', async ({ page }) => {
  await lancer(page);
  const g = await page.locator('[data-pad="left"]').boundingBox(), d = await page.locator('[data-pad="right"]').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await expect.poll(async () => page.locator('[data-pad="left"]').evaluate((e) => e.classList.contains('appuye'))).toBe(true);
  const x0 = (await etat(page)).joueur.x;
  await page.waitForTimeout(400);
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2, { steps: 4 });
  await expect.poll(async () => page.locator('[data-pad="right"]').evaluate((e) => e.classList.contains('appuye'))).toBe(true);
  await expect(page.locator('[data-pad="left"]')).not.toHaveClass(/appuye/);
  await expect.poll(async () => (await etat(page)).joueur.x, { timeout: 4000 }).toBeGreaterThan(x0 + 5);
  await page.mouse.up();
  await expect(page.locator('[data-pad="right"]')).not.toHaveClass(/appuye/);
});

test('une vraie manette (croix et bouton A) fait courir et sauter', async ({ page }) => {
  await page.addInitScript(() => {
    window.__pad = { axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })), connected: true };
    navigator.getGamepads = () => [window.__pad];
  });
  await lancer(page);
  const x0 = (await etat(page)).joueur.x;
  await page.evaluate(() => { window.__pad.axes[0] = 1; });
  await expect.poll(async () => (await etat(page)).joueur.x, { timeout: 4000 }).toBeGreaterThan(x0 + 5);
  await page.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.buttons[0].pressed = true; });
  await expect.poll(async () => (await etat(page)).joueur.onGround, { timeout: 3000 }).toBe(false);
  await page.evaluate(() => { window.__pad.buttons[0].pressed = false; });
});
