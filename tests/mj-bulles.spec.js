// Mini-jeu « Les bulles » (v10.66, demande du 30/11/2026, backlog ligne 584) : js/mj-bulles.js.
// 10 bulles à éclater dans l'ordre (du plus petit chiffre au plus grand), vagues successives ; v10.70 : 10 niveaux au choix (1 à 10, 1 à 20 … 1 à 100), le même à chaque vague,
// 1 point par bulle, 3 cœurs, une minute, record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

// duree / compte / pauseVague : raccourcis des tests (window.AVENTURA_BULLES).
async function ouvrir(page, cfg = { duree: 60, compte: 0, pauseVague: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_BULLES = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="bulles"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Les bulles');
}
async function jouer(page) {
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
}
const etat = (page) => page.evaluate(() => {
  const j = window.MJBulles.courant();
  return { bons: j.bons, vagues: j.vagues, vies: j.vies, suivant: j.suivant, fini: j.fini, nums: j.bulles.map((b) => b.n) };
});
// Éclate les n premières bulles de la vague, dans l'ordre.
const eclater = (page, n) => page.evaluate((k) => { const j = window.MJBulles.courant(); for (let i = 0; i < k; i++) j.bulles[j.suivant].el.click(); }, n);
const debordements = (page) => page.evaluate(() => {
  const w = window.innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('page large : ' + document.documentElement.scrollWidth + ' > ' + w);
  const aire = document.querySelector('.rep-aire'); // absente sur l'écran de préparation : seule la largeur de la page compte alors
  if (!aire) return out;
  const a = aire.getBoundingClientRect(), rs = [...document.querySelectorAll('.mjb-bulle')].map((b) => ({ r: b.getBoundingClientRect(), t: b.textContent }));
  rs.forEach((o) => {
    if (o.r.left < a.left - 1 || o.r.right > a.right + 1 || o.r.top < a.top - 1 || o.r.bottom > a.bottom + 1) out.push('bulle hors zone : ' + o.t);
    if (o.r.width < 28) out.push('bulle trop petite : ' + o.t); // v10.63 : 28 px au plus petit (les bulles rétrécissent sur un écran court, sans défilement)
  });
  for (let i = 0; i < rs.length; i++) for (let k = i + 1; k < rs.length; k++) {
    const a1 = rs[i].r, b1 = rs[k].r, d = Math.hypot((a1.left + a1.right - b1.left - b1.right) / 2, (a1.top + a1.bottom - b1.top - b1.bottom) / 2);
    if (d < (a1.width + b1.width) / 2 - 1) out.push('bulles qui se touchent : ' + rs[i].t + '/' + rs[k].t);
  }
  return out.slice(0, 5);
});

test('Les bulles : dans la liste des mini-jeux ; préparation avec la règle, le record à battre et le bouton Jouer @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('.mjb-regle')).toContainText('3 cœurs');
  await expect(page.locator('.rep-jouer')).toBeVisible();
  expect(await debordements(page)).toEqual([]);
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
});

test('Les bulles : 10 bulles au départ (1 à 10), de plus en plus grosses, sans se toucher ni sortir de la zone ; 3 cœurs, chrono, compte à 0', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  const e = await etat(page);
  expect(e.nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(e.vies).toBe(3);
  await expect(page.locator('.mj-coeurs')).toHaveText('♥♥♥');
  await expect(page.locator('.rep-chrono')).toHaveText(/^[01]:\d\d$/);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 0');
  const largeurs = await page.locator('.mjb-bulle').evaluateAll((l) => l.map((b) => Math.round(b.getBoundingClientRect().width)));
  for (let i = 1; i < largeurs.length; i++) expect(largeurs[i]).toBeGreaterThanOrEqual(largeurs[i - 1]);
  expect(largeurs[9]).toBeGreaterThan(largeurs[0]);
  expect(await debordements(page)).toEqual([]);
});

