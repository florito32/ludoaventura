// Mini-jeu « Spelling Bee » (v11.48, demande du 12/12/2026, backlog ligne 763) : js/mj-abeille-anglais.js.
// La voix dit le mot, aide image (sinon mot français), lettres du mot + 3 pièges ; toucher une case rend sa lettre ; 3 essais par mot ;
// 10 niveaux, 5 mots par partie, fin = mots bien écrits et 10 étoiles. Tuile dans la ligne « Anglais » avec le drapeau britannique.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="anglais"] .minijeu-carte[data-jeu="abeille-anglais"]');
  await expect(tuile).toHaveAccessibleName('Spelling Bee');
  await expect(page.locator('.mj-ligne[data-cat="anglais"] .minijeu-case:has([data-jeu="abeille-anglais"]) .minijeu-langue')).toHaveCount(1);
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Spelling Bee');
  await page.locator('input[name="mjs-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjs-lancer').click();
  await expect(page.locator('.mjs-ecoute')).toBeVisible();
}
const etat = (page) => page.evaluate(() => { const p = window.MJAbeilleAnglais.courant(); return p ? { en: p.mots[p.k].en, l: p.lettres } : null; });
// Touche les lettres d'un texte, dans l'ordre (une tuile par lettre).
async function ecrire(page, texte) {
  const { l } = await etat(page), pris = [];
  for (const c of texte) {
    const k = l.findIndex((x, i) => x === c && !pris.includes(i)); pris.push(k);
    await page.locator('.mjs-tuile[data-t="' + k + '"]').click();
  }
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjs-case, .mjs-tuile, .mjs-ecoute').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  return out;
});

test('Spelling Bee : lettres du mot + 3 pièges, case rendue, erreur puis réussite, 3 essais, score et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1);
  let x = await etat(page);
  await expect(page.locator('.mjs-tuile')).toHaveCount(x.en.length + 3);
  await expect(page.locator('.mjs-case')).toHaveCount(x.en.length);
  expect(await debord(page)).toEqual([]);
  // Une lettre posée puis rendue.
  await ecrire(page, x.en[0]);
  await expect(page.locator('.mjs-case').first()).toHaveText(x.en[0]);
  await page.locator('.mjs-case').first().click();
  await expect(page.locator('.mjs-case').first()).toHaveText('');
  // Mot 1 : une erreur (lettres dans le désordre), puis juste.
  const faux = [...x.en].reverse().join('');
  if (faux !== x.en) {
    await ecrire(page, faux);
    await expect(page.locator('.mja-retour')).toContainText('réessaie');
    await expect(page.locator('.mjs-essais')).toHaveText('Essais : 2');
    await expect(page.locator('.mjs-case.pleine')).toHaveCount(0);
  }
  await ecrire(page, x.en);
  await expect(page.locator('.mjs-cases.juste')).toBeVisible();
  await page.locator('.mjs-suite').click();
  // Mot 2 : 3 erreurs avec les lettres pièges, le mot est montré.
  for (let e = 0; e < 3; e++) {
    x = await etat(page);
    const pieges = x.l.map((c, i) => i).filter((i) => !x.en.includes(x.l[i])); // les 3 tuiles pièges
    const bonnes = x.l.map((c, i) => i).filter((i) => !pieges.includes(i)).slice(0, x.en.length - 1);
    for (const k of [pieges[0], ...bonnes]) await page.locator('.mjs-tuile[data-t="' + k + '"]').click();
    if (e < 2) await expect(page.locator('.mjs-case.pleine')).toHaveCount(0);
  }
  await expect(page.locator('.mjs-cases.montre')).toBeVisible();
  await expect(page.locator('.mja-retour')).toContainText('Le mot était');
  await page.locator('.mjs-suite').click();
  for (let k = 3; k <= 5; k++) {
    await expect(page.locator('.mjs-num')).toHaveText('Mot ' + k + ' / 5');
    await ecrire(page, (await etat(page)).en);
    await page.locator('.mjs-suite').click();
  }
  await expect(page.locator('.quiz-score')).toHaveText('4 / 5');
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Spelling Bee : niveau 10 (mots longs) sans débordement', async ({ page }) => {
  await lancer(page, 10);
  expect(await debord(page)).toEqual([]);
  expect((await etat(page)).en).toMatch(/^[a-z]{3,10}$/);
});

// v11.55 (choix du 13/12/2026, backlog ligne 775) : mêmes niveaux de traduction que le pendu.
test('Spelling Bee : niveaux de traduction (mêmes mots que le pendu pour un niveau)', async ({ page }) => {
  await lancer(page, 9);
  const r = await page.evaluate(() => {
    const A = window.MJAnglais, bon = (m) => /^[a-z]{3,10}$/.test(m.en);
    const niv9 = A.motsTraduction(9, bon, 'pendu').map((m) => m.en);
    return { niv9, partie: window.MJAbeilleAnglais.courant().mots.map((m) => m.en) };
  });
  for (const en of r.partie) expect(r.niv9).toContain(en);
});

// v11.81 (demande du 18/12/2026, backlog ligne 823) : en paysage bas, « Mot suivant » ne touche plus le bas du parchemin, même pour un mot long.
test('Spelling Bee : « Mot suivant » remonté, bien au-dessus du bas de l’écran en paysage', async ({ page }) => {
  await lancer(page, 10);
  await page.setViewportSize({ width: 860, height: 390 });
  const { en } = await etat(page);
  await ecrire(page, en);
  const suite = page.locator('.mjs-suite');
  await expect(suite).toBeVisible();
  const r = await page.evaluate(() => {
    const b = document.querySelector('.mjs-suite').getBoundingClientRect(), t = document.querySelector('.mjs-tuiles').getBoundingClientRect();
    return { bas: innerHeight - b.bottom, hautTuiles: t.height, haut: b.top };
  });
  expect(r.bas).toBeGreaterThanOrEqual(16); // marge sous le bouton (avant : 1 px)
  expect(r.hautTuiles).toBeLessThan(60); // une seule rangée de tuiles
  expect(await debord(page)).toEqual([]);
});
