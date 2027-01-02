// Mini-jeux : les favoris sont rangés dans le COMPTE, pas sur l'appareil (v11.7, demande du 03/12/2026).
// Une personne qui se connecte sur un autre appareil (ordinateur, tablette, téléphone) retrouve ses favoris.
// Le service Supabase est imité (page.route) : aucun appel réseau réel.
const { test, expect } = require('./base');
const { rapide, creerJoueurs } = require('./aide');
const C = require('../js/compte.js');
const E = require('../js/etoiles.js');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';
const UTILISATEUR = { id: '11111111-2222-3333-4444-555555555555', email: 'joueur@example.com' };
const sessionValide = () => ({ access_token: 'jeton-test', refresh_token: 'renouveau-test', expires_at: Math.floor(Date.now() / 1000) + 3600, user: UTILISATEUR });
const progression = (favoris) => ({ v: 1, total: 0, gemmes: 0, journal: [], parJour: {}, coffresJour: {}, coffresNiveau: {}, coffresMega: {}, visites: [], defis: {}, parties: [], simplesDepuis: 1, defisEnCours: {}, defisQuittes: {}, favoris });

// Imite le compte : lecture et écriture de la progression. Renvoie ce que le jeu a envoyé.
async function service(page, distant) {
  const envois = { progression: [] };
  await page.route(SERVICE + '/**', async (route) => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    const json = (status, corps) => route.fulfill({ status, contentType: 'application/json', body: corps === undefined ? '' : JSON.stringify(corps) });
    if (url.pathname === '/auth/v1/user') return json(200, UTILISATEUR);
    if (url.pathname === '/rest/v1/rpc/mon_profil') return json(200, { pseudo: 'Joueur01', pseudo_auto: false, a_proposer: false });
    if (url.pathname === '/rest/v1/progression' && m === 'GET') return json(200, distant ? [{ donnees: distant }] : []);
    if (url.pathname === '/rest/v1/progression' && m === 'POST') { const d = req.postDataJSON(); envois.progression.push(d); distant = d.donnees; return json(201); }
    return json(404, { message: 'inconnu' });
  });
  return envois;
}
async function appareil(page, { local = null, anciens = null, distant = null } = {}) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(([l, a]) => {
    window.AVENTURA_DELAI_SYNCHRO = 0;
    if (sessionStorage.getItem('test-prepare')) return;
    sessionStorage.setItem('test-prepare', '1');
    localStorage.setItem('ludo-vu', '1');
    localStorage.setItem('ludoaventura-session', JSON.stringify({ access_token: 'jeton-test', refresh_token: 'renouveau-test', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '11111111-2222-3333-4444-555555555555', email: 'joueur@example.com' } }));
    if (l) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(l));
    if (a) localStorage.setItem('ludoaventura-mj-favoris', JSON.stringify(a));
  }, [local, anciens]);
  const envois = await service(page, distant);
  await page.goto('./');
  return envois;
}
const noms = (page) => page.locator('.mj-ligne[data-cat="favoris"] .minijeu-nom').allTextContents();

test.describe('fusion des favoris (logique)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('le choix le plus récent de chaque jeu gagne : un retrait récent n’est pas annulé par un autre appareil', () => {
    const a = { reperes: { on: false, t: 300 }, bulles: { on: true, t: 100 } };
    const b = { reperes: { on: true, t: 200 }, bulles: { on: false, t: 150 }, sons: { on: true, t: 50 } };
    expect(E.fusionnerFavoris(a, b)).toEqual({ reperes: { on: false, t: 300 }, bulles: { on: false, t: 150 }, sons: { on: true, t: 50 } });
    expect(E.fusionnerFavoris(b, a)).toEqual(E.fusionnerFavoris(a, b));
  });

  test('la fusion des progressions garde les favoris des deux côtés ; entrées abîmées ignorées', () => {
    const local = { v: 1, total: 5, favoris: { reperes: { on: true, t: 10 }, abime: 'x' } };
    const distant = { v: 1, total: 5, favoris: { bulles: { on: true, t: 20 } } };
    expect(C.fusionner(local, distant, { total: 5 }).favoris).toEqual({ reperes: { on: true, t: 10 }, bulles: { on: true, t: 20 } });
    expect(C.fusionner({ v: 1, total: 1 }, distant, {}).favoris).toEqual({ bulles: { on: true, t: 20 } });
  });

  test('basculer, lister dans l’ordre d’ajout, reprendre d’anciens favoris sans écraser un choix du compte', () => {
    let t = 1000;
    const c = new E.Compte(null, () => new Date(t));
    expect(c.basculerFavori('reperes')).toBe(true);
    t = 1000; // même milliseconde : l'ordre est tout de même gardé
    expect(c.basculerFavori('bulles')).toBe(true);
    expect(c.favorisListe()).toEqual(['reperes', 'bulles']);
    expect(c.basculerFavori('reperes')).toBe(false);
    expect(c.favorisListe()).toEqual(['bulles']);
    expect(c.importerFavoris(['reperes', 'sons', 'bulles', 42])).toBe(1); // « reperes » (retiré) et « bulles » : le choix du compte reste
    expect(c.favorisListe().sort()).toEqual(['bulles', 'sons']);
  });
});

