// v11.78 (demande du 15/12/2026) : après une réponse (bonne ou fausse) à une question de carte géographique, la carte à jouer
// tient entière dans son encadré : rien n'est coupé en haut (avant, l'encadré défilait jusqu'à la correction et cachait le titre
// et le haut de la carte). La carte géographique rétrécit au besoin.
const { test, expect } = require('./base');
const { rapide, versReglages, valider, lancer, ouvrirNeuf, cocher } = require('./aide');

async function versGeo(page, { niveau, jeux, hasard, mode }) {
  await rapide(page); await ouvrirNeuf(page); await versReglages(page, 1);
  await cocher(page, '#matieres', 'geographie');
  await cocher(page, '#niveau-savoir', niveau);
  await cocher(page, '#mode-savoir', mode);
  await valider(page); await page.locator('#savoir-jeux').waitFor();
  for (const j of jeux) await page.locator('#savoir-liste input[value="' + j + '"]').check();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  await page.evaluate((h) => window.Savoirs.regler(() => h), hasard);
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  return page.evaluate(() => window.Aventura.partie.carte);
}

// L'encadré du tour ne défile pas et le haut de la carte à jouer (titre) est visible, sous le haut de l'encadré.
async function carteEntiere(page) {
  await page.waitForTimeout(500); // ajustement (rAF) + seconde passe à 350 ms
  const m = await page.evaluate(() => {
    const t = document.getElementById('tour'), tr = t.getBoundingClientRect();
    const titre = document.getElementById('carte-titre').getBoundingClientRect();
    const rep = document.getElementById('carte-reponse').getBoundingClientRect();
    return { sh: t.scrollHeight, ch: t.clientHeight, st: t.scrollTop, titreHaut: titre.top - tr.top, repBas: tr.bottom - rep.bottom, vh: innerHeight, tb: tr.bottom };
  });
  expect(m.sh, JSON.stringify(m)).toBeLessThanOrEqual(m.ch + 1);
  expect(m.st).toBe(0);
  expect(m.titreHaut).toBeGreaterThanOrEqual(0);
  expect(m.repBas).toBeGreaterThanOrEqual(-1);
  expect(m.tb).toBeLessThanOrEqual(m.vh + 1);
  // Les boutons de zoom restent sur la carte : ils ne débordent pas sur les réponses.
  const z = await page.locator('#carte-savoir .carte-zoom').boundingBox();
  const svg = await page.locator('#carte-savoir .carte-geo svg').boundingBox();
  expect(z.y + z.height).toBeLessThanOrEqual(svg.y + svg.height + 1);
}

const ECRANS = [[859, 384], [844, 390], [667, 375], [740, 360]];
for (const [w, h] of ECRANS) {
  test.describe('paysage ' + w + '×' + h, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    test('Quiz carte du monde : après la réponse, la carte reste entière', async ({ page }, info) => {
      test.skip(info.project.name !== 'telephone', 'un seul projet suffit (écran fixé ici)');
      const c = await versGeo(page, { niveau: 'facile', jeux: ['g19'], hasard: 0.4, mode: 'quiz' });
      expect(c.format).toBe('Q');
      await page.locator('.btn-option', { hasText: c.bonne }).first().click();
      await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
      await carteEntiere(page);
    });
    test('Quiz carte du monde : après une mauvaise réponse aussi', async ({ page }, info) => {
      test.skip(info.project.name !== 'telephone', 'un seul projet suffit (écran fixé ici)');
      const c = await versGeo(page, { niveau: 'moyen', jeux: ['g19'], hasard: 0.7, mode: 'quiz' });
      const mauvaise = page.locator('.btn-option').filter({ hasNotText: c.bonne }).first();
      await mauvaise.click();
      await expect(page.locator('#carte-reponse')).toBeVisible();
      await carteEntiere(page);
    });
    test('Carte à toucher (Europe) : après la réponse, la carte reste entière', async ({ page }, info) => {
      test.skip(info.project.name !== 'telephone', 'un seul projet suffit (écran fixé ici)');
      const c = await versGeo(page, { niveau: 'moyen', jeux: ['g18'], hasard: 0.3, mode: 'normal' });
      expect(c.format).toBe('C');
      await page.locator('#carte-savoir [data-zone="' + c.bonne + '"]').dispatchEvent('click');
      await expect(page.locator('#carte-reponse')).toContainText('Bravo');
      await carteEntiere(page);
    });
  });
}

// Formats habituels (téléphone portrait, tablette, ordinateur) : même règle. Écran carré : après la réponse, l'encadré redescend
// sous le plateau (on voit le pion avancer) et ne peut pas tout montrer : il défile comme avant, carte à sa taille normale.
test('Quiz carte du monde (formats habituels) : après la réponse, la carte reste entière', async ({ page }, info) => {
  if (info.project.name === 'telephone-carre') {
    const c = await versGeo(page, { niveau: 'facile', jeux: ['g19'], hasard: 0.4, mode: 'quiz' });
    await page.locator('.btn-option', { hasText: c.bonne }).first().click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.querySelector('#tour .carte-geo svg').style.maxHeight)).toBe('');
    await expect(page.locator('#carte-savoir.serre')).toHaveCount(0);
    return;
  }
  const c = await versGeo(page, { niveau: 'facile', jeux: ['g19'], hasard: 0.4, mode: 'quiz' });
  await page.locator('.btn-option', { hasText: c.bonne }).first().click();
  await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
  await carteEntiere(page);
});
