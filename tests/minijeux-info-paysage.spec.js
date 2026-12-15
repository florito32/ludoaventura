// Mini-jeux : la fenêtre « i » est en paysage (demande du 15/12/2026, après le passage de tous les jeux en paysage).
// Les 30 captures (img/minijeux/<id>.webp) sont en paysage (plus larges que hautes) ; sur écran assez large la fenêtre les met
// à gauche, avec le titre et l'explication à droite et « Fermer » dessous ; elle ne déborde jamais de l'écran.
const { test, expect } = require('./base');
const { rapide, creerJoueurs } = require('./aide');

test('Fenêtre « i » des mini-jeux : captures en paysage, mise en page sans débordement', async ({ page }) => {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();

  // Chaque jeu : la capture chargée est en paysage.
  const ids = await page.evaluate(() => window.Minijeux.JEUX.map((j) => j.id));
  expect(ids.length).toBeGreaterThan(20);
  const portraits = await page.evaluate(async (ids) => {
    const mauvais = [];
    for (const id of new Set(ids)) {
      const im = new Image(); im.src = 'img/minijeux/' + id + '.webp';
      try { await im.decode(); } catch (e) { continue; } // jeux qui partagent une capture (quiz) : ignorés s'il n'y a pas de fichier propre
      if (im.naturalWidth <= im.naturalHeight) mauvais.push(id);
    }
    return mauvais;
  }, ids);
  expect(portraits).toEqual([]);

  // La fenêtre d'un jeu : visible, sans débordement, capture en paysage.
  await page.locator('.minijeu-info').first().click();
  const f = page.locator('#minijeu-info');
  await expect(f).toBeVisible();
  const m = await page.evaluate(() => {
    const d = document.getElementById('minijeu-info').getBoundingClientRect(), i = document.getElementById('minijeu-info-img');
    const r = i.getBoundingClientRect(), t = document.getElementById('minijeu-info-texte').getBoundingClientRect();
    return { dl: d.left, dr: d.right, dt: d.top, db: d.bottom, w: innerWidth, h: innerHeight, iw: r.width, ih: r.height, il: r.left, tl: t.left, ir: r.right };
  });
  expect(m.dl).toBeGreaterThanOrEqual(-1); expect(m.dr).toBeLessThanOrEqual(m.w + 1);
  expect(m.dt).toBeGreaterThanOrEqual(-1); expect(m.db).toBeLessThanOrEqual(m.h + 1);
  expect(m.iw).toBeGreaterThan(m.ih); // la capture affichée est plus large que haute
  if (m.w >= 560) expect(m.tl).toBeGreaterThanOrEqual(m.ir - 1); // assez large : texte à droite de la capture
  await page.locator('#minijeu-info-fermer').click();
  await expect(f).toBeHidden();
});
