// Mini-jeu « J’entends la lettre » (v10.85, demande du 30/11/2026, backlog ligne 579) : js/mj-lentends.js.
// La voix dit « Touche la lettre. B. B. » (Voix.lire, simulée ici), réponse parmi 4 lettres ; 1 point par bonne réponse, 3 cœurs, une minute ;
// record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null, sansVoix = false) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(([c, sv]) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_LENTENDS = c;
    if (sv) { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); return; }
    // Voix simulée (la synthèse vocale du navigateur de test ne parle pas) : Voix.dernier garde le texte demandé.
    const muette = { speak() {}, cancel() {}, getVoices() { return []; }, addEventListener() {}, paused: false };
    Object.defineProperty(window, 'speechSynthesis', { value: muette, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; }; }, [cfg, sansVoix]);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="lentends"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('J’entends la lettre');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mje-ecoute, .mje-phrase').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => window.MJLEntends.courant().q);
async function reussir(page, total) {
  const { n } = await q(page);
  await page.locator('.mjc-pave [data-c="' + n + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJLEntends.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mje-aire').getBoundingClientRect();
  document.querySelectorAll('.mje-scene > *').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('élément hors zone ' + i); });
  const p = document.querySelector('.mjc-pave').getBoundingClientRect(); if (p.bottom > innerHeight + 1 || p.right > innerWidth + 1) out.push('choix hors de l\'écran');
  document.querySelectorAll('.mjc-pave .rep-touche').forEach((b) => { if (b.scrollWidth > b.clientWidth + 1) out.push('lettre coupée'); });
  return out.slice(0, 5);
});

test('J’entends la lettre : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('J’entends la lettre : la voix dit la lettre deux fois, 4 choix en majuscules dont la bonne, jamais la même lettre deux fois de suite, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = -1;
  for (let k = 1; k <= 12; k++) {
    const { n, choix } = await q(page);
    expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThan(26); expect(n).not.toBe(avant);
    expect(new Set(choix).size).toBe(4); expect(choix).toContain(n);
    await expect(page.locator('.mjc-pave [data-c]')).toHaveCount(4);
    await expect(page.locator('.mjc-pave')).toHaveText(new RegExp('^[A-Z]{4}$'));
    await expect(page.locator('.mje-ecoute')).toBeVisible();
    expect(await page.evaluate(() => window.Voix.dernier)).toBe('Touche la lettre. ' + ALPHA[n] + '. ' + ALPHA[n] + '.');
    await expect(page.locator('.mje-phrase')).toHaveText('Quelle lettre entends-tu ?');
    expect(await verifierZone(page)).toEqual([]);
    avant = n;
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('J’entends la lettre : 🔊 redit la lettre ; une mauvaise réponse coûte un cœur, grise la lettre, la question reste ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const { n, choix } = await q(page), dit = await page.evaluate(() => window.Voix.dernier);
  await page.evaluate(() => { window.Voix.dernier = ''; });
  await page.locator('.mje-ecoute').click();
  expect(await page.evaluate(() => window.Voix.dernier)).toBe(dit);
  const faux = choix.filter((c) => c !== n);
  await page.locator('.mjc-pave [data-c="' + faux[0] + '"]').click();
  expect((await q(page)).n).toBe(n);
  expect(await page.evaluate(() => window.MJLEntends.courant().vies)).toBe(2);
  await expect(page.locator('.mjc-pave [data-c="' + faux[0] + '"]')).toBeDisabled();
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.locator('.mjc-pave [data-c="' + faux[1] + '"]').click();
  await page.locator('.mjc-pave [data-c="' + faux[2] + '"]').click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 bonne réponse');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('J’entends la lettre : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'lentends', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 bonnes réponses');
});

test('J’entends la lettre : sans voix sur l\'appareil, la lettre est écrite et le jeu reste jouable', async ({ page }) => {
  await ouvrir(page, { duree: 60, compte: 0, pause: 0 }, null, true);
  await jouer(page);
  const { n } = await q(page);
  await expect(page.locator('.mje-ecoute')).toHaveCount(0);
  await expect(page.locator('.mje-phrase')).toHaveText('Touche la lettre ' + ALPHA[n] + '.');
  await reussir(page, 1);
});
