// Matière Anglais, Vocabulaire, « Relier les paires » : faux amis aux niveaux experts (v11.43, reprise automatique du 12/12/2026 ;
// choix du 10/12/2026, liste écrite par Claude à relire). Logique seule : liste bien formée, cartes de faux amis à partir du niveau 66.
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const F = require('../js/anglais-faux-amis.js');

test.describe('faux amis', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('la liste est bien formée : niveaux 66-100, mots et traductions distincts, piège différent de la traduction', () => {
    const en = new Set(), fr = new Set();
    for (const [mot, trad, niv, piege] of F.FAUX_AMIS) {
      expect(niv >= 66 && niv <= 100, mot).toBe(true);
      expect(mot, mot).toMatch(/^[a-z]+$/);
      expect(trad.length, mot).toBeGreaterThan(2);
      expect(trad, mot).not.toBe(piege);
      expect(en.has(mot), 'doublon ' + mot).toBe(false); en.add(mot);
      expect(fr.has(trad), 'doublon ' + trad).toBe(false); fr.add(trad);
    }
    expect(F.FAUX_AMIS.length).toBeGreaterThanOrEqual(40);
    for (let n = 66; n <= 100; n++) expect(F.FAUX_AMIS.filter((x) => Math.abs(x[2] - n) <= 10).length, 'niveau ' + n).toBeGreaterThanOrEqual(4);
  });

  test('au niveau 66 et plus, « Relier » propose parfois des faux amis ; en dessous jamais', () => {
    let vus = 0;
    for (let k = 0; k < 200; k++) {
      const c = A.generer('vocab', 'relier', 80, 100);
      expect(c).toBeTruthy();
      expect(c).toMatchObject({ format: 'R', matiere: 'anglais', sousAnglais: 'vocab' });
      if (c.fauxAmis) {
        vus++;
        expect(c.gauche).toHaveLength(4);
        expect(new Set(c.gauche).size).toBe(4);
        expect(new Set(c.droite).size).toBe(4);
        expect(c.droite.slice().sort()).toEqual(c.bonnes.slice().sort());
        expect(c.explication).toContain('pas «');
        expect(c.cle).toMatch(/^en\|relier-faux-amis\|/);
        c.gauche.forEach((m, i) => expect(F.FAUX_AMIS.find((x) => x[0] === m)[1]).toBe(c.bonnes[i]));
      }
    }
    expect(vus).toBeGreaterThan(20);
    for (let k = 0; k < 200; k++) expect(A.generer('vocab', 'relier', 5, 40).fauxAmis).toBeFalsy();
  });
});

// Dans la page : une carte de faux amis s'affiche sans déborder, se résout, et la correction rappelle le piège.
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');
test('une carte de faux amis dans le jeu : affichage sans débordement, bonne réponse, correction', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await rapide(page);
  const etat = { v: 1, total: 0, joueurs: [{ id: 'j-1', nom: 'Léa', perso: 'lea', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv: { 'anglais.vocab': 90 } }] };
  await page.addInitScript((e) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(e)); } catch (x) { /* */ }
  }, etat);
  await ouvrirNeuf(page);
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await cocher(page, '#niveau-prog', 9); // niveaux experts (js/plateau.js → NIVEAU_DE_PROG)
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#btn-tout-savoir').click();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  let c = null;
  for (let essai = 0; essai < 40 && !(c && c.fauxAmis); essai++) {
    const suivante = page.getByRole('button', { name: /^(Première question|Question suivante)$/ });
    await expect(page.locator('#fin').or(suivante).first()).toBeVisible();
    if (await page.locator('#fin').isVisible()) await page.getByRole('button', { name: 'Rejouer cette aventure' }).click();
    await page.evaluate(() => { window.Aventura.partie.savoirs[0].anglais.jeux = ['en-vocab-relier']; });
    await suivante.click();
    await page.locator('#carte-piochee').waitFor();
    c = await page.evaluate(() => window.Aventura.partie.carte);
    if (!c.fauxAmis) {
      for (let i = 0; i < 4; i++) {
        await page.locator('.relier-g[data-g="' + i + '"]').click();
        await page.locator('.relier-d[data-d="' + c.bonnes[i].replace(/"/g, '\\"') + '"]').click();
      }
      await page.locator('.btn-savoir-ok').click();
      await lancerLeDe(page);
    }
  }
  expect(c && c.fauxAmis, 'une carte de faux amis est apparue').toBe(true);
  await expect(page.getByText('Faux amis ! Relie chaque mot anglais').first()).toBeVisible();
  const deborde = await page.evaluate(() => {
    const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
    b.querySelectorAll('button, img, span').forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName);
    });
    return out.slice(0, 5);
  });
  expect(deborde).toEqual([]);
  for (let i = 0; i < 4; i++) {
    await page.locator('.relier-g[data-g="' + i + '"]').click();
    await page.locator('.relier-d[data-d="' + c.bonnes[i].replace(/"/g, '\\"') + '"]').click();
  }
  await page.locator('.btn-savoir-ok').click();
  await expect(page.locator('#carte-reponse')).toContainText(/Bonne réponse|Bravo/);
  await expect(page.locator('#carte-reponse')).toContainText('pas «');
  expect(erreurs).toEqual([]);
});
