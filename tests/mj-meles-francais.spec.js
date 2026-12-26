// Mini-jeu « Mots mêlés » en français (v11.81, demande du 18/12/2026, backlog lignes 823 et 824) : js/mj-meles-francais.js.
// Grille toujours de 8 colonnes × 6 lignes (tous les niveaux), liste en images, chaque mot suit un chemin libre de cases voisines,
// tracé appuyer-glisser-lâcher (souris, doigt) ou clavier, tous les mots trouvés = temps et 10 étoiles. Tuile dans la ligne « Français ».
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

const attendu = (n) => ({ cols: 8, lignes: 6, nb: n <= 4 ? 3 : n <= 8 ? 4 : 5 });
async function lancer(page, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="francais"] .minijeu-carte[data-jeu="meles-francais"]');
  await expect(tuile).toHaveAccessibleName('Mots mêlés');
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Mots mêlés');
  await page.locator('input[name="mjf-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjf-lancer').click();
  const a = attendu(niveau);
  await expect(page.locator('.mjx-case')).toHaveCount(a.cols * a.lignes);
}
const mots = (page) => page.evaluate(() => window.MJMelesFrancais.courant().g.mots.map((w) => ({ mot: w.mot.mot, cle: w.mot.cle, cases: w.cases })));
const centre = async (page, k) => { const b = await page.locator('.mjx-case[data-k="' + k + '"]').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
async function tracer(page, cases) {
  const p0 = await centre(page, cases[0]);
  await page.mouse.move(p0.x, p0.y); await page.mouse.down();
  for (const k of cases.slice(1)) { const p = await centre(page, k); await page.mouse.move(p.x, p.y, { steps: 6 }); }
  await page.mouse.up();
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjx-case, .mjx-mot').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  const g = document.querySelector('.mjx-grille').getBoundingClientRect(); if (g.width < 200) out.push('grille trop petite : ' + g.width);
  return out;
});

test('Mots mêlés français : grilles valides à tous les niveaux (8 × 6, chemins de cases voisines, sans case répétée ni partagée, image pour chaque mot)', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await page.waitForFunction(() => window.MJFrancais && window.MJMelesFrancais);
  const r = await page.evaluate(() => {
    const M = window.MJMelesFrancais, out = []; let tournants = 0, total = 0;
    for (let n = 1; n <= 10; n++) for (let i = 0; i < 15; i++) {
      const g = M.grille(n); if (!g) { out.push('pas de grille au niveau ' + n); continue; }
      const r = M.reglages(n);
      if (g.cols !== 8 || g.lignes !== 6 || r.cols !== 8 || r.lignes !== 6) out.push('taille de grille ' + g.cols + 'x' + g.lignes + ' au niveau ' + n);
      if (g.mots.length !== r.nb) out.push('nombre de mots ' + g.mots.length + ' au niveau ' + n);
      const vues = new Set();
      g.mots.forEach((w) => {
        total++;
        if (!w.mot.picto) out.push('mot sans image ' + w.mot.mot);
        if (w.mot.cle.length > r.max || w.mot.cle.length < 3) out.push('longueur ' + w.mot.cle + ' au niveau ' + n);
        if (w.cases.length !== w.mot.cle.length) out.push('longueur du chemin ' + w.mot.cle);
        if (new Set(w.cases).size !== w.cases.length) out.push('case répétée ' + w.mot.cle);
        w.cases.forEach((k, j) => { if (vues.has(k)) out.push('case partagée'); vues.add(k); if (g.lettres[k] !== w.mot.cle[j]) out.push('lettre ' + w.mot.cle); if (j && !M.voisin(w.cases[j - 1], k, g)) out.push('pas voisines ' + w.mot.cle); });
        const d = w.cases.slice(1).map((k, j) => k - w.cases[j]); if (new Set(d).size > 1) tournants++;
      });
      if (g.lettres.length !== 48 || g.lettres.some((l) => !/^[a-z]$/.test(l))) out.push('lettres de la grille');
    }
    return { out, part: tournants / total };
  });
  expect(r.out).toEqual([]);
  expect(r.part).toBeGreaterThan(0.5);
});

