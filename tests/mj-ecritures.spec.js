// Mini-jeu « Un son, des écritures » (v10.90, demande du 30/11/2026, backlog ligne 579) : js/mj-ecritures.js.
// La voix dit « Touche une façon d’écrire le son. in. Comme dans lapin. » (Voix.lire, simulée ici), réponse parmi 4 écritures ; 1 point par bonne réponse, 3 cœurs, une minute ;
// record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');
const SONS = [{ son: 'in', ex: 'lapin', e: ['in', 'ain', 'ein', 'im', 'un'] }, { son: 'an', ex: 'maman', e: ['an', 'en', 'am', 'em'] }, { son: 'o', ex: 'vélo', e: ['o', 'au', 'eau'] },
  { son: 'è', ex: 'fraise', e: ['è', 'ai', 'ei', 'ê'] }, { son: 'é', ex: 'bébé', e: ['é', 'er', 'ez'] }, { son: 'on', ex: 'ballon', e: ['on', 'om'] }];

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null, sansVoix = false) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(([c, sv]) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_ECRITURES = c;
    if (sv) { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); return; }
    // Voix simulée (la synthèse vocale du navigateur de test ne parle pas) : Voix.dernier garde le texte demandé.
    const muette = { speak() {}, cancel() {}, getVoices() { return []; }, addEventListener() {}, paused: false };
    Object.defineProperty(window, 'speechSynthesis', { value: muette, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; }; }, [cfg, sansVoix]);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="ecritures"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Un son, des écritures');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mje-ecoute, .mje-phrase').first()).toBeVisible();
}
const q = (page) => page.evaluate(() => window.MJEcritures.courant().q);
async function reussir(page, total) {
  const { b } = await q(page);
  await page.locator('.mjc-pave [data-c="' + b + '"]').click();
  await expect.poll(() => page.evaluate(() => { const j = window.MJEcritures.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mje-aire').getBoundingClientRect();
  document.querySelectorAll('.mje-scene > *').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('élément hors zone ' + i); });
  const p = document.querySelector('.mjc-pave').getBoundingClientRect(); if (p.bottom > innerHeight + 1 || p.right > innerWidth + 1) out.push('choix hors de l\'écran');
  document.querySelectorAll('.mjc-pave .rep-touche').forEach((b) => { if (b.scrollWidth > b.clientWidth + 1) out.push('écriture coupée'); });
  return out.slice(0, 5);
});

test('Un son, des écritures : dans la liste ; préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Un son, des écritures : la voix dit le son et son mot exemple, 4 écritures en minuscules dont une seule valable pour ce son, jamais le même son deux fois de suite, tout tient à l\'écran @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = -1;
  for (let k = 1; k <= 12; k++) {
    const { s: n, b, choix } = await q(page);
    expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThan(6); expect(n).not.toBe(avant);
    expect(new Set(choix).size).toBe(4); expect(choix).toContain(b); expect(SONS[n].e).toContain(b);
    expect(choix.filter((c) => SONS[n].e.includes(c))).toEqual([b]); // une seule écriture valable
    await expect(page.locator('.mjc-pave [data-c]')).toHaveCount(4);
    await expect(page.locator('.mjc-pave')).toHaveText(/^[a-zéèê]+([a-zéèê]+)+$/);
    await expect(page.locator('.mje-ecoute')).toBeVisible();
    expect(await page.evaluate(() => window.Voix.dernier)).toBe('Touche une façon d’écrire le son. ' + SONS[n].son + '. Comme dans ' + SONS[n].ex + '.');
    await expect(page.locator('.mje-phrase')).toHaveText('Quelle écriture a ce son ?');
    expect(await verifierZone(page)).toEqual([]);
    avant = n;
    await reussir(page, k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('Un son, des écritures : 🔊 redit le son ; une mauvaise réponse coûte un cœur, grise l’écriture, la question reste ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await reussir(page, 1);
  const { s: n, b, choix } = await q(page), dit = await page.evaluate(() => window.Voix.dernier);
  await page.evaluate(() => { window.Voix.dernier = ''; });
  await page.locator('.mje-ecoute').click();
  expect(await page.evaluate(() => window.Voix.dernier)).toBe(dit);
  const faux = choix.filter((c) => c !== b);
  await page.locator('.mjc-pave [data-c="' + faux[0] + '"]').click();
  expect((await q(page)).s).toBe(n);
  expect(await page.evaluate(() => window.MJEcritures.courant().vies)).toBe(2);
  await expect(page.locator('.mjc-pave [data-c="' + faux[0] + '"]')).toBeDisabled();
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await page.locator('.mjc-pave [data-c="' + faux[1] + '"]').click();
  await page.locator('.mjc-pave [data-c="' + faux[2] + '"]').click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 bonne réponse');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Un son, des écritures : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'ecritures', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 bonnes réponses');
});

test('Un son, des écritures : sans voix sur l\'appareil, le son est écrit et le jeu reste jouable', async ({ page }) => {
  await ouvrir(page, { duree: 60, compte: 0, pause: 0 }, null, true);
  await jouer(page);
  const { s: n } = await q(page);
  await expect(page.locator('.mje-ecoute')).toHaveCount(0);
  await expect(page.locator('.mje-phrase')).toHaveText('Touche une façon d’écrire le son « ' + SONS[n].son + ' », comme dans ' + SONS[n].ex + '.');
  await reussir(page, 1);
});
