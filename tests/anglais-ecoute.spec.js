// Matière Anglais, sous-matière « Écoute », 4 formats ajoutés en v11.41 (demande du 10/12/2026 ; échelle des niveaux = hypothèse
// à valider) : banques (js/anglais-ecoute.js), cartes à chaque niveau de la plage, texte entendu jamais écrit, puis le jeu dans la page.
const { test, expect } = require('./base');
const A = require('../js/anglais.js');
const P = require('../js/anglais-ecoute.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe } = require('./aide');

const FORMATS = ['son-traduction', 'son-vf', 'dialogue', 'mot-manquant'];
const PLAGES = { 'son-traduction': [10, 100], 'son-vf': [5, 100], dialogue: [20, 100], 'mot-manquant': [15, 100] };

test.describe('banques et cartes', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('les banques sont bien formées : plages, fausses réponses distinctes, bonne réponse absente des fausses', () => {
    for (const [lo, hi, en, fr, ko] of P.TRADUCTION) {
      expect(lo >= 1 && hi <= 100 && lo < hi, en).toBe(true);
      expect(ko, en).toHaveLength(3);
      expect(new Set(ko.concat([fr])).size, en).toBe(4);
    }
    for (const [lo, hi, en, vrai, faux] of P.VRAI_FAUX) {
      expect(lo >= 1 && hi <= 100 && lo < hi, en).toBe(true);
      expect(vrai, en).not.toBe(faux);
    }
    for (const [lo, hi, d, q, ok, ko, expl] of P.DIALOGUE) {
      expect(lo >= 1 && hi <= 100 && lo < hi, d).toBe(true);
      expect(d.split(' | ').length, d).toBeGreaterThanOrEqual(2);
      expect(ko, d).toHaveLength(3);
      expect(new Set(ko.concat([ok])).size, d).toBe(4);
      expect(q).toMatch(/\?$/);
      expect(expl.length, d).toBeGreaterThan(5);
    }
    for (const [lo, hi, t, ok, ko, expl] of P.MANQUE) {
      expect(lo >= 1 && hi <= 100 && lo < hi, t).toBe(true);
      expect(t.split('___'), t).toHaveLength(2);
      expect(ko, t).toHaveLength(3);
      expect(new Set(ko.concat([ok])).size, t).toBe(4);
      expect(expl.length, t).toBeGreaterThan(3);
    }
    // Chaque niveau est couvert par chaque banque (l'écart au plus proche reste petit).
    for (const b of [P.TRADUCTION, P.VRAI_FAUX, P.DIALOGUE, P.MANQUE]) for (let n = 20; n <= 100; n++) {
      const d = Math.min(...b.map((e) => (n < e[0] ? e[0] - n : n > e[1] ? n - e[1] : 0)));
      expect(d, 'niveau ' + n).toBeLessThanOrEqual(15);
    }
  });

  test('chaque format donne une carte juste à chaque niveau de sa plage ; le texte entendu n\'est jamais écrit', () => {
    for (const f of FORMATS) {
      const [lo, hi] = PLAGES[f];
      expect(A.format('ecoute', f)).toMatchObject({ bas: lo, haut: hi, pret: true });
      for (let n = lo; n <= hi; n++) {
        for (let k = 0; k < 5; k++) {
          const c = A.generer('ecoute', f, n, n);
          expect(c, f + ' ' + n).toBeTruthy();
          expect(c.sousAnglais).toBe('ecoute');
          expect(c.ecouteAnglais).toBe(true);
          expect(c.format).toBe('Q');
          expect(c.dire.length, f).toBeGreaterThan(5);
          expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|\s{2}/);
          expect(c.options).toContain(c.bonne);
          expect(new Set(c.options).size).toBe(c.options.length);
          const visible = [c.consigne, c.enonce || '', c.phraseAnglaise || '', c.options.join(' ')].join(' ').toLowerCase();
          if (f === 'mot-manquant') {
            expect(c.options).toHaveLength(4);
            expect(c.phraseAnglaise.split('___')).toHaveLength(2);
            expect(c.dire).toBe(c.phraseAnglaise.replace('___', c.bonne));
            expect(c.dire).not.toContain('___');
          } else if (f === 'son-vf') {
            expect(c.options).toEqual(['Vrai', 'Faux']);
            expect(c.enonce).toBeTruthy();
            const e = P.VRAI_FAUX.find((x) => x[2] === c.dire);
            expect(e, c.dire).toBeTruthy();
            expect(c.bonne).toBe(c.enonce === e[3] ? 'Vrai' : 'Faux');
            expect(visible).not.toContain(c.dire.toLowerCase());
          } else {
            expect(c.options).toHaveLength(4);
            expect(visible).not.toContain(c.dire.toLowerCase());
            if (f === 'dialogue') expect(c.enonce).toMatch(/\?$/);
          }
        }
      }
    }
  });

  test('la voix ne dit pas les séparateurs du dialogue ; les jeux sont dans la famille Écoute', () => {
    for (let k = 0; k < 60; k++) expect(A.generer('ecoute', 'dialogue', 20 + (k % 80), 20 + (k % 80)).dire).not.toContain('|');
    const jeux = A.jeuxSavoirs().filter((j) => j.famille === 'ecoute').map((j) => j.id);
    expect(jeux).toEqual(['en-ecoute-son-image'].concat(FORMATS.map((f) => 'en-ecoute-' + f)));
  });
});

