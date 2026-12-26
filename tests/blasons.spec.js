// Blasons de rang (demande du 26/12/2026) : calcul, emplacements, page « Mes blasons » en sentier, animation.
const { test, expect } = require('./base');
const B = require('../js/blasons.js');

test('rang : un blason tous les 5 niveaux', () => {
  expect([0, 5, 6, 39, 45, 46, 96, 100].map(B.rangDe)).toEqual([1, 1, 2, 8, 9, 10, 20, 20]);
  expect(B.manque(39)).toBe('Encore 2 niveaux avant « Éclaireur des gués »');
});

// Met le premier joueur au niveau n partout.
async function ouvrirAvec(page, n) {
  await page.goto('./');
  await page.evaluate((v) => {
    const J = window.Joueurs, c = J.compteDeLaPage(), id = J.duCompte()[0].id;
    J.MATIERES.forEach((m) => m.subs.forEach((s) => J.fixerScore(c.etat, id, m.id, s.id, v)));
    J.enregistrer();
  }, n);
  await page.locator('#btn-compte').click();
}
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('profil → « Mes blasons » : sentier qui monte, silhouettes mystère, fiche, sans débordement', async ({ page }) => {
  await ouvrirAvec(page, 39);
  const carte = page.locator('.joueur-carte').first();
  await expect(carte.locator('.blason-btn')).toHaveAttribute('data-rang', '8');
  expect(await debordement(page)).toBeLessThanOrEqual(0);
  await expect(carte.locator('.blason-legende')).toHaveText('Mes blasons');
  await carte.locator('.blason-btn').click();
  const d = page.locator('#dlg-blasons');
  await expect(d).toBeVisible();
  await expect(d.locator('.sentier-etape')).toHaveCount(20);
  await expect(d.locator('.sentier-etape.mystere')).toHaveCount(12);
  await expect(d.locator('.sentier-etape.ici')).toBeInViewport();
  // Le 20 est en haut, le 1 en bas.
  await expect(d.locator('.sentier-etape').first()).toHaveAttribute('data-rang', '20');
  const boites = await d.locator('.sentier-etape').evaluateAll((l) => l.map((e) => {
    const b = e.querySelector('button').getBoundingClientRect(), t = e.querySelector('p').getBoundingClientRect();
    return { gauche: Math.min(b.left, t.left), droite: Math.max(b.right, t.right), chevauche: t.left < b.right - 1 && t.right > b.left + 1, texte: t.width };
  }));
  const largeur = await page.evaluate(() => innerWidth);
  for (const b of boites) {
    expect(b.gauche).toBeGreaterThanOrEqual(0);
    expect(b.droite).toBeLessThanOrEqual(largeur);
    expect(b.chevauche).toBe(false);
    expect(b.texte).toBeGreaterThan(50);
  }
  expect(await d.locator('.blasons-defile').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await d.locator('.sentier-etape[data-rang="9"] button').click();
  await expect(page.locator('#blason-titre')).toHaveText('Éclaireur des gués');
  await page.locator('#dlg-blason button').click();
  await page.locator('#blasons-fermer').click();
  await expect(d).toBeHidden();
  await expect(page.locator('#ecran-compte')).toBeVisible();
});

test('toucher le blason ouvre la page ; animation « Nouveau blason ! » quand le rang monte', async ({ page }) => {
  await ouvrirAvec(page, 5);
  await page.locator('.joueur-carte .blason-btn').first().click();
  await expect(page.locator('#dlg-blasons')).toBeVisible();
  await page.locator('#blasons-fermer').click();
  await page.evaluate(() => {
    const J = window.Joueurs, c = J.compteDeLaPage(), id = J.duCompte()[0].id;
    window.Blasons.surveiller([id], () => J.MATIERES.forEach((m) => m.subs.forEach((s) => J.fixerScore(c.etat, id, m.id, s.id, 6))));
  });
  await expect(page.locator('#blason-titre')).toHaveText('Nouveau blason !');
  await expect(page.locator('#dlg-blason')).toContainText('Pousse du sentier');
});
