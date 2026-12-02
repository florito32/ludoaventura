// Mini-jeu « Alphabet dans l'ordre » (v10.72, demande du 30/11/2026, backlog ligne 595) : js/mj-alphabet.js.
// Mêmes règles que « Les bulles » : 10 bulles-lettres à éclater dans l'ordre alphabétique (tout l'alphabet), vagues, 1 point par bulle, 3 cœurs,
// une minute ; écriture au choix à la préparation ; record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pauseVague: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_ALPHABET = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="alphabet"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Alphabet dans l’ordre');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
}
const etat = (page) => page.evaluate(() => { const j = window.MJAlphabet.courant(); return { bons: j.bons, vagues: j.vagues, vies: j.vies, suivant: j.suivant, nums: j.bulles.map((b) => b.n), textes: j.bulles.map((b) => b.el.textContent) }; });
const eclater = (page, n) => page.evaluate((k) => { const j = window.MJAlphabet.courant(); for (let i = 0; i < k; i++) j.bulles[j.suivant].el.click(); }, n);
const debordements = (page) => page.evaluate(() => {
  const out = [], w = innerWidth;
  if (document.documentElement.scrollWidth > w + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const aire = document.querySelector('.rep-aire'); if (!aire) return out;
  const a = aire.getBoundingClientRect(), rs = [...document.querySelectorAll('.mjb-bulle')].map((b) => b.getBoundingClientRect());
  rs.forEach((r, i) => { if (r.left < a.left - 1 || r.right > a.right + 1 || r.top < a.top - 1 || r.bottom > a.bottom + 1) out.push('bulle hors zone ' + i); });
  for (let i = 0; i < rs.length; i++) for (let k = i + 1; k < rs.length; k++) {
    const p = rs[i], q = rs[k], d = Math.hypot((p.left + p.right - q.left - q.right) / 2, (p.top + p.bottom - q.top - q.bottom) / 2);
    if (d < (p.width + q.width) / 2 - 1) out.push('bulles qui se touchent ' + i + '/' + k);
  }
  return out.slice(0, 5);
});

test('Alphabet dans l\'ordre : dans la liste ; préparation (record à battre, règle, écriture, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('alphabet');
  await expect(page.locator('[data-casse="maj"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-style="imp"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await debordements(page)).toEqual([]);
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
});

test('Alphabet dans l\'ordre : 10 lettres différentes rangées dans l\'ordre, bulles sans se toucher, 3 cœurs ; éclater = 1 point, puis nouvelle vague @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  let e = await etat(page);
  expect(new Set(e.nums).size).toBe(10);
  expect(e.nums).toEqual([...e.nums].sort((a, b) => a - b));
  expect(e.textes[0]).toMatch(/^[A-Z]$/); // majuscules par défaut
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  expect(await debordements(page)).toEqual([]);
  await eclater(page, 4);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 4');
  await expect(page.locator('.mjb-bulle')).toHaveCount(6);
  await eclater(page, 6);
  await expect.poll(async () => (await etat(page)).vagues).toBe(2);
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
  e = await etat(page);
  expect(e.bons).toBe(10); expect(e.suivant).toBe(0); expect(e.nums).toEqual([...e.nums].sort((a, b) => a - b));
});

test('Alphabet dans l\'ordre : l\'écriture choisie (minuscule, mélange, cursive) est celle des bulles', async ({ page }) => {
  await ouvrir(page);
  await page.locator('[data-casse="min"]').click();
  await expect(page.locator('[data-casse="min"]')).toHaveAttribute('aria-pressed', 'true');
  await jouer(page);
  expect((await etat(page)).textes.every((t) => /^[a-z]$/.test(t))).toBe(true);
  await expect(page.locator('.mjb-bulle').first()).toHaveClass(/rep-police-imp/);
  const r = await page.evaluate(() => { const M = window.MJAlphabet; return { mix: M.etiquette(0, 'mix'), maj: M.etiquette(25, 'maj'), min: M.etiquette(1, 'min') }; });
  expect(r).toEqual({ mix: 'Aa', maj: 'Z', min: 'b' });
});

test('Alphabet dans l\'ordre : une mauvaise bulle coûte un cœur sans point ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await eclater(page, 2);
  await page.evaluate(() => window.MJAlphabet.courant().bulles[9].el.click());
  let e = await etat(page);
  expect(e.vies).toBe(2); expect(e.bons).toBe(2);
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.evaluate(() => window.MJAlphabet.courant().bulles[8].el.click());
  await page.evaluate(() => window.MJAlphabet.courant().bulles[8].el.click());
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('2 lettres éclatées');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Alphabet dans l\'ordre : record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
  const base = async () => {
    await page.evaluate(() => {
      window.__appels = [];
      window.Compte.rpc = (nom, corps) => { window.__appels.push([nom, corps]);
        if (nom === 'record_mj') return Promise.resolve({ score: 4, temps_ms: null });
        if (nom === 'enregistrer_mj') return Promise.resolve({ record_avant: 4, record: Math.max(4, corps.p_score), joueurs: 4, battus: 3, pourcentage: 80 });
        return Promise.resolve(null); };
    });
  };
  await ouvrir(page, { duree: 2, compte: 0, pauseVague: 0 }, base);
  await expect(page.locator('.rep-record')).toContainText('4 lettres');
  await jouer(page);
  await eclater(page, 6);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('6 lettres éclatées');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 80 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'alphabet', p_score: 6, p_temps_ms: null, p_erreurs: 0, p_variante: 'maj-imp' });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('6 lettres');
});
