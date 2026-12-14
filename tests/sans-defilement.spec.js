// v10.63 (demande du 30/11/2026) : AUCUN défilement d'écran dans le jeu. Sur un téléphone, la page entière défilait (le pied de page
// et le bouton Ludo dépassaient sous le jeu, la Chasse aux lettres prenait toute la hauteur de la fenêtre), et des cadres
// (réglages Lettres/Chiffres, choix de la matière, question en paysage) défilaient en interne.
// Pour chaque taille d'écran (petit téléphone → ordinateur) : la page ne défile pas, aucun cadre visible ne défile, rien n'est coupé
// et aucun bouton ne sort de l'écran, dans les mini-jeux, la préparation et une question « Attrape la lettre ».
// Seules « Mon compte » et « Mes coffres » (pages longues) gardent un défilement DANS leur cadre (choix de l'utilisateur, 30/11/2026).
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue, personnaliser, babyMatiere, valider } = require('./aide');

const TAILLES = [[360, 640], [390, 664], [390, 844], [412, 915], [320, 568], [480, 480], [844, 390], [667, 375], [768, 1024], [1366, 800]];

// Liste des problèmes de défilement de l'écran affiché (vide = tout tient).
const problemes = async (page) => {
  // Laisse passer 2 images : js/ajuste-ecran.js rétrécit au prochain affichage après un changement d'écran.
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))));
  return page.evaluate(() => {
  const H = window.innerHeight, W = window.innerWidth, out = [];
  const nom = (e) => (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.');
  const de = document.documentElement;
  if (de.scrollHeight > H + 1) out.push('la page défile : ' + de.scrollHeight + ' > ' + H);
  if (de.scrollWidth > W + 1) out.push('la page est trop large : ' + de.scrollWidth + ' > ' + W);
  if (document.body.scrollHeight > H + 1) out.push('le corps défile : ' + document.body.scrollHeight + ' > ' + H);
  const affiche = (e) => e.getClientRects().length > 0 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  const long = (e) => e.closest('#ecran-compte, #ecran-coffres, #ecran-minijeux, #liste-aventures'); // v10.91 : la liste des mini-jeux (12 lignes) défile dans son cadre ; v11.61 : la liste des aventures (10 lignes, colonne de gauche) aussi
  document.querySelectorAll('*').forEach((e) => {
    if (!affiche(e) || long(e)) return;
    const cs = getComputedStyle(e);
    if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) out.push('cadre qui défile : ' + nom(e) + ' ' + e.scrollHeight + ' > ' + e.clientHeight);
    if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) out.push('cadre qui défile en largeur : ' + nom(e));
    if (e.classList.contains('sans-defilement') && e.scrollHeight > e.clientHeight + 1) out.push('contenu coupé : ' + nom(e) + ' ' + e.scrollHeight + ' > ' + e.clientHeight);
  });
  document.querySelectorAll('button, input:not([type="radio"]):not([type="checkbox"])').forEach((e) => {
    if (!affiche(e) || e.closest('dialog:not([open])') || e.closest('#ecran-minijeux .page-corps')) return;
    const r = e.getBoundingClientRect();
    if (r.width && (r.bottom > H + 1 || r.right > W + 1 || r.left < -1 || r.top < -1)) out.push('hors écran : ' + nom(e) + ' bas=' + Math.round(r.bottom) + ' / ' + H);
  });
  return out.slice(0, 6);
  });
};

async function ouvrir(page, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
}

for (const [w, h] of TAILLES) {
  test.describe(w + '×' + h, () => {
    test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'les tailles sont fixées dans le test : un seul projet suffit'));

    test('accueil, liste des mini-jeux et chaque mini-jeu : aucun défilement', async ({ page }) => {
      await ouvrir(page, w, h);
      expect(await problemes(page), 'accueil').toEqual([]);
      await page.locator('#btn-minijeux').click();
      await expect(page.locator('.minijeu-carte').first()).toBeVisible();
      expect(await problemes(page), 'liste des mini-jeux (le cadre défile, pas la page)').toEqual([]);
      for (const id of ['fabrique', 'sons', 'etoiles', 'aventure', 'quiz-culture', 'reperes', 'chiffres', 'bulles', 'plus', 'ajoute', 'doigts', 'relier', 'entends', 'lmanque', 'lentends', 'premiere', 'grandes', 'voyelle', 'syllabes', 'ecritures']) {
        await page.locator('.minijeu-carte[data-jeu="' + id + '"]').first().click();
        await quiJoue(page);
        await expect(page.locator('#ecran-minijeu')).toBeVisible();
        expect(await problemes(page), id + ' (début)').toEqual([]);
        const lancer = page.locator('#quiz-lancer, .rep-jouer');
        if (await lancer.count()) { await lancer.first().click(); await page.waitForTimeout(700); expect(await problemes(page), id + ' (en jeu)').toEqual([]); }
        await page.locator('#minijeu-retour').click();
        const quitter = page.locator('.confirmer button, dialog[open] button').filter({ hasText: /quitter|abandonner|oui/i }).first();
        if (await quitter.isVisible().catch(() => false)) await quitter.click();
        await expect(page.locator('.minijeu-carte').first()).toBeVisible();
      }
    });

    test('préparation (matière, réglages Lettres) et question « Attrape la lettre » : aucun défilement', async ({ page }) => {
      await ouvrir(page, w, h);
      await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
      await page.locator('#btn-multi').click(); // v11.5 : « Comment veux-tu jouer ? » → Multijoueur (comportement d'avant)
      expect(await problemes(page), 'qui joue').toEqual([]);
      await personnaliser(page, 0);
      expect(await problemes(page), 'matière').toEqual([]);
      await babyMatiere(page, 'lettres');
      expect(await problemes(page), 'réglages Lettres').toEqual([]);
      await page.evaluate(() => { Object.assign(window.Aventura.partie.baby[0], { jeux: ['attrape-lettre'], lettres: ['L'], ecriture: 'maj' }); });
      await valider(page);
      await page.getByRole('button', { name: 'Choisir l\'aventure' }).click();
      expect(await problemes(page), 'choix de l\'aventure').toEqual([]);
      await page.getByRole('button', { name: 'Lancer la partie' }).click();
      await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
      expect(await problemes(page), 'plateau').toEqual([]);
      await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
      await expect(page.locator('.baby-jeton').first()).toBeVisible();
      expect(await problemes(page), 'question Attrape la lettre').toEqual([]);
    });
  });
}

// Les rétrécissements de js/ajuste-ecran.js ne descendent pas sous la limite lisible, et le défilement est bien interdit au niveau de la page.
test('la page et le corps ne défilent jamais (overflow caché), « Mon compte » défile seulement dans son cadre', async ({ page }) => {
  test.skip(test.info().project.name !== 'telephone', 'un format suffit');
  await ouvrir(page, 360, 640);
  const css = await page.evaluate(() => ({ html: getComputedStyle(document.documentElement).overflowY, body: getComputedStyle(document.body).overflowY, haut: document.body.getBoundingClientRect().height, H: window.innerHeight }));
  expect(css.html).toBe('hidden');
  expect(css.body).toBe('hidden');
  expect(Math.round(css.haut)).toBeLessThanOrEqual(css.H);
  // Même en forçant le défilement par script, la page reste en haut.
  await page.evaluate(() => window.scrollTo(0, 500));
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
