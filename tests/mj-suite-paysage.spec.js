// v11.96 (demande du 31/12/2026, backlog ligne 872) : en paysage, la suite de 4 cases passait sous les réponses (la 4e était cachée).
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

for (const [jeu, reglage] of [['lmanque', 'AVENTURA_LMANQUE'], ['manque', 'AVENTURA_MANQUE']]) {
  test('Suite à trou (' + jeu + ') : en paysage, les 4 cases tiennent dans leur zone @smoke', async ({ page }) => {
    await rapide(page);
    await page.addInitScript((r) => { window[r] = { duree: 60, compte: 0, pause: 0 }; }, reglage);
    await page.goto('./');
    await creerJoueurs(page, 1);
    await page.locator('#btn-minijeux').click();
    await page.locator('.minijeu-carte[data-jeu="' + jeu + '"]').first().click();
    await quiJoue(page);
    await page.locator('.rep-jouer').click();
    await expect(page.locator('.mjm-case')).toHaveCount(4);
    for (const [width, height] of [[859, 384], [667, 375], [932, 430], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(() => {
        const a = document.querySelector('.mjm-aire').getBoundingClientRect();
        return [...document.querySelectorAll('.mjm-case')].filter((e) => { const x = e.getBoundingClientRect(); return x.left < a.left - 1 || x.right > a.right + 1; }).length;
      }), { message: width + ' × ' + height }).toBe(0);
    }
  });
}
