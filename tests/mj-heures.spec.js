// Mini-jeu « Lire l'heure » (v11.19, demande du 10/12/2026, backlog lignes 699 à 701) : js/mj-heures.js.
// Catégorie « Lire l'heure » juste après « Quiz » ; 10 niveaux ; 10 questions à 4 réponses (heures écrites, cadrans ou durées), une seule bonne ;
// la bonne passe en vert, une mauvaise en rouge, avec une explication ; fin : score sur 10 et 10 étoiles.
const { test, expect } = require('@playwright/test');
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
  await page.locator('.minijeu-carte[data-jeu="heures"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Lire l’heure');
  await page.locator('input[name="mjh-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjh-lancer').click();
  await expect(page.locator('.mjh-bouton')).toHaveCount(4);
}
const partie = (page) => page.evaluate(() => { const p = window.MJHeures.courant(); return p ? { k: p.k, ok: p.qs[p.k].ok, score: p.score, type: p.qs[p.k].type } : null; });
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjh-bouton, .mjh-cadran, .mjh-suite').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  return out;
});
// Répond à la question en cours (juste ou faux) puis passe à la suivante.
async function repondre(page, juste = true) {
  const x = await partie(page);
  const i = juste ? x.ok : (x.ok + 1) % 4;
  await page.locator('.mjh-bouton').nth(i).click();
  await expect(page.locator('.mjh-bouton.bonne')).toHaveCount(1);
  await page.locator('#mjh-suite').click();
}

test('Lire l’heure : une catégorie « Lire l’heure » juste après « Quiz », une tuile, trouvée par « horloge » @smoke', async ({ page }) => {
  await ouvrir(page);
  const cats = await page.locator('.mj-ligne').evaluateAll((l) => l.map((e) => e.dataset.cat));
  expect(cats.indexOf('heure')).toBe(cats.indexOf('quiz') + 1);
  await expect(page.locator('.mj-ligne[data-cat="heure"] h3')).toContainText('Lire l’heure');
  await expect(page.locator('.mj-ligne[data-cat="heure"] .minijeu-carte')).toHaveCount(1);
  await expect(page.locator('.minijeu-carte[data-jeu="heures"]').first()).toHaveAccessibleName('Lire l’heure');
  await page.locator('#mj-recherche').fill('horloge');
  await expect(page.locator('.minijeu-carte[data-jeu="heures"]')).toHaveCount(1);
});

test('Lire l’heure : choix du niveau (10 niveaux), 10 questions à 4 réponses, score 10 / 10 et 10 étoiles @smoke', async ({ page }) => {
  await ouvrir(page);
  await page.locator('.minijeu-carte[data-jeu="heures"]').first().click();
  await quiJoue(page);
  await expect(page.locator('input[name="mjh-niveau"]')).toHaveCount(10);
  await expect(page.locator('#mjh-info')).toContainText('Heures pile');
  await page.locator('input[name="mjh-niveau"][value="4"]').check({ force: true });
  await expect(page.locator('#mjh-info')).toContainText('Minutes de 5 en 5');
  await page.locator('#mjh-lancer').click();
  for (let k = 1; k <= 10; k++) {
    await expect(page.locator('.mjh-num')).toHaveText('Question ' + k + ' / 10');
    await expect(page.locator('.mjh-bouton')).toHaveCount(4);
    expect(await debord(page)).toEqual([]);
    await repondre(page, true);
  }
  await expect(page.locator('.quiz-score')).toHaveText('10 / 10');
  await expect(page.locator('.minijeu-bravo')).toContainText('Bravo');
  await expect(page.locator('.fin-gain')).toContainText('+10');
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('input[name="mjh-niveau"][value="4"]')).toBeChecked(); // « Rejouer » garde le niveau
});

