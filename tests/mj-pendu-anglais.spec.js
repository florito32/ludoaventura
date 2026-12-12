// « Pendu anglais » (v11.47, demande du 12/12/2026, backlog lignes 716 et 762) : indice image (sinon mot français), 6 ballons qui s'envolent,
// clavier A à Z, 5 mots par partie, réussite à 3 mots, 10 étoiles.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
}
async function lancer(page, niveau) {
  await page.locator('.minijeu-carte[data-jeu="pendu-anglais"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Pendu anglais');
  await page.locator('input[name="mjpa-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjpa-lancer').click();
  await expect(page.locator('.mjpa-touche')).toHaveCount(26);
}
const mot = (page) => page.evaluate(() => window.MJPenduAnglais.courant().lettres);
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, h = innerHeight, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjpa-touche, .mjpa-case').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.textContent); });
  const m = document.querySelector('.mjpa-mot'); if (m && m.scrollWidth > m.clientWidth + 1) out.push('mot trop large');
  return out;
});
async function trouverMot(page) {
  for (const l of [...new Set((await mot(page)).split(''))]) await page.locator('.mjpa-touche[data-l="' + l + '"]').click();
}

test('Pendu anglais : tuile dans la ligne « Anglais » avec drapeau, 10 niveaux, clavier A à Z dans l’ordre @smoke', async ({ page }) => {
  await ouvrir(page);
  const ligne = page.locator('.mj-ligne[data-cat="anglais"]');
  await expect(ligne.locator('.minijeu-carte[data-jeu="pendu-anglais"]')).toHaveAccessibleName('Pendu anglais');
  await expect(ligne.locator('.minijeu-case').nth(1).locator('.minijeu-langue')).toHaveCount(1);
  await lancer(page, 1);
  await expect(page.locator('input[name="mjpa-niveau"]')).toHaveCount(0); // l'écran de niveau a laissé la place au jeu
  expect(await page.locator('.mjpa-touche').allTextContents()).toEqual('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  await expect(page.locator('.mjpa-ballon')).toHaveCount(6);
  expect(await debord(page)).toEqual([]);
});

test('Pendu anglais : une mauvaise lettre fait s’envoler un ballon, une bonne remplit les cases, la lettre jouée se désactive', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 1);
  const m = await mot(page);
  const mauvaise = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((l) => !m.includes(l));
  await page.locator('.mjpa-touche[data-l="' + mauvaise + '"]').click();
  await expect(page.locator('.mjpa-ballon.envole')).toHaveCount(1);
  await expect(page.locator('.mjpa-touche[data-l="' + mauvaise + '"]')).toBeDisabled();
  const bonne = m[0];
  await page.locator('.mjpa-touche[data-l="' + bonne + '"]').click();
  const remplies = await page.locator('.mjpa-case').evaluateAll((l) => l.filter((e) => e.textContent).length);
  expect(remplies).toBe(m.split('').filter((c) => c === bonne).length);
  await expect(page.locator('.mjpa-ballon.envole')).toHaveCount(1); // une bonne lettre ne coûte rien
  await expect(page.locator('.mjpa-ballons')).toHaveAttribute('aria-label', '5 ballons sur 6');
  // Le clavier de l'ordinateur joue aussi.
  const autre = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((l) => !m.includes(l) && l !== mauvaise);
  await page.keyboard.press(autre.toLowerCase());
  await expect(page.locator('.mjpa-ballon.envole')).toHaveCount(2);
});

test('Pendu anglais : partie gagnée (5 mots trouvés) = score 5 / 5 et 10 étoiles @smoke', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 1);
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('.mjpa-num')).toHaveText(String(i + 1));
    await trouverMot(page);
    await expect(page.locator('.mja-retour.juste')).toContainText(' = ');
    expect(await debord(page)).toEqual([]);
    await expect(page.locator('.mja-trouves')).toHaveText(String(i + 1));
    if (i < 4) await expect(page.locator('.mjpa-num')).toHaveText(String(i + 2), { timeout: 5000 });
  }
  await expect(page.locator('#ecran-minijeu')).toContainText('5 / 5', { timeout: 6000 });
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Pendu anglais : 6 erreurs = mot perdu, le mot est révélé, message « Dommage » (les étoiles de participation restent données, comme dans les autres mini-jeux)', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 10);
  for (let i = 0; i < 5; i++) {
    const m = await mot(page);
    const fausses = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((l) => !m.includes(l)).slice(0, 6);
    for (const l of fausses) await page.locator('.mjpa-touche[data-l="' + l + '"]').click();
    await expect(page.locator('.mjpa-ballon.envole')).toHaveCount(6);
    await expect(page.locator('.mja-retour')).toContainText('Raté');
    expect(await page.locator('.mjpa-case').allTextContents()).toEqual(m.split('')); // le mot est révélé
    expect(await debord(page)).toEqual([]);
    if (i < 4) await expect(page.locator('.mjpa-num')).toHaveText(String(i + 2), { timeout: 6000 });
  }
  await expect(page.locator('#ecran-minijeu')).toContainText('0 / 5', { timeout: 7000 });
  await expect(page.locator('.minijeu-bravo')).toContainText('Dommage');
});

test('Pendu anglais : l’indice est l’image du mot, ou son mot français', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 1);
  const i = page.locator('.mjpa-indice');
  expect(await i.locator('img.mja-picto, .mja-fr').count()).toBe(1);
});
