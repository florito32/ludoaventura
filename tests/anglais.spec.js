// Matière Anglais, sous-matière Vocabulaire (v11.24, demande du 10/12/2026, BACKLOG lignes 708 à 723 ; plan : doc du projet
// « anglais-structure ») : générateur des 4 formats prêts (js/anglais.js), mots jamais posés (SENS, EXCL, US), pictogrammes,
// branchement dans la préparation (« Suivre ma progression », « Personnaliser »), la carte, la voix anglaise et l'évaluation.
const { test, expect } = require('./base');
const fs = require('fs');
const path = require('path');
const A = require('../js/anglais.js');
const S = require('../js/savoirs.js');
const J = require('../js/joueurs.js');
const E = require('../js/evaluation.js');
const { rapide, ouvrirNeuf, versReglages, valider, cocher, lancer, lancerLeDe, suivreMaProgression } = require('./aide');

const FORMATS = ['image', 'traduction', 'relier', 'intrus'];
// Écoute (v11.31) : un seul format prêt pour l'instant.
const PRETS = FORMATS.map((f) => ['vocab', f]).concat([['ecoute', 'son-image']]);
const JEUX = PRETS.map(([s, f]) => 'en-' + s + '-' + f);

test.describe('générateur', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit'));

  test('chaque format prêt donne une carte à chaque niveau 1 à 100 : 4 choix distincts (ou 4 paires), la bonne réponse dedans', () => {
    for (const [sous, f] of PRETS) {
      for (let n = 1; n <= 100; n++) {
        for (let k = 0; k < 8; k++) {
          const c = A.generer(sous, f, n, n);
          expect(c, f + ' ' + n).not.toBeNull();
          expect(c.matiere).toBe('anglais');
          if (c.format === 'Q') {
            expect(c.options).toHaveLength(4);
            expect(new Set(c.options).size).toBe(4);
            expect(c.options).toContain(c.bonne);
          } else {
            expect(c.format).toBe('R');
            expect(c.gauche).toHaveLength(4);
            expect(new Set(c.gauche).size).toBe(4);
            expect(new Set(c.droite).size).toBe(4);
            expect([...c.droite].sort()).toEqual([...c.bonnes].sort());
          }
          expect(c.cle).toMatch(/^en\|/);
        }
      }
    }
  });

  test('plages de niveaux validées ; hors de sa plage, un jeu reste jouable au plus près de sa limite', () => {
    const plages = Object.fromEntries(A.FORMATS.vocab.map((f) => [f.id, [f.bas, f.haut]]));
    expect(plages).toEqual({ image: [1, 40], traduction: [1, 70], relier: [5, 100], intrus: [10, 80], expression: [15, 100] });
    expect(A.dansPlage(A.format('vocab', 'image'), 60, 64)).toEqual({ bas: 36, haut: 40 });
    expect(A.dansPlage(A.format('vocab', 'intrus'), 1, 5)).toEqual({ bas: 10, haut: 14 });
    expect(A.dansPlage(A.format('vocab', 'traduction'), 20, 29)).toEqual({ bas: 20, haut: 29 });
    for (let k = 0; k < 50; k++) {
      expect(A.generer('vocab', 'image', 90, 94).niveauAnglais).toBeLessThanOrEqual(40);
      const t = A.generer('vocab', 'traduction', 30, 34).niveauAnglais;
      expect(t >= 30 && t <= 34).toBe(true);
    }
    // « Expression en situation » attend sa banque d'expressions : pas encore de carte.
    expect(A.generer('vocab', 'expression', 20, 20)).toBeNull();
    expect(A.formatsPrets('vocab').map((f) => f.id)).toEqual(FORMATS);
    // Écoute : plages validées le 10/12/2026 ; seul « J'entends → je touche l'image » est prêt (les autres attendent leurs phrases).
    expect(Object.fromEntries(A.FORMATS.ecoute.map((f) => [f.id, [f.bas, f.haut]]))).toEqual({
      'son-image': [1, 40], 'son-traduction': [10, 100], 'son-vf': [5, 100], dialogue: [20, 100], 'mot-manquant': [15, 100] });
    expect(A.formatsPrets('ecoute').map((f) => f.id)).toEqual(['son-image']);
    expect(A.generer('ecoute', 'son-vf', 20, 20)).toBeNull();
    expect(A.sousMatieresPretes().map((x) => x.id)).toEqual(['vocab', 'ecoute']);
  });

  test('Écoute, « J\'entends → je touche l\'image » : le mot est dit, jamais écrit ; 4 pictogrammes différents, nommés en français', () => {
    for (let k = 0; k < 300; k++) {
      const c = A.generer('ecoute', 'son-image', 1 + (k % 40), 1 + (k % 40));
      expect(c.ecouteAnglais).toBe(true);
      expect(c.optionsImages).toBe(true);
      expect(A.PICTOS[c.dire]).toBe(c.bonne);
      expect(c.options).toContain(c.bonne);
      expect(new Set(c.options).size).toBe(4);
      for (const o of c.options) {
        expect(fs.existsSync(path.join(__dirname, '..', 'img', 'twemoji', o + '.svg')), o).toBe(true);
        expect(c.nomsImages[o]).toBeTruthy();
      }
      expect(c.motAnglais).toBeUndefined();
      expect(c.niveauAnglais).toBeLessThanOrEqual(40);
    }
  });

  test('les mots SENS, EXCL et US ne sont jamais dans le jeu ; chaque pictogramme a son fichier', () => {
    const interdits = new Set();
    for (const lot of [1, 2, 3]) {
      const lignes = fs.readFileSync(path.join(__dirname, '..', 'outils', 'anglais', 'vocabulaire-lot' + lot + '.tsv'), 'utf8').split('\n');
      for (const l of lignes) { const c = l.split('\t'); if (['SENS', 'EXCL', 'US'].includes(c[8])) interdits.add(c[0]); }
    }
    expect(interdits.size).toBeGreaterThan(100);
    expect(A.MOTS.filter((m) => interdits.has(String(m[0])))).toEqual([]);
    expect(A.MOTS.length).toBeGreaterThan(9000);
    for (const fichier of new Set(Object.values(A.PICTOS))) {
      expect(fs.existsSync(path.join(__dirname, '..', 'img', 'twemoji', fichier + '.svg')), fichier).toBe(true);
    }
    // Image → mot : les 4 mots proposés ont des pictogrammes différents (jamais deux bonnes réponses).
    for (let k = 0; k < 200; k++) {
      const c = A.generer('vocab', 'image', 1, 40);
      expect(new Set(c.options.map((o) => A.PICTOS[o])).size).toBe(4);
      expect(A.PICTOS[c.bonne]).toBe(c.picto);
    }
  });

  test('le moteur des savoirs tire les cartes d\'anglais : un jeu par format, familles Vocabulaire et Écoute', () => {
    A.jeuxSavoirs().forEach((j) => { if (!S.trouver(j.id)) S.ajouter([j]); });
    const jeux = S.jeuxDe('anglais');
    expect(jeux.map((j) => j.id)).toEqual(JEUX);
    expect(new Set(jeux.map((j) => j.famille))).toEqual(new Set(['vocab', 'ecoute']));
    const c = S.generer({ jeux: ['en-vocab-traduction'], mode: 'quiz', fenetre: { bas: 11, haut: 15 } }, 'anglais');
    expect(c.type).toBe('savoir');
    expect(c.jeu).toBe('en-vocab-traduction');
    expect(c.packNom).toBe('Anglais · Mot anglais → français');
    expect(c.niveauAnglais >= 11 && c.niveauAnglais <= 15).toBe(true);
  });

  test('profil et évaluation : Anglais = Vocabulaire et Écoute (sous-matières prêtes), compté dans le niveau moyen', () => {
    const m = J.matiere('anglais');
    expect(m.subs.map((s) => s.id)).toEqual(['vocab', 'ecoute']);
    const j = { niv: { 'anglais.vocab': 40, 'anglais.ecoute': 20, 'maths.calcul': 0 } };
    expect(J.scoreMatiere(j, 'anglais')).toBe(30);
    expect(J.scoreGlobal(j)).toBe(30 / J.MATIERES.length);
    const e = E.nouvelle('anglais');
    expect(E.nbQuestions(e)).toBe(10);
    expect(E.SERIES.anglais.map((x) => x.subs)).toEqual([['vocab'], ['ecoute']]);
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
async function pasDeDebordement(page) {
  const d = await page.evaluate(() => ({ l: document.documentElement.scrollWidth, v: window.innerWidth }));
  expect(d.l).toBeLessThanOrEqual(d.v);
}

test('« Suivre ma progression » en Anglais : cartes de Vocabulaire et d’Écoute autour du niveau du profil', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({ 'anglais.vocab': 30, 'anglais.ecoute': 30 }));
  await page.getByRole('button', { name: 'Commencer l\'aventure' }).click();
  await page.locator('#btn-multi').click();
  await suivreMaProgression(page, 0, 'anglais');
  await page.getByRole('button', { name: 'Choisir l\'aventure' }).click();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  const r = await page.evaluate(() => {
    const j = window.Aventura.partie.joueurs[0], cartes = [];
    for (let i = 0; i < 40; i++) {
      const c = window.Aventura.piocherCarte(j);
      cartes.push(c && { type: c.type, matiere: c.matiere, jeu: c.jeu, niv: c.niveauAnglais, fen: c.fenetre });
    }
    return { cartes, sous: Object.keys(j.sous) };
  });
  expect(r.sous.every((k) => ['anglais.vocab', 'anglais.ecoute'].includes(k))).toBe(true);
  for (const c of r.cartes) {
    expect(c.type).toBe('savoir');
    expect(c.matiere).toBe('anglais');
    expect(c.fen).toEqual({ bas: 28, haut: 32 }); // fenêtre de 5 niveaux autour de 30 (js/progression-fenetre.js)
  }
  // Les formats dont la plage contient 28-32 donnent des mots de la fenêtre ; Image → mot et l'Écoute (1-40) aussi.
  expect(r.cartes.filter((c) => c.jeu !== 'en-vocab-relier').every((c) => c.niv >= 28 && c.niv <= 32)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('« Personnaliser » en Anglais : pas de mode, les familles Vocabulaire (4 jeux) et Écoute (1 jeu), puis une carte jouée jusqu\'au bout', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await expect(page.locator('#reglage-mode-savoir')).toHaveAttribute('hidden', '');
  await expect(page.locator('#reglage-niveau-prog')).not.toHaveAttribute('hidden', '');
  await pasDeDebordement(page);
  await valider(page);
  await expect(page.locator('#reglages-titre')).toContainText('Anglais, les jeux');
  const familles = page.locator('#savoir-liste .famille:not([hidden])');
  await expect(familles).toHaveCount(2);
  await expect(familles.nth(0).locator('.famille-nom')).toContainText('Vocabulaire');
  await expect(familles.nth(0).locator('.pack:not([hidden]) input')).toHaveCount(4);
  await expect(familles.nth(1).locator('.famille-nom')).toContainText('Écoute');
  await expect(familles.nth(1).locator('.pack:not([hidden]) input')).toHaveCount(1);
  // « Tout » de la famille = « Tout mélangé ».
  await familles.nth(0).locator('.btn-tout-famille').click();
  expect((await page.evaluate(() => window.Aventura.partie.savoirs[0].anglais.jeux)).sort()).toEqual(FORMATS.map((f) => 'en-vocab-' + f).sort());
  await pasDeDebordement(page);
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  // Une carte « Mot anglais → français » : le mot, son bouton 🔊 (voix anglaise), 4 traductions.
  await page.evaluate(() => { window.Aventura.partie.savoirs[0].anglais.jeux = ['en-vocab-traduction']; });
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  const c = await page.evaluate(() => window.Aventura.partie.carte);
  expect(c.jeu).toBe('en-vocab-traduction');
  await expect(page.locator('#carte-titre')).toHaveText('Anglais · Mot anglais → français');
  await expect(page.locator('.mot-anglais [lang="en"]')).toHaveText(c.motAnglais);
  await expect(page.locator('#carte-savoir .btn-option')).toHaveCount(4);
  if (await page.locator('.btn-ecoute-anglais').count()) {
    await page.locator('.btn-ecoute-anglais').click();
    expect(await page.evaluate(() => [window.Voix.dernier, window.Voix.derniereLangue])).toEqual([c.motAnglais, 'en-GB']);
  }
  await pasDeDebordement(page);
  await page.locator('#carte-savoir .btn-option', { hasText: c.bonne }).first().click();
  await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
  await expect(page.locator('#carte-reponse')).toContainText(c.motAnglais + ' = ' + c.bonne);
  expect(erreurs).toEqual([]);
});

test('chaque format d\'anglais s\'affiche sans déborder (pictogramme, intrus, relier)', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#btn-tout-savoir').click();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  for (const f of ['image', 'intrus', 'relier']) {
    const suivante = page.getByRole('button', { name: /^(Première question|Question suivante)$/ });
    await expect(page.locator('#fin').or(suivante).first()).toBeVisible();
    if (await page.locator('#fin').isVisible()) await page.getByRole('button', { name: 'Rejouer cette aventure' }).click();
    await page.evaluate((id) => { window.Aventura.partie.savoirs[0].anglais.jeux = [id]; }, 'en-vocab-' + f);
    await suivante.click();
    await page.locator('#carte-piochee').waitFor();
    const c = await page.evaluate(() => window.Aventura.partie.carte);
    expect(c.jeu).toBe('en-vocab-' + f);
    if (f === 'image') {
      const img = page.locator('#carte-savoir img.picto-anglais');
      await expect(img).toBeVisible();
      expect(await img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    }
    const deborde = await page.evaluate(() => {
      const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
      if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
      b.querySelectorAll('button, img, span').forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName);
      });
      return out.slice(0, 5);
    });
    expect(deborde, f).toEqual([]);
    // Répondre juste, puis passer au dé.
    if (c.format === 'R') {
      for (let i = 0; i < 4; i++) {
        await page.locator('.relier-g[data-g="' + i + '"]').click();
        await page.locator('.relier-d[data-d="' + c.bonnes[i].replace(/"/g, '\\"') + '"]').click();
      }
      await page.locator('.btn-savoir-ok').click();
    } else await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne.replace(/"/g, '\\"') + '"]').click();
    await expect(page.locator('#carte-reponse')).toContainText(/Bonne réponse|Bravo/);
    await lancerLeDe(page);
  }
  expect(erreurs).toEqual([]);
});

test('Écoute : la voix dit le mot (jamais écrit), « Écouter » le redit, 4 pictogrammes sans débordement, bonne réponse', async ({ page }) => {
  const erreurs = await ouvrir(page, ETAT({}));
  await versReglages(page, 1);
  await cocher(page, '#matieres', 'anglais');
  await valider(page);
  await page.locator('#savoir-jeux').waitFor();
  await page.locator('#btn-tout-savoir').click();
  await lancer(page);
  await page.getByRole('heading', { name: 'Le plateau' }).waitFor();
  await page.evaluate(() => { window.Aventura.partie.savoirs[0].anglais.jeux = ['en-ecoute-son-image']; });
  await page.getByRole('button', { name: /^(Première question|Question suivante)$/ }).click();
  await page.locator('#carte-piochee').waitFor();
  const c = await page.evaluate(() => window.Aventura.partie.carte);
  expect(c.jeu).toBe('en-ecoute-son-image');
  await expect(page.locator('#carte-titre')).toHaveText('Anglais · J’entends → je touche l’image');
  // Le mot n'est écrit nulle part avant la réponse.
  expect(await page.locator('#carte-savoir').innerText()).not.toContain(c.dire);
  const imgs = page.locator('#carte-savoir .btn-option img.picto-option');
  await expect(imgs).toHaveCount(4);
  for (let i = 0; i < 4; i++) expect(await imgs.nth(i).evaluate((x) => x.complete && x.naturalWidth > 0)).toBe(true);
  const voix = await page.evaluate(() => window.Voix.disponible());
  if (voix) {
    expect(await page.evaluate(() => [window.Voix.dernier, window.Voix.derniereLangue])).toEqual([c.dire, 'en-GB']); // dit tout seul
    await page.evaluate(() => { window.Voix.dernier = ''; });
    await page.locator('#carte-savoir .btn-ecoute-anglais').click();
    expect(await page.evaluate(() => window.Voix.dernier)).toBe(c.dire);
  }
  const deborde = await page.evaluate(() => {
    const b = document.getElementById('carte-savoir'), z = b.getBoundingClientRect(), out = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push('page');
    b.querySelectorAll('button, img').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < z.left - 2 || r.right > z.right + 2)) out.push(e.className || e.tagName); });
    return out;
  });
  expect(deborde).toEqual([]);
  await page.locator('#carte-savoir .btn-option[data-option="' + c.bonne + '"]').click();
  await expect(page.locator('#carte-reponse')).toContainText('Bonne réponse');
  await expect(page.locator('#carte-reponse')).toContainText(c.dire);
  expect(erreurs).toEqual([]);
});

