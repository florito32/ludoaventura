// Ludo, le guide (v6.9) : didacticiel (bulle + flèche rouge) qui démarre seul au premier lancement (v10.91 : sa première bulle
// montre la pastille de Ludo, en bas à gauche), aide quand on touche Ludo pendant une partie.
const { test, expect } = require('@playwright/test');
const A = require('./aide');

// Ici, c'est le premier lancement qu'on teste : Ludo ne s'est pas encore présenté (la configuration le suppose présenté pour les autres tests).
test.use({ storageState: { cookies: [], origins: [] } });

const bulle = (page) => page.locator('#ludo-bulle');
const texte = (page) => page.locator('#ludo-texte');

// La flèche est visible et pointe sur l'élément (son centre horizontal tombe dans l'élément).
async function flecheSur(page, selecteur) {
  await expect(page.locator('#ludo-fleche')).toBeVisible();
  await expect.poll(async () => {
    const f = await page.locator('#ludo-fleche').boundingBox();
    const c = await page.locator(selecteur).first().boundingBox();
    const x = f.x + f.width / 2;
    return x >= c.x - 1 && x <= c.x + c.width + 1;
  }).toBe(true);
}

// La bulle ne cache aucun bouton d'action visible.
async function bulleSansBouton(page) {
  const b = await bulle(page).boundingBox();
  const boutons = page.locator('.etape:not([hidden]) .etape-actions .btn, #tour-actions .btn, .accueil-actions .btn');
  for (const el of await boutons.all()) {
    if (!(await el.isVisible())) continue;
    const r = await el.boundingBox();
    const chevauche = b.x < r.x + r.width && b.x + b.width > r.x && b.y < r.y + r.height && b.y + b.height > r.y;
    expect(chevauche, 'la bulle cache « ' + (await el.textContent()) + ' »').toBe(false);
  }
}

test('premier démarrage : le didacticiel démarre seul et montre la pastille de Ludo ; « Arrêter le guide » ne le remontre plus', async ({ page }) => {
  await page.goto('./');
  await expect(texte(page)).toContainText('je suis Ludo');
  await expect(texte(page)).toContainText('en bas à gauche de chaque page');
  await expect(page.locator('#ludo-bouton')).toBeVisible();
  // v10.91 : la pastille est montrée soit par la flèche rouge, soit (écran où il y a la place) par la queue de la bulle, posée juste au-dessus.
  if ((await bulle(page).getAttribute('data-queue')) === 'bas-gauche') {
    const b = await bulle(page).boundingBox(), l = await page.locator('#ludo-bouton').boundingBox();
    expect(b.y + b.height, 'bulle au-dessus de la pastille').toBeLessThanOrEqual(l.y);
    expect(l.x + l.width / 2, 'pastille sous la queue').toBeLessThan(b.x + b.width);
    await expect(page.locator('#ludo-fleche')).toBeHidden();
  } else {
    await flecheSur(page, '#ludo-bouton');
  }
  // v10.91 : plus de bouton « Didacticiel avec Ludo » sur l'accueil.
  await expect(page.getByRole('button', { name: 'Didacticiel avec Ludo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Arrêter le guide' }).click();
  await expect(bulle(page)).toBeHidden();
  await page.reload();
  await page.waitForTimeout(500);
  await expect(bulle(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ludo-vu'))).toBe('1');
});

test('premier démarrage : la bulle ne gêne pas Paramètres ; elle revient à l’accueil', async ({ page }) => {
  await page.goto('./');
  await expect(bulle(page)).toBeVisible();
  await page.locator('#btn-parametres').click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
  await expect(bulle(page)).toBeHidden();
  await expect(page.locator('#ludo-fleche')).toBeHidden();
  await page.locator('#ecran-compte [data-retour-accueil]').click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  await expect(texte(page)).toContainText('Commencer l’aventure'); // la pastille est déjà présentée : le didacticiel reprend à l'étape suivante
});

test('premier démarrage : « On y va » passe à « Commencer l’aventure »', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'On y va' }).click();
  await expect(texte(page)).toContainText('Commencer l’aventure');
  await flecheSur(page, '#btn-commencer');
});

