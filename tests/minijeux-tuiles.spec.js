// Mini-jeux : liste en petites tuiles avec pastille « i » (v10.54, demande du 25/11/2026).
// Une tuile = l'icône et le nom, rien d'autre ; la pastille « i » (ronde, fond rouge, « i » blanc) ouvre une fenêtre avec le nom du jeu,
// son explication et une capture d'écran de la partie (img/minijeux/<id>.webp) ; la fenêtre se ferme (Fermer, Échap, clic à côté).
// Vaut pour tous les jeux de Minijeux.JEUX, y compris ceux qui viendront.
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function liste(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
}
const debordements = (page) => page.evaluate(() => {
  const w = window.innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('page large : ' + document.documentElement.scrollWidth + ' > ' + w);
  document.querySelectorAll('.minijeu-case').forEach((c) => {
    const rail = c.closest('.mj-rail'); if (rail && rail.scrollWidth > rail.clientWidth + 1) return; // v10.91 : téléphone, ligne à faire défiler
    const r = c.getBoundingClientRect(), b = c.querySelector('.minijeu-info').getBoundingClientRect();
    if (r.right > w + 1 || r.left < -1 || b.right > w + 1 || b.left < -1) out.push('hors écran : ' + c.querySelector('.minijeu-nom').textContent.trim()); // v10.92 : le nom est dans l'image, plus de texte à couper
  });
  return out;
});

test('Mini-jeux (v10.92) : tuiles illustrées (image avec le nom), une pastille « i » ronde à fond rouge de 22 % de la tuile sur chacune @smoke', async ({ page }) => {
  await liste(page);
  const jeux = await page.evaluate(() => window.Minijeux.JEUX.map((j) => ({ id: j.id, nom: j.nom })));
  // v10.91 : un jeu peut figurer dans plusieurs lignes ; chacun est au moins une fois dans la liste.
  const ids = await page.locator('.minijeu-carte').evaluateAll((l) => [...new Set(l.map((e) => e.dataset.jeu))]);
  expect(ids.sort()).toEqual(jeux.map((j) => j.id).sort());
  for (const j of jeux) {
    const tuile = page.locator('.minijeu-carte[data-jeu="' + j.id + '"]').first();
    await tuile.scrollIntoViewIfNeeded();
    await expect(tuile).toHaveAccessibleName(j.nom); // le nom est dans l'image : il reste dit aux lecteurs d'écran
    const img = tuile.locator('img.minijeu-img');
    await expect.poll(() => img.evaluate((e) => e.complete && e.naturalWidth > 0), { message: 'tuile de ' + j.id }).toBe(true);
    await expect(tuile).not.toContainText('+10');
    const t = await tuile.boundingBox();
    expect(t.width).toBeLessThanOrEqual(149); // 148 px au plus (taille validée par l'utilisateur le 02/12/2026), 124 px sur téléphone
    expect(t.width).toBeGreaterThanOrEqual(120);
    expect(Math.abs(t.width / t.height - 200 / 154)).toBeLessThan(0.03); // proportions de l'image, jamais déformée
    const i = page.locator('.minijeu-info[data-info="' + j.id + '"]').first();
    await expect(i).toHaveText('i');
    await expect(i).toHaveAccessibleName(/Comment on joue à .+ \?/);
    const style = await i.evaluate((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return { fond: s.backgroundColor, texte: s.color, rond: s.borderRadius, l: Math.round(r.width), h: Math.round(r.height) }; });
    expect(style.fond).toBe('rgb(227, 38, 42)');
    expect(style.texte).toBe('rgb(255, 255, 255)');
    expect(style.rond).toBe('50%');
    expect(style.l).toBe(style.h);
    expect(Math.abs(style.l / t.width - 0.22)).toBeLessThan(0.02); // 22 % de la largeur de la tuile (réglage validé)
  }
  // Plusieurs tuiles sur la même ligne, quel que soit le format (même si certaines sont à faire défiler sur téléphone).
  const hauts = await page.locator('.mj-ligne[data-cat="lettres"] .minijeu-carte').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(hauts.filter((h) => h === hauts[0]).length).toBeGreaterThanOrEqual(3);
  expect(await debordements(page)).toEqual([]);
});

