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

const test = base.test.extend({
  context: async ({ context }, use) => { await sansFenetre(context); await use(context); },
});

module.exports = { ...base, test, sansFenetre, drapeauTests };