test('premier démarrage : « Commencer l’aventure » sans lire la bulle fait passer le didacticiel à l’étape suivante', async ({ page }) => {
  await page.goto('./');
  await expect(bulle(page)).toBeVisible();
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await expect(texte(page)).toContainText('Suivre ma progression');
  await expect(page.locator('#ludo-bouton')).toBeVisible();
});

test('didacticiel : préparation et premier tour, flèche et bulle à chaque étape @smoke', async ({ page }) => {
  await A.rapide(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'On y va' }).click();
  await flecheSur(page, '#btn-commencer');
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();

  // Étape 1 (v10.36) : la flèche montre « Suivre ma progression » du joueur ; ce joueur choisit « Personnaliser ».
  await expect(texte(page)).toContainText('Suivre ma progression');
  await flecheSur(page, '.cj-parcours-btn[data-parcours="suivre"]');
  await bulleSansBouton(page);
  await A.personnaliser(page, 0);

  await expect(texte(page)).toContainText('choisis ta matière');
  await flecheSur(page, '#matieres');
  // Téléphone carré : la bulle de Ludo couvre une partie du bandeau (limite connue, comme pour les questions plus bas) :
  // le test touche par le code, sans viser l'écran.
  await page.locator('#matieres input[value="francais"]').evaluate((i) => i.click());
  await expect(texte(page)).toContainText('Orthographe');
  await flecheSur(page, '#francais');
  await page.locator('#francais input[value="orthographe"]').evaluate((i) => i.click());
  await A.valider(page);

  await expect(texte(page)).toContainText('thèmes');
  await flecheSur(page, '#packs');
  // v6.27 : la bulle ne cache jamais « Tout sélectionner » (sur téléphone carré, elle couvre une partie des packs).
  await expect(texte(page)).toContainText('Tout sélectionner');
  await page.locator('#ortho-packs .btn-tout[data-liste]').click();
  await flecheSur(page, '#btn-valider-reglages');
  await A.valider(page); // v6.16 : écran des questions
  await expect(texte(page)).toContainText('questions');
  // Téléphone carré : la bulle couvre une partie des questions (limite connue, ligne 91 du backlog) ;
  // le joueur touche une question visible, le test coche la première sans viser l'écran.
  await page.locator('#types-questions input').first().evaluate((i) => i.click());
  await flecheSur(page, '#btn-valider-reglages');
  await bulleSansBouton(page);
  await A.valider(page);

  // Tous les joueurs sont prêts : retour à l'étape 1, la flèche montre « Choisir l'aventure ».
  await expect(texte(page)).toContainText('Tout le monde est prêt');
  await flecheSur(page, '#btn-valider-joueurs');
  await page.getByRole('button', { name: 'Choisir l\'aventure' }).click();
  await expect(texte(page)).toContainText('Choisis ton aventure');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();

  // Premier tour : piocher, répondre, « J'ai compris », dé.
  await expect(texte(page)).toContainText('Première question');
  await flecheSur(page, '#tour-actions .btn');
  await bulleSansBouton(page);
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await expect(texte(page)).toContainText(/écris ta réponse|touche les lettres de ta réponse/); // v9.3 : clavier à lettres
  await bulleSansBouton(page);
  await A.repondre(page, false);
  await expect(texte(page)).toContainText('J’ai compris');
  await page.getByRole('button', { name: 'J’ai compris' }).click();

  // Après le premier tour, Ludo félicite et le didacticiel s'arrête.
  await expect(texte(page)).toContainText('tu sais jouer', { timeout: 15000 });
  await page.getByRole('button', { name: 'Compris' }).click();
  await expect(bulle(page)).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('ludo-tuto'))).toBeNull();
});