test('Lire l’heure : une mauvaise réponse passe en rouge, la bonne en vert, avec l’explication ; le score compte les bonnes réponses', async ({ page }) => {
  await ouvrir(page);
  await lancer(page, 2);
  const x = await partie(page);
  const faux = (x.ok + 1) % 4;
  await page.locator('.mjh-bouton').nth(faux).click();
  await expect(page.locator('.mjh-bouton').nth(faux)).toHaveClass(/fausse/);
  await expect(page.locator('.mjh-bouton').nth(x.ok)).toHaveClass(/bonne/);
  await expect(page.locator('.mjh-bouton:disabled')).toHaveCount(4);
  await expect(page.locator('#mjh-retour')).toContainText('Pas tout à fait');
  await expect(page.locator('#mjh-suite')).toBeVisible();
  expect((await partie(page)).score).toBe(0);
  await page.locator('#mjh-suite').click();
  await repondre(page, true);
  expect((await partie(page)).score).toBe(1);
  for (let k = 3; k <= 10; k++) await repondre(page, false);
  await expect(page.locator('.quiz-score')).toHaveText('1 / 10');
  await expect(page.locator('.minijeu-bravo')).toContainText('Dommage'); // moins de 5 sur 10
});

test('Lire l’heure : les 10 niveaux se jouent jusqu’au bout, sans débordement, avec les bons types de réponses', async ({ page }) => {
  test.setTimeout(180000); // 10 niveaux × 10 questions : plus de 30 s quand les tests tournent en parallèle
  await ouvrir(page);
  const attendu = { 1: ['t', 'c'], 2: ['t', 'c'], 3: ['t', 'c'], 4: ['t', 'c'], 5: ['t', 'c'], 6: ['t'], 7: ['t', 'c'], 8: ['t', 'c', 'd'], 9: ['t', 'c', 'd'], 10: ['t', 'c', 'd'] };
  for (let n = 1; n <= 10; n++) {
    if (n > 1) { await page.locator('#minijeu-rejouer').click(); }
    else await page.locator('.minijeu-carte[data-jeu="heures"]').first().click();
    if (n === 1) await quiJoue(page);
    await page.locator('input[name="mjh-niveau"][value="' + n + '"]').check({ force: true });
    await page.locator('#mjh-lancer').click();
    for (let k = 1; k <= 10; k++) {
      const genres = await page.evaluate(() => { const p = window.MJHeures.courant(), q = p.qs[p.k]; return { k: [...new Set(q.answers.map((a) => a.k))], n: new Set(q.answers.map((a) => a.k === 'd' ? a.v : a.v % 720)).size, nb: q.answers.length }; });
      expect(genres.nb).toBe(4);
      expect(genres.n).toBe(4); // 4 réponses toutes différentes
      expect(genres.k.length).toBe(1);
      expect(attendu[n]).toContain(genres.k[0]);
      if (k === 5) expect(await debord(page)).toEqual([]);
      await repondre(page, true);
    }
    await expect(page.locator('.quiz-score')).toHaveText('10 / 10');
  }
});

test('Lire l’heure : le tirage donne toujours 4 réponses différentes dont une seule bonne, sur les 10 niveaux (3000 questions chacun)', async ({ page }) => {
  await ouvrir(page);
  const mauvais = await page.evaluate(() => {
    const out = [];
    for (let n = 1; n <= 10; n++) for (let i = 0; i < 3000; i++) {
      const q = window.MJHeures.question(n);
      const cles = q.answers.map((a) => a.k === 'd' ? a.v : a.v % 720);
      if (q.answers.length !== 4 || new Set(cles).size !== 4 || q.ok < 0 || q.answers.some((a) => typeof a.v !== 'number' || isNaN(a.v) || (a.k === 'd' && a.v <= 0))) { out.push(n + ' ' + q.type + ' ' + JSON.stringify(q.answers)); break; }
    }
    return out;
  });
  expect(mauvais).toEqual([]);
});

test('Lire l’heure : écriture des heures (12 h, 24 h) et des durées', async ({ page }) => {
  await ouvrir(page);
  const r = await page.evaluate(() => { const M = window.MJHeures; return [M.heure(0, false), M.heure(15 * 60 + 5, true), M.heure(15 * 60 + 5, false), M.heure(12 * 60, false), M.duree(45), M.duree(60), M.duree(80), M.duree(125)]; });
  expect(r).toEqual(['12 h', '15 h 05', '3 h 05', '12 h', '45 min', '1 h', '1 h 20', '2 h 05']);
});