test('Crédits : sources du vocabulaire et des pictogrammes', async ({ page }) => {
  test.skip(test.info().project.name !== 'ordinateur', 'un format suffit');
  await ouvrir(page, ETAT({}));
  const credits = await page.locator('#credits').innerHTML();
  expect(credits).toContain('CEFR-J');
  expect(credits).toContain('Octanove');
  expect(credits).toContain('Twemoji');
});

test('Évaluer Anglais : 5 questions de Vocabulaire puis 5 d\'Écoute, niveaux enregistrés dans les deux', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await rapide(page, { autoDe: 60, pause: 60 });
  await page.addInitScript((e) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', JSON.stringify(e)); } catch (x) { /* */ }
  }, ETAT({}));
  await ouvrirNeuf(page);
  await page.locator('#btn-compte').click();
  await page.locator('.joueur-carte').first().getByRole('button', { name: 'Statistiques' }).click();
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Anglais/ }).click();
  await expect(page.locator('#eval-titre')).toHaveText('Évaluation · Anglais · Léa');
  let avant = null;
  for (let k = 1; k <= 10; k++) {
    await expect(page.locator('#eval-compte')).toContainText('Question ' + k + ' sur 10 · ' + (k <= 5 ? 'Vocabulaire' : 'Écoute'));
    await page.locator('#carte-savoir').waitFor({ state: 'visible' });
    // La carte de la question k (et non celle d'avant, encore à l'écran un court instant).
    await expect.poll(() => page.evaluate(() => window.Aventura.partie.carte && window.Aventura.partie.carte.cle)).not.toBe(avant);
    await expect(page.locator('#carte-savoir .btn-option:not([disabled]), #carte-savoir .relier-g:not([disabled])').first()).toBeVisible();
    const c = await page.evaluate(() => window.Aventura.partie.carte);
    avant = c.cle;
    expect(c.matiere).toBe('anglais');
    expect(c.sousAnglais).toBe(k <= 5 ? 'vocab' : 'ecoute');
    // Toujours juste : 25, 50, 75 puis la moitié haute.
    if (c.format === 'R') {
      for (let i = 0; i < 4; i++) {
        await page.locator('.relier-g[data-g="' + i + '"]').click();
        await page.locator('.relier-d[data-d="' + c.bonnes[i].replace(/"/g, '\\"') + '"]').click();
      }
      await page.locator('.btn-savoir-ok').click();
    } else {
      // Un seul clic, sans nouvel essai : la question suivante arrive vite et peut proposer la même image au même endroit.
      await page.evaluate((b) => [...document.querySelectorAll('#carte-savoir .btn-option')].find((x) => x.dataset.option === b).click(), c.bonne);
    }
    if (k < 10) await expect(page.locator('#eval-compte')).toContainText('Question ' + (k + 1) + ' sur 10');
  }
  await expect(page.locator('#eval-fin')).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer ma progression' }).click();
  const niv = await page.evaluate(() => JSON.parse(localStorage.getItem('ludoaventura-etoiles')).joueurs[0].niv);
  expect(niv['anglais.vocab']).toBeGreaterThan(75);
  expect(niv['anglais.ecoute']).toBeGreaterThan(75);
  expect(erreurs).toEqual([]);
});