test('pendant une partie : toucher Ludo donne l’aide de l’étape, qui se referme une fois l’action faite', async ({ page }) => {
  // Premier démarrage déjà passé (sinon le didacticiel automatique, v10.91, parlerait pendant la préparation).
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await A.lancerPartie(page, { joueurs: 2 });
  const ludo = page.getByRole('button', { name: /Ludo, ton guide/ });
  await expect(ludo).toBeVisible();
  // Ludo, dans le pied de page, ne recouvre aucun bouton.
  const l = await ludo.boundingBox();
  for (const el of await page.locator('.btn, .btn-retour').all()) {
    if (!(await el.isVisible())) continue;
    const r = await el.boundingBox();
    expect(l.x < r.x + r.width && l.x + l.width > r.x && l.y < r.y + r.height && l.y + l.height > r.y).toBe(false);
  }
  await ludo.click();
  await expect(texte(page)).toContainText('Première question');
  await flecheSur(page, '#tour-actions .btn');
  await bulleSansBouton(page);
  // « Compris » referme la bulle.
  await page.getByRole('button', { name: 'Compris' }).click();
  await expect(bulle(page)).toBeHidden();
  await expect(page.locator('#ludo-fleche')).toBeHidden();
  // L'action faite referme aussi l'aide.
  await ludo.click();
  await expect(bulle(page)).toBeVisible();
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await expect(bulle(page)).toBeHidden();
});

test('didacticiel : continue après un rechargement de la page', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'On y va' }).click();
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await expect(texte(page)).toContainText('Suivre ma progression');
  await page.reload();
  await expect(texte(page)).toContainText('Suivre ma progression');
  await page.getByRole('button', { name: 'Arrêter le guide' }).click();
  await expect(bulle(page)).toBeHidden();
});

// v6.10 (demande du 04/11/2026) : sur l'accueil, la bulle ne cache ni la tête de Ludo ni l'arche.
for (const taille of [null, { width: 360, height: 640 }, { width: 915, height: 412 }]) {
  test('accueil : la bulle laisse voir la tête de Ludo et l’arche' + (taille ? ' (' + taille.width + '×' + taille.height + ')' : ''), async ({ page }, info) => {
    if (taille && info.project.name !== 'telephone') test.skip();
    if (taille) await page.setViewportSize(taille);
    await page.goto('./');
    for (const etape of ['presentation', 'didacticiel']) {
      if (etape === 'didacticiel') await page.getByRole('button', { name: 'On y va' }).click();
      await expect(bulle(page)).toBeVisible();
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const r = (el) => el.getBoundingClientRect();
        const b = r(document.getElementById('ludo-bulle'));
        const p = r(document.querySelector('.calque.perso'));
        const a = r(document.querySelector('.calque.arche'));
        const tete = { left: p.left + p.width * 0.2, right: p.left + p.width * 0.72, top: p.top, bottom: p.top + p.height * 0.27 };
        const commun = (x, y) => Math.max(0, Math.min(x.right, y.right) - Math.max(x.left, y.left)) * Math.max(0, Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top));
        return { tete: commun(b, tete), arche: commun(b, a) / (a.width * a.height) };
      });
      expect(m.tete, 'la bulle cache la tête de Ludo').toBe(0);
      expect(m.arche, 'la bulle cache l’arche').toBeLessThan(0.03);
    }
  });
}

// Backlog ligne 589 : sur un écran de 320 px de large, la bulle de présentation recouvrait le rouage « Paramètres ».
test('écran de 320 px : la bulle de Ludo ne cache ni « Mon compte » ni « Paramètres »', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(texte(page)).toContainText('je suis Ludo');
  const b = await bulle(page).boundingBox();
  for (const id of ['#btn-compte', '#btn-parametres']) {
    const r = await page.locator(id).boundingBox();
    const chevauche = b.x < r.x + r.width && b.x + b.width > r.x && b.y < r.y + r.height && b.y + b.height > r.y;
    expect(chevauche, 'la bulle cache ' + id).toBe(false);
  }
  // v10.91 : elle ne cache pas non plus la pastille de Ludo (en bas à gauche).
  const l = await page.locator('#ludo-bouton').boundingBox();
  expect(b.x < l.x + l.width && b.x + b.width > l.x && b.y < l.y + l.height && b.y + b.height > l.y, 'la bulle cache la pastille de Ludo').toBe(false);
  // Le rouage se touche sans fermer la bulle.
  await page.locator('#btn-parametres').click({ trial: true });
  await ctx.close();
});
