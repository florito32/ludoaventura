// Mini-jeu « Attrape le chiffre » (v10.63, demande du 30/11/2026, backlog lignes 579 et 580) : js/mj-chiffres.js.
// Même jeu que la Chasse aux lettres avec des chiffres : préparation (10 chiffres, hasard, record), minute de jeu (13 chiffres dont un tiers demandés,
// toucher = 2 disparaissent, 2 apparaissent), pas de plafond, fin, record dans la table commune des mini-jeux (enregistrer_mj / record_mj, simulée ici).
const { test, expect } = require('@playwright/test');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

// duree / delai / compte : raccourcis des tests (window.AVENTURA_CHIFFRES).
async function ouvrir(page, cfg = { duree: 60, delai: 2, compte: 0 }, avantJeu = null) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((c) => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_CHIFFRES = c; }, cfg);
  await page.goto('./');
  await creerJoueurs(page, 1);
  if (avantJeu) await avantJeu();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="chiffres"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Attrape le chiffre');
}
async function jouer(page, chiffre = '6') {
  if (chiffre) await page.locator('.rep-touche[data-c="' + chiffre + '"]').click(); else await page.locator('.rep-hasard').click();
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.rep-let:not(.rep-vide)')).toHaveCount(13);
}
const etat = (page) => page.evaluate(() => {
  const j = window.MJChiffres.courant();
  return { base: j.base, bons: j.bons, mauvais: j.mauvais, fini: j.fini, occ: j.slots.filter((s) => s.occ).length, cibles: j.slots.filter((s) => s.occ && s.data.cible).length };
});
const debordements = (page) => page.evaluate(() => {
  const w = window.innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('page large : ' + document.documentElement.scrollWidth + ' > ' + w);
  const aire = document.querySelector('.rep-aire'), a = aire && aire.getBoundingClientRect();
  document.querySelectorAll('.rep-let:not(.rep-vide)').forEach((b) => {
    const r = b.getBoundingClientRect();
    if (r.left < a.left - 1 || r.right > a.right + 1 || r.top < a.top - 1 || r.bottom > a.bottom + 1) out.push('chiffre hors zone : ' + b.textContent);
    if (r.width < 40 || r.height < 40) out.push('chiffre trop petit : ' + Math.round(r.width) + ' px');
  });
  return out.slice(0, 5);
});
const chevauchements = (page) => page.evaluate(() => {
  const rs = [...document.querySelectorAll('.rep-let:not(.rep-vide)')].map((b) => b.getBoundingClientRect()), out = [];
  for (let i = 0; i < rs.length; i++) for (let k = i + 1; k < rs.length; k++) {
    const a = rs[i], b = rs[k];
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(i + '/' + k);
  }
  return out.slice(0, 5);
});

test('Attrape le chiffre : dans la liste des mini-jeux ; préparation avec 10 chiffres, hasard, record à battre, tout tient sans défiler @smoke', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.rep-touche[data-c]')).toHaveCount(11); // 10 chiffres + « Au hasard »
  await expect(page.locator('.rep-hasard')).toBeVisible();
  await expect(page.locator('.rep-record')).toContainText('à battre');
  await expect(page.locator('[data-casse], [data-style]')).toHaveCount(0); // pas de majuscule / cursive pour des chiffres
  await page.locator('.rep-touche[data-c="6"]').click();
  await expect(page.locator('.rep-touche[data-c="6"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.rep-hasard')).toHaveAttribute('aria-pressed', 'false');
  expect(await debordements(page)).toEqual([]);
  const b = await page.locator('.rep-jouer').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
});

test('Attrape le chiffre : 13 chiffres immobiles, un tiers demandés, bandeau (chiffre, chrono, compte), sans débordement ni chevauchement', async ({ page }) => {
  await ouvrir(page);
  await jouer(page, '9');
  const e = await etat(page);
  expect(e.base).toBe('9');
  expect(e.occ).toBe(13);
  expect(e.cibles).toBeGreaterThanOrEqual(3);
  expect(e.cibles).toBeLessThanOrEqual(6);
  await expect(page.locator('.rep-lettre-cible')).toHaveText('9');
  await expect(page.locator('.rep-chrono')).toHaveText(/^[01]:\d\d$/);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 0');
  expect(await debordements(page)).toEqual([]);
  expect(await chevauchements(page)).toEqual([]);
});

