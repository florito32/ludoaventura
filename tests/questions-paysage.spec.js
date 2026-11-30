// Questions en paysage peu haut (844×390, 667×375) et en carré 480×480 (ligne 592 du backlog, demande du 30/11/2026).
// Un relevé de ~2 000 cartes de toutes les matières a trouvé 3 cartes qui débordaient de l'encadré du tour (il fallait le faire défiler) :
//  - Grammaire « Relier les paires » : 6 lignes de 40 px, la dernière sous le bas de l'écran ;
//  - Orthographe « Voyelles » / « Consonnes » : « Écouter » et « Voir le mot » l'un sous l'autre poussaient le clavier vers le bas ;
//  - Géographie « Carte du monde » (quiz) : une réponse longue (« République démocratique du Congo ») sur 3 lignes.
// Ici, chaque fois : l'encadré du tour ne défile pas et aucun bouton de la carte ne sort de l'écran.
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, lancerDefiJour, versReglages, cocherJoueur, lancer } = require('./aide');

const TAILLES = [[844, 390], [667, 375], [480, 480]];
const QUESTION = /^(Première question|Question suivante)$/;

// Problèmes de la carte affichée (vide = elle tient).
const deborde = (page) => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const H = innerHeight, W = innerWidth, t = document.getElementById('tour'), out = [];
  if (t.scrollHeight > t.clientHeight + 1) out.push('le tour défile : ' + t.scrollHeight + ' > ' + t.clientHeight);
  if (document.documentElement.scrollHeight > H + 1) out.push('la page défile');
  document.querySelectorAll('#carte-piochee button').forEach((b) => {
    if (!b.getClientRects().length || b.closest('[hidden]')) return;
    const r = b.getBoundingClientRect();
    if (r.bottom > H + 1 || r.right > W + 1) out.push('bouton hors écran : ' + b.textContent.trim().slice(0, 20));
  });
  ok(out);
}))));

// Défi du jour (1 joueur), puis une seule matière et ses réglages (gardés dans la partie, repris après rechargement).
async function defiSur(page, w, h, regler) {
  await page.setViewportSize({ width: w, height: h });
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await lancerDefiJour(page, 1);
  await page.getByRole('button', { name: QUESTION }).waitFor();
  await page.evaluate(regler);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload();
  await page.getByRole('button', { name: QUESTION }).waitFor();
}
// Montre n cartes de suite (la carte est remise au tas entre deux : on repioche après rechargement) et renvoie les problèmes.
async function cartes(page, n) {
  const vus = [];
  for (let k = 0; k < n; k++) {
    await page.getByRole('button', { name: QUESTION }).click();
    await page.locator('#carte-piochee').waitFor();
    const p = await deborde(page);
    if (p.length) vus.push(await page.locator('#carte-titre').textContent() + ' : ' + p.join(' ; '));
    await page.evaluate(() => { const pa = window.Aventura.partie; pa.carte = null; pa.regles.etape = 'piocher'; window.dispatchEvent(new Event('pagehide')); });
    await page.reload();
    await page.getByRole('button', { name: QUESTION }).waitFor();
  }
  return vus;
}

for (const [w, h] of TAILLES) {
  test.describe(w + '×' + h, () => {
    test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'les tailles sont fixées dans le test : un seul projet suffit'));

    test('Grammaire « Relier les paires » (niveau Expert, 8 paires) : la carte tient sans défiler', async ({ page }) => {
      await defiSur(page, w, h, () => { const p = window.Aventura.partie; p.defi.mixte = false; p.matiere[0] = 'grammaire'; p.gram[0] = { jeux: ['relier'], niveau: 'expert' }; });
      expect(await cartes(page, 3)).toEqual([]);
      expect(await page.evaluate(() => window.Aventura.partie.regles && window.Aventura.partie.regles.etape)).toBe('piocher');
    });

    test('Géographie « Carte du monde » en quiz : la carte et ses 4 réponses tiennent sans défiler', async ({ page }) => {
      await defiSur(page, w, h, () => { const p = window.Aventura.partie; p.defi.mixte = false; p.matiere[0] = 'geographie'; p.savoirs[0] = p.savoirs[0] || {}; p.savoirs[0].geographie = { jeux: ['g19'], mode: 'quiz', niveau: 'difficile' }; });
      expect(await cartes(page, 6)).toEqual([]);
    });

    test('Orthographe « Voyelles » au clavier : la carte tient sans défiler', async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await rapide(page);
      await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
      await page.goto('./');
      await versReglages(page, 1);
      await cocherJoueur(page, { types: ['voyelles'] });
      await lancer(page);
      await page.getByRole('button', { name: QUESTION }).click();
      await page.locator('#clavier').waitFor();
      expect(await deborde(page)).toEqual([]);
    });
  });
}

// En paysage de moins de 900 px de large, « Écouter » et « Voir le mot » sont côte à côte ; les lignes de « Relier » font 28 px
// (au-dessus du minimum de 24 px des cibles tactiles, WCAG 2.2, critère 2.5.8).
test('paysage 667×375 : boutons de l’entête côte à côte, lignes de « Relier » d’au moins 24 px', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'taille fixée dans le test');
  await defiSur(page, 667, 375, () => { const p = window.Aventura.partie; p.defi.mixte = false; p.matiere[0] = 'grammaire'; p.gram[0] = { jeux: ['relier'], niveau: 'expert' }; });
  await page.getByRole('button', { name: QUESTION }).click();
  const lignes = page.locator('.gram-mot-relier');
  await expect(lignes.first()).toBeVisible();
  for (const b of await lignes.all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(24);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tour .carte-outils')).flexDirection)).toBe('row');
});
