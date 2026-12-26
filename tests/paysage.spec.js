// Paysage imposé sur téléphone et tablette (demande du 13/12/2026, js/paysage.js + css/site.css « Paysage imposé »).
// Choix de la page de test « mode paysage » v1.0 : proposition A (plateau à gauche qui remplit sa colonne, parchemin à droite,
// Menu dans le parchemin), « Tourne ton téléphone » quand un écran tactile est tenu debout, fenêtre « Joue en grand ! » au lancement.
// Ordinateur inchangé. Ces tests créent leurs propres écrans : ils tournent une seule fois (format « ordinateur »).
const { test, expect, sansFenetre } = require('./base');
const { lancerPartie } = require('./aide');

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'ordinateur', 'écrans créés par le test : un seul passage suffit'); });

async function ecran(browser, { width, height, tactile = true, plein = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: tactile, hasTouch: tactile,
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'ludo-vu', value: '1' }] }] } });
  await sansFenetre(ctx);
  await ctx.addInitScript(() => { window.AVENTURA_TESTS_TOURNE = true; }); // message « Tourne ton téléphone » actif (tests/base.js)
  if (plein) await ctx.addInitScript(() => { window.AVENTURA_PLEIN_ECRAN = true; });
  return ctx;
}

test('téléphone tenu debout : seul « Tourne ton téléphone » se voit, dès l’accueil ; tourné, le jeu revient', async ({ browser }) => {
  const ctx = await ecran(browser, { width: 412, height: 839 });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Tourne ton téléphone' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeHidden();
  // Le message couvre tout l'écran.
  const b = await page.locator('#tourne-ecran').boundingBox();
  expect(b.width).toBeGreaterThanOrEqual(411); expect(b.height).toBeGreaterThanOrEqual(838);
  // Une fenêtre (dialog) ouverte reste cachée elle aussi.
  await page.evaluate(() => document.getElementById('dlg-plein').showModal());
  await expect(page.locator('#dlg-plein')).toBeHidden();
  await page.evaluate(() => document.getElementById('dlg-plein').close());
  // Le joueur tourne son téléphone.
  await page.setViewportSize({ width: 839, height: 412 });
  await expect(page.locator('#tourne-ecran')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
  await ctx.close();
});

test('tablette debout : message aussi ; ordinateur étroit et téléphone carré : pas de message', async ({ browser }) => {
  for (const [w, h, tactile, message] of [[712, 1138, true, true], [500, 900, false, false], [480, 480, true, false]]) {
    const ctx = await ecran(browser, { width: w, height: h, tactile });
    const page = await ctx.newPage();
    await page.goto('./');
    if (message) await expect(page.locator('#tourne-ecran')).toBeVisible();
    else {
      await expect(page.locator('#tourne-ecran')).toBeHidden();
      await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
    }
    await ctx.close();
  }
});

for (const [w, h] of [[844, 390], [667, 375], [863, 360], [1138, 712]]) {
  test(`plateau en paysage tactile ${w}×${h} : plateau à gauche, parchemin à droite, Menu dedans, la question tient`, async ({ browser }) => {
    const ctx = await ecran(browser, { width: w, height: h });
    const page = await ctx.newPage();
    await lancerPartie(page, { joueurs: 2 });
    const pl = await page.locator('#plateau').boundingBox();
    const pan = await page.locator('.panneau').boundingBox();
    expect(pan.x).toBeGreaterThan(w * .55); // parchemin à droite (38 %)
    expect(pan.width).toBeGreaterThan(w * .34); expect(pan.width).toBeLessThan(w * .42);
    expect(pan.height).toBeGreaterThan(h * .9); // sur toute la hauteur (marges de 3 px)
    // Le plateau remplit sa colonne en largeur (rogné de 6 % au plus de chaque côté).
    const visible = Math.min(pl.x + pl.width, pan.x) - Math.max(pl.x, 0);
    expect(visible).toBeGreaterThan((pan.x - 6) * .97);
    // Menu dans le parchemin, à droite de « À … de jouer ».
    await expect(page.locator('.tour-joueur #btn-menu')).toBeVisible();
    // Rien ne dépasse de l'écran.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    // La première question : plateau toujours visible à côté, pas de plein écran, l'encadré ne s'élargit pas, « OK » visible.
    await page.getByRole('button', { name: 'Première question' }).click();
    await expect(page.locator('#reponse-joueur')).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/question-plein/);
    await expect(page.locator('#plateau')).toBeVisible();
    await expect(page.locator('.table')).not.toHaveClass(/tour-monte/);
    const ok = await page.locator('#btn-valider-reponse').boundingBox();
    expect(ok.y + ok.height).toBeLessThanOrEqual(h);
    // Le Menu s'ouvre depuis le parchemin.
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('heading', { name: 'Menu' })).toBeVisible();
    await ctx.close();
  });
}

