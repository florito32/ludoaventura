// Audit de sécurité M6 (26/12/2026) : les fichiers internes (backlog, SQL, tests, outils) ne sont pas publiés sur le site.
// GitHub Pages construit le site avec Jekyll : la liste « exclude » de _config.yml les écarte.
const { test, expect } = require('./base');
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');

// Tout ce que le joueur a le droit de télécharger, et rien d'autre.
const PUBLICS = ['css', 'fonts', 'icons', 'img', 'index.html', 'js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'sons', 'sw.js'];
const exclus = () => fs.readFileSync(path.join(RACINE, '_config.yml'), 'utf8').split('\n').map((l) => /^\s+- (\S+)$/.exec(l)).filter(Boolean).map((m) => m[1]);

test('chaque élément à la racine du dépôt est soit public, soit exclu de la publication', () => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  // Jekyll ne publie jamais les noms commençant par « . » ou « _ ».
  const racine = fs.readdirSync(RACINE).filter((n) => !/^[._]/.test(n) && !['test-results', 'playwright-report'].includes(n));
  const caches = exclus();
  expect(caches).toEqual(expect.arrayContaining(['BACKLOG.md', 'outils', 'tests']));
  for (const n of racine) expect(PUBLICS.includes(n) !== caches.includes(n), n + ' : à ranger dans PUBLICS ou dans _config.yml').toBe(true);
  expect(fs.existsSync(path.join(RACINE, '.nojekyll')), '.nojekyll désactiverait la liste').toBe(false);
});

test('en ligne : les fichiers internes ne sont plus servis, ceux du jeu le sont @smoke', async ({ request }) => {
  test.skip(!process.env.BASE_URL || test.info().project.name !== 'ordinateur', 'seulement sur la vraie page');
  for (const f of ['BACKLOG.md', 'BACKLOG', 'CLAUDE.md', 'CLAUDE', 'package.json', 'tests/base.js', 'outils/supabase/20261126_comptes_profils_parties.sql'])
    expect((await request.get('./' + f)).status(), f).toBe(404);
  for (const f of ['index.html', 'js/version.js', 'css/site.css', 'img/email-arche.png', 'manifest.webmanifest'])
    expect((await request.get('./' + f)).status(), f).toBe(200);
});

test('RGPD (audit M5) : le jeu annonce le pays seulement, plus la ville', () => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
  expect(html).toContain('ainsi que ton pays, déduit de l’adresse IP');
  expect(html).not.toContain('ta ville approximatif');
});
