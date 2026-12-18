// v11.81 (demande du 18/12/2026, backlog 819 à 822) : trois nouvelles aventures de plateforme sur le moteur de l'Aventure des multiplications :
// additions (nombres à ajouter au choix), sons (le son se dit et se réécoute, mots sur les caisses), capitales (un pays, la caisse de sa capitale).
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function accueil(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
}
const debordements = (page) => page.evaluate(() => {
  const w = window.innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('page large : ' + document.documentElement.scrollWidth + ' > ' + w);
  document.querySelectorAll('.ecran:not([hidden]) button, .ecran:not([hidden]) canvas, .ecran:not([hidden]) .mj-cible').forEach((e) => {
    if (e.closest('.mj-rail') && e.closest('.mj-rail').scrollWidth > e.closest('.mj-rail').clientWidth + 1) return;
    if (e.closest('.mj-puces-defile')) return; // zone qui défile : ses puces peuvent dépasser en hauteur, jamais en largeur (contrôlé plus bas)
    const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push((e.textContent || e.tagName).trim().slice(0, 20));
  });
  const z = document.querySelector('.mj-puces-defile');
  if (z && z.scrollWidth > z.clientWidth + 1) out.push('zone des sons trop large');
  return out.slice(0, 5);
});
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
async function casserBonne(page) {
  const s = await jeu(page), i = s.caisses.findIndex((b) => b.correct && !b.broken && b.etage === 1);
  expect(i).toBeGreaterThanOrEqual(0);
  await frapper(page, i, async () => (await jeu(page)).score === s.score + 1);
}
async function casserMauvaise(page) {
  const s = await jeu(page), i = s.caisses.findIndex((b) => !b.correct && !b.broken && b.etage === 1);
  expect(i).toBeGreaterThanOrEqual(0);
  await frapper(page, i, async () => (await jeu(page)).caisses[i].broken);
  await expect(page.locator('[data-coeurs] .perdu')).toHaveCount(1);
}
// Une seule bonne caisse sur le sol, puis 4 caisses jusqu'à la barrière (comme l'Aventure des multiplications).
function formeManche(s) {
  const sol = s.caisses.filter((b) => b.etage === 1), bonnes = sol.map((b, i) => (b.correct ? i : -1)).filter((i) => i >= 0);
  expect(bonnes.length).toBe(1);
  expect(sol.length).toBe(bonnes[0] + 5);
  expect(s.barriere.x).toBeGreaterThan(sol[sol.length - 1].x);
  expect(new Set(sol.map((b) => b.label)).size).toBe(sol.length);   // jamais deux caisses identiques dans une manche
}
async function canvasDessine(page) {
  await expect.poll(() => page.locator('[data-canvas]').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4000) if (d[i] !== d[0]) n++; return n; })).toBeGreaterThan(20);
}