test('Les bulles : éclater dans l\'ordre = 1 point par bulle ; une fois les 10 éclatées, 10 nouvelles bulles (même niveau) toujours dans l\'ordre @smoke', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await eclater(page, 4);
  let e = await etat(page);
  expect(e.bons).toBe(4); expect(e.vies).toBe(3);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 4');
  await expect(page.locator('.mjb-bulle')).toHaveCount(6); // les bulles éclatées disparaissent
  await eclater(page, 6);
  // vague 2 : 10 nouvelles bulles (niveau 1 par défaut : toujours 1 à 10), rangées du plus petit au plus grand
  await expect.poll(async () => (await etat(page)).vagues).toBe(2);
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
  e = await etat(page);
  expect(e.bons).toBe(10); expect(e.suivant).toBe(0);
  expect(e.nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(await debordements(page)).toEqual([]);
  await eclater(page, 10);
  await expect.poll(async () => (await etat(page)).vagues).toBe(3);
  e = await etat(page);
  expect(e.bons).toBe(20);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 20');
});

test('Les bulles : 10 niveaux à la préparation (1 à 10 … 1 à 100) ; le niveau choisi reste le même à chaque vague et est gardé @smoke', async ({ page }) => {
  await ouvrir(page);
  const niv = page.locator('.mjb-niveau');
  await expect(niv).toHaveCount(10);
  await expect(niv.nth(0)).toContainText('1 à 10'); await expect(niv.nth(1)).toContainText('1 à 20'); await expect(niv.nth(9)).toContainText('1 à 100');
  await expect(niv.nth(0)).toHaveAttribute('aria-pressed', 'true'); // niveau 1 par défaut
  expect(await debordements(page)).toEqual([]);
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  await niv.nth(2).click(); // niveau 3 : 1 à 30
  await expect(niv.nth(2)).toHaveAttribute('aria-pressed', 'true'); await expect(niv.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await jouer(page);
  for (let v = 1; v <= 3; v++) {
    await expect.poll(async () => (await etat(page)).vagues).toBe(v);
    const e = await etat(page);
    expect(new Set(e.nums).size).toBe(10); expect(Math.min(...e.nums)).toBeGreaterThanOrEqual(1); expect(Math.max(...e.nums)).toBeLessThanOrEqual(30);
    expect(e.nums).toEqual([...e.nums].sort((a, c) => a - c));
    await eclater(page, 10);
  }
  // niveau 10 : jusqu'à 100 ; le niveau est gardé pour le profil
  const r = await page.evaluate(() => { const M = window.MJBulles; let max = 0, ok = true; for (let k = 0; k < 300; k++) { const n = M.chiffresVague(10); max = Math.max(max, ...n); if (new Set(n).size !== 10 || Math.min(...n) < 1 || n.some((x, i) => i && x < n[i - 1])) ok = false; } return { max, ok }; });
  expect(r.ok).toBe(true); expect(r.max).toBeLessThanOrEqual(100); expect(r.max).toBeGreaterThan(50);
});

test('Les bulles : une mauvaise bulle coûte un cœur et ne donne pas de point ; à 0 cœur, la partie se termine', async ({ page }) => {
  await ouvrir(page);
  await jouer(page);
  await eclater(page, 2);
  // On touche la dernière bulle (pas la suivante) : un cœur de moins.
  await page.evaluate(() => window.MJBulles.courant().bulles[9].el.click());
  let e = await etat(page);
  expect(e.vies).toBe(2); expect(e.bons).toBe(2); expect(e.suivant).toBe(2);
  await expect(page.locator('.mj-coeurs')).toContainText('♥');
  await expect(page.locator('.mj-coeurs .perdu')).toHaveCount(1);
  // Une bulle déjà éclatée n'est plus touchable ; la bonne suivante marche toujours.
  await eclater(page, 1);
  expect((await etat(page)).bons).toBe(3);
  await page.evaluate(() => window.MJBulles.courant().bulles[8].el.click());
  await page.evaluate(() => window.MJBulles.courant().bulles[8].el.click());
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('3 bulles éclatées');
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de cœur');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
});

test('Les bulles : fin au bout du temps, record gardé, « Rejouer » ; un score plus bas ne bat pas le record @smoke', async ({ page }) => {
  await ouvrir(page, { duree: 2, compte: 0, pauseVague: 0 });
  await jouer(page);
  await eclater(page, 7);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('7 bulles éclatées');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('7 bulles');
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
  await eclater(page, 2);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('Ton record : 7');
  await expect(page.locator('.minijeu-fin')).not.toContainText('Nouveau record');
});

// Simule Supabase : record_mj rend { score, temps_ms }, enregistrer_mj rend record_avant / record / pourcentage.
const brancherBase = (page, serveur, pourcentage = null) => async () => {
  await page.evaluate(([srv, pct]) => {
    window.__appels = [];
    window.Compte.rpc = (nom, corps) => {
      window.__appels.push([nom, corps]);
      if (srv === null) return Promise.resolve(null);
      if (nom === 'record_mj') return Promise.resolve({ score: srv, temps_ms: null });
      if (nom === 'enregistrer_mj') return Promise.resolve({ record_avant: srv, record: Math.max(srv, corps.p_score), joueurs: 4, battus: 3, pourcentage: pct });
      return Promise.resolve(null);
    };
  }, [serveur, pourcentage]);
};

test('Les bulles : le record vient de Supabase (record_mj) ; la partie est enregistrée (jeu, score, erreurs) ; « mieux que X % » dès 50 %', async ({ page }) => {
  await ouvrir(page, { duree: 2, compte: 0, pauseVague: 0 }, brancherBase(page, 4, 80));
  await expect(page.locator('.rep-record')).toContainText('4 bulles');
  await jouer(page);
  await eclater(page, 6);
  await page.evaluate(() => window.MJBulles.courant().bulles[9].el.click()); // une erreur
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('6 bulles éclatées');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record'); // 6 > 4
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 80 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'bulles', p_score: 6, p_temps_ms: null, p_erreurs: 1 });
});

