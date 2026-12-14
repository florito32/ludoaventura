// Mini-jeu « Mots mêlés » en anglais (v11.51, demandes du 12/12/2026, backlog ligne 765 ; v11.52, demande du 13/12/2026) : js/mj-meles-anglais.js.
// Grille selon le niveau (1-4 : 5 × 5 et 3 mots ; 5-8 : 6 × 6 et 4 mots ; 9-10 : 6 × 8 et 5 mots) ; toucher une image dit le mot ; chaque mot suit un chemin libre de cases voisines (ligne, colonne, diagonale, changements de
// sens), jamais deux fois la même case ; liste en images (sinon mot français). Tracé : appuyer, glisser de lettre en lettre, lâcher
// (souris et doigt) ; revenir en arrière efface la dernière lettre ; clavier : Entrée lettre après lettre. Fin : temps et 10 étoiles.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

// Taille attendue de la grille et nombre de mots, selon le niveau (demande du 13/12/2026, choix « Progressif »).
const attendu = (n) => (n <= 4 ? { cols: 5, lignes: 5, nb: 3 } : n <= 8 ? { cols: 6, lignes: 6, nb: 4 } : { cols: 6, lignes: 8, nb: 5 });
async function lancer(page, niveau) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="anglais"] .minijeu-carte[data-jeu="meles-anglais"]');
  await expect(tuile).toHaveAccessibleName('Mots mêlés');
  await expect(page.locator('.mj-ligne[data-cat="anglais"] .minijeu-case:has([data-jeu="meles-anglais"]) .minijeu-langue')).toHaveCount(1);
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Mots mêlés');
  await page.locator('input[name="mjx-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#mjx-lancer').click();
  const a = attendu(niveau);
  await expect(page.locator('.mjx-case')).toHaveCount(a.cols * a.lignes);
}
const mots = (page) => page.evaluate(() => window.MJMelesAnglais.courant().g.mots.map((w) => ({ en: w.mot.en, cases: w.cases })));
const centre = async (page, k) => { const b = await page.locator('.mjx-case[data-k="' + k + '"]').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
// Trace un chemin à la souris : appuyer sur la première case, glisser par le centre de chaque case (avec des points intermédiaires), lâcher.
async function tracer(page, cases) {
  const p0 = await centre(page, cases[0]);
  await page.mouse.move(p0.x, p0.y); await page.mouse.down();
  for (const k of cases.slice(1)) { const p = await centre(page, k); await page.mouse.move(p.x, p.y, { steps: 6 }); }
  await page.mouse.up();
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, h = innerHeight, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjx-case, .mjx-mot').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) out.push('hors écran : ' + e.className); });
  const g = document.querySelector('.mjx-grille').getBoundingClientRect(); if (g.width < 200) out.push('grille trop petite : ' + g.width);
  return out;
});

