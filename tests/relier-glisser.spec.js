// v11.67 (demande du 14/12/2026, backlog 790) : « Relier » en glissant le doigt entre des points, réponses alignées, dans tous les « Relier ».
// Deux familles de colonnes : savoirs (Histoire, Géographie, Anglais : .relier) et grammaire (Grammaire, Phonèmes, Baby jeux : .gram-relier).
const { test, expect } = require('./base');
const { rapide, versReglages, valider, lancer, grammaire, cocher, ouvrirNeuf } = require('./aide');

async function versGeo(page) {
  await rapide(page);
  await ouvrirNeuf(page);
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'geographie');
  await cocher(page, '#niveau-savoir', 'expert');
  await cocher(page, '#mode-savoir', 'normal');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#savoir-liste input[value="g04"]').check();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  await page.evaluate(() => window.Savoirs.regler(() => 0));
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  return page.evaluate(() => window.Aventura.partie.carte);
}
async function versGrammaire(page) {
  await rapide(page);
  await page.goto('./');
  await versReglages(page, 1);
  await grammaire(page, { jeux: ['relier'], niveau: 'expert' });
  await lancer(page);
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-gram').waitFor();
  return page.evaluate(() => window.Aventura.partie.carte);
}
// Glisse du centre d'un point à l'autre, avec la souris (événements pointeur, comme un doigt).
async function glisser(page, de, vers) {
  const a = await page.locator(de).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 14, a.y + a.height / 2, { steps: 2 });
  const b = await page.locator(vers).boundingBox(); // mesuré après la prise : la page a pu défiler pour montrer le mot saisi
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
}
const sansDebordement = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('savoirs : points aux bords, réponses alignées avec leur élément, glisser relie et trace le trait', async ({ page }) => {
  const c = await versGeo(page);
  expect(c.format).toBe('R');
  const n = c.gauche.length;
  // Alignement : la rangée i de gauche et la rangée i de droite ont le même haut et la même hauteur.
  const rangs = await page.evaluate(() => {
    const g = [...document.querySelectorAll('.relier-g')].map((e) => e.getBoundingClientRect());
    const d = [...document.querySelectorAll('.relier-d')].map((e) => e.getBoundingClientRect());
    return { g: g.map((r) => [Math.round(r.top), Math.round(r.height)]), d: d.map((r) => [Math.round(r.top), Math.round(r.height)]) };
  });
  expect(rangs.g).toHaveLength(n);
  expect(rangs.d).toEqual(rangs.g);
  // Glisser de la 1re case de gauche à sa bonne réponse.
  await glisser(page, '.relier-g[data-g="0"]', '.relier-d[data-d="' + c.bonnes[0] + '"]');
  await expect(page.locator('.relier-g[data-g="0"]')).toHaveClass(/(^|\s)relie(\s|$)/);
  await expect(page.locator('.relier-fil .paire')).toHaveCount(1);
  // Glisser de droite à gauche marche aussi ; refaire un lien déplace la réponse.
  await glisser(page, '.relier-d[data-d="' + c.bonnes[1] + '"]', '.relier-g[data-g="1"]');
  await expect(page.locator('.relier-fil .paire')).toHaveCount(2);
  // Un simple toucher marche toujours (sans glisser) : gauche puis droite.
  await page.locator('.relier-g[data-g="2"]').click();
  await page.locator('.relier-d[data-d="' + c.bonnes[2] + '"]').click();
  await expect(page.locator('.relier-fil .paire')).toHaveCount(3);
  // Un glissé qui finit dans le vide ne relie rien et ne défait rien.
  const g3 = await page.locator('.relier-g[data-g="3"]').boundingBox();
  await page.mouse.move(g3.x + g3.width / 2, g3.y + g3.height / 2); await page.mouse.down();
  await page.mouse.move(g3.x + g3.width / 2 + 5, g3.y - 80, { steps: 5 }); await page.mouse.up();
  await expect(page.locator('.relier-fil .paire')).toHaveCount(3);
  await expect(page.locator('.relier-g[data-g="3"]')).not.toHaveClass(/(^|\s)relie(\s|$)/);
  // Dernier lien en glissant, puis OK : tout juste.
  await glisser(page, '.relier-g[data-g="3"]', '.relier-d[data-d="' + c.bonnes[3] + '"]');
  await page.locator('.btn-savoir-ok').click();
  await expect(page.locator('#carte-reponse')).toHaveText('Bravo, tout est bien relié !');
  expect(await sansDebordement(page)).toBe(true);
});

test('savoirs : glisser vers une réponse déjà prise la déplace (l\'ancien lien est défait)', async ({ page }) => {
  const c = await versGeo(page);
  await glisser(page, '.relier-g[data-g="0"]', '.relier-d[data-d="' + c.bonnes[0] + '"]');
  await glisser(page, '.relier-g[data-g="1"]', '.relier-d[data-d="' + c.bonnes[0] + '"]');
  const liens = await page.evaluate(() => window.Aventura.partie.carte.liens);
  expect(liens[1]).toBe(c.bonnes[0]);
  expect(liens[0]).toBeNull();
});

test('grammaire : glisser relie dans les deux sens, re-glisser un mot relié le déplace, le toucher marche toujours', async ({ page }) => {
  const c = await versGrammaire(page);
  const n = c.gauche.length;
  await glisser(page, '[data-cote="g"][data-i="0"]', '[data-cote="d"][data-i="' + c.bonnes[0] + '"]');
  await expect(page.locator('.gram-traits line')).toHaveCount(1);
  await expect(page.locator('[data-cote="g"][data-i="0"] .gram-num')).toHaveText('1');
  // Droite vers gauche.
  await glisser(page, '[data-cote="d"][data-i="' + c.bonnes[1] + '"]', '[data-cote="g"][data-i="1"]');
  await expect(page.locator('.gram-traits line')).toHaveCount(2);
  // Reprendre le mot de gauche déjà relié et l'amener sur une autre réponse libre : le lien se déplace.
  const libre = [...Array(n).keys()].find((d) => !c.bonnes.slice(0, 2).includes(d));
  await glisser(page, '[data-cote="g"][data-i="0"]', '[data-cote="d"][data-i="' + libre + '"]');
  await expect(page.locator('.gram-traits line')).toHaveCount(2);
  expect(await page.evaluate(() => window.Aventura.partie.carte.liens[0])).toBe(libre);
  // Remettre juste en glissant, puis finir par de simples touchers.
  await glisser(page, '[data-cote="g"][data-i="0"]', '[data-cote="d"][data-i="' + c.bonnes[0] + '"]');
  for (let g = 2; g < n; g++) {
    await page.locator('[data-cote="g"][data-i="' + g + '"]').click();
    await page.locator('[data-cote="d"][data-i="' + c.bonnes[g] + '"]').click();
  }
  await expect(page.locator('#carte-reponse')).toContainText('Toutes les paires sont justes');
  expect(await sansDebordement(page)).toBe(true);
});

test('les points sont visibles aux bords des cases, à l\'extérieur de la colonne', async ({ page }) => {
  await versGeo(page);
  const pts = await page.evaluate(() => {
    const g = document.querySelector('.relier-g'), d = document.querySelector('.relier-d');
    const a = getComputedStyle(g, '::after'), b = getComputedStyle(d, '::before');
    return { g: [a.width, a.position, a.right], d: [b.width, b.position, b.left] };
  });
  expect(pts.g).toEqual(['16px', 'absolute', '-9px']);
  expect(pts.d).toEqual(['16px', 'absolute', '-9px']);
});
