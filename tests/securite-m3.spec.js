// Audit de sécurité M3 (10/12/2026) : Content-Security-Policy en balise meta sur toutes les pages HTML publiées.
// GitHub Pages ne permet pas d'en-têtes HTTP personnalisés : la CSP est posée dans <head>, juste après le jeu de caractères.
// tests/base.js fait déjà échouer TOUT test qui déclenche une erreur CSP ; ce fichier vérifie en plus la règle elle-même
// et parcourt les écrans et chacun des mini-jeux.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue, lancerPartie } = require('./aide');
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const PAGES = ['index.html', ...fs.readdirSync(path.join(RACINE, 'outils')).filter((n) => /^propositions-.*\.html$/.test(n)).map((n) => 'outils/' + n)];

function csp(html) {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  if (!m) return null;
  const d = {};
  m[1].split(';').map((x) => x.trim()).filter(Boolean).forEach((x) => { const [k, ...v] = x.split(/\s+/); d[k] = v; });
  return { brut: m[1], d, position: m.index };
}

test('chaque page HTML publiée a sa CSP, avant tout script et toute feuille de style, sans script en ligne', () => {
  expect(PAGES.length).toBeGreaterThan(5);
  for (const f of PAGES) {
    const html = lire(f), c = csp(html);
    expect(c, f + ' : CSP manquante').not.toBeNull();
    expect(c.position, f + ' : CSP après un script ou une feuille').toBeLessThan(Math.min(...['<script', '<link rel="stylesheet"', '<style'].map((t) => (html.indexOf(t) + 1 || 1e9) - 1)));
    expect(c.d['script-src'], f).not.toContain("'unsafe-inline'");
    expect(c.d['script-src'], f).not.toContain("'unsafe-eval'");
    expect(c.d['object-src'], f).toEqual(["'none'"]);
    expect(c.d['base-uri'], f).toEqual(["'self'"]);
    expect(c.d['default-src'], f).toEqual(["'self'"]);
    expect(html, f + ' : script en ligne').not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
    expect(html, f + ' : gestionnaire en ligne').not.toMatch(/<[^>]+\son[a-z]+=["']/);
  }
});

test('modèles d’e-mails publiés : CSP qui interdit tout script', () => {
  const emails = fs.readdirSync(path.join(RACINE, 'outils/emails')).filter((n) => n.endsWith('.html'));
  expect(emails.length).toBeGreaterThan(0);
  for (const n of emails) {
    const html = lire('outils/emails/' + n), c = csp(html);
    expect(c, n + ' : CSP manquante').not.toBeNull();
    expect(c.d['default-src'], n).toEqual(["'none'"]);
    expect(c.d['script-src'], n).toBeUndefined(); // donc 'none' (default-src)
    expect(c.d['base-uri'], n).toEqual(["'none'"]);
    expect(html, n).not.toMatch(/<script/);
  }
});

test('StylesEnLigne.poser : propriétés posées une à une, sur un élément HTML ou SVG, sans erreur CSP', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  const r = await page.evaluate(() => {
    const d = document.createElement('div'); document.body.appendChild(d);
    window.StylesEnLigne.poser(d, 'left:12px;top:3px;--c:#d62828');
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); document.body.appendChild(s);
    window.StylesEnLigne.poser(s, 'width:40px;z-index:2');
    const res = [d.style.left, d.style.top, d.style.getPropertyValue('--c').trim(), s.style.width, s.style.zIndex];
    d.remove(); s.remove(); return res;
  });
  expect(r).toEqual(['12px', '3px', '#d62828', '40px', '2']);
});