test('ordinateur : plateau et Menu comme avant (Menu sur le plateau), pas de fenêtre « Joue en grand ! »', async ({ browser }) => {
  const ctx = await ecran(browser, { width: 1366, height: 800, tactile: false, plein: true });
  const page = await ctx.newPage();
  await lancerPartie(page, { joueurs: 2 });
  await expect(page.locator('.plateau-outils #btn-menu')).toBeVisible();
  await expect(page.locator('#dlg-plein')).toBeHidden();
  await ctx.close();
});

test('tactile en paysage : « Joue en grand ! » à l’ouverture ; « Plus tard » la ferme', async ({ browser }) => {
  const ctx = await ecran(browser, { width: 844, height: 390, plein: true });
  const page = await ctx.newPage();
  await page.goto('./');
  const dlg = page.getByRole('dialog', { name: 'Joue en grand !' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: 'Plus tard' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: 'Commencer l\'aventure' })).toBeVisible();
  // « Plein écran » ferme aussi la fenêtre (le navigateur passe en plein écran s'il le permet).
  await page.evaluate(() => window.Paysage.inviter());
  await dlg.getByRole('button', { name: 'Plein écran' }).click();
  await expect(dlg).toBeHidden();
  await ctx.close();
});

// Demande du 15/12/2026 : sur un téléphone en paysage avec une grande taille de texte, les boutons touchaient le bas du parchemin.
test('« Joue en grand ! » : les boutons gardent une marge sous eux, même bas d’écran et gros texte', async ({ browser }) => {
  for (const [width, height] of [[740, 280], [920, 300], [844, 390]]) {
    const ctx = await ecran(browser, { width, height, plein: true });
    await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '130%'; }));
    const page = await ctx.newPage();
    await page.goto('./');
    await expect(page.locator('#dlg-plein')).toBeVisible();
    const m = await page.evaluate(() => {
      const d = document.getElementById('dlg-plein');
      return { marge: d.getBoundingClientRect().bottom - d.querySelector('.fin-actions').getBoundingClientRect().bottom,
        deborde: d.scrollHeight - d.clientHeight, bas: d.getBoundingClientRect().bottom };
    });
    expect(m.deborde, `${width}×${height} : rien ne dépasse`).toBeLessThanOrEqual(1);
    expect(m.marge, `${width}×${height} : marge sous les boutons`).toBeGreaterThanOrEqual(18);
    expect(m.bas, `${width}×${height} : fenêtre dans l'écran`).toBeLessThanOrEqual(height);
    await ctx.close();
  }
});

test('téléphone en paysage 863×360 : 4 joueurs et les réglages Mathématiques « Expert » tiennent sans défiler', async ({ browser }) => {
  const { creerJoueurs, rapide, valider, cocher } = require('./aide');
  const ctx = await ecran(browser, { width: 863, height: 360 });
  const page = await ctx.newPage();
  await rapide(page);
  await page.goto('./');
  await creerJoueurs(page, 4);
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await page.locator('#btn-multi').click();
  for (let k = 1; k < 4; k++) { await page.locator('[data-ajouter]').click(); await page.locator('.cj-profil[data-choisir]:not([disabled])').first().click(); }
  const depasse = () => page.evaluate(() => Math.max(...[...document.querySelectorAll('.etape:not([hidden]) .etape-corps')].map((c) => c.scrollHeight - c.clientHeight)));
  expect(await depasse(), 'étape 1 : 4 joueurs').toBeLessThanOrEqual(1);
  await page.locator('.cj-parcours-btn[data-parcours="perso"][data-place="0"]').click();
  await cocher(page, '#matieres', 'maths');
  await cocher(page, '#niveau-maths', 'expert');
  await valider(page);
  await page.locator('#reglages-maths').waitFor();
  // Chaque case se touche (rien ne la recouvre) : le premier signe et le dernier nombre des centaines.
  await page.locator('#signes input[value="plus"]').check();
  await page.locator('#centaines input').last().check();
  await ctx.close();
});