test('Mots mêlés français : banque de mots (image existante, accents ôtés dans la grille, thème renseigné)', async ({ page, request }) => {
  await rapide(page);
  await page.goto('./');
  await page.waitForFunction(() => window.MJFrancais);
  const b = await page.evaluate(() => window.MJFrancais.BANQUE.map((m) => ({ mot: m.mot, cle: m.cle, picto: m.picto, theme: m.theme })));
  expect(b.length).toBeGreaterThan(100);
  expect(new Set(b.map((m) => m.cle)).size).toBe(b.length); // pas de doublon
  for (const m of b) { expect(m.cle).toMatch(/^[a-z]+$/); expect(m.theme).toBeTruthy(); }
  const images = [...new Set(b.map((m) => m.picto))];
  for (const u of images) { const r = await request.get('./' + u); expect(r.ok(), u).toBe(true); }
});

test('Mots mêlés français : tracé à la souris, mauvais tracé effacé, tous les mots trouvés, temps et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1);
  expect(await debord(page)).toEqual([]);
  await expect(page.locator('.mjx-mot')).toHaveCount(3);
  await expect(page.locator('.mjx-mot .mjx-picto').first()).toBeVisible();
  const l = await mots(page);
  await tracer(page, l[0].cases);
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  await expect(page.locator('.mjx-mot.trouve .mjx-en')).toHaveText(l[0].mot);
  await tracer(page, l[1].cases.slice(0, 2)); // un mauvais tracé s'efface
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  await expect(page.locator('.mjx-case.choisie')).toHaveCount(0);
  for (const x of l.slice(1)) await tracer(page, x.cases.slice().reverse()); // à l'envers, ça marche aussi
  await expect(page.locator('.mjx-trouves')).toHaveText('3');
  await expect(page.locator('.quiz-score')).toContainText(' s', { timeout: 5000 });
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Mots mêlés français : au clavier (Entrée lettre après lettre), niveau 10, sans débordement', async ({ page }) => {
  await lancer(page, 10);
  expect(await debord(page)).toEqual([]);
  await expect(page.locator('.mjx-grille')).toHaveClass(/mjx-g8x6/);
  const w = (await mots(page))[0];
  for (const k of w.cases) await page.locator('.mjx-case[data-k="' + k + '"]').press('Enter');
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
});

for (const niveau of [1, 4, 5, 8, 9]) {
  test('Mots mêlés français : niveau ' + niveau + ' → grille 8 × 6, ' + attendu(niveau).nb + ' mots, cases carrées, sans débordement', async ({ page }) => {
    await lancer(page, niveau);
    await expect(page.locator('.mjx-mot')).toHaveCount(attendu(niveau).nb);
    await expect(page.locator('.mjx-grille')).toHaveClass(/mjx-g8x6/);
    await expect(page.locator('.mjx-grille')).toHaveAttribute('aria-label', 'Grille de lettres, 8 colonnes et 6 lignes');
    expect(await debord(page)).toEqual([]);
    const m = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.mjx-case')).map((e) => e.getBoundingClientRect()); return { colonnes: new Set(b.map((r) => Math.round(r.left))).size, carre: b.every((r) => Math.abs(r.width - r.height) < 1.5) }; });
    expect(m).toEqual({ colonnes: 8, carre: true });
    await tracer(page, (await mots(page))[0].cases);
    await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  });
}

test('Mots mêlés français : la ligne « Français » existe, la tuile et la fenêtre « i » ont leurs images', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne[data-cat="francais"]')).toHaveCount(1);
  await expect(page.locator('.mj-ligne[data-cat="francais"] .minijeu-carte')).toHaveCount(4); // v11.92 : + Contraires et synonymes
  for (const id of ['meles-francais', 'pendu-francais', 'phrases-francais']) {
    const img = page.locator('.mj-ligne[data-cat="francais"] .minijeu-carte[data-jeu="' + id + '"] img.minijeu-img');
    await expect.poll(() => img.evaluate((e) => e.complete && e.naturalWidth > 0), { message: 'tuile de ' + id }).toBe(true);
  }
});
