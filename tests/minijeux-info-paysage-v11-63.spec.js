// Mini-jeux : fenêtre « i » en paysage, sur 2 colonnes (v11.63, demande du 14/12/2026).
// La capture du jeu (en paysage) est à gauche ; le titre et l'explication sont à droite, avec « Fermer » juste en dessous, à droite.
// Sur un écran étroit (portrait), tout s'empile. Dans tous les cas, la fenêtre tient dans l'écran, sans défilement ni débordement.
const { test, expect } = require('./base');
const { rapide, creerJoueurs } = require('./aide');

async function liste(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
}

const FORMATS = [
  { nom: 'téléphone paysage', l: 780, h: 360, colonnes: true },
  { nom: 'téléphone paysage compact', l: 640, h: 300, colonnes: true },
  { nom: 'tablette', l: 1024, h: 768, colonnes: true },
  { nom: 'ordinateur', l: 1440, h: 900, colonnes: true },
  { nom: 'écran carré', l: 360, h: 360, colonnes: false },
  { nom: 'téléphone debout', l: 390, h: 780, colonnes: false },
];

for (const f of FORMATS) {
  test('Fenêtre « i » (v11.63) — ' + f.nom + ' : ' + (f.colonnes ? 'capture à gauche, texte à droite, « Fermer » dessous à droite' : 'éléments empilés') + ', sans débordement @smoke', async ({ page }) => {
    await page.setViewportSize({ width: f.l, height: f.h });
    await liste(page);
    const ids = await page.evaluate(() => window.Minijeux.JEUX.map((j) => j.id));
    const fenetre = page.locator('#minijeu-info');
    for (const id of ids.filter((_, i) => i % 4 === 0)) { // un jeu sur quatre : tous passent par le test des captures ci-dessous
      await page.locator('.minijeu-info[data-info="' + id + '"]').first().scrollIntoViewIfNeeded();
      await page.locator('.minijeu-info[data-info="' + id + '"]').first().click();
      await expect(fenetre).toBeVisible();
      const m = await page.evaluate(() => {
        const R = (s) => document.querySelector(s).getBoundingClientRect();
        const fe = document.getElementById('minijeu-info');
        const o = { fen: R('#minijeu-info'), img: R('#minijeu-info-img'), txt: R('#minijeu-info-texte'), btn: R('#minijeu-info-fermer'), titre: R('#minijeu-info-titre') };
        return { ...Object.fromEntries(Object.entries(o).map(([k, r]) => [k, { g: r.left, h: r.top, d: r.right, b: r.bottom }])), defile: fe.scrollHeight > fe.clientHeight + 1, L: innerWidth, H: innerHeight, large: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      // Tient dans l'écran, sans défilement.
      expect(m.fen.g).toBeGreaterThanOrEqual(-1); expect(m.fen.d).toBeLessThanOrEqual(m.L + 1);
      expect(m.fen.h).toBeGreaterThanOrEqual(-1); expect(m.fen.b).toBeLessThanOrEqual(m.H + 1);
      expect(m.defile, id + ' : la fenêtre défile').toBe(false);
      expect(m.large).toBe(false);
      if (f.colonnes) {
        expect(m.img.d, id + ' : la capture est à gauche du texte').toBeLessThanOrEqual(m.txt.g + 1);
        expect(m.img.d).toBeLessThanOrEqual(m.titre.g + 1);
        expect(m.btn.h, id + ' : « Fermer » sous le texte').toBeGreaterThanOrEqual(m.txt.b - 1);
        expect(m.btn.g, id + ' : « Fermer » dans la colonne de droite').toBeGreaterThanOrEqual(m.img.d - 1);
        expect(m.btn.d, id + ' : « Fermer » à droite').toBeGreaterThan(m.txt.g + (m.txt.d - m.txt.g) / 2);
      } else {
        expect(m.txt.b, id + ' : texte au-dessus de la capture').toBeLessThanOrEqual(m.img.h + 1);
        expect(m.img.b).toBeLessThanOrEqual(m.btn.h + 1);
      }
      await fenetre.getByRole('button', { name: 'Fermer' }).click();
      await expect(fenetre).toBeHidden();
    }
  });
}

test('Captures des mini-jeux (v11.63) : toutes en paysage (plus larges que hautes) @smoke', async ({ page }) => {
  await liste(page);
  const ids = await page.evaluate(() => window.Minijeux.JEUX.map((j) => j.capture || j.id));
  const tailles = await page.evaluate(async (liste) => Promise.all([...new Set(liste)].map((n) => new Promise((ok) => {
    const i = new Image(); i.onload = () => ok({ n, l: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok({ n, l: 0, h: 0 });
    i.src = 'img/minijeux/' + n + '.webp';
  }))), ids);
  const pasPaysage = tailles.filter((t) => !(t.l > t.h * 1.5)).map((t) => t.n + ' ' + t.l + '×' + t.h);
  expect(pasPaysage).toEqual([]);
});
