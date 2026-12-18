// Mini-jeu « Le pendu » en français (v11.81, demande du 18/12/2026, backlog lignes 823 et 825) : js/mj-pendu-francais.js.
// Thème du mot caché (bouton « Indice »), 6 ballons (un s'envole par mauvaise lettre), clavier ABC et clavier de l'ordinateur
// (sans accents : E dévoile é, è, ê), 10 niveaux, 5 mots par partie, fin = mots trouvés et 10 étoiles. Tuile dans la ligne « Français ».
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="francais"] .minijeu-carte[data-jeu="pendu-francais"]');
  await expect(tuile).toHaveAccessibleName('Le pendu');
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Le pendu');
  await expect(page.locator('input[name="mjq-niveau"]')).toHaveCount(10);
  await page.locator('input[name="mjq-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjq-lancer').click();
  await expect(page.locator('.mjp-touche')).toHaveCount(26);
}
const mot = (page) => page.evaluate(() => { const p = window.MJPenduFrancais.courant(); return p ? { mot: p.mots[p.k].mot, cle: p.mots[p.k].cle, theme: p.mots[p.k].theme } : null; });
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjp-touche, .mjp-case, .mjp-ballons, .mjp-indice, .mjp-indice-btn').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push('hors écran : ' + e.className); });
  return out;
});
async function jouerMot(page, m) { for (const l of [...new Set(m.cle)]) await page.locator('.mjp-touche[data-l="' + l + '"]').click(); }

test('Le pendu français : 5 mots, thème caché puis révélé, ballons perdus, partie finie avec score et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1);
  expect(await debord(page)).toEqual([]);
  // Pas d'image-indice ; le thème est caché.
  await expect(page.locator('.mjp-indice img')).toHaveCount(0);
  await expect(page.locator('.mjp-theme-txt')).toContainText('Thème caché');
  let m = await mot(page);
  await expect(page.locator('.mjp-theme-txt')).not.toContainText(m.theme);
  const fausses = [...'zqxjkvwy'].filter((l) => !m.cle.includes(l)).slice(0, 2);
  for (const l of fausses) await page.locator('.mjp-touche[data-l="' + l + '"]').click();
  await expect(page.locator('.mjp-ballons')).toHaveAttribute('aria-label', '4 ballons sur 6');
  await page.locator('.mjp-indice-btn').click();
  await expect(page.locator('.mjp-theme-txt')).toContainText('Thème : ' + m.theme);
  await expect(page.locator('.mjp-indice-btn')).toBeHidden();
  await jouerMot(page, m);
  await expect(page.locator('.mja-retour')).toContainText('Bravo');
  await expect(page.locator('.mja-retour')).toContainText(m.mot);
  await page.locator('.mjp-suite').click();
  // Mot 2 : perdu (6 mauvaises lettres) ; le mot s'affiche, le thème aussi.
  m = await mot(page);
  const mauvaises = [...'zqxjkwvyhb'].filter((l) => !m.cle.includes(l)).slice(0, 6);
  for (const l of mauvaises) await page.locator('.mjp-touche[data-l="' + l + '"]').click();
  await expect(page.locator('.mja-retour')).toContainText('Tous les ballons sont partis');
  await expect(page.locator('.mjp-theme-txt')).toContainText('Thème : ' + m.theme);
  await expect(page.locator('.mjp-case.manquee').first()).toBeVisible();
  await page.locator('.mjp-suite').click();
  for (let i = 0; i < 3; i++) { m = await mot(page); await jouerMot(page, m); await page.locator('.mjp-suite').click(); }
  await expect(page.locator('.quiz-score')).toHaveText('4 / 5');
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Le pendu français : les accents se dévoilent avec la lettre (E → é), clavier de l’ordinateur sans accent', async ({ page }) => {
  await lancer(page, 9);
  // On force un mot accentué pour vérifier le rendu.
  await page.evaluate(() => { const p = window.MJPenduFrancais.courant(), m = window.MJFrancais.BANQUE.find((x) => x.mot === 'éléphant'); p.mots[p.k] = m; });
  await page.evaluate(() => { const p = window.MJPenduFrancais.courant(); document.querySelector('.mjp-mot').innerHTML = [...p.mots[p.k].cle].map(() => '<span class="mjp-case"></span>').join(''); });
  await page.keyboard.press('e');
  await expect(page.locator('.mjp-case').nth(0)).toHaveText('é');
  await expect(page.locator('.mjp-case').nth(2)).toHaveText('é');
  await expect(page.locator('.mjp-touche[data-l="e"]')).toBeDisabled();
});

for (const niveau of [1, 5, 10]) {
  test('Le pendu français : niveau ' + niveau + ', longueur des mots et pas de débordement', async ({ page }) => {
    await lancer(page, niveau);
    expect(await debord(page)).toEqual([]);
    const [min, max] = await page.evaluate((n) => window.MJPenduFrancais.longueurs(n), niveau);
    const l = await page.evaluate(() => window.MJPenduFrancais.courant().mots.map((m) => m.cle.length));
    expect(l).toHaveLength(5);
    for (const n of l) { expect(n).toBeGreaterThanOrEqual(min); expect(n).toBeLessThanOrEqual(max); }
    await expect(page.locator('.mjp-case')).toHaveCount(l[0]);
  });
}
