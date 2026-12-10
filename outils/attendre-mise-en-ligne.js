// Test en ligne : attendre que GitHub Pages serve partout la version du dépôt avant de lancer les tests (10/12/2026).
// Pourquoi : après une mise en ligne, le cache de GitHub Pages garde l'ancien js/version.js plusieurs minutes. js/maj-auto.js
// (v11.23) compare alors la version chargée à la version fraîche du serveur et recharge la page : chaque test, lancé dans un
// navigateur neuf, voyait la page se recharger sous ses pieds (« Recompenses » introuvable, 197 échecs le 10/12 en v11.28).
// On lit donc js/version.js à l'adresse normale (celle que sert le cache, comme pour un joueur) jusqu'à trouver la version du
// dépôt plusieurs fois de suite, puis on laisse une petite marge. 20 minutes au plus, sinon échec clair.
const fs = require('fs');
const BASE = (process.env.BASE_URL || 'https://florito32.github.io/ludoaventura/').replace(/\/?$/, '/');
const attendue = /VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync('js/version.js', 'utf8'))[1];
const LIMITE = Date.now() + 20 * 60 * 1000;
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
(async () => {
  let suite = 0, vue = '?';
  while (Date.now() < LIMITE) {
    try {
      const t = await (await fetch(BASE + 'js/version.js')).text();
      vue = (/VERSION\s*=\s*'([^']+)'/.exec(t) || [])[1] || '?';
    } catch (e) { vue = 'erreur réseau'; }
    suite = vue === attendue ? suite + 1 : 0;
    console.log(new Date().toISOString().slice(11, 19), 'en ligne :', vue, '— attendue :', attendue, suite ? '(' + suite + '/5)' : '');
    if (suite >= 5) { await pause(30000); return; } // 5 lectures de suite, puis 30 s de marge
    await pause(15000);
  }
  console.error('GitHub Pages sert encore', vue, 'au lieu de', attendue, 'après 20 minutes.');
  process.exit(1);
})();
