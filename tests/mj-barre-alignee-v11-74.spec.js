// v11.74 (demande du 15/12/2026) : téléphone en paysage, la barre verte de gauche (cœurs, temps, score) des mini-jeux « rep »
// dépassait de 20 px sous la zone de jeu (5 espaces de 4 px entre les lignes vides de la grille). Les deux doivent finir à la même hauteur.
// Ces tests créent leurs propres écrans : ils tournent une seule fois (format « ordinateur »).
const { test, expect, sansFenetre } = require('./base');

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'ordinateur', 'écrans créés par le test : un seul passage suffit'); });

async function ecran(browser, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true,
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'ludo-vu', value: '1' }] }] } });
  await sansFenetre(ctx);
  await ctx.addInitScript(() => { window.AVENTURA_TESTS_TOURNE = true; });
  return ctx;
}

for (const [w, h] of [[932, 420], [740, 360], [667, 375]]) {
  for (const id of ['bulles', 'alphabet']) {
    test(`paysage ${w}×${h} : « ${id} » : la barre verte et la zone de jeu ont les mêmes haut et bas`, async ({ browser }) => {
      const ctx = await ecran(browser, w, h);
      const page = await ctx.newPage();
      await page.goto('./');
      await page.locator('#btn-minijeux').click();
      await page.evaluate((j) => document.querySelector('.minijeu-carte[data-jeu="' + j + '"]').click(), id);
      const f = page.getByRole('dialog', { name: 'Qui joue ?' });
      await f.waitFor();
      await f.getByRole('button', { name: 'C’est parti' }).click();
      const go = page.locator('#minijeu-corps').getByRole('button', { name: /^(Jouer|Commencer)/ }).first();
      if (await go.count()) await go.click();
      await page.locator('.rep-jeu .rep-hud').waitFor();
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => {
        const hud = document.querySelector('.rep-jeu .rep-hud').getBoundingClientRect();
        const aire = document.querySelector('.rep-jeu .rep-aire').getBoundingClientRect();
        return { dHaut: hud.top - aire.top, dBas: hud.bottom - aire.bottom, jonction: aire.left - hud.right };
      });
      expect(Math.abs(m.dHaut), 'haut').toBeLessThanOrEqual(1);
      expect(Math.abs(m.dBas), 'bas').toBeLessThanOrEqual(1);
      expect(Math.abs(m.jonction), 'les deux se touchent').toBeLessThanOrEqual(1);
      await ctx.close();
    });
  }
}
