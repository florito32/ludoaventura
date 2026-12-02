// Mini-jeu « Où y en a-t-il le plus ? » (demande du 30/11/2026, backlog ligne 579) : js/mj-plus.js.
// Deux paniers de 1 à 10 objets (quantités différentes), toucher celui qui en a le plus ; 1 point par bonne réponse, 3 cœurs, une minute ;
// record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_PLUS = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="plus"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Où y en a-t-il le plus ?');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjp-panier').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => { const x = window.MJPlus.courant().q; return { paniers: x.paniers, bonne: x.bonne }; });
async function reussir(page, total) {
  const x = await q(page);
  await page.locator('.mjp-panier[data-p="' + x.bonne + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJPlus.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifier = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  document.querySelectorAll('.mjp-panier').forEach((p, i) => {
    const r = p.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) out.push('panier ' + i + ' hors écran');
    const g = p.querySelector('.mjp-grille').getBoundingClientRect();
    p.querySelectorAll('.mjp-objet').forEach((o) => { const b = o.getBoundingClientRect(); if (b.right > r.right + 1 || b.bottom > r.bottom + 1 || b.left < r.left - 1 || b.top < r.top - 1) out.push('objet hors panier'); });
  });
  return out.slice(0, 5);
});

test('Où y en a-t-il le plus ? : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Où y en a-t-il le plus ? : deux paniers de 1 à 10 objets, quantités différentes, le plus grand est la bonne réponse, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  for (let k = 1; k <= 12; k++) {
    const x = await q(page);
    expect(x.paniers[0]).not.toBe(x.paniers[1]);
    x.paniers.forEach((n) => { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(10); });
    expect(x.bonne).toBe(x.paniers[0] > x.paniers[1] ? 0 : 1);
    for (let p = 0; p < 2; p++) await expect(page.locator('.mjp-panier[data-p="' + p + '"] .mjp-objet')).toHaveCount(x.paniers[p]);
    expect(await verifier(page)).toEqual([]);
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('Où y en a-t-il le plus ? : une erreur coûte un cœur et grise le panier ; à 0 cœur la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  for (let i = 0; i < 3; i++) {
    const x = await q(page);
    if (i < 2) {
      await page.locator('.mjp-panier[data-p="' + (1 - x.bonne) + '"]').click();
      expect(await page.evaluate(() => window.MJPlus.courant().vies)).toBe(2 - i);
      await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(i + 1);
      await expect(page.locator('.mjp-panier[data-p="' + (1 - x.bonne) + '"]')).toBeDisabled();
      await reussir(page, 1 + i + 1);
    } else {
      await page.locator('.mjp-panier[data-p="' + (1 - x.bonne) + '"]').click();
    }
  }
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
});

test('Où y en a-t-il le plus ? : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'plus', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
});
