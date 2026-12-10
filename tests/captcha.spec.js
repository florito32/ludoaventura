// CAPTCHA Cloudflare Turnstile (v11.25, audit de sécurité E1, demande du 10/12/2026).
// Supabase et Turnstile sont imités (page.route) : aucun appel réseau réel pendant les tests.
// Avec une clé de site (window.AVENTURA_CLE_TURNSTILE), chaque envoi protégé porte un jeton neuf dans
// gotrue_meta_security.captcha_token ; sans clé (cas actuel tant que la clé n'est pas réglée), rien ne change.
const { test, expect } = require('@playwright/test');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';
const UTILISATEUR = { id: '11111111-2222-3333-4444-555555555555', email: 'joueur@example.com' };
const SESSION = { access_token: 'jeton-test', refresh_token: 'renouveau-test', expires_in: 3600, token_type: 'bearer', user: UTILISATEUR };
// Clé de test publiée par Cloudflare (« passe toujours ») : https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const CLE_TEST = '1x00000000000000000000AA';

// Faux Turnstile : chaque cadre donne un jeton numéroté juste après son affichage, et un nouveau après chaque remise à zéro.
const FAUX_TURNSTILE = `
  (function () {
    var n = 0, cadres = [];
    function donner(i) { setTimeout(function () { n++; cadres[i].o.callback('jeton-' + n); }, 20); }
    window.turnstile = {
      render: function (el, o) {
        var d = document.createElement('div'); d.className = 'faux-turnstile'; d.textContent = 'Je suis humain';
        d.style.cssText = 'width:100%;min-width:300px;height:65px;border:1px solid #ccc;box-sizing:border-box';
        el.appendChild(d); cadres.push({ el: el, o: o, cle: o.sitekey }); window.__cleTurnstile = o.sitekey;
        donner(cadres.length - 1); return cadres.length - 1;
      },
      reset: function (i) { donner(i); }
    };
  })();`;

async function service(page, { erreur = null } = {}) {
  const envois = { connexion: [], inscription: [], oubli: [], renvoi: [], cloudflare: 0 };
  await page.route('https://challenges.cloudflare.com/**', (route) => { envois.cloudflare++; return route.fulfill({ contentType: 'text/javascript', body: FAUX_TURNSTILE }); });
  await page.route(SERVICE + '/**', async (route) => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    const json = (status, corps) => route.fulfill({ status, contentType: 'application/json', body: corps === undefined ? '' : JSON.stringify(corps) });
    if (url.pathname === '/auth/v1/token') { envois.connexion.push(req.postDataJSON()); return erreur ? json(400, erreur) : json(200, SESSION); }
    if (url.pathname === '/auth/v1/user') return json(200, UTILISATEUR);
    if (url.pathname === '/rest/v1/rpc/pseudo_disponible') return json(200, 'ok');
    if (url.pathname === '/auth/v1/signup') { envois.inscription.push(req.postDataJSON()); return json(200, { id: 'nouveau', email: req.postDataJSON().email }); }
    if (url.pathname === '/auth/v1/resend') { envois.renvoi.push(req.postDataJSON()); return json(200, {}); }
    if (url.pathname === '/auth/v1/recover') { envois.oubli.push(req.postDataJSON()); return json(200, {}); }
    if (url.pathname === '/rest/v1/progression' && m === 'GET') return json(200, []);
    if (url.pathname === '/rest/v1/progression' && m === 'POST') return json(201);
    return json(200, null);
  });
  return envois;
}
async function preparer(page, { cle = CLE_TEST } = {}) {
  await page.addInitScript((c) => {
    window.AVENTURA_DELAI_SYNCHRO = 0;
    if (c) window.AVENTURA_CLE_TURNSTILE = c;
    localStorage.setItem('ludo-vu', '1');
  }, cle);
}
const jeton = (corps) => corps && corps.gotrue_meta_security && corps.gotrue_meta_security.captcha_token;
const sansDebordement = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('connexion par e-mail : le cadre « Je suis humain » est dans le formulaire et son jeton part avec la demande', async ({ page }) => {
  await preparer(page);
  const envois = await service(page);
  await page.goto('./');
  await page.locator('#btn-parametres').click();
  const cadre = page.locator('#compte-captcha');
  await expect(cadre).toBeVisible();
  await expect(cadre.locator('.faux-turnstile')).toBeVisible();
  expect(await page.evaluate(() => window.__cleTurnstile)).toBe(CLE_TEST);
  // Le cadre est entre le mot de passe et « Se connecter », sans dépasser de la carte ni de l'écran.
  const boiteCadre = await cadre.boundingBox(), boiteBouton = await page.locator('#compte-entrer').boundingBox();
  const boiteCarte = await page.locator('#compte-form').boundingBox();
  expect(boiteCadre.y + boiteCadre.height).toBeLessThanOrEqual(boiteBouton.y + 1);
  expect(boiteCadre.x + boiteCadre.width).toBeLessThanOrEqual(boiteCarte.x + boiteCarte.width + 1);
  expect(await sansDebordement(page)).toBe(true);
  // La ligne RGPD qui nomme Turnstile apparaît.
  await page.locator('#onglet-rgpd').click();
  await expect(page.locator('#rgpd-captcha')).toBeVisible();
  await page.locator('#onglet-id').click();
  await page.locator('#compte-email').fill('joueur@example.com');
  await page.locator('#compte-mdp').fill('secret123');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.locator('#compte-message')).toContainText('Tu es connecté');
  expect(envois.connexion).toHaveLength(1);
  expect(jeton(envois.connexion[0])).toMatch(/^jeton-\d+$/);
  expect(envois.connexion[0].email).toBe('joueur@example.com');
});