test('index.html : la règle la plus stricte (scripts du site + CAPTCHA, Supabase seulement, aucun style en ligne)', () => {
  const html = lire('index.html'), { d } = csp(html);
  expect(d['script-src']).toEqual(["'self'", 'https://challenges.cloudflare.com']);
  expect(d['style-src']).toEqual(["'self'"]);
  expect(d['connect-src']).toEqual(["'self'", 'https://qxaaqcivtnhikppwmgdh.supabase.co']);
  expect(d['frame-src']).toEqual(['https://challenges.cloudflare.com']);
  expect(d['img-src']).toEqual(["'self'", 'data:']);
  expect(d['form-action']).toEqual(["'self'"]);
  expect(html.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/\sstyle=/);
  // Les écrans écrivent leurs styles calculés dans data-css (js/styles-en-ligne.js), jamais dans style="…".
  for (const f of fs.readdirSync(path.join(RACINE, 'js')).filter((n) => n.endsWith('.js'))) {
    const code = lire('js/' + f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // les commentaires peuvent en parler
    expect(code, 'js/' + f).not.toMatch(/(?<![-\w])style=(\\?["'])/);
    // MDN (CSP: style-src-attr) : style.cssText et setAttribute('style') sont refusés par une CSP stricte (Chrome les tolère, pas
    // forcément les autres navigateurs) : propriétés posées une à une (StylesEnLigne.poser, element.style.x).
    expect(code, 'js/' + f + ' : style.cssText').not.toMatch(/\.cssText\s*\+?=/);
    expect(code, 'js/' + f + ' : setAttribute(style)').not.toMatch(/setAttribute\(\s*['"]style['"]/);
  }
  // Aucun accès réseau ailleurs que Supabase et le CAPTCHA.
  const adresses = new Set();
  for (const f of fs.readdirSync(path.join(RACINE, 'js')).filter((n) => n.endsWith('.js'))) {
    for (const m of lire('js/' + f).matchAll(/(?:fetch\(|\.src\s*=\s*)['"](https?:\/\/[^/'"]+)/g)) adresses.add(m[1]);
  }
  for (const a of adresses) expect(['https://challenges.cloudflare.com', 'https://qxaaqcivtnhikppwmgdh.supabase.co']).toContain(a);
});

test.describe('refus volontaire', () => {
  test.use({ cspAttendue: true }); // ce test provoque exprès des refus CSP
  test('la CSP est bien appliquée : un script ou un style injecté est refusé par le navigateur @smoke', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#btn-commencer')).toBeVisible();
  const r = await page.evaluate(() => new Promise((ok) => {
    const vus = [];
    document.addEventListener('securitypolicyviolation', (e) => vus.push(e.effectiveDirective || e.violatedDirective));
    const d = document.createElement('div');
    d.innerHTML = '<img src="data:," onerror="window.__csp_ko = 1"><span style="color:red">x</span>';
    document.body.appendChild(d);
    const s = document.createElement('script'); s.textContent = 'window.__csp_ko2 = 1'; document.body.appendChild(s);
    setTimeout(() => { const res = { ko: window.__csp_ko || 0, ko2: window.__csp_ko2 || 0, rouge: getComputedStyle(d.querySelector('span')).color, vus }; d.remove(); s.remove(); ok(res); }, 300);
  }));
  expect(r.ko).toBe(0);
  expect(r.ko2).toBe(0);
  expect(r.rouge).not.toBe('rgb(255, 0, 0)');
  expect(r.vus.length).toBeGreaterThanOrEqual(2);
  });
});

test('styles calculés (data-css) : figurines et dé gardent leurs valeurs, sans erreur CSP', async ({ page }) => {
  await lancerPartie(page, { joueurs: 2 });
  const fig = page.locator('#pions .figurine g.corps').first();
  await expect(fig).toHaveCount(1);
  expect(await fig.evaluate((g) => g.style.transformBox)).toBe('view-box');
  expect(await page.locator('[data-css]').count()).toBe(0); // tous recopiés par le CSSOM
  // Le dé (points posés par grid-area, js/plateau.js) est construit à chaque lancer : tests/des.spec.js le lance, sous la même surveillance.
  const pts = await page.evaluate(() => { const c = document.getElementById('de3d'); return c ? [...c.querySelectorAll('i')].filter((i) => !i.style.gridArea).length : 0; });
  expect(pts).toBe(0); // aucun point de dé sans sa place
});

test('parcours des écrans principaux sans aucune erreur CSP (surveillance de tests/base.js)', async ({ page }) => {
  await rapide(page);
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 2);
  // Mon compte : cartes, statistiques, coffres.
  await page.locator('#btn-compte').click();
  await page.locator('[data-act="stats"]').first().click();
  await expect(page.locator('.joueur-stats').first()).toBeVisible();
  expect(await page.locator('.jm-barre i').first().evaluate((i) => i.style.width)).toMatch(/%$/);
  await page.locator('[data-act="voir-coffres"]').first().click();
  await expect(page.locator('#ecran-coffres')).toBeVisible();
  // Paramètres : chaque onglet.
  await page.evaluate(() => window.Aventura.afficher('ecran-accueil'));
  await page.locator('#btn-parametres').click();
  for (const o of await page.getByRole('tab').all()) await o.click();
  // Défi du jour.
  await page.evaluate(() => window.Aventura.afficher('ecran-accueil'));
  await page.locator('#btn-defi').click();
  await expect(page.locator('#dj-liste .dj-ligne').first()).toBeVisible();
  expect(await page.locator('#dj-liste .dj-ligne').first().evaluate((b) => b.style.getPropertyValue('--c'))).not.toBe('');
});

test('chacun des mini-jeux s’ouvre sans erreur CSP', async ({ page }) => {
  test.setTimeout(240000);
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  const jeux = await page.locator('.minijeu-carte').evaluateAll((l) => [...new Set(l.map((e) => e.dataset.jeu))]);
  expect(jeux.length).toBeGreaterThan(20);
  for (const id of jeux) {
    await page.evaluate(() => window.Aventura.afficher('ecran-minijeux'));
    await page.locator('.minijeu-carte[data-jeu="' + id + '"]').first().click();
    await quiJoue(page);
    await expect(page.locator('#ecran-minijeu'), id).toBeVisible();
    // Premier geste dans le jeu : le premier bouton actif de la zone de jeu (démarrer, répondre…).
    const b = page.locator('#minijeu-corps button:not([disabled]):visible').first();
    if (await b.count()) await b.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(150);
  }
});

test('pages d’outils publiées (outils/propositions-*.html) : ouvertes et utilisées sans erreur CSP', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  test.setTimeout(120000);
  for (const f of PAGES.filter((p) => p.startsWith('outils/'))) {
    await page.goto('./' + f);
    await page.waitForTimeout(500);
    // Quelques boutons de réglage touchés : les aperçus se redessinent (styles calculés), sous la surveillance de tests/base.js.
    for (const b of (await page.locator('button:visible').all()).slice(0, 6)) await b.click({ timeout: 1000 }).catch(() => {});
  }
});