test('Attrape le chiffre : un chiffre touché disparaît avec un mauvais, deux nouveaux apparaissent ailleurs ; pas de limite d\'erreurs', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 30, compte: 0 }); // délai long : seuls nos clics changent les chiffres
  await jouer(page, '5');
  const bilan = (bon) => page.evaluate((bonne) => {
    const j = window.MJChiffres.courant(), av = j.slots.filter((s) => s.occ).map((s) => s.data);
    j.slots.find((s) => s.occ && !!s.data.cible === bonne).el.click();
    const ap = j.slots.filter((s) => s.occ).map((s) => s.data);
    const perdus = av.filter((d) => ap.indexOf(d) < 0), nouveaux = ap.filter((d) => av.indexOf(d) < 0);
    return { total: [av.length, ap.length], cibles: [av.filter((d) => d.cible).length, ap.filter((d) => d.cible).length],
      perdus: [perdus.length, perdus.filter((d) => d.cible).length], nouveaux: [nouveaux.length, nouveaux.filter((d) => d.cible).length] };
  }, bon);
  for (let k = 0; k < 6; k++) {
    const b = await bilan(true);
    expect(b.perdus).toEqual([2, 1]); expect(b.nouveaux).toEqual([2, 1]);
    expect(b.total[1]).toBe(13); expect(b.cibles[1]).toBe(b.cibles[0]);
  }
  for (let k = 0; k < 12; k++) {
    const b = await bilan(false);
    expect(b.perdus).toEqual([2, 0]); expect(b.nouveaux).toEqual([2, 0]);
  }
  const e = await etat(page);
  expect(e.bons).toBe(6); expect(e.mauvais).toBe(12); expect(e.fini).toBe(false); expect(e.occ).toBe(13);
  await expect(page.locator('.rep-bons')).toHaveText('✓ 6');
  expect(await debordements(page)).toEqual([]);
  expect(await chevauchements(page)).toEqual([]);
});

test('Attrape le chiffre : toutes les 2 secondes (ici 0,4 s) un chiffre non demandé est remplacé ; les chiffres demandés ne bougent pas seuls', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 0.4, compte: 0 });
  await jouer(page, '2');
  const lire = () => page.evaluate(() => window.MJChiffres.courant().slots.map((s) => (s.occ ? s.data.l + (s.data.cible ? '!' : '') : '')));
  const avant = await lire();
  await page.waitForTimeout(1500);
  expect(await lire()).not.toEqual(avant);
  const e = await etat(page);
  expect(e.occ).toBe(13); expect(e.bons + e.mauvais).toBe(0);
  expect(e.cibles).toBeGreaterThanOrEqual(3); expect(e.cibles).toBeLessThanOrEqual(6);
});

test('Attrape le chiffre : pas de limite de quantité (plus de 55 trouvés, la partie continue) ; fin, record gardé, « Rejouer » @smoke', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 30, compte: 0 });
  await jouer(page, '3');
  for (let tour = 0; tour < 200 && (await etat(page)).bons < 56; tour++) {
    await page.evaluate(() => { const j = window.MJChiffres.courant(); if (j) j.slots.filter((s) => s.occ && s.data.cible).forEach((s) => s.el.click()); });
    await page.waitForTimeout(10);
  }
  const e = await etat(page);
  expect(e.bons).toBeGreaterThanOrEqual(56); expect(e.fini).toBe(false); expect(e.cibles).toBeGreaterThanOrEqual(1);
  await expect(page.locator('.minijeu-fin')).toHaveCount(0);
  await page.evaluate(() => { window.MJChiffres.courant().debut -= 61000; }); // on force la fin de la minute
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 4000 });
  await expect(page.locator('.minijeu-fin')).toContainText('chiffres « 3 » trouvés');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
  const rec = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ludoaventura-mj-chiffres-records-v1')))[0]);
  expect(rec).toBeGreaterThanOrEqual(56);
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText(rec + ' chiffres');
  await expect(page.locator('.rep-touche[data-c="3"]')).toHaveAttribute('aria-pressed', 'true'); // dernier choix gardé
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

test('Attrape le chiffre : le record du profil vient de Supabase (record_mj) à la préparation', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 30, compte: 0 }, brancherBase(page, 17));
  await expect(page.locator('.rep-record')).toContainText('17 chiffres');
  const appels = await page.evaluate(() => window.__appels);
  expect(appels.some((a) => a[0] === 'record_mj' && a[1].p_jeu === 'chiffres')).toBe(true);
});

