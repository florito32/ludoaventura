// Mini-jeux : liste en petites tuiles avec pastille « i » (v10.54, demande du 25/11/2026).
// Une tuile = l'icône et le nom, rien d'autre ; la pastille « i » (ronde, fond rouge, « i » blanc) ouvre une fenêtre avec le nom du jeu,
// son explication et une capture d'écran de la partie (img/minijeux/<id>.webp) ; la fenêtre se ferme (Fermer, Échap, clic à côté).
// Vaut pour tous les jeux de Minijeux.JEUX, y compris ceux qui viendront.
const { test, expect } = require('./base');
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
    expect(t.width).toBeLessThanOrEqual(149); // 148 px au plus (taille validée par l'utilisateur le 02/12/2026), 93 px sur téléphone (75 % de 124 px, v11.73)
    expect(t.width).toBeGreaterThanOrEqual(92); // 93 px sur téléphone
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

test('Tuiles illustrées : chaque tuile affiche une image chargée ; les 12 quiz ont chacun leur tuile (nom dans l’image) et un seul « i » et une seule étoile', async ({ page, request }) => {
  await liste(page);
  const tuiles = await page.evaluate(() => window.Minijeux.JEUX.map((j) => ({ id: j.id, nom: j.nom, src: 'img/minijeux/tuiles/' + (j.tuile || j.id) + '.webp' })));
  for (const src of [...new Set(tuiles.map((t) => t.src))]) {
    const r = await request.get(src);
    expect(r.status(), 'tuile manquante : ' + src).toBe(200);
    expect((await r.body()).length).toBeGreaterThan(2000);
  }
  const quiz = tuiles.filter((t) => t.id.startsWith('quiz-'));
  expect(quiz).toHaveLength(12);
  expect(new Set(quiz.map((q) => q.src)).size, 'chaque quiz a sa propre image').toBe(12); // planche du 02/12/2026 : le nom du thème est dans l'image
  for (const q of quiz) {
    const tuile = page.locator('.minijeu-carte[data-jeu="' + q.id + '"]').first();
    await tuile.scrollIntoViewIfNeeded();
    await expect(tuile.locator('.minijeu-theme')).toHaveCount(0); // plus de texte posé par-dessus l'image
    await expect(tuile).toHaveAccessibleName(q.nom);
  }
});

// v10.99 (demande du 02/12/2026) : les images ne dessinent ni « i » ni étoile (ils faisaient doublon avec les vrais boutons) ; on ne voit qu'un « i » et qu'une étoile par tuile.
test('Tuiles : aucune image ne contient de pastille dessinée (« i » olive ou rouge, étoile), seuls les boutons du code s’affichent', async ({ page }) => {
  await liste(page);
  const ids = await page.evaluate(() => window.Minijeux.JEUX.map((j) => j.id));
  for (const id of ids) {
    const cases = page.locator('.minijeu-case:has(.minijeu-carte[data-jeu="' + id + '"])');
    const n = await cases.count();
    for (let k = 0; k < n; k++) {
      await expect(cases.nth(k).locator('.minijeu-info')).toHaveCount(1);
      await expect(cases.nth(k).locator('.minijeu-fav')).toHaveCount(1);
    }
  }
  // Coin haut droit de chaque image : pas de pastille olive dessinée.
  const mauvais = await page.evaluate(async (liste) => {
    const out = [];
    for (const src of liste) {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const w = c.width, h = c.height;
      // coin haut droit de l'image (là où le « i » olive était dessiné), sans tenir compte du bouton du code posé par-dessus
      const zones = [[0.8, 0, 1, 0.2]];
      for (const [x0, y0, x1, y1] of zones) {
        const d = g.getImageData(Math.round(x0 * w), Math.round(y0 * w), Math.max(1, Math.round((x1 - x0) * w)), Math.max(1, Math.round((y1 - y0) * w))).data;
        let olive = 0, total = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 200) continue; total++;
          const r = d[i], gg = d[i + 1], b = d[i + 2];
          if (Math.abs(r - gg) < 22 && gg >= r - 8 && b < r * 0.6 && r > 90 && r < 200) olive++; // vert olive de la pastille (R ≈ V, bleu faible) ; le sable du désert (R > V) n'en fait pas partie
        }
        if (total && olive / total > 0.05) { out.push(src + ' zone ' + x0 + ',' + y0); break; }
      }
    }
    return out;
  }, [...new Set(await page.evaluate(() => window.Minijeux.JEUX.map((j) => 'img/minijeux/tuiles/' + (j.tuile || j.id) + '.webp')))]);
  expect(mauvais).toEqual([]);
});

// v11.1 (demande du 02/12/2026) : plus de liseré beige qui dépasse dans les angles du bas des tuiles.
test('Tuiles : angles du bas sans liseré beige (peu de pixels opaques dans le coin 30 × 30)', async ({ page }) => {
  await liste(page);
  const srcs = [...new Set(await page.evaluate(() => window.Minijeux.JEUX.map((j) => 'img/minijeux/tuiles/' + (j.tuile || j.id) + '.webp')))];
  const trop = await page.evaluate(async (liste) => {
    const out = [];
    for (const src of liste) {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      for (const x of [0, c.width - 30]) {
        const d = g.getImageData(x, c.height - 30, 30, 30).data; let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
        if (n > 350) out.push(src + ' ' + (x ? 'droite' : 'gauche') + ' ' + n); // avant : 387 à 587 ; après : 155 à 293
      }
    }
    return out;
  }, srcs);
  expect(trop).toEqual([]);
});

// v11.1 (demande du 02/12/2026) : téléphone, la ligne défile et la tuile se cale au bord gauche ; l'étoile « favori » dépasse de 8 px à gauche de la tuile
// et était coupée. Chaque tuile, une fois calée, doit avoir son étoile entière dans la ligne.
test('Téléphone : l’étoile « favori » n’est jamais coupée à gauche quand une tuile se cale au bord de la ligne', async ({ page }) => {
  await liste(page);
  const coupees = await page.evaluate(async () => {
    const bad = [];
    for (const [ri, rail] of [...document.querySelectorAll('.mj-rail')].entries()) {
      if (rail.scrollWidth <= rail.clientWidth + 1) continue; // grands écrans : la ligne passe à la ligne, rien à défiler
      for (const [k, cs] of [...rail.querySelectorAll('.minijeu-case')].entries()) {
        cs.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 100));
        const R = rail.getBoundingClientRect(), f = cs.querySelector('.minijeu-fav').getBoundingClientRect();
        if (f.left < R.left - 0.5) bad.push(ri + ':' + k + ' ' + Math.round(f.left - R.left));
      }
    }
    return bad;
  });
  expect(coupees).toEqual([]);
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
