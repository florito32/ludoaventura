// Mini-jeux « partie de 10 » (v11.92, demande du 26/12/2026) : js/mj-dix.js et js/mj-dix-contenu.js.
// 10 niveaux, 10 questions, 3 cœurs.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, J, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await page.locator('.mj-ligne[data-cat="' + J.cat + '"] .minijeu-carte[data-jeu="' + J.id + '"]').click();
  await quiJoue(page);
  await page.locator('input[name="' + J.champ + '-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#' + J.champ + '-lancer').click();
  await expect(page.locator('.mjd-num')).toHaveText('0 / 10');
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjd button').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push('hors écran : ' + e.textContent); });
  return out;
});
const mot = (page, cote, i) => page.locator('.mjd-mot[data-cote="' + cote + '"][data-i="' + i + '"]');

for (const J of [
  { id: 'contraires-francais', cat: 'francais', champ: 'mjco', module: 'MJContraires' },
  { id: 'opposites-anglais', cat: 'anglais', champ: 'mjop', module: 'MJOpposites' },
]) {
  test(J.id + ' : une erreur retire un cœur, 10 paires reliées = gagné @smoke', async ({ page }) => {
    await lancer(page, J, 10);
    expect(await debord(page)).toEqual([]);
    await mot(page, 0, 0).click();
    await mot(page, 1, 1).click();
    await expect(page.locator('.mj-coeurs')).toHaveAttribute('aria-label', '2 vies sur 3');
    for (let planche = 0; planche < 2; planche++) {
      for (let i = 0; i < 5; i++) { await mot(page, 0, i).click(); await mot(page, 1, i).click(); }
      if (!planche) await expect(page.locator('.mjd-mot.juste')).toHaveCount(0); // la 2e planche arrive
    }
    await expect(page.locator('.quiz-score')).toHaveText('10 / 10');
    await expect(page.locator('.minijeu-bravo')).toContainText('Bravo');
  });

  test(J.id + ' : 3 erreurs = perdu ; chaque niveau a 10 paires sans mot en double', async ({ page }) => {
    await lancer(page, J, 1);
    for (let k = 0; k < 3; k++) { await mot(page, 0, 0).click(); await mot(page, 1, 1).click(); }
    await expect(page.locator('.minijeu-bravo')).toContainText('Dommage');
    const pb = await page.evaluate((m) => {
      const out = [];
      for (let n = 1; n <= 10; n++) for (let essai = 0; essai < 30; essai++) {
        const pl = window[m].questions(n);
        if (pl.reduce((t, p) => t + p.paires.length, 0) !== 10) out.push('niveau ' + n + ' : pas 10 paires');
        pl.forEach((p) => { const mots = p.paires.flat(); if (new Set(mots).size !== mots.length) out.push('niveau ' + n + ' : doublon ' + mots); });
      }
      return [...new Set(out)];
    }, J.module);
    expect(pb).toEqual([]);
  });
}
