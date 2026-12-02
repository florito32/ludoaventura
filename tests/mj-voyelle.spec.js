// Mini-jeu « Voyelle ou consonne » (v10.88, demande du 30/11/2026, backlog ligne 579) : js/mj-voyelle.js.
// Une grande lettre, deux boutons (Voyelle / Consonne) ; 1 point par bonne réponse, 3 cœurs, une minute ; record dans la table
// commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_VOYELLE = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="voyelle"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Voyelle ou consonne');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjm-case').first()).toBeVisible();
}
const V = 'AEIOU';
const q = (page) => page.evaluate(() => { const x = window.MJVoyelle.courant().q; return { l: x.l, t: x.t }; });
// Répond juste à la question en cours et attend la suivante.
async function reussir(page, total) {
  const x = await q(page);
  await page.locator('.mjc-pave [data-c="' + x.t + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJVoyelle.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mjm-aire').getBoundingClientRect();
  document.querySelectorAll('.mjm-case').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('case hors zone ' + i); });
  const p = document.querySelector('.mjc-pave').getBoundingClientRect(); if (p.bottom > innerHeight + 1) out.push('pavé sous l\'écran');
  return out.slice(0, 5);
});

test('Voyelle ou consonne : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Voyelle ou consonne : une lettre, deux boutons, jamais la même lettre deux fois de suite, voyelle et consonne bien classées, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mjc-pave [data-c]')).toHaveCount(2);
  await expect(page.locator('.mjc-pave')).toContainText('Voyelle');
  await expect(page.locator('.mjc-pave')).toContainText('Consonne');
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = '';
  const vues = new Set();
  for (let k = 1; k <= 14; k++) {
    const x = await q(page);
    expect(x.l).toMatch(/^[A-XZ]$/); // 25 lettres : le Y est laissé de côté
    expect(x.l).not.toBe(avant);
    expect(x.t).toBe(V.includes(x.l) ? 'v' : 'c');
    await expect(page.locator('.mjm-case')).toHaveText(x.l);
    expect(await verifierZone(page)).toEqual([]);
    vues.add(x.t); avant = x.l;
    await reussir(page, k);
  }
  expect(vues.size).toBe(2); // sur 14 questions, les deux sortes de lettres sont tombées
  await expect(page.locator('.rep-bons')).toHaveText('✓ 14');
});

test('Voyelle ou consonne : une mauvaise réponse coûte un cœur, grise le bouton, la question reste ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const x = await q(page), faux = x.t === 'v' ? 'c' : 'v';
  await page.locator('.mjc-pave [data-c="' + faux + '"]').click();
  expect((await q(page)).l).toBe(x.l);
  expect(await page.evaluate(() => window.MJVoyelle.courant().vies)).toBe(2);
  await expect(page.locator('.mjc-pave [data-c="' + faux + '"]')).toBeDisabled();
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  // Deux autres erreurs, chacune sur une nouvelle question (le bouton faux d'une question grisée ne se rejoue pas).
  for (const total of [2, 3]) {
    await reussir(page, total);
    const y = await q(page);
    await page.locator('.mjc-pave [data-c="' + (y.t === 'v' ? 'c' : 'v') + '"]').click();
  }
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('3 bonnes réponses');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Voyelle ou consonne : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  await expect(page.locator('.rep-record')).toContainText('1 bonne réponse');
  await jouer(page);
  await reussir(page, 1); await reussir(page, 2);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.minijeu-fin')).toContainText('2 bonnes réponses');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 75 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'voyelle', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 bonnes réponses');
});