test('Memory anglais en paysage : coups, niveau et paires à gauche, les cartes à droite', async ({ browser }) => {
  const { creerJoueurs, rapide, quiJoue } = require('./aide');
  const ctx = await ecran(browser, { width: 844, height: 390 });
  const page = await ctx.newPage();
  await rapide(page);
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="memory-anglais"]').first().click();
  await quiJoue(page);
  await page.locator('input[name="mjm-niveau"][value="1"]').check({ force: true });
  await page.locator('#mjm-lancer').click();
  await expect(page.locator('.mjm-carte')).toHaveCount(12); // 6 paires (choix de l'utilisateur)
  const infos = await page.locator('.mja-memory .mjh-haut').boundingBox();
  const grille = await page.locator('.mjm-grille').boundingBox();
  expect(infos.x + infos.width).toBeLessThanOrEqual(grille.x + 1);
  for (const c of await page.locator('.mjm-carte').all()) await expect(c).toBeInViewport({ ratio: 1 });
  await ctx.close();
});

// Backlog 781 : préparation de la partie en paysage court — le choix de la matière (Maths) et les jeux d'Histoire, de Géographie et
// d'Anglais tiennent dans la zone sans la faire défiler (avant : +54, +82, +15 et +65 px à 863×360).
for (const [w, h] of [[863, 360], [667, 375]]) {
  for (const [matiere, zone] of [['maths', '#matieres'], ['histoire', '#savoir-jeux'], ['geographie', '#savoir-jeux'], ['anglais', '#savoir-jeux']]) {
    test(`réglages ${matiere} en paysage ${w}×${h} : rien à faire défiler`, async ({ browser }) => {
      const { creerJoueurs, rapide, cocher, valider } = require('./aide');
      const ctx = await ecran(browser, { width: w, height: h });
      const page = await ctx.newPage();
      await rapide(page);
      await page.goto('./');
      await creerJoueurs(page, 1);
      await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
      await page.locator('#btn-multi').click();
      await page.locator('.cj-parcours-btn[data-parcours="perso"][data-place="0"]').click();
      const depasse = () => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(
        Math.max(...[...document.querySelectorAll('.etape:not([hidden]) .etape-corps')].map((c) => c.scrollHeight - c.clientHeight)))))));
      await cocher(page, '#matieres', matiere);
      expect(await depasse(), 'choix de la matière').toBeLessThanOrEqual(1);
      await valider(page);
      await page.locator(zone === '#matieres' ? '#reglages-maths' : zone).waitFor();
      expect(await depasse(), 'réglages').toBeLessThanOrEqual(1);
      // « Tout sélectionner » reste à l'écran et se touche (Histoire, Géographie, Anglais).
      if (zone === '#savoir-jeux') {
        const tout = await page.locator('#btn-tout-savoir').boundingBox();
        expect(tout.y).toBeGreaterThanOrEqual(0); expect(tout.y + tout.height).toBeLessThanOrEqual(h);
        expect(tout.x + tout.width).toBeLessThanOrEqual(w);
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(h);
      await ctx.close();
    });
  }
}

// Demande du 14/12/2026 : « Retour à l'accueil » recharge la page, ce qui fait quitter le plein écran ; la fenêtre « Joue en grand ! »
// revenait alors à chaque fin de partie. Le plein écran est maintenant mémorisé dans l'onglet : seul le bouton rond le désactive.
test('plein écran gardé : après un rechargement, pas de fenêtre « Joue en grand ! », et le premier toucher remet le plein écran', async ({ browser }) => {
  const ctx = await ecran(browser, { width: 844, height: 390, plein: true });
  const page = await ctx.newPage();
  await page.goto('./');
  const dlg = page.getByRole('dialog', { name: 'Joue en grand !' });
  await expect(dlg).toBeVisible(); // première ouverture : la fenêtre est là
  await dlg.getByRole('button', { name: 'Plein écran' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect.poll(() => page.evaluate(() => window.Paysage.note())).toBe(true);
  // Fin de partie / retour à l'accueil = rechargement de la page.
  await page.reload();
  await page.waitForTimeout(800); // la fenêtre s'ouvrirait 300 ms après le chargement
  await expect(dlg).toBeHidden();
  // Premier toucher n'importe où : le plein écran revient.
  await page.mouse.click(300, 200);
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  // Le bouton rond le désactive : la note s'efface, et au rechargement suivant la fenêtre revient comme à l'ouverture.
  await page.locator('#btn-plein-ecran').click();
  await expect.poll(() => page.evaluate(() => !document.fullscreenElement)).toBe(true);
  await expect.poll(() => page.evaluate(() => window.Paysage.note())).toBe(false);
  await page.reload();
  await expect(dlg).toBeVisible();
  await ctx.close();
});