test('création de compte, renvoi de l’e-mail et mot de passe oublié : un jeton neuf à chaque envoi', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur' && test.info().project.name !== 'telephone-carre', 'deux formats suffisent');
  await preparer(page);
  const envois = await service(page);
  await page.goto('./');
  await page.locator('#btn-parametres').click();
  // Mot de passe oublié (même cadre que la connexion), deux fois : deux jetons différents.
  await page.locator('#compte-email').fill('nouveau@example.com');
  await page.getByRole('button', { name: 'Mot de passe oublié ?' }).click();
  await expect(page.locator('#compte-message')).toContainText('un e-mail vient de partir');
  await page.getByRole('button', { name: 'Mot de passe oublié ?' }).click();
  await expect.poll(() => envois.oubli.length).toBe(2);
  expect(jeton(envois.oubli[0])).toBeTruthy();
  expect(jeton(envois.oubli[1])).toBeTruthy();
  expect(jeton(envois.oubli[1])).not.toBe(jeton(envois.oubli[0]));
  // Création de compte : cadre propre au formulaire.
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page.locator('#creation-captcha .faux-turnstile')).toBeVisible();
  expect(await sansDebordement(page)).toBe(true);
  await page.locator('#creation-email').fill('nouveau@example.com');
  await page.locator('#creation-pseudo').fill('Lina_Rose');
  await page.locator('#creation-mdp').fill('secret123');
  await page.locator('#creation-mdp2').fill('secret123');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('heading', { name: 'Vérifie tes e-mails' })).toBeVisible();
  expect(envois.inscription).toHaveLength(1);
  expect(envois.inscription[0]).toMatchObject({ email: 'nouveau@example.com', password: 'secret123', data: { pseudo: 'Lina_Rose' } });
  expect(jeton(envois.inscription[0])).toBeTruthy();
  // « Renvoyer l'e-mail » : son propre cadre sur l'écran d'attente.
  await expect(page.locator('#attente-captcha .faux-turnstile')).toBeVisible();
  expect(await sansDebordement(page)).toBe(true);
  await page.getByRole('button', { name: 'Renvoyer l’e-mail' }).click();
  await expect(page.locator('#compte-message')).toContainText('nouvel e-mail');
  expect(envois.renvoi).toHaveLength(1);
  expect(envois.renvoi[0]).toMatchObject({ type: 'signup', email: 'nouveau@example.com' });
  expect(jeton(envois.renvoi[0])).toBeTruthy();
  const tous = [...envois.oubli, ...envois.inscription, ...envois.renvoi].map(jeton);
  expect(new Set(tous).size).toBe(tous.length); // aucun jeton réutilisé
});

test('vérification refusée par le serveur : message clair en français', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  await preparer(page);
  await service(page, { erreur: { error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (timeout-or-duplicate)' } });
  await page.goto('./');
  await page.locator('#btn-parametres').click();
  await page.locator('#compte-email').fill('joueur@example.com');
  await page.locator('#compte-mdp').fill('secret123');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.locator('#compte-message')).toHaveText('La vérification « Je suis humain » a échoué : réessaie dans un instant.');
  await expect(page.locator('#compte-invite')).toBeVisible();
});

test('sans clé Turnstile (réglage actuel) : aucun cadre, aucun appel à Cloudflare, demandes inchangées', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  await preparer(page, { cle: null });
  const envois = await service(page);
  await page.goto('./');
  await page.locator('#btn-parametres').click();
  for (const id of ['compte-captcha', 'creation-captcha', 'attente-captcha', 'rgpd-captcha']) await expect(page.locator('#' + id)).toBeHidden();
  await page.locator('#compte-email').fill('joueur@example.com');
  await page.locator('#compte-mdp').fill('secret123');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.locator('#compte-message')).toContainText('Tu es connecté');
  expect(envois.connexion).toEqual([{ email: 'joueur@example.com', password: 'secret123' }]);
  expect(envois.cloudflare).toBe(0);
});

test('clé de site Turnstile réglée dans le jeu (v11.26) : format attendu, jamais la clé secrète', () => {
  test.skip(test.info().project.name !== 'ordinateur', 'test de lecture du code : un format suffit');
  const code = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'compte.js'), 'utf8');
  const cle = (code.match(/var CLE_TURNSTILE = '([^']*)'/) || [])[1];
  expect(cle).toMatch(/^0x4[A-Za-z0-9_-]{21}$/); // clé de site : 24 caractères, commence par 0x4
  expect(code.match(/0x4[A-Za-z0-9_-]{21,}/g)).toEqual([cle]); // une seule clé dans le code : la clé de site, jamais la secrète
});
