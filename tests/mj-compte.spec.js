// Mini-jeu « Compte les objets » (v10.72, demande du 30/11/2026, backlog ligne 596) : js/mj-compte.js.
// Des objets identiques (1 à 10) à compter, réponse au pavé de 1 à 10 ; 1 point par bonne réponse, 3 cœurs, une minute ; record dans la table
// commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_COMPTE = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="compte"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Compte les objets');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjc-objet').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => window.MJCompte.courant().q.n);
// Répond juste à la question en cours et attend la suivante.
async function reussir(page, total) {
  const n = await q(page);
  await page.locator('.mjc-pave [data-c="' + n + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJCompte.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mjc-aire').getBoundingClientRect(), o = [...document.querySelectorAll('.mjc-objet')].map((e) => e.getBoundingClientRect());
  o.forEach((x, i) => {
    if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('objet hors zone ' + i);
    for (let j = i + 1; j < o.length; j++) { const y = o[j]; if (Math.hypot((x.left + x.right - y.left - y.right) / 2, (x.top + x.bottom - y.top - y.bottom) / 2) < x.width - 2) out.push('objets qui se touchent'); }
  });
  const p = document.querySelector('.mjc-pave').getBoundingClientRect(); if (p.bottom > innerHeight + 1) out.push('pavé sous l\'écran');
  return out.slice(0, 5);
});

test('Compte les objets : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Compte les objets : de 1 à 10 objets, jamais la même quantité deux fois de suite, pavé de 1 à 10, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mjc-pave [data-c]')).toHaveCount(10);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = 0;
  for (let k = 1; k <= 12; k++) {
    const n = await q(page);
    expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(10); expect(n).not.toBe(avant);
    await expect(page.locator('.mjc-objet')).toHaveCount(n);
    expect(await verifierZone(page)).toEqual([]);
    avant = n;
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('Compte les objets : une mauvaise réponse coûte un cœur, grise le chiffre, la question reste ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const n = await q(page), faux = n === 1 ? 2 : 1, faux2 = n <= 2 ? 3 : (n === 3 ? 4 : 2);
  await page.locator('.mjc-pave [data-c="' + faux + '"]').click();
  expect(await q(page)).toBe(n);
  expect(await page.evaluate(() => window.MJCompte.courant().vies)).toBe(2);
  await expect(page.locator('.mjc-pave [data-c="' + faux + '"]')).toBeDisabled();
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.locator('.mjc-pave [data-c="' + faux2 + '"]').click();
  const f3 = [4, 5, 6, 7].find((c) => c !== n && c !== faux && c !== faux2);
  await page.locator('.mjc-pave [data-c="' + f3 + '"]').click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 bonne réponse');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Compte les objets : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'compte', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 bonnes réponses');
});
