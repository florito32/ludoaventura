// Mini-jeu « Vrai ou faux express » (v11.50, demande du 12/12/2026, backlog ligne 764) : js/mj-vraifaux-anglais.js.
// Image (sinon mot français) + voix qui dit un mot anglais ; Vrai / Faux ; série ; 60 s (raccourci ici par window.AVENTURA_VRAIFAUX) ;
// fin = bonnes réponses, meilleure série et 10 étoiles. Lignes « Anglais », « Écouter » et « 60 secondes », drapeau britannique.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, niveau, duree) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((d) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_VRAIFAUX = { duree: d, pause: 150 }; }, duree);
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  for (const cat of ['anglais', 'ecouter', 'minute']) await expect(page.locator('.mj-ligne[data-cat="' + cat + '"] .minijeu-carte[data-jeu="vraifaux-anglais"]')).toHaveCount(1);
  await expect(page.locator('.mj-ligne[data-cat="anglais"] .minijeu-case:has([data-jeu="vraifaux-anglais"]) .minijeu-langue')).toHaveCount(1);
  await page.locator('.mj-ligne[data-cat="anglais"] .minijeu-carte[data-jeu="vraifaux-anglais"]').click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Vrai ou faux express');
  await page.locator('input[name="mjv-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjv-lancer').click();
  await expect(page.locator('.mjv-rep')).toHaveCount(2);
}
const vrai = (page) => page.evaluate(() => { const p = window.MJVraiFauxAnglais.courant(); return p && !p.verrou ? p.c.vrai : null; });
async function repondre(page, juste) {
  await expect.poll(() => vrai(page)).not.toBeNull();
  const v = await vrai(page);
  await page.locator('.mjv-rep.' + ((v === juste) ? 'vrai' : 'faux')).click();
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjv-carte, .mjv-rep, .mjv-ecoute').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  return out;
});

test('Vrai ou faux express : bonnes et mauvaises réponses, série, mot anglais montré après la réponse, fin au bout du temps et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1, 8);
  expect(await debord(page)).toEqual([]);
  await expect(page.locator('.mjv-dit')).toHaveText(''); // le mot n'est pas écrit avant la réponse
  await repondre(page, true);
  await expect(page.locator('.mjv-carte.juste')).toBeVisible();
  await expect(page.locator('.mjv-dit')).not.toHaveText('');
  await repondre(page, true);
  await expect(page.locator('.mjv-serie')).toHaveText('Série × 2');
  await repondre(page, false);
  await expect(page.locator('.mjv-carte.faux')).toBeVisible();
  await expect(page.locator('.mjv-serie')).toHaveText('');
  await expect(page.locator('.mjv-score')).toHaveText('★ 2');
  await expect(page.locator('.quiz-score')).toHaveText('2 / 3', { timeout: 15000 });
  await expect(page.locator('#ecran-minijeu')).toContainText('Meilleure série : 2');
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Vrai ou faux express : niveau 10 (mot français à la place de l’image) sans débordement', async ({ page }) => {
  await lancer(page, 10, 30);
  expect(await debord(page)).toEqual([]);
  await repondre(page, true);
  expect(await debord(page)).toEqual([]);
});

test('Vrai ou faux express : une carte sur deux environ est vraie, la fausse dit un autre mot', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await page.waitForFunction(() => window.AnglaisVocabulaire);
  const r = await page.evaluate(() => { let v = 0, ok = true; for (let i = 0; i < 400; i++) { const c = window.MJVraiFauxAnglais.carte(3); if (c.vrai) v++; if (c.vrai !== (c.dit === c.mot.en)) ok = false; } return { v, ok }; });
  expect(r.ok).toBe(true);
  expect(r.v).toBeGreaterThan(140); expect(r.v).toBeLessThan(260);
  // Niveaux 1 à 4 : le mot montré a toujours une image (choix « image + voix ») ; niveau 10 : mot français.
  const img = await page.evaluate(() => [1, 4, 10].map((n) => Array.from({ length: 50 }, () => window.MJVraiFauxAnglais.carte(n).mot.picto).filter(Boolean).length));
  expect(img[0]).toBe(50); expect(img[1]).toBe(50); expect(img[2]).toBeLessThan(50);
});
