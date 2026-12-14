// Mini-jeu « Le pendu » en anglais (v11.47, demande du 12/12/2026, backlog ligne 763) : js/mj-pendu-anglais.js.
// Indice image (sinon mot français), 6 ballons (un s'envole par mauvaise lettre), clavier ABC (et clavier de l'ordinateur),
// 10 niveaux, 5 mots par partie, fin = mots trouvés et 10 étoiles. Tuile dans la ligne « Anglais » avec le drapeau britannique.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="anglais"] .minijeu-carte[data-jeu="pendu-anglais"]');
  await expect(tuile).toHaveAccessibleName('Le pendu');
  await expect(page.locator('.mj-ligne[data-cat="anglais"] .minijeu-case:has([data-jeu="pendu-anglais"]) .minijeu-langue')).toHaveCount(1);
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Le pendu');
  await expect(page.locator('input[name="mjp-niveau"]')).toHaveCount(10);
  await page.locator('input[name="mjp-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjp-lancer').click();
  await expect(page.locator('.mjp-touche')).toHaveCount(26);
}
const mot = (page) => page.evaluate(() => { const p = window.MJPenduAnglais.courant(); return p ? p.mots[p.k].en : null; });
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjp-touche, .mjp-case, .mjp-ballons, .mjp-indice').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  return out;
});

test('Le pendu : 5 mots, bonnes lettres affichées, ballons perdus, partie finie avec score et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1);
  expect(await debord(page)).toEqual([]);
  // Mot 1 : deux fausses lettres (2 ballons partis), puis toutes les bonnes.
  let m = await mot(page);
  const fausses = [...'zqxjkvwy'].filter((l) => !m.includes(l)).slice(0, 2);
  for (const l of fausses) await page.locator('.mjp-touche[data-l="' + l + '"]').click();
  await expect(page.locator('.mjp-ballons')).toHaveAttribute('aria-label', '4 ballons sur 6');
  for (const l of new Set(m)) await page.locator('.mjp-touche[data-l="' + l + '"]').click();
  await expect(page.locator('.mja-retour')).toContainText('Bravo');
  expect((await page.locator('.mjp-case').allTextContents()).join('')).toBe(m);
  await page.locator('.mjp-suite').click();
  // Mot 2 : six fausses lettres, le mot est montré.
  m = await mot(page);
  for (const l of [...'zqxjkvwyfbhgpmucdtrlsonaie'].filter((l) => !m.includes(l)).slice(0, 6)) await page.locator('.mjp-touche[data-l="' + l + '"]').click();
  await expect(page.locator('.mja-retour')).toContainText('Tous les ballons sont partis');
  await expect(page.locator('.mjp-case.manquee').first()).toBeVisible();
  expect(await debord(page)).toEqual([]);
  await page.locator('.mjp-suite').click();
  // Mots 3 à 5 : trouvés avec le clavier de l'ordinateur.
  for (let k = 3; k <= 5; k++) {
    await expect(page.locator('.mjp-num')).toHaveText('Mot ' + k + ' / 5');
    m = await mot(page);
    for (const l of new Set(m)) await page.keyboard.press(l);
    await expect(page.locator('.mja-retour')).toContainText('Bravo');
    await page.locator('.mjp-suite').click();
  }
  await expect(page.locator('.quiz-score')).toHaveText('4 / 5');
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Le pendu : niveau 10 (mots longs, indice en français) sans débordement', async ({ page }) => {
  await lancer(page, 10);
  expect(await debord(page)).toEqual([]);
  const m = await mot(page);
  expect(m).toMatch(/^[a-z]{3,10}$/);
  await expect(page.locator('.mjp-case')).toHaveCount(m.length);
});

