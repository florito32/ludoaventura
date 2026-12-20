// Mini-jeux « Former des phrases » (v11.89, demande du 20/12/2026) : js/mj-phrases.js, un en français et un en anglais.
// La voix dit la phrase (🔊 pour la réécouter), les mots sont en bulles à toucher dans l'ordre ; toucher un mot placé le renvoie ;
// 10 niveaux, 5 phrases par partie, 3 essais par phrase, puis la phrase est montrée ; fin = phrases bien formées et 10 étoiles.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

const JEUX = {
  fr: { id: 'phrases-francais', cat: 'francais', champ: 'mjpf', module: 'MJPhrasesFrancais' },
  en: { id: 'phrases-anglais', cat: 'anglais', champ: 'mjpe', module: 'MJPhrasesAnglais' },
};

async function lancer(page, langue, niveau) {
  const J = JEUX[langue];
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ }
    // Voix simulée (la synthèse vocale du navigateur de test ne parle pas) : Voix.dernier garde le texte demandé.
    const muette = { speak() {}, cancel() {}, getVoices() { return []; }, addEventListener() {}, paused: false };
    Object.defineProperty(window, 'speechSynthesis', { value: muette, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const tuile = page.locator('.mj-ligne[data-cat="' + J.cat + '"] .minijeu-carte[data-jeu="' + J.id + '"]');
  await expect(tuile).toHaveAccessibleName('Former des phrases');
  await tuile.click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Former des phrases');
  await page.locator('input[name="' + J.champ + '-niveau"][value="' + niveau + '"]').check({ force: true });
  await page.locator('#' + J.champ + '-lancer').click();
  await expect(page.locator('.mjf-ecoute')).toBeVisible();
}
const etat = (page, langue) => page.evaluate((m) => { const p = window[m].courant(); return p ? { texte: p.phrases[p.k].texte, mots: p.mots, ordre: p.ordre, pose: p.pose, essais: p.essais } : null; }, JEUX[langue].module);
// Touche les mots d'un texte dans l'ordre (un mot qui revient : la bulle suivante encore libre).
async function former(page, langue, mots) {
  const { ordre, mots: m } = await etat(page, langue), pris = [];
  const posees = (await etat(page, langue)).pose;
  for (const mot of mots) {
    const t = ordre.findIndex((k, i) => m[k] === mot && !pris.includes(i) && !posees.includes(i)); pris.push(t);
    await page.locator('.mjf-bulle[data-t="' + t + '"]').click();
  }
}
const debord = (page) => page.evaluate(() => {
  const w = innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('la page déborde en largeur');
  document.querySelectorAll('.mjf-bulle, .mjf-ecoute, .mjf-suite, .mjf-ligne').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push('hors écran : ' + e.className); });
  return out;
});