test('Aventure des additions : on choisit les nombres à ajouter, caisses « a+b », une seule bonne caisse, +1 par bonne caisse, un cœur perdu par erreur @smoke', async ({ page }) => {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  await ouvrir(page, 'Aventure des additions');
  await expect(page.locator('.mj-aventure h3')).toHaveText('Choisis les nombres à ajouter');
  await expect(page.locator('[data-jouer]')).toBeDisabled();
  expect(await debordements(page)).toEqual([]);
  await page.locator('.mj-aventure [data-table="3"]').click();
  await page.locator('.mj-aventure [data-table="7"]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  const s = await jeu(page);
  expect(s.tables).toEqual([3, 7]);
  await expect(page.locator('[data-cible]')).toHaveText(String(s.cible));
  formeManche(s);
  for (const b of s.caisses) {
    expect([3, 7].includes(b.a) || [3, 7].includes(b.b)).toBe(true);   // un des deux nombres vient du choix
    expect(b.a + b.b === s.cible).toBe(b.correct);
    expect(b.label).toBe(b.a + '+' + b.b);
    expect(Math.max(b.a, b.b)).toBeLessThanOrEqual(10 + 7);   // niveaux 1 à 5 : 2e nombre de 1 à 10
  }
  await canvasDessine(page);
  await casserMauvaise(page);
  await casserBonne(page);
  expect(erreurs).toEqual([]);
});

test('Aventure des additions : le choix est gardé, « Toutes » coche les 10 nombres', async ({ page }) => {
  await accueil(page);
  await ouvrir(page, 'Aventure des additions');
  await page.locator('.mj-aventure [data-toutes]').click();
  await expect(page.locator('.mj-aventure [data-table][aria-pressed="true"]')).toHaveCount(10);
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  expect((await jeu(page)).tables).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('Aventure des sons : les sons se choisissent par catégorie, le son est dit et se réécoute, les caisses montrent des mots, +1 par bonne caisse @smoke', async ({ page }) => {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  await ouvrir(page, 'Aventure des sons');
  await expect(page.locator('.mj-aventure h3')).toHaveText('Choisis tes sons');
  await expect(page.locator('.mj-aventure .mj-groupe')).toHaveText(['Consonnes', 'Voyelles', 'Semi-voyelles']);
  expect(await page.locator('.mj-aventure [data-table]').count()).toBeGreaterThanOrEqual(36);
  expect(await debordements(page)).toEqual([]);
  // La voix est simulée : le jeu doit dire le son tout seul au début, puis au bouton 🔊, puis le mot de la caisse cassée.
  await page.evaluate(() => { window.__dit = []; window.Voix.disponible = () => true; window.Voix.lire = (t) => { window.__dit.push(t); return true; }; });
  await page.locator('.mj-aventure [data-table="S"]').click();   // le son [ʃ] de « chat »
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  const s = await jeu(page);
  expect(s.cible).toBe('S');
  await expect(page.locator('[data-cible]')).toContainText('[ʃ] comme dans « chat »');
  await expect(page.locator('[data-ecoute]')).toBeVisible();
  const dits = await page.evaluate(() => window.__dit.slice());
  expect(dits.length).toBe(1);                                  // dit tout seul, une seule fois
  expect(dits[0]).toContain('Comme dans chat');
  await page.locator('[data-ecoute]').click();
  expect(await page.evaluate(() => window.__dit.length)).toBe(2);   // et à chaque appui sur 🔊
  formeManche(s);
  for (const b of s.caisses) {                                    // une caisse est bonne si son mot contient vraiment le son
    const m = await page.evaluate((mot) => window.Phonemes.mot(mot), b.label);
    expect(m).toBeTruthy();
    expect(m.sons.includes('S')).toBe(b.correct);
  }
  const bonne = s.caisses.find((b) => b.correct && b.etage === 1);
  await casserBonne(page);
  expect(await page.evaluate(() => window.__dit)).toContain(bonne.label);   // le mot cassé est dit
  await canvasDessine(page);
  await casserMauvaise(page);
  expect(erreurs).toEqual([]);
});

test('Aventure des sons : aux niveaux 1 à 5, le son de la bonne caisse est au début du mot', async ({ page }) => {
  await accueil(page);
  await ouvrir(page, 'Aventure des sons');
  await page.locator('.mj-aventure [data-table="S"]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  const debut = await page.evaluate(() => window.__mjAventure.etat().caisses.filter((b) => b.correct).map((b) => window.Phonemes.mot(b.label).sons[0]));
  expect(debut.every((x) => x === 'S')).toBe(true);              // niveaux 1 à 5 : le son est au début du mot
});

test('Aventure des capitales : un pays avec son drapeau, la caisse de sa capitale, +1 par bonne caisse @smoke', async ({ page }) => {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  await ouvrir(page, 'Aventure des capitales');
  await expect(page.locator('.mj-aventure h3')).toHaveText('Choisis tes pays');
  await expect(page.locator('.mj-aventure [data-table]')).toHaveText(['Facile', 'Moyen', 'Difficile', 'Expert']);
  expect(await debordements(page)).toEqual([]);
  await page.locator('.mj-aventure [data-table="f"]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  const s = await jeu(page);
  expect(s.tables).toEqual(['f']);
  const pays = await page.evaluate((code) => window.Geographie.MONDE.filter((p) => p[0] === code)[0], s.cible);
  await expect(page.locator('[data-cible]')).toHaveText(pays[1].split('|')[0]);
  await expect(page.locator('[data-drapeau]')).toBeVisible();
  await expect(page.locator('[data-drapeau]')).toHaveAttribute('src', 'img/drapeaux/' + s.cible + '.svg');
  formeManche(s);
  const bonne = s.caisses.find((b) => b.correct && b.etage === 1);
  expect(bonne.label).toBe(pays[2].split('|')[0]);              // la bonne caisse est la capitale du pays
  await canvasDessine(page);
  await casserMauvaise(page);
  await casserBonne(page);
  expect(erreurs).toEqual([]);
});

test('Aventures : les trois jeux sont dans le menu, avec leur tuile, et le drapeau comme le bouton 🔊 tiennent à l’écran', async ({ page }) => {
  await accueil(page);
  await page.locator('#btn-minijeux').click();
  for (const nom of ['Aventure des additions', 'Aventure des sons', 'Aventure des capitales']) {
    const carte = page.locator('.minijeu-carte', { hasText: nom }).first();
    await expect(carte).toBeVisible();
    await expect.poll(() => carte.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
  await ouvrir(page, 'Aventure des capitales');
  await page.locator('.mj-aventure [data-toutes]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  expect(await debordements(page)).toEqual([]);
  const r = await page.locator('.mj-cible').boundingBox(), v = page.viewportSize();
  expect(r.x + r.width).toBeLessThanOrEqual(v.width + 1);
  expect(r.y + r.height).toBeLessThanOrEqual(v.height + 1);
});