test('Les bulles : sans connexion à la base (réponse nulle), la partie se termine et le record de l\'appareil sert', async ({ page }) => {
  await ouvrir(page, { duree: 2, compte: 0, pauseVague: 0 }, brancherBase(page, null));
  await jouer(page);
  await eclater(page, 3);
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('3 bulles éclatées');
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('3 bulles');
});

test('Les bulles : quitter en cours de partie n\'enregistre rien ; décompte 3, 2, 1 avant les bulles ; retour à l\'accueil proposé en fin', async ({ page }) => {
  await ouvrir(page, { duree: 60, compte: 2, pauseVague: 0 });
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.rep-depart')).toBeVisible();
  await expect(page.locator('.mjb-bulle')).toHaveCount(0);
  await expect(page.locator('.mjb-bulle')).toHaveCount(10, { timeout: 4000 });
  await page.locator('#minijeu-retour').click();
  await expect(page.locator('#ecran-minijeux')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ludoaventura-mj-bulles-records-v1'))).toBeNull();
  expect(await page.evaluate(() => window.MJBulles.courant())).toBeNull();
});

test('Les bulles : le placement ne fait jamais se toucher les bulles (zone de téléphone carré à ordinateur) ; les chiffres des vagues sont rangés', async ({ page }) => {
  await ouvrir(page);
  const r = await page.evaluate(() => {
    const M = window.MJBulles; let touche = 0, hors = 0, mauvaisRang = 0;
    for (const [W, H] of [[300, 240], [420, 240], [380, 420], [900, 420]]) for (let k = 0; k < 60; k++) {
      const d = []; for (let i = 1; i <= 10; i++) d.push(M.diametre(i));
      const p = M.placer(d, W, H);
      for (let i = 0; i < 10; i++) {
        const x = p[i].x * W, y = p[i].y * H, r = d[i] / 2;
        if (x - r < -1 || x + r > W + 1 || y - r < -1 || y + r > H + 1) hors++;
        for (let j = i + 1; j < 10; j++) if (Math.hypot(x - p[j].x * W, y - p[j].y * H) < r + d[j] / 2 - 0.5) touche++;
      }
    }
    for (let v = 1; v <= 10; v++) { const n = M.chiffresVague(v); if (n.length !== 10 || new Set(n).size !== 10 || n.some((x, i) => i && x < n[i - 1]) || Math.max(...n) > 10 * v) mauvaisRang++; }
    return { touche, hors, mauvaisRang, v1: M.chiffresVague(1) };
  });
  expect(r.mauvaisRang).toBe(0);
  expect(r.v1).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(r.hors).toBe(0);
  expect(r.touche).toBe(0);
});