test('Mots mêlés : grilles valides (chemins de cases voisines, sans case répétée ni partagée, lettres du mot), dont des chemins qui tournent', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  await page.waitForFunction(() => window.AnglaisVocabulaire && window.MJMelesAnglais);
  const r = await page.evaluate(() => {
    const M = window.MJMelesAnglais, out = []; let tournants = 0, total = 0;
    for (const n of [1, 4, 5, 8, 9, 10]) for (let i = 0; i < 20; i++) {
      const g = M.grille(n); if (!g) { out.push('pas de grille au niveau ' + n); continue; }
      const r = M.reglages(n);
      if (g.cols !== r.cols || g.lignes !== r.lignes) out.push('taille de grille ' + g.cols + 'x' + g.lignes + ' au niveau ' + n);
      if (g.mots.length !== r.nb) out.push('nombre de mots ' + g.mots.length + ' au niveau ' + n);
      const vues = new Set();
      g.mots.forEach((w) => {
        total++;
        if (w.cases.length !== w.mot.en.length) out.push('longueur ' + w.mot.en);
        if (new Set(w.cases).size !== w.cases.length) out.push('case répétée ' + w.mot.en);
        w.cases.forEach((k, j) => { if (vues.has(k)) out.push('case partagée'); vues.add(k); if (g.lettres[k] !== w.mot.en[j]) out.push('lettre ' + w.mot.en); if (j && !M.voisin(w.cases[j - 1], k, g)) out.push('pas voisines ' + w.mot.en); });
        const d = w.cases.slice(1).map((k, j) => k - w.cases[j]); if (new Set(d).size > 1) tournants++;
      });
      if (g.lettres.length !== g.cols * g.lignes || g.lettres.some((l) => !/^[a-z]$/.test(l))) out.push('lettres de la grille');
    }
    return { out, part: tournants / total };
  });
  expect(r.out).toEqual([]);
  const tailles = await page.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => { const r = window.MJMelesAnglais.reglages(n); return r.cols + 'x' + r.lignes; }));
  // demande du 13/12/2026 ; v11.59 (14/12/2026) : colonnes et lignes inversées (8 × 6) quand l'écran est plus large que haut
  const large = await page.evaluate(() => window.matchMedia('(min-aspect-ratio: 5/4)').matches);
  const grande = large ? '8x6' : '6x8';
  expect(tailles).toEqual(['5x5', '5x5', '5x5', '5x5', '6x6', '6x6', '6x6', '6x6', grande, grande]);
  expect(r.part).toBeGreaterThan(0.5); // la plupart des mots changent de direction en chemin
  // Liste en images : niveaux 1 à 4, tous les mots ont une image.
  const img = await page.evaluate(() => [1, 4].map((n) => Array.from({ length: 10 }, () => window.MJMelesAnglais.grille(n).mots.every((w) => w.mot.picto)).every(Boolean)));
  expect(img).toEqual([true, true]);
});

test('Mots mêlés : tracé à la souris (glisser), retour en arrière, mauvais tracé effacé, tous les mots trouvés, temps et 10 étoiles @smoke', async ({ page }) => {
  await lancer(page, 1);
  expect(await debord(page)).toEqual([]);
  await expect(page.locator('.mjx-mot')).toHaveCount(3);
  const l = await mots(page);
  // Un aller-retour : on glisse une case de trop puis on revient, le mot reste juste.
  const w = l[0], k0 = w.cases[0];
  const p0 = await centre(page, k0); await page.mouse.move(p0.x, p0.y); await page.mouse.down();
  for (const k of w.cases.slice(1)) { const p = await centre(page, k); await page.mouse.move(p.x, p.y, { steps: 6 }); }
  await expect(page.locator('.mjx-case.choisie')).toHaveCount(w.cases.length); // les lettres s'allument au passage
  const extra = await page.evaluate((c) => { const M = window.MJMelesAnglais, g = M.courant().g; for (let k = 0; k < g.cols * g.lignes; k++) if (!c.includes(k) && M.voisin(c[c.length - 1], k, g)) return k; return -1; }, w.cases);
  if (extra >= 0) {
    const pe = await centre(page, extra); await page.mouse.move(pe.x, pe.y, { steps: 6 });
    await expect(page.locator('.mjx-case.choisie')).toHaveCount(w.cases.length + 1);
    const pl = await centre(page, w.cases[w.cases.length - 1]); await page.mouse.move(pl.x, pl.y, { steps: 6 });
    await expect(page.locator('.mjx-case.choisie')).toHaveCount(w.cases.length);
  }
  await page.mouse.up();
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  await expect(page.locator('.mjx-mot.trouve .mjx-en')).toHaveText(w.en);
  // Un mauvais tracé (le mot suivant à moitié) : rien n'est trouvé et le tracé s'efface.
  await tracer(page, l[1].cases.slice(0, 2));
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  await expect(page.locator('.mjx-case.choisie')).toHaveCount(0);
  for (const x of l.slice(1)) await tracer(page, x.cases);
  await expect(page.locator('.mjx-trouves')).toHaveText('3');
  await expect(page.locator('.quiz-score')).toContainText(' s', { timeout: 5000 });
  await expect(page.locator('.fin-gain')).toContainText('+10');
});

test('Mots mêlés : tracé au doigt (écran tactile) d’une case à l’autre sans lever le doigt', async ({ page, browserName }, info) => {
  test.skip(!info.project.use.hasTouch && !info.project.use.isMobile, 'écran tactile seulement');
  await lancer(page, 1);
  const w = (await mots(page))[0];
  const cdp = await page.context().newCDPSession(page);
  const pts = []; for (const k of w.cases) pts.push(await centre(page, k));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pts[0]] });
  for (let i = 1; i < pts.length; i++) for (let s = 1; s <= 5; s++) {
    const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * s / 5, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * s / 5;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await expect(page.locator('.mjx-case.choisie')).toHaveCount(w.cases.length);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollTop || document.scrollingElement.scrollTop)).toBe(0); // le geste ne fait pas défiler la page
});

