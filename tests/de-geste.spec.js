// v11.19 (demande du 10/12/2026) : le joueur lance lui-même le dé : il appuie dessus et fait glisser son doigt.
// Le son du dé tombe à la fin de l'animation et se termine avec elle.
const { test, expect } = require('@playwright/test');
const { repondre, lancerPartie } = require('./aide');

const DUREE = 700;
const TOUR = /^(Première question|Question suivante)$/;

// Pas de window.AVENTURA_AUTO_DE : le vrai comportement (le dé attend le joueur).
async function versLeDe(page, juste = true) {
  await page.addInitScript((d) => { window.AVENTURA_PAUSE = 80; window.AVENTURA_DUREE_DE = d; window.AVENTURA_ENVOL = false; }, DUREE);
  page.__rapide = true; // sans cela, lancerPartie règle AVENTURA_AUTO_DE (lancer automatique) : ici on veut le vrai comportement
  await lancerPartie(page);
  await page.getByRole('button', { name: TOUR }).click();
  await repondre(page, juste);
  if (!juste) await page.getByRole('button', { name: 'J’ai compris' }).click();
  await expect(page.locator('#de-plateau.attente')).toBeVisible();
}

async function centre(page) {
  const b = await page.locator('#de-plateau').boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function glisser(page, dx, dy) {
  const c = await centre(page);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(c.x + (dx * i) / 10, c.y + (dy * i) / 10);
  await page.mouse.up();
}

test('bonne réponse : le dé attend, aucun point tant que le joueur ne l’a pas lancé', async ({ page }) => {
  await versLeDe(page, true);
  await page.waitForTimeout(2200); // plus longtemps que l'ancien lancer automatique (1,6 s)
  await expect(page.locator('#de-plateau')).toHaveClass(/attente/);
  await expect(page.locator('#points')).toHaveText('0');
  await expect(page.locator('#de-invite')).toBeVisible();
  await expect(page.locator('#de-plateau')).toHaveAttribute('role', 'button');
});

test('appuyer puis glisser lance le dé FORT : il roule, se pose et les points sont comptés', async ({ page }) => {
  await versLeDe(page, true);
  await glisser(page, 90, -50);
  const zone = page.locator('#de-plateau');
  await expect(zone).toHaveClass(/pose/);
  await expect(zone).not.toHaveClass(/attente/);
  const v = Number(await zone.getAttribute('data-valeur'));
  expect([4, 5, 6]).toContain(v);
  await expect(page.locator('#de-gain')).toHaveText('+' + v);
  expect(Number(await page.locator('#points').textContent())).toBe(v);
  await expect(zone).toHaveAttribute('aria-hidden', 'true');
});

test('après une erreur : « J’ai compris », puis le dé FAIBLE se lance au doigt (1 à 3 points)', async ({ page }) => {
  await versLeDe(page, false);
  await expect(page.locator('#points')).toHaveText('0');
  await glisser(page, -80, 60);
  await expect(page.locator('#de-plateau')).toHaveClass(/pose/);
  const v = Number(await page.locator('#de-plateau').getAttribute('data-valeur'));
  expect([1, 2, 3]).toContain(v);
  expect(Number(await page.locator('#points').textContent())).toBe(v);
});

test('un simple appui sans glissement ne lance rien ; le dé revient à sa place', async ({ page }) => {
  await versLeDe(page, true);
  const c = await centre(page);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + 5, c.y + 3);
  await page.mouse.up();
  await expect(page.locator('#de-plateau')).toHaveClass(/attente/);
  await expect(page.locator('#de-plateau')).not.toHaveClass(/tenu/);
  await expect(page.locator('#points')).toHaveText('0');
  await glisser(page, 70, 0); // le dé peut ensuite être lancé normalement
  await expect(page.locator('#de-plateau')).toHaveClass(/pose/);
});

test('doigt tactile : glissement avec un pointeur « touch »', async ({ page }) => {
  await versLeDe(page, true);
  const c = await centre(page);
  await page.evaluate(({ x, y }) => {
    const z = document.getElementById('de-plateau');
    const ev = (type, dx) => z.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x + dx, clientY: y, button: 0 }));
    ev('pointerdown', 0);
    for (let i = 1; i <= 10; i++) ev('pointermove', i * 9);
    ev('pointerup', 90);
  }, c);
  await expect(page.locator('#de-plateau')).toHaveClass(/pose/);
});

test('clavier : Entrée sur le dé le lance', async ({ page }) => {
  await versLeDe(page, true);
  await page.locator('#de-plateau').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#de-plateau')).toHaveClass(/pose/);
  expect(Number(await page.locator('#points').textContent())).toBeGreaterThanOrEqual(4);
});

test('le dé tenu suit le doigt, sans déborder de l’écran (pas de défilement horizontal)', async ({ page }) => {
  await versLeDe(page, true);
  const c = await centre(page);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + 20, c.y + 10);
  await expect(page.locator('#de-plateau')).toHaveClass(/tenu/);
  const t = await page.locator('#de-plateau').evaluate((e) => e.style.translate);
  expect(t).toContain('20px');
  const trop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(trop).toBe(false);
  await page.mouse.up();
});

test('son du dé : il se termine avec l’animation du dé', async ({ page }) => {
  await versLeDe(page, true);
  await page.waitForFunction(() => window.Sons.pret('de'), null, { timeout: 8000 });
  const calage = await page.evaluate(() => window.Sons.contenu('de'));
  expect(calage.debut).toBeGreaterThan(0.5); // le fichier a un silence avant le bruit
  expect(calage.fin).toBeGreaterThan(calage.debut);
  expect(calage.fin).toBeLessThan(2.5);
  await glisser(page, 80, -30);
  const e = await page.evaluate(() => window.Sons.historique.filter((h) => h.son === 'de').pop());
  expect(e.finDans).toBe(DUREE);
  // début du son (retard + décalage dans le fichier) → fin audible = durée de l'animation
  const finAudible = e.delai * 1000 + (calage.fin - e.decalage) * 1000;
  expect(Math.abs(finAudible - DUREE)).toBeLessThan(5);
});

test('calage du son : cas limites', async ({ page }) => {
  await page.goto('./');
  const r = await page.evaluate(() => [window.Sons.caler(3000, 1, 1.5), window.Sons.caler(1400, 1, 1.5), window.Sons.caler(0, 1, 1.5)]);
  expect(r[0].delai).toBeCloseTo(1.5); expect(r[0].decalage).toBe(0); // animation longue : on attend
  expect(r[1].delai).toBe(0); expect(r[1].decalage).toBeCloseTo(0.1); // animation courte : on saute un peu de silence
  expect(r[2].delai).toBe(0); expect(r[2].decalage).toBe(1); // pas d'animation : le bruit part tout de suite
});
