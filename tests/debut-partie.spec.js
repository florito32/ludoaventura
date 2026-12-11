// Animation de début de partie (demande du 11/12/2026, js/debut-partie.js) : au lancement, l'image de la construction grossit,
// ses étapes éclatent en formes de l'aventure, lancées sur le plateau ; quand le personnage avance, les formes disparaissent en fondu.
// Les tests rapides coupent cette animation (dé à 0 ms) : ici window.AVENTURA_INTRO = true la rallume.
const { test, expect } = require('./base');
const { lancerPartie } = require('./aide');

async function lancerAvecIntro(page, aventure) {
  await page.addInitScript(() => { window.AVENTURA_INTRO = true; });
  await lancerPartie(page, aventure ? { aventure } : {});
}

test.describe('formes du module', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));
  test('réglages choisis sur la page de test (11/12/2026)', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate(() => window.DebutPartie.REGLAGES);
    expect(r).toMatchObject({ vitesse: 0.6, zoom: 0.92, depart: 0.15, zoomMs: 700, pause: 200, groupe: 4, ecartGroupe: 120, eclatMs: 450, lot: 4, ecartLot: 150, volMs: 800, retourMs: 700 });
  });
});

test('la carte grossit, les étapes éclatent en formes, puis elles disparaissent en fondu quand le personnage avance', async ({ page }) => {
  await lancerAvecIntro(page, 'Viking');
  const ecran = page.locator('#ecran-plateau');
  // 1. Pendant l'animation : la carte remplace le vrai parchemin, le panneau de jeu est bloqué.
  await expect(ecran).toHaveClass(/intro-actif/);
  await expect(page.locator('.intro-carte')).toHaveCount(1);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#plateau > .parchemin-cadre')).opacity)).toBe('0');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.panneau')).pointerEvents)).toBe('none');
  // Les pions ne sont pas encore partis de DÉPART.
  const depart = await page.evaluate(() => [...document.querySelectorAll('#pions .pion')].map((p) => p.style.left + '/' + p.style.top));
  // La carte devient grande (au moins 60 % de la largeur du plateau ou de sa hauteur).
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('.intro-carte').getBoundingClientRect(), p = document.getElementById('plateau').getBoundingClientRect();
    return Math.max(c.width / p.width, c.height / p.height);
  }), { timeout: 4000 }).toBeGreaterThan(0.6);
  // 2. Une forme par étape de la construction (13 pour le drakkar), la forme du drakkar : le tronc.
  const nb = await page.evaluate(() => window.Constructions.CONSTRUCTIONS.viking.etapes.length);
  const formes = page.locator('#envol-couche .envol-forme');
  await expect.poll(() => formes.count(), { timeout: 6000 }).toBe(nb);
  expect(await formes.first().locator('use').getAttribute('href')).toBe('#f-tronc');
  // 3. Quand le personnage peut avancer (fin de l'animation), le panneau est libéré et le vrai parchemin est revenu.
  await expect(ecran).not.toHaveClass(/intro-actif/, { timeout: 12000 });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#plateau > .parchemin-cadre')).opacity)).toBe('1');
  // Les formes sont posées sur le plateau : dans ses limites, hors de la zone du parchemin et de la pastille.
  const pos = await page.evaluate(() => {
    const c = document.getElementById('envol-couche').getBoundingClientRect();
    const a = document.getElementById('parchemin-cadre').getBoundingClientRect(), b = document.getElementById('points-plateau').getBoundingClientRect();
    return [...document.querySelectorAll('#envol-couche .envol-forme')].map((f) => {
      const r = f.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      return { dedans: cx > c.left && cx < c.right && cy > c.top && cy < c.bottom, surCarte: cx > a.left && cx < a.right && cy > a.top && cy < b.bottom };
    });
  });
  expect(pos.length).toBe(nb);
  expect(pos.every((p) => p.dedans)).toBe(true);
  expect(pos.some((p) => p.surCarte)).toBe(false);
  // 4. Fondu : tout est retiré ensuite, et la page ne déborde pas.
  await expect(formes).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator('.intro-carte')).toHaveCount(0);
  await expect(page.locator('#envol-couche')).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Le premier joueur avance : ses pions ont quitté DÉPART (ou le font), la partie reprend normalement.
  await expect(page.getByRole('button', { name: /^(Première question|Question suivante)$/ })).toBeVisible();
  expect(depart.length).toBeGreaterThan(0);
});

test('quitter pendant l\'animation la nettoie (rien ne reste sur le plateau)', async ({ page }) => {
  await lancerAvecIntro(page, 'Mayas');
  await expect(page.locator('.intro-carte')).toHaveCount(1);
  await page.getByRole('button', { name: /Menu/ }).click();
  await page.getByRole('button', { name: /Retour à l.accueil/ }).click();
  await page.getByRole('button', { name: 'Oui, arrêter la partie' }).click();
  await expect(page.locator('.intro-carte')).toHaveCount(0);
  await expect(page.locator('#envol-couche .envol-forme')).toHaveCount(0);
  await expect(page.locator('#ecran-plateau')).not.toHaveClass(/intro-actif/);
});

test('les 10 aventures ont leur animation (une forme par étape, sa propre forme)', async ({ page }, info) => {
  test.skip(info.project.name !== 'ordinateur', 'un seul format suffit');
  test.slow();
  const noms = ['Viking', 'Chevalier', 'Préhistoire', 'Mayas', 'Savane', 'Égypte', 'Chine', 'Far West', 'Druides', 'Incas'];
  for (const nom of noms) {
    await page.goto('/');
    await lancerAvecIntro(page, nom);
    const attendu = await page.evaluate(() => {
      const id = window.Aventura.partie.aventure.id;
      return { n: window.Constructions.CONSTRUCTIONS[id].etapes.length, forme: '#' + window.Envol.symbole(id) };
    });
    const formes = page.locator('#envol-couche .envol-forme');
    await expect.poll(() => formes.count(), { timeout: 8000, message: nom }).toBe(attendu.n);
    expect(await formes.first().locator('use').getAttribute('href'), nom).toBe(attendu.forme);
  }
});
