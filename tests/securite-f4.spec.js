// Audit de sécurité F4 (10/12/2026) : des valeurs de la progression (identifiants de joueurs, compteurs, clés de dates…) étaient
// insérées dans le HTML sans échappement. La progression vient du stockage de l'appareil ou du compte : son titulaire peut la
// modifier à la main. Le jeu la remet maintenant dans sa forme attendue à la lecture (js/etoiles.js) et les écrans échappent ce
// qu'ils insèrent. Ce test sème une progression piégée et vérifie qu'aucun code ne s'exécute et qu'aucune balise n'est injectée.
const { test, expect } = require('./base');
const fs = require('fs');
const path = require('path');
const E = require('../js/etoiles.js');

// Chaque piège pose un drapeau différent s'il s'exécute.
const piege = (n) => '"><img src="x-' + n + '" onerror="window.__xss=' + n + '">';
const ETAT_PIEGE = {
  v: 1, total: piege(1), gemmes: piege(2), parJoueur: 1, visites: [piege(3)],
  coffresMega: { [piege(4)]: null }, coffresNiveau: { 2: piege(5) }, parJour: { [piege(6)]: 3 },
  joueurs: [
    { id: 'j-1', nom: '<img src="x-7" onerror="window.__xss=7">Léa', perso: piege(8), cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv: {},
      rec: { total: piege(9), gemmes: piege(10), coffresMega: { [piege(11)]: null, '2026-12-01': null }, coffresNiveau: { 2: 5 }, defis: { [piege(12)]: { solo: 3 } }, simplesDepuis: piege(13) },
      st: { maths: [piege(14), 1, 0, 1] } },
    { id: 'x" onmouseover="window.__xss=15', nom: 'Intrus', perso: 'tom', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv: {} },
    { id: 'j2', nom: 'Tom', perso: 'tom', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv: {} }
  ]
};

function stockage(etat) { const m = { [E.CLE]: JSON.stringify(etat) }; return { getItem: (k) => m[k] || null, setItem: (k, v) => { m[k] = v; } }; }

test('lecture de la progression : compteurs en nombres, clés et identifiants au format connu, noms sans HTML', () => {
  const c = new E.Compte(stockage(ETAT_PIEGE));
  const e = c.etat;
  expect(e.total).toBe(0);
  expect(e.gemmes).toBe(0);
  expect(e.visites).toEqual([]);
  expect(Object.keys(e.coffresMega)).toEqual([]);
  expect(e.coffresNiveau).toEqual({ 2: 0 }); // la clé reste (coffre déjà ouvert), la valeur devient un nombre
  expect(Object.keys(e.parJour)).toEqual([]);
  expect(e.joueurs.map((j) => j.id)).toEqual(['j-1', 'j2']); // l'identifiant piégé est écarté
  expect(e.joueurs[0].nom).not.toMatch(/[<>"&]/);
  expect(e.joueurs[0].perso).toBeUndefined(); // personnage inconnu : le jeu prend celui par défaut
  const r = c.pourJoueur('j-1').etat;
  expect(r.total).toBe(0);
  expect(r.gemmes).toBe(0);
  expect(Object.keys(r.coffresMega)).toEqual(['2026-12-01']);
  expect(Object.keys(r.defis)).toEqual([]);
  expect(r.simplesDepuis).toBe(1);
});

test('une progression normale n’est pas modifiée par la remise en forme', () => {
  const normal = { v: 1, total: 120, gemmes: 2, parJoueur: 1, visites: ['2026-12-01'], coffresMega: { '2026-12-05': null }, coffresNiveau: { 2: 15 }, parJour: { '2026-12-01': 12 },
    joueurs: [{ id: 'j-1', nom: 'Léa', perso: 'lea', niv: { 'maths.calcul': 40 }, rec: { total: 50, gemmes: 1, coffresNiveau: { 2: 8 }, defis: { '2026-12-01': { solo: 9 } }, simplesDepuis: 1 } },
      { id: 'jmf3k2abc', nom: 'Tom', perso: 'tom', niv: {} }] };
  const c = new E.Compte(stockage(JSON.parse(JSON.stringify(normal))));
  expect(c.etat.total).toBe(120);
  expect(c.etat.coffresMega).toEqual({ '2026-12-05': null });
  expect(c.etat.coffresNiveau).toEqual({ 2: 15 });
  expect(c.etat.joueurs.map((j) => [j.id, j.nom, j.perso])).toEqual([['j-1', 'Léa', 'lea'], ['jmf3k2abc', 'Tom', 'tom']]);
  const r = c.pourJoueur('j-1').etat;
  expect([r.total, r.gemmes, r.coffresNiveau[2], r.defis['2026-12-01'].solo]).toEqual([50, 1, 8, 9]);
});

test('le message du tour (nom du joueur) est posé en texte, jamais en HTML', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'plateau.js'), 'utf8');
  const annoncer = code.match(/function annoncer\(t\) \{[^\n]*\}/)[0];
  expect(annoncer).not.toMatch(/innerHTML/);
  expect(annoncer).toMatch(/textContent = t/);
  expect(code).toMatch(/<span class="fj-nom">' \+ esc\(j\.nom\) \+/);
});

test('progression piégée : aucun écran du compte n’exécute de code ni n’injecte de balise', async ({ page }) => {
  await page.addInitScript((e) => {
    try { localStorage.setItem('ludo-vu', '1'); localStorage.setItem('ludoaventura-etoiles', JSON.stringify(e)); } catch (x) { /* */ }
  }, ETAT_PIEGE);
  const injecte = () => page.evaluate(() => ({ xss: window.__xss || 0, img: document.querySelectorAll('img[src^="x-"]').length, on: document.querySelectorAll('[onerror],[onmouseover]').length }));
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  // Mon compte : cartes des joueurs, statistiques dépliées, modification.
  await page.locator('#btn-compte').click();
  await expect(page.locator('.joueur-carte').first()).toBeVisible();
  await expect(page.locator('.joueur-carte')).toHaveCount(2);
  for (const b of await page.locator('[data-act="stats"]').all()) await b.click();
  expect(await injecte()).toEqual({ xss: 0, img: 0, on: 0 });
  await page.locator('[data-act="modifier"]').first().click();
  await expect(page.locator('#champ-edition')).toBeVisible();
  expect(await injecte()).toEqual({ xss: 0, img: 0, on: 0 });
  await page.locator('[data-act="annuler"]').first().click();
  // Mes coffres (étoiles, niveaux, méga coffre).
  await page.locator('[data-act="voir-coffres"]').first().click();
  await expect(page.locator('#ecran-coffres')).toBeVisible();
  expect(await injecte()).toEqual({ xss: 0, img: 0, on: 0 });
  // Défi du jour (liste des joueurs) puis « Qui joue ? » des mini-jeux.
  await page.evaluate(() => window.Aventura.afficher('ecran-accueil'));
  await page.locator('#btn-defi').click();
  await expect(page.locator('#dj-liste .dj-ligne').first()).toBeVisible();
  expect(await injecte()).toEqual({ xss: 0, img: 0, on: 0 });
  await page.keyboard.press('Escape');
  await expect(page.locator('#fenetre-defi')).toBeHidden();
  await page.locator('#btn-minijeux').click();
  await page.locator('.minijeu-carte').first().click();
  await expect(page.getByRole('dialog', { name: 'Qui joue ?' })).toBeVisible();
  await page.locator('#fenetre-joueurs [data-ouvrir]').first().click().catch(() => {});
  expect(await injecte()).toEqual({ xss: 0, img: 0, on: 0 });
});
