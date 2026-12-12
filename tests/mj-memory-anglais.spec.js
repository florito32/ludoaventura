// Mini-jeux d'anglais (v11.46, demande du 12/12/2026, backlog lignes 716 et 760 à 767) : ligne « Anglais » juste après « Lire l'heure »,
// drapeau britannique en bas à droite des tuiles d'anglais (même taille que « i » et l'étoile), « Memory anglais » (js/mj-memory-anglais.js) :
// 10 niveaux, 6 paires mot français ↔ mot anglais, la voix dit le mot anglais, fin = nombre de coups et 10 étoiles.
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
  await page.locator('.minijeu-carte[data-jeu="memory-anglais"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Memory anglais');
  await page.locator('input[name="mjm-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjm-lancer').click();
  await expect(page.locator('.mjm-carte')).toHaveCount(12);
}
const partie = (page) => page.evaluate(() => { const p = window.MJMemoryAnglais.courant(); return p ? p.cartes.map((c) => c.p) : null; });
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, h = innerHeight, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjm-carte').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('carte hors écran'); if (e.scrollWidth > e.clientWidth + 1) out.push('texte trop large : ' + e.textContent); });
  return out;
});

test('Anglais : ligne « Anglais » juste après « Lire l’heure », tuile Memory avec drapeau britannique en bas à droite, trouvée par « anglais » @smoke', async ({ page }) => {
  await ouvrir(page);
  const cats = await page.locator('.mj-ligne').evaluateAll((l) => l.map((e) => e.dataset.cat));
  expect(cats.indexOf('anglais')).toBe(cats.indexOf('heure') + 1);
  const ligne = page.locator('.mj-ligne[data-cat="anglais"]');
  await expect(ligne.locator('h3')).toContainText('Anglais');
  await expect(ligne.locator('.minijeu-carte[data-jeu="memory-anglais"]')).toHaveAccessibleName('Memory anglais');
  // Drapeau : seulement sur les jeux d'anglais ; même taille que la pastille « i », sous elle (en bas à droite de la tuile).
  const c = ligne.locator('.minijeu-case').first();
  await c.scrollIntoViewIfNeeded();
  const d = await c.evaluate((e) => {
    const t = e.querySelector('.minijeu-carte').getBoundingClientRect(), i = e.querySelector('.minijeu-info').getBoundingClientRect(), f = e.querySelector('.minijeu-langue');
    const r = f.getBoundingClientRect();
    return { w: r.width, iw: i.width, dx: Math.abs(r.left - i.left), bas: r.bottom - t.bottom, haut: r.top - i.bottom, image: getComputedStyle(f).backgroundImage };
  });
  expect(Math.abs(d.w - d.iw)).toBeLessThan(1);
  expect(d.dx).toBeLessThan(1);
  expect(d.haut).toBeGreaterThan(0);
  expect(d.bas).toBeGreaterThan(0); // dépasse un peu du bas de la tuile, comme « i » dépasse du haut
  expect(d.image).toContain('drapeau-uk.svg');
  await expect(c.locator('.minijeu-langue')).toHaveAttribute('aria-label', 'Jeu en anglais');
  await expect(page.locator('.mj-ligne[data-cat="heure"] .minijeu-langue')).toHaveCount(0);
  await page.locator('#mj-recherche').fill('anglais');
  await expect(page.locator('.minijeu-carte[data-jeu="memory-anglais"]')).toHaveCount(1);
});

test('Memory anglais : 10 niveaux, 12 cartes (6 paires français ↔ anglais), partie gagnée, coups comptés et 10 étoiles @smoke', async ({ page }) => {
  await ouvrir(page);
  await page.locator('.minijeu-carte[data-jeu="memory-anglais"]').first().click();
  await quiJoue(page);
  await expect(page.locator('input[name="mjm-niveau"]')).toHaveCount(10);
  await expect(page.locator('#mjm-info')).toContainText('Premiers mots');
  await page.locator('input[name="mjm-niveau"][value="1"]').check({ force: true });
  await page.locator('#mjm-lancer').click();
  await expect(page.locator('.mjm-carte')).toHaveCount(12);
  expect(await debord(page)).toEqual([]);
  const langues = await page.locator('.mjm-face').evaluateAll((l) => l.map((e) => e.lang).sort());
  expect(langues.filter((x) => x === 'en')).toHaveLength(6);
  const ps = await partie(page);
  // Une erreur d'abord : deux cartes qui ne vont pas ensemble se recachent.
  const a = 0, b = ps.findIndex((x, i) => i > 0 && x !== ps[0]);
  await page.locator('.mjm-carte').nth(a).click();
  await page.locator('.mjm-carte').nth(b).click();
  await expect(page.locator('.mjm-carte.vue')).toHaveCount(2);
  await expect(page.locator('.mjm-carte.vue')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('.mja-coups')).toHaveText('Coups : 1');
  // Puis toutes les paires.
  for (let p = 0; p < 6; p++) {
    const [i, j] = ps.map((x, k) => (x === p ? k : -1)).filter((k) => k >= 0);
    await page.locator('.mjm-carte').nth(i).click();
    await page.locator('.mjm-carte').nth(j).click();
    await expect(page.locator('.mjm-carte.trouvee')).toHaveCount(2 * (p + 1));
  }
  expect(await debord(page)).toEqual([]);
  await expect(page.locator('#ecran-minijeu')).toContainText('7 coups', { timeout: 5000 });
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Memory anglais : niveau 10 jouable, cartes lisibles sans débordement', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 10);
  await page.locator('.mjm-carte').nth(0).click();
  await page.locator('.mjm-carte').nth(1).click();
  expect(await debord(page)).toEqual([]);
});

test('Mini-jeux d’anglais : les mots du niveau N viennent des niveaux 10 × (N − 1) + 1 à 10 × N de la banque, sans doublon', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await page.waitForFunction(() => window.AnglaisVocabulaire); // v11.45 : vocabulaire chargé après l'accueil (js/donnees-differees.js)
  const r = await page.evaluate(() => [1, 5, 10].map((n) => {
    const l = window.MJAnglais.mots(n);
    return { n, nb: l.length, ok: l.every((m) => m.niv >= 10 * (n - 1) + 1 && m.niv <= 10 * n), doublons: l.length - new Set(l.map((m) => m.en.toLowerCase())).size, picto: l.some((m) => m.picto) };
  }));
  for (const x of r) { expect(x.nb).toBeGreaterThan(100); expect(x.ok).toBe(true); expect(x.doublons).toBe(0); }
  expect(r[0].picto).toBe(true);
});
