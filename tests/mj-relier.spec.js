// Mini-jeu « Relier dés et chiffres » (v10.82, demande du 30/11/2026, backlog ligne 579) : js/mj-relier.js.
// 4 dés (1 à 6 points) et 4 chiffres en désordre ; on touche un dé puis son chiffre (ou l'inverse) ; 1 point par paire juste, 3 cœurs, une minute ;
// record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function ouvrir(page, cfg = { duree: 60, compte: 0, pause: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_RELIER = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="relier"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Relier dés et chiffres');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjr-de')).toHaveCount(4);
}
const de = (page, n) => page.locator('.mjr-de[data-n="' + n + '"]');
const chiffre = (page, n) => page.locator('.mjr-chiffre[data-n="' + n + '"]');
const valeurs = (page) => page.evaluate(() => window.MJRelier.courant().q.des.slice());
// Relie une paire juste (dé puis chiffre).
async function paire(page, n) { await de(page, n).click(); await chiffre(page, n).click(); }
// Relie les 4 paires de la question en cours et attend les dés suivants.
async function reussir(page, total) {
  for (const n of await valeurs(page)) await paire(page, n);
  await expect.poll(() => page.evaluate(() => { const j = window.MJRelier.courant(); return j && !j.attente ? j.bons : -1; })).toBe(total);
}
const verifierZone = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) out.push('la page défile');
  const a = document.querySelector('.mjr-aire').getBoundingClientRect();
  document.querySelectorAll('.mjr-tuile').forEach((e, i) => { const x = e.getBoundingClientRect(); if (x.left < a.left - 1 || x.right > a.right + 1 || x.top < a.top - 1 || x.bottom > a.bottom + 1) out.push('tuile hors zone ' + i); if (x.width < 30 || x.height < 30) out.push('tuile trop petite ' + i); });
  return out.slice(0, 5);
});

test('Relier dés et chiffres : préparation (record à battre, règle, Jouer) sans défilement @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1)).toBe(false);
});

test('Relier dés et chiffres : 4 dés et 4 chiffres (1 à 6, tous différents), jamais les mêmes d\'affilée, rien ne déborde @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await expect(page.locator('.mjr-chiffre')).toHaveCount(4);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  let avant = '';
  for (let k = 1; k <= 3; k++) {
    const v = await valeurs(page);
    expect(new Set(v).size).toBe(4);
    v.forEach((n) => { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(6); });
    const cle = v.slice().sort().join('-'); expect(cle).not.toBe(avant); avant = cle;
    await expect(page.locator('.mjr-de .baby-de circle')).toHaveCount(v.reduce((a, b) => a + b, 0)); // un dé = autant de points que son nombre
    expect(await verifierZone(page)).toEqual([]);
    await reussir(page, 4 * k);
  }
  await expect(page.locator('.rep-bons')).toHaveText('✓ 12');
});

test('Relier dés et chiffres : un toucher choisit (cerclé), retoucher annule, même colonne = on change de choix ; paire juste = vert + 1 point', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  const [a, b] = await valeurs(page);
  await de(page, a).click();
  await expect(de(page, a)).toHaveClass(/mjr-choisi/);
  await de(page, a).click();
  await expect(de(page, a)).not.toHaveClass(/mjr-choisi/);
  await de(page, a).click(); await de(page, b).click();
  await expect(de(page, a)).not.toHaveClass(/mjr-choisi/); await expect(de(page, b)).toHaveClass(/mjr-choisi/);
  expect(await page.evaluate(() => window.MJRelier.courant().vies)).toBe(3); // changer de choix ne coûte rien
  await chiffre(page, b).click(); // on peut aussi finir par le chiffre : la paire dé b / chiffre b est juste
  await expect(de(page, b)).toHaveClass(/mjr-relie/); await expect(chiffre(page, b)).toHaveClass(/mjr-relie/);
  await expect(de(page, b)).toBeDisabled(); await expect(page.locator('.rep-bons')).toHaveText('✓ 1');
});

test('Relier dés et chiffres : une paire fausse coûte un cœur et efface le choix ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await paire(page, (await valeurs(page))[0]);
  const v = await valeurs(page), x = v[1], y = v[2], z = v[3];
  await de(page, x).click(); await chiffre(page, y).click();
  expect(await page.evaluate(() => window.MJRelier.courant().vies)).toBe(2);
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  await expect(page.locator('.mjr-choisi')).toHaveCount(0);
  await expect(de(page, x)).toBeEnabled();
  await de(page, y).click(); await chiffre(page, z).click();
  await de(page, z).click(); await chiffre(page, x).click();
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('1 paire reliée');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Relier dés et chiffres : fin au bout du temps ; record gardé et « Rejouer » ; Supabase : record_mj lu, enregistrer_mj appelé, « mieux que X % » @smoke', async ({ page }) => {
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
  await expect(page.locator('.rep-record')).toContainText('1 paire reliée');
  await jouer(page);
  const v = await valeurs(page);
  await paire(page, v[0]); await paire(page, v[1]);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.minijeu-fin')).toContainText('2 paires reliées');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 75 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'relier', p_score: 2, p_temps_ms: null, p_erreurs: 0 });
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 paires reliées');
});