// ---------- Dans la page ----------
const ETAT = (niv) => ({ v: 1, total: 0, joueurs: [{ id: 'j-1', nom: 'Léa', perso: 'lea', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv }] });
async function ouvrir(page, etat) {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await rapide(page);
  await page.addInitScript((e) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(e)); } catch (x) { /* */ }
  }, etat);
  await ouvrirNeuf(page);
  return erreurs;
}

for (const niveau of [30, 95]) {
  test('Écoute (niveau ' + niveau + ') : chaque format s\'affiche sans déborder, la phrase n\'est pas écrite, et se joue jusqu\'au bout', async ({ page }) => {
    const erreurs = await ouvrir(page, ETAT(Object.fromEntries(['vocab', 'ecoute', 'ortho', 'conj', 'temps', 'phrases'].map((s) => ['anglais.' + s, niveau]))));
    await versReglages(page, 1);
    await cocher(page, '#matieres', 'anglais');
    await valider(page);
    await page.locator('#savoir-jeux').waitFor();
    await page.locator('#btn-tout-savoir').click();
    await lancer(page);
    await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
    for (const f of FORMATS) {
      const suivante = page.getByRole('button', { name: /^(Première question|Question suivante)$/ });
      await expect(page.locator('#fin').or(suivante).first()).toBeVisible();
      if (await page.locator('#fin').isVisible()) await page.getByRole('button', { name: 'Rejouer cette aventure' }).click();
      await page.evaluate((id) => { window.Aventura.partie.savoirs[0].anglais.jeux = [id]; }, 'en-ecoute-' + f);
      await suivante.click();
      await page.locator('#carte-piochee').waitFor();
      const c = await page.evaluate(() => window.Aventura.partie.carte);
      expect(c.jeu).toBe('en-ecoute-' + f);
      await expect(page.locator('#carte-titre')).toHaveText(/^Anglais · /);
      await expect(page.locator('#carte-savoir .btn-ecoute-anglais.grand')).toBeVisible();
      if (f === 'mot-manquant') await expect(page.locator('.phrase-anglaise .trou-mot')).toHaveCount(1);
      else await expect(page.locator('#carte-savoir')).not.toContainText(c.dire);
      if (f === 'son-vf' || f === 'dialogue') await expect(page.locator('#carte-savoir .enonce-fr')).toHaveText(c.enonce);
      const deborde = await page.evaluate(() => {
        const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
        if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
        b.querySelectorAll('button, img, span, p').forEach((e) => {
          const r = e.getBoundingClientRect();
          if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName);
        });
        return out.slice(0, 5);
      });
      expect(deborde, f).toEqual([]);
      await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
      await expect(page.locator('#carte-reponse')).toContainText(c.explication);
      await lancerLeDe(page);
    }
    expect(erreurs).toEqual([]);
  });
}