test('Attrape le chiffre : la partie est enregistrée (jeu, score, erreurs, chiffre) ; « Nouveau record » et « mieux que X % » viennent de la base', async ({ page }) => {
  await ouvrir(page, { duree: 2, delai: 30, compte: 0 }, brancherBase(page, 2, 75));
  await jouer(page, '8');
  for (let k = 0; k < 4; k++) await page.evaluate(() => window.MJChiffres.courant().slots.filter((s) => s.occ && s.data.cible)[0].el.click());
  await page.evaluate(() => window.MJChiffres.courant().slots.filter((s) => s.occ && !s.data.cible)[0].el.click());
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('4 chiffres « 8 » trouvés');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record'); // 4 > 2 (record du serveur)
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 75 % des joueurs');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'chiffres', p_score: 4, p_temps_ms: null, p_erreurs: 1, p_variante: '8' });
});

test('Attrape le chiffre : sous 50 %, pas de « mieux que X % » ; le record du serveur (30) n\'est pas battu par un score de 1', async ({ page }) => {
  await ouvrir(page, { duree: 2, delai: 30, compte: 0 }, brancherBase(page, 30, 20));
  await jouer(page, '6');
  await page.evaluate(() => window.MJChiffres.courant().slots.filter((s) => s.occ && s.data.cible)[0].el.click());
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('Ton record : 30');
  await expect(page.locator('.minijeu-fin')).not.toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).not.toContainText('mieux que');
});

test('Attrape le chiffre : sans connexion à la base (réponse nulle), la partie se termine et le record de l\'appareil sert', async ({ page }) => {
  await ouvrir(page, { duree: 2, delai: 30, compte: 0 }, brancherBase(page, null));
  await jouer(page, '1');
  for (let k = 0; k < 2; k++) await page.evaluate(() => window.MJChiffres.courant().slots.filter((s) => s.occ && s.data.cible)[0].el.click());
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('2 chiffres « 1 » trouvés');
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record');
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.rep-record')).toContainText('2 chiffres');
});

test('Attrape le chiffre : l\'écran de fin propose « Retour à l\'accueil » @smoke', async ({ page }) => {
  await ouvrir(page, { duree: 1, delai: 30, compte: 0 });
  await jouer(page, '6');
  await expect(page.locator('.minijeu-fin')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#minijeu-accueil')).toBeVisible();
  expect(await debordements(page)).toEqual([]);
  await page.locator('#minijeu-accueil').click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  expect(await page.evaluate(() => window.MJChiffres.courant())).toBeNull();
});

test('Attrape le chiffre : « Au hasard » choisit un chiffre ; quitter en cours de partie n\'enregistre rien ; décompte avant le départ', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 30, compte: 0 });
  await page.locator('.rep-hasard').click();
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.rep-let:not(.rep-vide)')).toHaveCount(13);
  expect((await etat(page)).base).toMatch(/^[0-9]$/);
  await page.locator('#minijeu-retour').click();
  await expect(page.locator('#ecran-minijeux')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ludoaventura-mj-chiffres-records-v1'))).toBeNull();
  expect(await page.evaluate(() => window.MJChiffres.courant())).toBeNull();
});

test('Attrape le chiffre : le décompte 3, 2, 1 précède le départ', async ({ page }) => {
  await ouvrir(page, { duree: 60, delai: 2, compte: 2 });
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.rep-depart')).toBeVisible();
  await expect(page.locator('.rep-let:not(.rep-vide)')).toHaveCount(0);
  await expect(page.locator('.rep-let:not(.rep-vide)')).toHaveCount(13, { timeout: 4000 });
  await expect(page.locator('.rep-depart')).toHaveCount(0);
});

test('Attrape le chiffre : les sosies (6/9, 2/5, 3/8, 1/7…) forment la majorité des chiffres non demandés ; jamais le chiffre demandé', async ({ page }) => {
  await ouvrir(page);
  const r = await page.evaluate(() => {
    const M = window.MJChiffres; let sos = 0; const s = M.sosies('6');
    for (let i = 0; i < 3000; i++) { const x = M.nouvelle('6', false); if (s.indexOf(x.l) >= 0) sos++; if (x.cible || x.l === '6') return { erreur: true }; }
    return { part: sos / 3000, s6: s.join(''), s2: M.sosies('2').join(''), s1: M.sosies('1').join('') };
  });
  expect(r.erreur).toBeUndefined();
  expect(r.part).toBeGreaterThan(0.6);
  expect(r.s6).toContain('9'); expect(r.s2).toContain('5'); expect(r.s1).toContain('7');
});
