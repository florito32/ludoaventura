// v11.87 (demande du 19/12/2026) : dans les aventures (multiplications, additions, sons, capitales), une caisse est jugée par rapport au but
// AFFICHÉ quand on la casse. Avant : après la bonne caisse, le but changeait mais les caisses de l'ancienne série (devant la barrière)
// gardaient leur « juste / fausse » calculé pour l'ancien but : une bonne réponse au nouveau but était refusée.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function accueil(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
}
async function ouvrir(page, nom) {
  if (await page.locator('#btn-minijeux').isVisible()) await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte', { hasText: nom }).first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText(nom);
}
const jeu = (page) => page.evaluate(() => window.__mjAventure.etat());
async function frapper(page, i, fait) {
  await page.evaluate((n) => window.__mjAventure.placerSous(n), i);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('Space');
  await expect.poll(fait, { timeout: 4000 }).toBe(true);
  await page.keyboard.up('Space');
}

test('Multiplications : une caisse de l\'ancienne série, bonne pour le NOUVEAU but affiché, est validée (+1, aucun cœur perdu) @smoke', async ({ page }) => {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  await ouvrir(page, 'Aventure des multiplications');
  await page.locator('.mj-aventure [data-table="6"]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  // 1. On casse la bonne caisse : le but change aussitôt.
  let s = await jeu(page);
  const iBonne = s.caisses.findIndex((b) => b.correct && !b.broken && b.etage === 1), ancien = s.cible;
  await frapper(page, iBonne, async () => (await jeu(page)).score === 1);
  s = await jeu(page);
  expect(s.manche).toBe(1);
  // 2. La caisse juste après est une caisse de l'ancienne série ; on lui donne le calcul du nouveau but (cible × 1).
  const iSuivante = iBonne + 1;
  expect(s.caisses[iSuivante].broken).toBe(false);
  expect(s.caisses[iSuivante].x).toBeLessThan(s.barriere.x);
  await page.evaluate(([i, cible]) => window.__mjAventure.donnerCaisse(i, { a: cible, b: 1, label: cible + '×1', sens: cible + ' × 1 = ' + cible }), [iSuivante, s.cible]);
  expect((await jeu(page)).caisses[iSuivante].correct).toBe(true);   // jugée sur le but affiché
  await frapper(page, iSuivante, async () => (await jeu(page)).score === 2);
  await expect(page.locator('[data-coeurs] .perdu')).toHaveCount(0);
  // 3. Et une caisse qui ne donne PAS le but affiché reste fausse (un cœur perdu), même si elle était « bonne » pour l'ancien but.
  s = await jeu(page);
  const iFausse = s.caisses.findIndex((b, i) => i > iSuivante && !b.broken && b.etage === 1 && b.x < s.barriere.x);
  if (iFausse >= 0) {
    await page.evaluate(([i, ancienBut]) => window.__mjAventure.donnerCaisse(i, { a: ancienBut, b: 1, label: ancienBut + '×1', sens: ancienBut + ' × 1 = ' + ancienBut }), [iFausse, ancien]);
    if (s.cible !== ancien) {
      expect((await jeu(page)).caisses[iFausse].correct).toBe(false);
      await frapper(page, iFausse, async () => (await jeu(page)).caisses[iFausse].broken);
      await expect(page.locator('[data-coeurs] .perdu')).toHaveCount(1);
    }
  }
  expect(erreurs).toEqual([]);
});

test('Les 4 modes jugent une caisse selon le but donné (multiplications, additions, sons, capitales)', async ({ page }) => {
  await accueil(page);
  const r = await page.evaluate(() => {
    const M = window.MJAventureModes, P = window.Phonemes, G = window.Geographie, out = {};
    out.mult = [M.mult.juger({ a: 3, b: 4 }, { val: 12 }), M.mult.juger({ a: 3, b: 4 }, { val: 7 })];
    out.add = [M.add.juger({ a: 3, b: 4 }, { val: 7 }), M.add.juger({ a: 3, b: 4 }, { val: 12 })];
    const mot = P.MOTS.map(P.lireMot).find((m) => m.sons.length > 1), autre = P.TOUS_SONS.find((id) => mot.sons.indexOf(id) < 0);
    out.sons = [M.sons.juger({ mot: mot.mot }, { val: mot.sons[0] }), M.sons.juger({ mot: mot.mot }, { val: autre })];
    const pays = G.MONDE.filter((p) => p[2] && p[2] !== '-'), a = pays[0], b = pays[1];
    const info = (p) => ({ val: p[0], pays: { nom: p[1].split('|')[0], cap: p[2].split('|')[0] } });
    out.cap = [M.cap.juger({ label: a[2].split('|')[0] }, info(a)), M.cap.juger({ label: a[2].split('|')[0] }, info(b))];
    return out;
  });
  for (const k of ['mult', 'add', 'sons', 'cap']) expect(r[k], k).toEqual([true, false]);
});