for (const langue of ['fr', 'en']) {
  const dit = (page) => page.evaluate(() => window.Voix.dernier);

  test('Former des phrases (' + langue + ') : phrase dite au départ, 🔊 la redit, bulles posées dans l\'ordre, mot placé renvoyé, erreur puis réussite @smoke', async ({ page }) => {
    await lancer(page, langue, 1);
    let x = await etat(page, langue);
    expect(await dit(page)).toBe(x.texte); // dite toute seule au début
    await expect(page.locator('.mjf-bulle[data-t]')).toHaveCount(x.mots.length);
    await expect(page.locator('.mjf-vide')).toHaveCount(1); // la place du mot suivant
    expect(x.ordre.map((k) => x.mots[k]).join(' ')).not.toBe(x.texte); // jamais déjà dans le bon ordre
    expect(await debord(page)).toEqual([]);
    // 🔊 la redit
    await page.evaluate(() => { window.Voix.dernier = ''; });
    await page.locator('.mjf-ecoute').click();
    expect(await dit(page)).toBe(x.texte);
    // Un mot posé, puis renvoyé.
    await former(page, langue, [x.mots[0]]);
    await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveText([x.mots[0]]);
    await expect(page.locator('.mjf-bulle.trou')).toHaveCount(1);
    await page.locator('.mjf-ligne .mjf-bulle').first().click();
    await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveCount(0);
    await expect(page.locator('.mjf-vide')).toHaveCount(1);
    // Phrase 1 : une erreur (mots à l'envers), puis juste.
    const faux = [...x.mots].reverse();
    if (faux.join(' ') !== x.texte) {
      await former(page, langue, faux);
      await expect(page.locator('.mja-retour')).toContainText('réessaie');
      await expect(page.locator('.mjf-essais')).toHaveText('Essais : 2');
      await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveCount(0); // les bulles sont remises
    }
    await former(page, langue, x.mots);
    await expect(page.locator('.mjf-ligne.juste')).toBeVisible();
    await expect(page.locator('.mja-retour')).toContainText('Bravo');
    await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveText(x.texte.split(' ')); // la phrase est montrée dans la ligne (et lue par les lecteurs d'écran)
    await expect(page.locator('.mjf-bulle[data-t]')).toHaveCount(0); // plus de bulles : la place sert au message
    await page.locator('.mjf-suite').click();
    await expect(page.locator('.mjf-num')).toHaveText('Phrase 2 / 5');
  });

  test('Former des phrases (' + langue + ') : 3 erreurs → la phrase est montrée ; score 4 / 5 et 10 étoiles', async ({ page }) => {
    await lancer(page, langue, 2);
    // Phrase 1 : 3 erreurs.
    for (let e = 0; e < 3; e++) {
      const x = await etat(page, langue);
      const faux = [...x.mots].reverse();
      if (faux.join(' ') === x.texte) faux.push(faux.shift()); // palindrome de mots : on décale
      await former(page, langue, faux);
      if (e < 2) await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveCount(0);
    }
    await expect(page.locator('.mjf-ligne.montre')).toBeVisible();
    await expect(page.locator('.mja-retour')).toContainText('Voici la bonne phrase');
    await expect(page.locator('.mjf-ligne .mjf-bulle')).toHaveText((await page.evaluate(() => window.Voix.dernier)).split(' '));
    await page.locator('.mjf-suite').click();
    for (let k = 2; k <= 5; k++) {
      await expect(page.locator('.mjf-num')).toHaveText('Phrase ' + k + ' / 5');
      const y = await etat(page, langue);
      await former(page, langue, y.texte.split(' '));
      await page.locator('.mjf-suite').click();
    }
    await expect(page.locator('.quiz-score')).toHaveText('4 / 5');
    await expect(page.locator('.fin-gain')).toContainText('+10');
  });

  test('Former des phrases (' + langue + ') : le niveau 10 (phrases les plus longues) ne déborde pas, toutes les phrases se forment @smoke', async ({ page }) => {
    await lancer(page, langue, 10);
    for (let k = 1; k <= 5; k++) {
      const x = await etat(page, langue);
      expect(await debord(page), 'phrase ' + k).toEqual([]);
      await former(page, langue, x.texte.split(' '));
      await expect(page.locator('.mjf-ligne.juste')).toBeVisible();
      expect(await debord(page), 'phrase ' + k + ' réussie').toEqual([]);
      // Le bouton pour continuer reste dans l'écran visible (pas de défilement de la page).
      const bas = await page.locator('.mjf-suite').evaluate((e) => e.getBoundingClientRect().bottom);
      expect(bas, 'bouton suivant').toBeLessThanOrEqual(await page.evaluate(() => innerHeight) + 1);
      await page.locator('.mjf-suite').click();
    }
    await expect(page.locator('.quiz-score')).toHaveText('5 / 5');
  });
}

test('Former des phrases : le choix du niveau donne le nombre de mots', async ({ page }) => {
  await lancer(page, 'fr', 3);
  await page.locator('.mjf-ecoute').waitFor();
  const n = await page.evaluate(() => window.MJPhrasesFrancais.courant().phrases.map((p) => p.texte.split(' ').length));
  expect(n.every((x) => x === 5)).toBe(true); // niveau 3 : 5 mots
});

test.describe('banques de phrases', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));
  test('français : 12 phrases par niveau, longueur croissante, ponctuation finale, sans doublon', async ({ page }) => {
    await rapide(page);
    await page.goto('./');
    const r = await page.evaluate(() => window.MJPhrasesDonnees.FR.map((l) => ({ n: l.length, mots: l.map((t) => t.split(' ').length), fin: l.every((t) => /[.?!]$/.test(t)), maj: l.every((t) => /^[A-ZÀ-Ý]/.test(t)), uniques: new Set(l).size === l.length })));
    expect(r).toHaveLength(10);
    let avant = 0;
    for (const [i, l] of r.entries()) {
      expect(l.n, 'niveau ' + (i + 1)).toBe(12);
      expect(l.fin && l.maj && l.uniques, 'niveau ' + (i + 1)).toBe(true);
      const moy = l.mots.reduce((a, b) => a + b, 0) / l.n;
      expect(moy, 'niveau ' + (i + 1)).toBeGreaterThan(avant);
      avant = moy;
    }
    expect(Math.min(...r[0].mots)).toBe(3);
    expect(Math.max(...r[9].mots)).toBeGreaterThanOrEqual(13);
  });
  test('anglais : au moins 8 phrases par niveau, toutes tirées de l\'Aventure', async ({ page }) => {
    await rapide(page);
    await page.goto('./');
    const r = await page.evaluate(() => {
      const tous = new Set(window.AnglaisPhrases.PHRASES.map((e) => e[2]));
      return Array.from({ length: 10 }, (_, i) => window.MJPhrasesDonnees.phrasesAnglais(i + 1).map((p) => p.texte)).map((l) => ({ n: l.length, dansAventure: l.every((t) => tous.has(t)) }));
    });
    for (const [i, l] of r.entries()) { expect(l.n, 'niveau ' + (i + 1)).toBeGreaterThanOrEqual(8); expect(l.dansAventure).toBe(true); }
  });
});
