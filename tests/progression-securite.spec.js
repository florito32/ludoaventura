// Audit de sécurité du 10/12/2026 (E1 partie base, F1, M2) : migration outils/supabase/20261210_droits_anonymes_progression.sql.
// La base refuse désormais : une progression qui n'est pas un objet JSON, de plus de 1 000 000 octets, ou dont total / gemmes /
// joueurs / journal / parties / visites n'ont pas le bon type ; toute écriture d'un compte anonyme ; toute suppression directe.
// Ces tests imitent le service Supabase AVEC ces mêmes règles (page.route) et vérifient que la sauvegarde et le chargement
// de la progression marchent toujours. Le comportement de la vraie base a été vérifié en SQL (voir la pull request).
const { test, expect } = require('@playwright/test');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';
const REEL = { id: '11111111-2222-3333-4444-555555555555', email: 'joueur@example.com' };
const ANONYME = { id: '99999999-8888-7777-6666-555555555555', email: null };
const TAILLE_MAX = 1000000; // octets, comme la contrainte progression_taille_forme

function progression(total, gemmes = 0) {
  return { v: 1, total, gemmes, journal: [], parJour: {}, coffresJour: {}, coffresNiveau: {}, coffresMega: {}, visites: [], defis: {}, parties: [], simplesDepuis: 1, defisEnCours: {}, defisQuittes: {} };
}
// Texte JSON tel que PostgreSQL l'écrit pour un jsonb (« , » et « : » suivis d'une espace) : sert à mesurer la taille.
function texteJsonb(v) {
  if (Array.isArray(v)) return '[' + v.map(texteJsonb).join(', ') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).map((k) => JSON.stringify(k) + ': ' + texteJsonb(v[k])).join(', ') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
// Même règle que la contrainte de la base ; rend la raison du refus, ou '' si la progression est acceptée.
function refusContrainte(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'pas un objet';
  if (Buffer.byteLength(texteJsonb(d), 'utf8') > TAILLE_MAX) return 'trop grande';
  for (const k of ['total', 'gemmes']) if (k in d && typeof d[k] !== 'number') return k + ' n’est pas un nombre';
  for (const k of ['joueurs', 'journal', 'parties', 'visites']) if (k in d && !Array.isArray(d[k])) return k + ' n’est pas une liste';
  return '';
}

// Service imité avec les règles de la base : jeton « anonyme » = compte anonyme (écriture refusée, comme la règle RLS).
async function service(page, { distant = null } = {}) {
  const envois = { acceptes: [], refuses: [], suppressions: 0 };
  await page.route(SERVICE + '/**', async (route) => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    const json = (status, corps) => route.fulfill({ status, contentType: 'application/json', body: corps === undefined ? '' : JSON.stringify(corps) });
    const anonyme = /anonyme/.test(req.headers().authorization || '');
    if (url.pathname === '/auth/v1/user') return json(200, anonyme ? { ...ANONYME, is_anonymous: true } : REEL);
    if (url.pathname.startsWith('/rest/v1/rpc/')) return json(200, null);
    if (url.pathname === '/rest/v1/progression' && m === 'GET') return json(200, distant ? [{ donnees: distant }] : []);
    if (url.pathname === '/rest/v1/progression' && m === 'POST') {
      const corps = req.postDataJSON();
      if (anonyme) { envois.refuses.push('anonyme'); return json(403, { code: '42501', message: 'new row violates row-level security policy for table "progression"' }); }
      const raison = refusContrainte(corps.donnees);
      if (raison) { envois.refuses.push(raison); return json(400, { code: '23514', message: 'violates check constraint "progression_taille_forme"' }); }
      envois.acceptes.push(corps); distant = corps.donnees; return json(201);
    }
    if (url.pathname === '/rest/v1/progression' && m === 'DELETE') { envois.suppressions++; return json(403, { code: '42501', message: 'permission denied for table progression' }); }
    return json(404, { message: 'inconnu' });
  });
  return envois;
}
async function preparer(page, { local = null, utilisateur = REEL, jeton = 'jeton-test' } = {}) {
  const session = { access_token: jeton, refresh_token: 'renouveau-test', expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: utilisateur.id, email: utilisateur.email, anonyme: utilisateur === ANONYME } };
  await page.addInitScript(([l, s]) => {
    window.AVENTURA_DELAI_SYNCHRO = 0;
    if (sessionStorage.getItem('test-prepare')) return;
    sessionStorage.setItem('test-prepare', '1');
    localStorage.setItem('ludo-vu', '1');
    if (l) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(l));
    localStorage.setItem('ludoaventura-session', JSON.stringify(s));
  }, [local, session]);
}

