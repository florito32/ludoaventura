// Mini-jeu « Du plus petit au plus grand » (demande du 30/11/2026, backlog ligne 579) : js/mj-ordre.js.
// 4 chiffres différents (1 à 10) en désordre à toucher du plus petit au plus grand ; 1 point par suite rangée, 3 cœurs, une minute ;
// record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_ORDRE = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="ordre"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Du plus petit au plus grand');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjo-tuile').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => { const x = window.MJOrdre.courant().q; return { bon: x.bon, montres: x.montres, fait: x.fait, cle: x.cle }; });
// Range la suite en cours dans l'ordre et attend la suivante.
async function reussir(page, total) {
  const { bon, fait } = await q(page);
  for (const n of bon.slice(fait)) await page.locator('.mjo-tuile[data-n="' + n + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJOrdre.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mjo-aire').getBoundingClientRect();
  document.querySelectorAll('.mjo-tuile').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('tuile hors zone ' + i); if (x.bottom > innerHeight + 1) out.push('tuile sous l\'écran ' + i); });
  return out.slice(0, 5);
});

test('Du plus petit au plus grand : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Du plus petit au plus grand : 4 chiffres différents en désordre, jamais la même suite deux fois de suite, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = '';
  for (let k = 1; k <= 10; k++) {
    const x = await q(page);
    await expect(page.locator('.mjo-tuile')).toHaveCount(4);
    expect(new Set(x.montres).size).toBe(4);
    x.montres.forEach((n) => { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(10); });
    expect(x.montres).not.toEqual(x.bon); // jamais déjà rangée
    expect(x.cle).not.toBe(avant);
    expect((await page.locator('.mjo-tuile').allTextContents()).map(Number)).toEqual(x.montres);
    expect(await verifierZone(page)).toEqual([]);
    avant = x.cle;
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 10');
});

test('Du plus petit au plus grand : un chiffre rangé passe au vert ; trop tôt = un cœur de moins, la suite reste ; à 0 cœur, fin', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const { bon } = await q(page);
  await page.locator('.mjo-tuile[data-n="' + bon[0] + '"]').click();
  await expect(page.locator('.mjo-tuile[data-n="' + bon[0] + '"]')).toHaveClass(/mjo-range/);
  await expect(page.locator('.mjo-tuile[data-n="' + bon[0] + '"]')).toBeDisabled();
  await page.locator('.mjo-tuile[data-n="' + bon[3] + '"]').click(); // trop tôt
  expect(await page.evaluate(() => window.MJOrdre.courant().vies)).toBe(2);
  expect((await q(page)).fait).toBe(1);
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.locator('.mjo-tuile[data-n="' + bon[2] + '"]').click();
  await page.locator('.mjo-tuile[data-n="' + bon[3] + '"]').click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 suite rangée');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Du plus petit au plus grand : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
  const base = async () => {
    await page.evaluate(() => {
      window.__appels = [];
      window.Compte.rpc = (nom, corps) => { window.__appels.push([nom, corps]);
        if (nom === 'record_mj') return Promise.resolve({ score: 1, temps_ms: null });
        if (nom === 'enregistrer_mj') return Promise.resolve({ record_avant: 1, record: Math.max(1, corps.p_score), joueurs: 4, battus: 3, pourcentage: 75 });
        return Promise.resolve(null); };
    });
  };
  await ouvrir(page, { duree: 4, compte: 0, pause: 0 }, base);
  await expect(page.locator('.rep-record')).toContainText('1 suite rangée');
  await jouer(page);
  await reussir(page, 1); await reussir(page, 2);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.minijeu-fin')).toContainText('2 suites rangées');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 75 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'ordre', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 suites rangées');
});