test('Mots mêlés : au clavier (Entrée lettre après lettre) et niveau 10 sans débordement', async ({ page }) => {
  await lancer(page, 10);
  expect(await debord(page)).toEqual([]);
  const w = (await mots(page))[0];
  for (const k of w.cases) await page.locator('.mjx-case[data-k="' + k + '"]').press('Enter');
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
});

// Demande du 13/12/2026 : la taille de la grille suit le niveau (1-4 : 5 × 5, 5-8 : 6 × 6, 9-10 : 6 × 8), sans débordement sur les 4 formats.
for (const [niveau, cols0, lignes0, nb] of [[4, 5, 5, 3], [5, 6, 6, 4], [8, 6, 6, 4], [9, 6, 8, 5]]) {
  test('Mots mêlés : niveau ' + niveau + ' → grille ' + cols0 + ' × ' + lignes0 + ' (8 × 6 en paysage), ' + nb + ' mots, sans débordement', async ({ page }) => {
    await lancer(page, niveau);
    const large = await page.evaluate(() => window.matchMedia('(min-aspect-ratio: 5/4)').matches);
    const [cols, lignes] = niveau === 9 && large ? [lignes0, cols0] : [cols0, lignes0];
    await expect(page.locator('.mjx-case')).toHaveCount(cols * lignes);
    await expect(page.locator('.mjx-mot')).toHaveCount(nb);
    await expect(page.locator('.mjx-grille')).toHaveClass(new RegExp('mjx-g' + cols + 'x' + lignes));
    await expect(page.locator('.mjx-grille')).toHaveAttribute('aria-label', 'Grille de lettres, ' + cols + ' colonnes et ' + lignes + ' lignes');
    expect(await debord(page)).toEqual([]);
    // Les cases restent carrées et la grille a bien le bon nombre de colonnes.
    const m = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.mjx-case')).map((e) => e.getBoundingClientRect()); const xs = new Set(b.map((r) => Math.round(r.left))); return { colonnes: xs.size, carre: Math.abs(b[0].width - b[0].height) < 1.5 }; });
    expect(m).toEqual({ colonnes: cols, carre: true });
    // Un mot tracé dans cette grille est bien trouvé.
    const w = (await mots(page))[0];
    await tracer(page, w.cases);
    await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  });
}

// Demande du 13/12/2026 : toucher l'image d'un mot de la liste dit le mot en anglais (trouvé ou non).
test('Mots mêlés : toucher une image de la liste dit le mot anglais (voix), même pour un mot déjà trouvé', async ({ page }) => {
  await lancer(page, 1);
  await page.evaluate(() => { window.__dits = []; window.Voix.direAnglais = (t) => { window.__dits.push(t); return true; }; });
  const l = await mots(page);
  const boutons = page.locator('.mjx-dire');
  await expect(boutons).toHaveCount(3);
  await expect(boutons.first()).toHaveAccessibleName(/^Écouter le mot : /);
  const ordre = await page.evaluate(() => window.MJMelesAnglais.courant().g.mots.map((w) => w.mot.en));
  for (let i = 0; i < 3; i++) await boutons.nth(i).click();
  expect(await page.evaluate(() => window.__dits)).toEqual(ordre);
  // Le mot n'est pas écrit dans la liste tant qu'il n'est pas trouvé : l'écouter ne le révèle pas.
  await expect(page.locator('.mjx-mot .mjx-en').first()).toHaveText('');
  // Un mot trouvé : l'image se touche encore, et la voix dit le mot une seule fois par clic.
  await tracer(page, l[0].cases);
  await expect(page.locator('.mjx-mot.trouve')).toHaveCount(1);
  await page.evaluate(() => { window.__dits = []; });
  await boutons.nth(0).click();
  expect(await page.evaluate(() => window.__dits)).toEqual([ordre[0]]);
  expect(await debord(page)).toEqual([]);
});
