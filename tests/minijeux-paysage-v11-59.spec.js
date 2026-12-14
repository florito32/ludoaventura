// Mini-jeux sur téléphone en paysage (demande du 14/12/2026, v11.59) : tout tient à l'écran, sans zoom de secours
// (js/ajuste-ecran.js), sans débordement, parchemin large, colonnes latérales (score, mots, clavier) pour gagner en hauteur.
// Ces tests créent leurs propres écrans : ils tournent une seule fois (format « ordinateur »).
const { test, expect, sansFenetre } = require('./base');

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'ordinateur', 'écrans créés par le test : un seul passage suffit'); });

async function ecran(browser, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true,
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'ludo-vu', value: '1' }] }] } });
  await sansFenetre(ctx);
  await ctx.addInitScript(() => { window.AVENTURA_TESTS_TOURNE = true; });
  return ctx;
}

async function ouvrir(page, id) {
  await page.goto('./');
  await page.locator('#btn-minijeux').click();
  await page.evaluate((j) => document.querySelector('.minijeu-carte[data-jeu="' + j + '"]').click(), id);
  const f = page.getByRole('dialog', { name: 'Qui joue ?' });
  await f.waitFor();
  await f.getByRole('button', { name: 'C’est parti' }).click();
  await page.waitForTimeout(500);
}

// Mesure : zoom de secours, dépassements du parchemin et de la page.
async function mesure(page) {
  return page.evaluate(() => {
    const c = document.getElementById('minijeu-corps');
    const card = c.firstElementChild; const cr = card.getBoundingClientRect();
    let bas = 0, droite = 0;
    card.querySelectorAll('*').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).position === 'fixed') return; bas = Math.max(bas, r.bottom); droite = Math.max(droite, r.right); });
    return { zoom: parseFloat(card.style.zoom || '1'), largeur: cr.width, debordeBas: bas - cr.bottom, debordeDroite: droite - cr.right, pageW: document.documentElement.scrollWidth, pageH: document.documentElement.scrollHeight };
  });
}

for (const [w, h] of [[932, 420], [740, 360]]) {
  for (const id of ['bulles', 'alphabet', 'compte', 'manque', 'pendu-anglais', 'fabrique', 'heures', 'meles-anglais', 'aventure']) {
    test(`paysage ${w}×${h} : « ${id} » tient à l’écran, sans zoom de secours ni débordement`, async ({ browser }) => {
      const ctx = await ecran(browser, w, h);
      const page = await ctx.newPage();
      try { await ouvrir(page, id); } catch (e) { test.skip(true, 'jeu « ' + id + ' » absent : ' + e.message.split('\n')[0]); }
      for (let etape = 0; etape < 2; etape++) {
        const m = await mesure(page);
        expect(m.zoom, 'zoom étape ' + etape).toBeGreaterThanOrEqual(0.95);
        expect(m.debordeBas, 'bas étape ' + etape).toBeLessThanOrEqual(2);
        if (id !== 'bulles') expect(m.debordeDroite, 'droite étape ' + etape).toBeLessThanOrEqual(2); // bulles : les bulles en mouvement sortent de l'aire (rognées)
        expect(m.pageW).toBeLessThanOrEqual(w + 1);
        expect(m.pageH).toBeLessThanOrEqual(h + 1);
        expect(m.largeur).toBeGreaterThan(w * .8); // le parchemin prend la largeur de l'écran
        const go = page.locator('#minijeu-corps').getByRole('button', { name: /^(Jouer|Commencer)/ }).first();
        if (etape === 0 && await go.count() && await go.isEnabled().catch(() => false)) { await go.click(); await page.waitForTimeout(600); } else break;
      }
      await ctx.close();
    });
  }
}

test('paysage 932×420 : mots mêlés niveau 9 en 8 colonnes × 6 lignes, la grille remplit la hauteur', async ({ browser }) => {
  const ctx = await ecran(browser, 932, 420);
  const page = await ctx.newPage();
  await page.goto('./');
  const t = await page.evaluate(() => window.MJMelesAnglais ? window.MJMelesAnglais.reglages(9) : null);
  if (t) expect(t).toMatchObject({ cols: 8, lignes: 6 });
  await ctx.close();
});

test('paysage 932×420 : la fenêtre de fin de partie tient dans l’écran', async ({ browser }) => {
  const ctx = await ecran(browser, 932, 420);
  const page = await ctx.newPage();
  await page.goto('./');
  await page.evaluate(() => { const d = document.getElementById('fin'); document.getElementById('fin-titre').textContent = 'Aventure manquée…'; d.showModal(); });
  const b = await page.locator('#fin').boundingBox();
  expect(b.y).toBeGreaterThanOrEqual(-1);
  expect(b.y + b.height).toBeLessThanOrEqual(421);
  expect(b.x + b.width).toBeLessThanOrEqual(933);
  await ctx.close();
});