test('Tuiles illustrées : chaque tuile affiche une image chargée ; les quiz par thème écrivent leur thème sur la tuile Quiz sans son mot', async ({ page, request }) => {
  await liste(page);
  const tuiles = await page.evaluate(() => window.Minijeux.JEUX.map((j) => ({ id: j.id, nom: j.nom, src: 'img/minijeux/tuiles/' + (j.tuile || j.id) + '.webp', libelle: j.libelle || '' })));
  for (const src of [...new Set(tuiles.map((t) => t.src))]) {
    const r = await request.get(src);
    expect(r.status(), 'tuile manquante : ' + src).toBe(200);
    expect((await r.body()).length).toBeGreaterThan(2000);
  }
  const quiz = tuiles.filter((t) => t.id.startsWith('quiz-'));
  expect(quiz).toHaveLength(12);
  for (const q of quiz) {
    expect(q.src, q.id).toBe('img/minijeux/tuiles/quiz-theme.webp');
    const tuile = page.locator('.minijeu-carte[data-jeu="' + q.id + '"]').first();
    await tuile.scrollIntoViewIfNeeded();
    await expect(tuile.locator('.minijeu-theme')).toHaveText(q.libelle);
    await expect(tuile).toHaveAccessibleName(q.nom); // le libellé écrit sur la tuile est caché aux lecteurs d'écran : le nom complet suffit
    const [c, l] = await Promise.all([tuile.boundingBox(), tuile.locator('.minijeu-theme').boundingBox()]);
    expect(l.x).toBeGreaterThanOrEqual(c.x - 1); expect(l.x + l.width).toBeLessThanOrEqual(c.x + c.width + 1); // le thème reste dans la tuile
    expect(l.y + l.height).toBeLessThanOrEqual(c.y + c.height + 1);
    const t = await tuile.locator('.minijeu-theme').evaluate((e) => e.scrollHeight <= e.clientHeight + 2);
    expect(t, 'thème coupé : ' + q.libelle).toBe(true);
  }
});

test('Pastille « i » : fenêtre avec le nom, l’explication et la capture du jeu, sans lancer la partie @smoke', async ({ page }) => {
  await liste(page);
  const jeux = await page.evaluate(() => window.Minijeux.JEUX.map((j) => ({ id: j.id, nom: j.nom, titre: j.titre, aide: j.aide })));
  const fenetre = page.locator('#minijeu-info');
  await expect(fenetre).toBeHidden();
  for (const j of jeux) {
    await page.locator('.minijeu-info[data-info="' + j.id + '"]').first().click();
    await expect(fenetre).toBeVisible();
    await expect(page.getByRole('dialog', { name: j.titre || j.nom })).toBeVisible();
    await expect(fenetre.locator('#minijeu-info-texte')).toHaveText(j.aide);
    const img = fenetre.locator('#minijeu-info-img');
    await expect(img).toHaveAttribute('alt', /Capture d’écran de /);
    await expect.poll(() => img.evaluate((e) => e.complete && e.naturalWidth > 0), { message: 'capture de ' + j.id }).toBe(true);
    // La fenêtre tient dans l'écran (téléphone carré compris) et le jeu n'est pas lancé.
    const place = await fenetre.evaluate((e) => { const r = e.getBoundingClientRect(); return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right, h: innerHeight, l: innerWidth }; });
    expect(place.haut).toBeGreaterThanOrEqual(-1); expect(place.bas).toBeLessThanOrEqual(place.h + 1);
    expect(place.gauche).toBeGreaterThanOrEqual(-1); expect(place.droite).toBeLessThanOrEqual(place.l + 1);
    await expect(page.getByRole('dialog', { name: 'Qui joue ?' })).toHaveCount(0);
    await expect(page.locator('#ecran-minijeu')).toBeHidden();
    await fenetre.getByRole('button', { name: 'Fermer' }).click();
    await expect(fenetre).toBeHidden();
  }
});

test('Fenêtre « i » : se ferme avec Échap et avec un clic à côté ; la tuile lance toujours le jeu', async ({ page }) => {
  await liste(page);
  const fenetre = page.locator('#minijeu-info');
  await page.locator('.minijeu-info[data-info="fabrique"]').first().click();
  await expect(fenetre).toBeVisible();
  await expect(fenetre.locator('h2')).toHaveText('La fabrique à mots');
  await expect(fenetre.locator('#minijeu-info-texte')).toHaveText('Fabrique des mots avec des lettres et des sons, puis écoute-les.');
  await page.keyboard.press('Escape');
  await expect(fenetre).toBeHidden();
  await page.locator('.minijeu-info[data-info="sons"]').first().click();
  await expect(fenetre).toBeVisible();
  await fenetre.evaluate((e) => e.click()); // clic sur le fond grisé (la cible est la fenêtre elle-même)
  await expect(fenetre).toBeHidden();
  await page.locator('.minijeu-carte[data-jeu="fabrique"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('La fabrique à mots');
});

test('Chaque mini-jeu a sa capture d’écran (img/minijeux/<id>.webp)', async ({ page, request }) => {
  await liste(page);
  const ids = await page.evaluate(() => [...new Set(window.Minijeux.JEUX.map((j) => j.capture || j.id))]); // les quiz partagent la capture « quiz »
  for (const id of ids) {
    const r = await request.get('img/minijeux/' + id + '.webp');
    expect(r.status(), 'capture manquante : python3 outils/captures_minijeux.py ' + id).toBe(200);
    expect((await r.body()).length).toBeGreaterThan(2000);
  }
});
