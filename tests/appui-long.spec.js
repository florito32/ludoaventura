// Appui long et toucher (v11.72, demande du 14/12/2026, backlog ligne 801) : css/site.css, bloc « Appui long et toucher ».
// Avant : un appui long sur un bouton ou un texte du jeu sélectionnait le mot et ouvrait la barre « Copier / Rechercher sur le Web » ;
// un toucher sur une bulle faisait clignoter un carré bleu (surbrillance de toucher). Maintenant : rien n'est sélectionnable dans les
// boutons et les écrans de jeu, pas de surbrillance, pas de zoom au double toucher ; champs de saisie et écran « Mon compte » restent sélectionnables.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

// Valeurs calculées par le navigateur pour un élément.
const style = (loc) => loc.evaluate((el) => {
  const c = getComputedStyle(el);
  return {
    select: c.userSelect || c.webkitUserSelect,
    callout: c.getPropertyValue('-webkit-touch-callout'),
    tap: c.getPropertyValue('-webkit-tap-highlight-color'),
    action: c.touchAction,
  };
});
// Couleur transparente (rgba(0, 0, 0, 0)) : pas de carré bleu au toucher.
const transparent = (couleur) => /rgba\(0, 0, 0, 0\)|transparent/.test(couleur);

async function ouvrirBulles(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } window.AVENTURA_BULLES = { duree: 60, compte: 0, pauseVague: 0 }; });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte[data-jeu="bulles"]').first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText('Les bulles');
}

test('une bulle, un bouton et le texte du jeu ne sont pas sélectionnables, sans carré bleu au toucher', async ({ page }) => {
  await ouvrirBulles(page);
  // Préparation : texte de la règle et bouton « Jouer ».
  const regle = await style(page.locator('.mjb-regle'));
  expect(regle.select).toBe('none');
  const jouer = await style(page.locator('.rep-jouer'));
  expect(jouer.select).toBe('none');
  expect(transparent(jouer.tap)).toBe(true);
  // Un triple clic sur le texte ne sélectionne rien (ordinateur ; sur téléphone, le même réglage supprime la barre de l'appui long).
  await page.locator('.mjb-regle').click({ clickCount: 3 });
  expect(await page.evaluate(() => String(window.getSelection()))).toBe('');

  // En jeu : les bulles.
  await page.locator('.rep-jouer').click();
  await expect(page.locator('.mjb-bulle')).toHaveCount(10);
  const bulle = await style(page.locator('.mjb-bulle').first());
  expect(bulle.select).toBe('none');
  expect(transparent(bulle.tap)).toBe(true);
  expect(bulle.action).toBe('manipulation'); // pas d'attente ni de zoom au double toucher
  // La zone de jeu elle-même (écran des mini-jeux) n'est pas sélectionnable non plus.
  expect((await style(page.locator('#ecran-minijeu'))).select).toBe('none');
});

test('accueil et boutons de l\'accueil : pas de sélection, pas de surbrillance', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  expect((await style(page.locator('#ecran-accueil'))).select).toBe('none');
  const btn = await style(page.locator('#btn-minijeux'));
  expect(btn.select).toBe('none');
  expect(transparent(btn.tap)).toBe(true);
});

test('les champs de saisie et « Mon compte » restent sélectionnables', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  // Un champ placé dans un écran de jeu (cas des fenêtres « pseudo », « nom du joueur ») reste sélectionnable.
  await page.evaluate(() => {
    const champ = document.createElement('input'); champ.id = 'champ-essai'; champ.type = 'text';
    document.querySelector('#ecran-accueil').appendChild(champ);
  });
  expect((await style(page.locator('#champ-essai'))).select).toBe('text');
  // L'écran « Mon compte » (pseudo, e-mail, textes légaux) n'est pas bloqué.
  expect((await style(page.locator('#ecran-compte'))).select).toBe('text');
  // Fenêtre des crédits : texte lisible et copiable.
  expect((await style(page.locator('#credits'))).select).toBe('text');
});

test('aucun débordement ajouté : la page ne dépasse pas de l\'écran', async ({ page }) => {
  await rapide(page);
  await page.goto('./');
  const large = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(large).toBeLessThanOrEqual(1);
});