test('Le pendu : l\'icône 🔊 dit le mot sans jouer de lettre', async ({ page }) => {
  await lancer(page, 1);
  await page.evaluate(() => { window.__dit = []; window.Voix = window.Voix || {}; window.Voix.direAnglais = (t) => { window.__dit.push(t); return true; }; });
  const m = await mot(page);
  const son = page.locator('.mjp-son');
  await expect(son).toBeVisible();
  await expect(son).toHaveAccessibleName('Écouter le mot en anglais');
  await son.click();
  expect(await page.evaluate(() => window.__dit)).toEqual([m]);
  await expect(page.locator('.mjp-touche:disabled')).toHaveCount(0);
  await expect(page.locator('.mjp-ballons')).toHaveAttribute('aria-label', '6 ballons sur 6');
  expect(await debord(page)).toEqual([]);
});

// v11.55 (demande du 13/12/2026) : l'indice ne doit jamais donner la réponse. « astray » affichait « dans le mauvais chemin (go astray = s'égarer) ».
test('Le pendu : l\'indice ne contient pas d\'exemple anglais avec la réponse (« go astray = … »)', async ({ page }) => {
  await lancer(page, 9);
  const r = await page.evaluate(() => {
    const A = window.MJAnglais, tous = [];
    for (let n = 1; n <= 10; n++) A.mots(n).forEach((m) => tous.push(m));
    const astray = tous.find((m) => m.en === 'astray');
    return {
      nb: tous.length,
      avecEgal: tous.filter((m) => /=/.test(m.fr)).map((m) => m.en + ' | ' + m.fr),
      astray: astray ? astray.fr : null,
      cas: [['astray', "dans le mauvais chemin (go astray = s'égarer)"], ['else', "d'autre (else)"], ['orange', "l'orange"], ['will', '(futur) will : je viendrai = I will come']]
        .map(([en, fr]) => A.sansReponse(fr, en)),
    };
  });
  expect(r.nb).toBeGreaterThan(8000);
  expect(r.avecEgal).toEqual([]);
  expect(r.astray).toBe('dans le mauvais chemin');
  expect(r.cas).toEqual(['dans le mauvais chemin', "d'autre", "l'orange", '']); // mot de grammaire sans indice possible : écarté du jeu
  // À l'écran, l'indice du mot en cours n'a jamais de « = ».
  for (let k = 1; k <= 5; k++) {
    await expect(page.locator('.mjp-num')).toHaveText('Mot ' + k + ' / 5');
    expect(await page.locator('.mjp-indice').innerText()).not.toContain('=');
    const m = await mot(page);
    for (const l of new Set(m)) await page.keyboard.press(l);
    await page.locator('.mjp-suite').click();
  }
});

// v11.55 (demande du 13/12/2026, backlog ligne 774) : niveaux de traduction. Un mot presque identique au français
// (« recite » = réciter) ne dépasse pas le niveau 2 ; les niveaux hauts ont des mots bien plus éloignés du français.
test('Le pendu : niveaux de traduction (mots proches du français en bas, mots éloignés et rares en haut)', async ({ page }) => {
  await lancer(page, 9);
  const r = await page.evaluate(() => {
    const A = window.MJAnglais, bon = (m) => /^[a-z]{3,10}$/.test(m.en), niv = {}, moy = [];
    for (let n = 1; n <= 10; n++) {
      const l = A.motsTraduction(n, bon, 'pendu');
      l.forEach((m) => { niv[m.en] = n; });
      moy.push({ n, nb: l.length, ress: l.reduce((s, m) => s + m.ress, 0) / l.length });
    }
    const p = window.MJPenduAnglais.courant();
    return { niv, moy, partie: p.mots.map((m) => m.en) };
  });
  expect(r.niv.recite).toBeLessThanOrEqual(2);
  expect(r.niv.orange).toBe(1);
  expect(r.niv.table).toBeLessThanOrEqual(2);
  for (const x of r.moy) expect(x.nb).toBeGreaterThanOrEqual(50);
  expect(r.moy[0].ress).toBeGreaterThan(0.6);
  expect(r.moy[9].ress).toBeLessThan(0.3);
  for (const en of r.partie) expect(r.niv[en]).toBe(9); // la partie lancée au niveau 9 ne prend que des mots du niveau 9
});
