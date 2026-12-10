// Base commune de tous les tests (audit de sécurité E2, 10/12/2026).
// Le jeu ne fait plus d'exception pour les navigateurs automatisés (navigator.webdriver) : un robot voit la fenêtre
// « Connecte-toi pour jouer » comme tout le monde. Les tests l'écartent eux-mêmes en injectant, avant le chargement
// de la page, le drapeau AVENTURA_TESTS_SANS_FENETRE (addInitScript), sinon elle couvrirait l'accueil de tous les tests.
// Un test qui veut voir la fenêtre pose en plus window.AVENTURA_FENETRE_COMPTE = true (prioritaire, quel que soit l'ordre
// des scripts d'initialisation, que Playwright ne garantit pas entre contexte et page).
const base = require('@playwright/test');

// Script injecté dans chaque page d'un contexte de test.
function drapeauTests() { window.AVENTURA_TESTS_SANS_FENETRE = true; }

// Pour un contexte créé à la main (browser.newContext) : await sansFenetre(ctx).
async function sansFenetre(ctx) { await ctx.addInitScript(drapeauTests); return ctx; }

// Audit M3 (10/12/2026) : la Content-Security-Policy du jeu refuse tout script, style ou adresse non prévus. Le navigateur l'écrit
// dans la console (« Refused to … Content Security Policy … ») : tout test qui en déclenche une échoue, sur tous les écrans testés.
function surveillerCSP(ctx) {
  const erreurs = [];
  ctx.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) erreurs.push(m.text()); });
  return erreurs;
}

const test = base.test.extend({
  // Un test qui provoque exprès un refus CSP (tests/securite-m3.spec.js) le déclare : test.use({ cspAttendue: true }).
  cspAttendue: [false, { option: true }],
  context: async ({ context, cspAttendue }, use) => {
    await sansFenetre(context);
    const csp = surveillerCSP(context);
    await use(context);
    if (csp.length && !cspAttendue) throw new Error('Erreur de Content-Security-Policy (audit M3) :\n' + csp.slice(0, 5).join('\n'));
  },
});

module.exports = { ...base, test, sansFenetre, drapeauTests, surveillerCSP };