test('Favoris du compte : un autre appareil, une fois connecté, retrouve les favoris dans l’ordre où ils ont été ajoutés @smoke', async ({ page }) => {
  await appareil(page, { distant: progression({ reperes: { on: true, t: 1000 }, 'quiz-histoire-ren': { on: true, t: 2000 }, bulles: { on: false, t: 3000 } }) });
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne').first()).toHaveAttribute('data-cat', 'favoris');
  expect(await noms(page)).toEqual(['Chasse aux lettres', 'Quiz Renaissance']); // « Les bulles » a été retiré sur le compte
});

test('Favoris du compte : ajouter ou retirer est envoyé au compte, avec les favoris déjà présents', async ({ page }) => {
  const envois = await appareil(page, { distant: progression({ reperes: { on: true, t: 1000 } }) });
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne[data-cat="favoris"]')).toBeVisible();
  const n = envois.progression.length;
  await page.locator('.mj-ligne[data-cat="chiffres"] .minijeu-fav[data-fav="bulles"]').click();
  await expect.poll(() => envois.progression.length).toBeGreaterThan(n);
  let f = envois.progression.at(-1).donnees.favoris;
  expect(f.reperes.on).toBe(true);
  expect(f.bulles.on).toBe(true);
  expect(f.bulles.t).toBeGreaterThan(f.reperes.t);
  await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-fav[data-fav="reperes"]').click();
  await expect.poll(() => envois.progression.at(-1).donnees.favoris.reperes.on).toBe(false); // retrait gardé, pour les autres appareils
  expect(await noms(page)).toEqual(['Les bulles']);
});

test('Favoris : ceux gardés sur l’appareil avant la v11.7 passent dans le compte, sans effacer ceux du compte', async ({ page }) => {
  const envois = await appareil(page, { anciens: ['bulles', 'reperes', 'inconnu'], distant: progression({ reperes: { on: false, t: 5000 } }) });
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect.poll(() => envois.progression.length).toBeGreaterThan(0);
  expect(await noms(page)).toEqual(['Les bulles']); // « reperes » avait été retiré sur le compte, plus récemment
  const f = envois.progression.at(-1).donnees.favoris;
  expect(f.bulles.on).toBe(true);
  expect(f.reperes).toEqual({ on: false, t: 5000 });
  expect(await page.evaluate(() => localStorage.getItem('ludoaventura-mj-favoris'))).toBeNull(); // l'ancienne clé est supprimée
});

test('Favoris : la liste ouverte se met à jour quand la synchronisation apporte les favoris d’un autre appareil', async ({ page }) => {
  await appareil(page, { distant: progression({}) });
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne').first()).toBeVisible();
  await expect(page.locator('.mj-ligne[data-cat="favoris"]')).toHaveCount(0);
  // Un autre appareil a ajouté un favori ; la progression du compte arrive pendant que la liste est affichée.
  await page.evaluate(() => {
    const c = window.Recompenses.compte;
    c.etat.favoris = { bulles: { on: true, t: Date.now() } };
    document.dispatchEvent(new Event('aventura-progression'));
  });
  expect(await noms(page)).toEqual(['Les bulles']);
});

// v11.98 (demande du 02/01/2027) : le favori est un cœur (plus une étoile) ; sélectionné, il est plein et rouge rosé sur pastille blanche.
test('Favoris : un cœur sur chaque tuile, rouge rosé quand il est sélectionné, et un cœur devant le titre de la ligne @smoke', async ({ page }) => {
  await appareil(page);
  await page.getByRole('button', { name: /Mini-jeux/ }).first().click();
  const bouton = page.locator('.minijeu-fav[data-fav="reperes"]').first();
  const style = () => bouton.evaluate((b) => { const p = getComputedStyle(b.querySelector('.minijeu-coeur')); return { fond: getComputedStyle(b).backgroundColor, trait: p.stroke, plein: p.fill }; });
  await expect(page.locator('.minijeu-etoile')).toHaveCount(0);
  await expect.poll(async () => (await style()).plein).toBe('none');
  await bouton.click();
  await expect.poll(style).toEqual({ fond: 'rgb(255, 255, 255)', trait: 'none', plein: 'rgb(224, 51, 95)' });
  await expect(page.locator('.mj-ligne[data-cat="favoris"] .mj-ligne-titre')).toContainText('❤️');
});