test('vrai compte : la progression se charge depuis le compte, puis chaque gain est sauvegardé et accepté par la base', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  // Nouvel appareil : rien en local, 40 ⭐ et 2 pierres sur le compte.
  await preparer(page);
  const envois = await service(page, { distant: progression(40, 2) });
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => window.Recompenses.compte.etat.total)).toBe(40); // chargement
  await expect.poll(() => envois.acceptes.length).toBeGreaterThan(0);
  await page.evaluate(() => window.Recompenses.compte.gagner(5, 'partie', 'test'));
  await expect.poll(() => envois.acceptes.at(-1).donnees.total).toBe(45); // sauvegarde
  expect(envois.acceptes.at(-1).donnees.gemmes).toBe(2);
  expect(envois.refuses).toEqual([]);
  expect(envois.suppressions).toBe(0); // le jeu ne supprime jamais directement sa progression
  expect(await page.evaluate(() => window.Compte.etat.synchro)).toBe('ok');
  // Rechargement : la progression revient bien du compte.
  await page.evaluate(() => localStorage.removeItem('ludoaventura-etoiles'));
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Recompenses.compte.etat.total)).toBe(45);
  expect(envois.refuses).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('ancien compte anonyme : l’écriture est refusée par la base, le jeu reste utilisable et garde la progression de l’appareil', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await preparer(page, { local: progression(12), utilisateur: ANONYME, jeton: 'jeton-anonyme' });
  const envois = await service(page, { distant: progression(0) });
  await page.goto('./');
  await expect.poll(() => envois.refuses.length).toBeGreaterThan(0);
  expect(envois.refuses[0]).toBe('anonyme');
  await expect.poll(() => page.evaluate(() => window.Compte.etat.synchro)).toBe('erreur');
  expect(await page.evaluate(() => window.Recompenses.compte.etat.total)).toBe(12); // rien n'est perdu sur l'appareil
  await expect(page.locator('#btn-compte')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('contrainte de la base : une très grosse progression réaliste reste loin du seuil, les formes interdites sont refusées', () => {
  test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit');
  // 6 joueurs, 3 ans de jeu quotidien, journal et parties pleins (plafonds de js/etoiles.js : 200 et 50).
  const jours = Array.from({ length: 3 * 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10));
  const parJour = Object.fromEntries(jours.map((j) => [j, 37]));
  const rec = { ...progression(99999, 999), parJour, coffresJour: parJour, visites: jours, journal: Array.from({ length: 200 }, (_, i) => ({ quand: '2026-12-10T10:00:00.000Z', jour: '2026-12-10', type: 'partie', n: i, texte: 'Partie gagnée' })), parties: Array.from({ length: 50 }, (_, i) => 'partie-' + i) };
  const grosse = { ...rec, joueurs: Array.from({ length: 6 }, (_, i) => ({ id: 'j' + i, nom: 'Joueur ' + i, rec, niveaux: {} })) };
  const taille = Buffer.byteLength(texteJsonb(grosse), 'utf8');
  expect(refusContrainte(grosse)).toBe('');
  expect(taille).toBeLessThan(TAILLE_MAX);
  expect(refusContrainte(progression(0))).toBe('');
  expect(refusContrainte([1])).toBe('pas un objet');
  expect(refusContrainte({ ...progression(0), total: '10' })).toBe('total n’est pas un nombre');
  expect(refusContrainte({ ...progression(0), joueurs: {} })).toBe('joueurs n’est pas une liste');
  expect(refusContrainte({ x: 'a'.repeat(TAILLE_MAX) })).toBe('trop grande');
});
