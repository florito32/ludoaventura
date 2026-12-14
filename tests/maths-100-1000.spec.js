// v11.64 (demande du 14/12/2026, backlog 793) : « 100 » ferme la rangée des Dizaines, « 1000+ » ferme celle des Centaines
// (Expert) ; la rangée « Milliers » à part n'existe plus. Chaque bouton garde son sens : 100 = le nombre 100, 1000+ = 1000 à 9999.
const { test, expect } = require('./base');
const K = require('../js/calcul.js');
const { rapide, versReglages, valider, maths } = require('./aide');

test.describe('logique', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));
  test('« 100 » dans les dizaines vaut le nombre 100 seul ; « 1000+ » reste de 1000 à 9999', () => {
    expect(K.DIZAINES[K.DIZAINES.length - 1]).toBe(100);
    const dz = K.GROUPES.find((g) => g.id === 'dizaines');
    expect(dz.tranche(90)).toEqual([90, 99]);
    expect(dz.tranche(100)).toEqual([100, 100]);
    expect(K.GROUPES.find((g) => g.id === 'milliers').tranche(1000)).toEqual([1000, 9999]);
    for (let i = 0; i < 100; i++) {
      const c = K.generer({ niveau: 'moyen', nbSignes: [1], signes: ['plus'], dizaines: [100] });
      expect(c.nombres).toEqual([100, 100]);
    }
  });
});

for (const niveau of ['moyen', 'expert']) {
  test(`réglages maths ${niveau} : 100 au bout des dizaines${niveau === 'expert' ? ', 1000+ au bout des centaines' : ''}, sans rangée Milliers`, async ({ page }) => {
    await rapide(page);
    await page.goto('./');
    await versReglages(page, 1);
    await maths(page, { niveau, signes: ['plus'], nombres: [2], dizaines: [100], ...(niveau === 'expert' ? { milliers: [1000] } : {}) });
    await expect(page.locator('#milliers-titre')).toHaveCount(0);
    await expect(page.locator('#dizaines input[value="100"]')).toBeChecked();
    const diz = await page.locator('#dizaines .pack').evaluateAll((l) => l.map((e) => e.getBoundingClientRect()));
    const dernier = diz[diz.length - 1];
    // « 100 » est le dernier bouton de la rangée, bien visible, et dans l'écran.
    expect(await page.locator('#dizaines .pack').last().innerText()).toBe('100');
    expect(dernier.width).toBeGreaterThan(10);
    const vue = page.viewportSize();
    expect(dernier.right).toBeLessThanOrEqual(vue.width + 1);
    if (niveau === 'expert') {
      const mil = page.locator('#milliers .pack');
      await expect(mil).toHaveCount(1);
      await expect(mil.locator('span')).toHaveText('1000+');
      await expect(page.locator('#milliers input')).toBeChecked();
      const cen = await page.locator('#centaines .pack').last().boundingBox();
      const m = await mil.boundingBox();
      // Même ligne que « 900 », juste à sa droite (ou la ligne suivante si l'écran n'a qu'une colonne de plus).
      expect(Math.abs(m.y - cen.y)).toBeLessThan(4);
      expect(m.x).toBeGreaterThan(cen.x);
      expect(m.x + m.width).toBeLessThanOrEqual(vue.width + 1);
    } else {
      await expect(page.locator('#milliers input')).toBeHidden();
    }
    // Rien ne déborde, ni en largeur ni en hauteur de la zone de réglages.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const defile = await page.locator('.reglages-joueur').first().evaluate((e) => e.scrollHeight - e.clientHeight).catch(() => 0);
    expect(defile).toBeLessThanOrEqual(2);
  });
}

test('« Tout sélectionner » des dizaines coche aussi 100 ; celui des centaines ne touche pas à 1000+', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await maths(page, { niveau: 'expert', signes: ['plus'], nombres: [2] });
  await page.locator('.btn-tout[data-groupe="dizaines"]').click();
  await expect(page.locator('#dizaines input[value="100"]')).toBeChecked();
  await page.locator('.btn-tout[data-groupe="centaines"]').click();
  await expect(page.locator('#milliers input')).not.toBeChecked();
  const m = await page.evaluate(() => window.Aventura.partie.maths[0]);
  expect(m.dizaines).toContain(100);
  expect(m.centaines).not.toContain(1000);
  expect(m.milliers).toEqual([]);
});
