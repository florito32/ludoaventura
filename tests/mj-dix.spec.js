// Mini-jeux « partie de 10 » (v11.94, demande du 26/12/2026) : js/mj-dix.js et js/mj-dix-contenu.js.
// 10 niveaux, 10 questions, 3 cœurs.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function lancer(page, J, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await page.locator('.mj-ligne[data-cat="' + J.cat + '"] .minijeu-carte[data-jeu="' + J.id + '"]').click();
  await quiJoue(page);
  await page.locator('input[name="' + J.champ + '-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#' + J.champ + '-lancer').click();
  await expect(page.locator('.mjd-num')).toHaveText('0 / 10');
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjd button').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push('hors écran : ' + e.textContent); });
  return out;
});
// Jeu à choix : la bonne réponse est lue dans la partie en cours (window.<module>.courant().question).
async function jouerChoix(page, J) {
  await lancer(page, J, 9);
  expect(await debord(page)).toEqual([]);
  for (let k = 0; k < 10; k++) {
    await expect(page.locator('.mjd-panier.juste, .mjd-panier.faux')).toHaveCount(0);
    const bon = await page.evaluate((m) => window[m].courant().question.bon, J.module);
    const n = await page.locator('.mjd-panier').count();
    await page.locator('.mjd-panier[data-i="' + (k === 0 ? (bon + 1) % n : bon) + '"]').click();
    if (k === 0) { await expect(page.locator('.mja-retour')).toContainText('La bonne réponse'); await expect(page.locator('.mj-coeurs')).toHaveAttribute('aria-label', '2 vies sur 3'); }
    await expect(page.locator('.mjd-num')).toHaveText(k + 1 + ' / 10');
  }
  await expect(page.locator('.quiz-score')).toHaveText('9 / 10');
}
async function verifierChoix(page, J) {
  await page.goto('./');
  const pb = await page.evaluate((m) => {
    const out = [];
    for (let n = 1; n <= 10; n++) for (let e = 0; e < 40; e++) {
      const l = window[m].questions(n);
      if (l.length !== 10) out.push('niveau ' + n + ' : ' + l.length + ' questions');
      l.forEach((q) => {
        const c = q.choix.map((x) => x.picto || x);
        if (q.choix.some((x) => x.picto && !x.alt)) out.push('image sans texte');
        if (c.length < 2 || new Set(c).size !== c.length || q.bon < 0 || c.some((x) => !x || /undefined/.test(x))) out.push('niveau ' + n + ' : ' + q.consigne + ' ' + q.phrase + ' ' + c);
      });
    }
    return [...new Set(out)].slice(0, 10);
  }, J.module);
  expect(pb).toEqual([]);
}
const mot = (page, cote, i) => page.locator('.mjd-mot[data-cote="' + cote + '"][data-i="' + i + '"]');

for (const J of [
  { id: 'homophones-francais', cat: 'francais', champ: 'mjho', module: 'MJHomophones' },
  { id: 'ecoute-anglais', cat: 'anglais', champ: 'mjet', module: 'MJEcouteTouche' },
  { id: 'train-francais', cat: 'francais', champ: 'mjtr', module: 'MJTrainFr' },
  { id: 'train-anglais', cat: 'anglais', champ: 'mjtn', module: 'MJTrainEn' },
]) {
  test(J.id + ' : 10 questions, une erreur montre la bonne réponse @smoke', async ({ page }) => {
    await jouerChoix(page, J);
  });
  test(J.id + ' : les 10 niveaux ont 10 questions à réponse unique', async ({ page }) => {
    await verifierChoix(page, J);
  });
}

