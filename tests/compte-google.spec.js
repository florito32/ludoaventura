// Bouton « Continuer avec Google » à la création du compte (v11.19, backlog ligne 698, demande du 10/12/2026).
// Le service Supabase est imité (page.route) : aucun appel réseau réel.
const { test, expect } = require('@playwright/test');

const SERVICE = 'https://qxaaqcivtnhikppwmgdh.supabase.co';

async function ouvrir(page) {
  await page.addInitScript(() => { window.AVENTURA_DELAI_SYNCHRO = 0; localStorage.setItem('ludo-vu', '1'); });
  await page.route(SERVICE + '/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Google (imité)</p>' }));
  await page.goto('./');
  await page.locator('#btn-parametres').click();
}
const sansDebordement = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('le logo Google (18 px) est sur les 3 boutons, sans débordement', async ({ page }) => {
  await ouvrir(page);
  for (const id of ['compte-google', 'compte-google-carte']) {
    const b = page.locator('#' + id);
    await b.scrollIntoViewIfNeeded();
    await expect(b).toBeVisible();
    await expect(b).toContainText('Continuer avec Google');
    const logo = b.locator('img.g-logo');
    await expect(logo).toHaveJSProperty('complete', true);
    expect(await logo.evaluate((i) => i.naturalWidth > 0 && Math.round(i.getBoundingClientRect().width))).toBe(18);
  }
  expect(await sansDebordement(page)).toBe(true);
  await page.locator('#compte-creer').click();
  const b = page.locator('#creation-google');
  await expect(b).toBeVisible();
  expect(await b.locator('img.g-logo').evaluate((i) => i.naturalWidth > 0 && Math.round(i.getBoundingClientRect().width))).toBe(18);
  // Le bouton est en haut du formulaire, avant le champ e-mail.
  expect(await page.evaluate(() => document.getElementById('creation-google').getBoundingClientRect().top < document.getElementById('creation-email').getBoundingClientRect().top)).toBe(true);
  expect(await sansDebordement(page)).toBe(true);
});

// Chaque bouton envoie vers l'adresse de connexion Google du service (la navigation est interceptée puis arrêtée).
for (const [id, avant] of [['compte-google', null], ['compte-google-carte', null], ['creation-google', '#compte-creer']]) {
  test('le bouton #' + id + ' envoie vers la connexion Google du service', async ({ page }) => {
    await ouvrir(page);
    if (avant) await page.locator(avant).click();
    const b = page.locator('#' + id);
    await b.scrollIntoViewIfNeeded();
    const requete = page.waitForRequest((r) => r.url().startsWith(SERVICE + '/auth/v1/authorize'));
    await b.click();
    const url = new URL((await requete).url());
    expect(url.searchParams.get('provider')).toBe('google');
    expect(url.searchParams.get('redirect_to')).toContain('http');
  });
}

test('la fenêtre du lancement ne propose pas Google (choix de l’utilisateur)', async ({ page }) => {
  await page.addInitScript(() => { window.AVENTURA_FENETRE_COMPTE = true; });
  await page.goto('./');
  const f = page.locator('#fenetre-compte');
  await expect(f).toBeVisible();
  await expect(f.getByText('Google')).toHaveCount(0);
});
