// Mini-jeu « Les doigts » (v10.81, demande du 30/11/2026, backlog ligne 579) : js/mj-doigts.js.
// Phrase « Tu as 5 pommes… », objets de départ + ajoutés, réponse au pavé de 1 à 10 ; 1 point par bonne réponse, 3 cœurs, une minute ; record dans la table
// commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_DOIGTS = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="doigts"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Les doigts');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjd-mains .baby-main').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => window.MJDoigts.courant().q.n);
// Répond juste à la question en cours et attend la suivante.
async function reussir(page, total) {
  const n = await q(page);
  await page.locator('.mjc-pave [data-c="' + n + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJDoigts.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mjd-aire').getBoundingClientRect();
  document.querySelectorAll('.mjd-phrase, .mjd-mains .baby-main').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('élément hors zone ' + i); });
  const p = document.querySelector('.mjc-pave').getBoundingClientRect(); if (p.bottom > innerHeight + 1) out.push('pavé sous l\'écran');
  return out.slice(0, 5);
});

test('Les doigts : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Les doigts : de 1 à 10 doigts (1 ou 2 mains), consigne, jamais le même nombre deux fois de suite, pavé de 1 à 10, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mjc-pave [data-c]')).toHaveCount(10);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = 0;
  for (let k = 1; k <= 12; k++) {
    const n = await q(page);
    expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(10); expect(n).not.toBe(avant);
    await expect(page.locator('.mjd-mains .baby-main')).toHaveCount(n <= 5 ? 1 : 2);
    await expect(page.locator('.mjd-mains .baby-mains')).toHaveAttribute('aria-label', n + ' doigt' + (n > 1 ? 's' : '') + ' levé' + (n > 1 ? 's' : ''));
    await expect(page.locator('.mjd-phrase')).toHaveText('Combien de doigts sont levés ?');
    expect(await verifierZone(page)).toEqual([]);
    avant = n;
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('Les doigts : une mauvaise réponse coûte un cœur, grise le chiffre, la question reste ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const n = await q(page), faux = n === 5 ? 6 : 5, faux2 = n === 7 || faux === 7 ? 8 : 7;
  await page.locator('.mjc-pave [data-c="' + faux + '"]').click();
  expect(await q(page)).toBe(n);
  expect(await page.evaluate(() => window.MJDoigts.courant().vies)).toBe(2);
  await expect(page.locator('.mjc-pave [data-c="' + faux + '"]')).toBeDisabled();
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.locator('.mjc-pave [data-c="' + faux2 + '"]').click();
  const f3 = [1, 9, 10, 4].find((c) => c !== n && c !== faux && c !== faux2);
  await page.locator('.mjc-pave [data-c="' + f3 + '"]').click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 bonne réponse');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Les doigts : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'doigts', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 bonnes réponses');
});