for (const J of [
  { id: 'trier-francais', cat: 'francais', champ: 'mjtf', module: 'MJTrierFr' },
  { id: 'trier-anglais', cat: 'anglais', champ: 'mjte', module: 'MJTrierEn' },
]) {
  test(J.id + ' : erreur = cœur en moins et mot suivant ; 10 mots = fin @smoke', async ({ page }) => {
    await lancer(page, J, 8);
    expect(await debord(page)).toEqual([]);
    for (let k = 0; k < 10; k++) {
      await expect(page.locator('.mjd-panier.juste, .mjd-panier.faux')).toHaveCount(0);
      const mot = await page.locator('.mjd-vedette').textContent();
      const q = await page.evaluate(({ m, mot }) => { const l = window[m].courant(); return { faites: l.faites, mot }; }, { m: J.module, mot });
      expect(q.faites).toBe(k);
      // la bonne réponse se lit dans les données du jeu
      const bon = await page.evaluate(({ m, mot }) => {
        for (let e = 0; e < 200; e++) { const t = window[m].questions(8).find((x) => x.mot === mot); if (t) return t.bon; }
        return null;
      }, { m: J.module, mot });
      await page.locator('.mjd-panier[data-i="' + (k === 0 ? (bon + 1) % 2 : bon) + '"]').click();
      if (k === 0) await expect(page.locator('.mj-coeurs')).toHaveAttribute('aria-label', '2 vies sur 3');
      await expect(page.locator('.mjd-num')).toHaveText(k + 1 + ' / 10');
    }
    await expect(page.locator('.quiz-score')).toHaveText('9 / 10');
  });

  test(J.id + ' : les 10 niveaux ont 10 mots différents, chacun dans un seul panier', async ({ page }) => {
    await page.goto('./');
    const pb = await page.evaluate((m) => {
      const out = [];
      for (let n = 1; n <= 10; n++) {
        const vu = {};
        for (let e = 0; e < 60; e++) {
          const l = window[m].questions(n);
          if (l.length !== 10 || new Set(l.map((q) => q.mot)).size !== 10) out.push('niveau ' + n + ' : ' + l.map((q) => q.mot));
          l.forEach((q) => { const c = q.consigne + q.bon; if (vu[q.mot] !== undefined && vu[q.mot] !== c && q.paniers.length === 3) out.push('deux paniers : ' + q.mot); if (q.paniers.length === 3) vu[q.mot] = c; });
        }
      }
      return [...new Set(out)];
    }, J.module);
    expect(pb).toEqual([]);
  });
}

for (const J of [
  { id: 'contraires-francais', cat: 'francais', champ: 'mjco', module: 'MJContraires' },
  { id: 'opposites-anglais', cat: 'anglais', champ: 'mjop', module: 'MJOpposites' },
]) {
  test(J.id + ' : une erreur retire un cœur, 10 paires reliées = gagné @smoke', async ({ page }) => {
    await lancer(page, J, 10);
    expect(await debord(page)).toEqual([]);
    await mot(page, 0, 0).click();
    await mot(page, 1, 1).click();
    await expect(page.locator('.mj-coeurs')).toHaveAttribute('aria-label', '2 vies sur 3');
    for (let planche = 0; planche < 2; planche++) {
      for (let i = 0; i < 5; i++) { await mot(page, 0, i).click(); await mot(page, 1, i).click(); }
      if (!planche) await expect(page.locator('.mjd-mot.juste')).toHaveCount(0); // la 2e planche arrive
    }
    await expect(page.locator('.quiz-score')).toHaveText('10 / 10');
    await expect(page.locator('.minijeu-bravo')).toContainText('Bravo');
  });

  test(J.id + ' : 3 erreurs = perdu ; chaque niveau a 10 paires sans mot en double', async ({ page }) => {
    await lancer(page, J, 1);
    for (let k = 0; k < 3; k++) { await mot(page, 0, 0).click(); await mot(page, 1, 1).click(); }
    await expect(page.locator('.minijeu-bravo')).toContainText('Dommage');
    const pb = await page.evaluate((m) => {
      const out = [];
      for (let n = 1; n <= 10; n++) for (let essai = 0; essai < 30; essai++) {
        const pl = window[m].questions(n);
        if (pl.reduce((t, p) => t + p.paires.length, 0) !== 10) out.push('niveau ' + n + ' : pas 10 paires');
        pl.forEach((p) => { const mots = p.paires.flat(); if (new Set(mots).size !== mots.length) out.push('niveau ' + n + ' : doublon ' + mots); });
      }
      return [...new Set(out)];
    }, J.module);
    expect(pb).toEqual([]);
  });
}
