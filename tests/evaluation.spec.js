// v10.49 (demande du 24/11/2026, backlog lignes 512 à 517), refait en v11.15 (demande du 03/12/2026, lignes 685 à 691) :
// « Évaluer » une matière. Séries de 5 questions sans plateau (Français 15, Maths 10, Histoire 15, Géographie 20), niveau 1 à 100
// trouvé par dichotomie (25, 50, 75, puis le milieu de l'intervalle), niveau de la série donné à toutes ses
// sous-matières : celles qui sont plus basses montent, celles qui sont plus hautes demandent au joueur (garder / prendre).
const { test, expect } = require('./base');
const { rapide, ouvrirNeuf } = require('./aide');
const E = require('../js/evaluation.js');
const J = require('../js/joueurs.js');

// ---------- Règle des niveaux (logique pure) ----------
// Joue une évaluation de la matière avec une suite de réponses ; renvoie les niveaux demandés et les niveaux trouvés par série.
function jouer(matiere, reponses) {
  const e = E.nouvelle(matiere);
  const niveaux = [];
  for (const juste of reponses) { niveaux.push(E.poser(e)); E.repondre(e, juste); }
  return { niveaux, e, series: E.terminee(e) ? E.resultatsSeries(e).map((x) => x.niveau) : null };
}
const serieSeule = (reponses) => jouer('maths', reponses.concat(Array(5).fill(false)).slice(0, 5)).niveaux;

test('questions 1 à 3 de chaque série : niveaux 25, 50, 75 quelles que soient les réponses @smoke', () => {
  expect(jouer('maths', Array(10).fill(true)).niveaux.filter((_, k) => k % 5 < 3)).toEqual([25, 50, 75, 25, 50, 75]);
  expect(jouer('maths', Array(10).fill(false)).niveaux.filter((_, k) => k % 5 < 3)).toEqual([25, 50, 75, 25, 50, 75]);
});

test('exemple de l’utilisateur : ✓25 ✗50 ✗75 → Q4 = 37 ; ✓ → Q5 = 43 ; ✓ → niveau trouvé 46', () => {
  const r = jouer('maths', [true, false, false, true, true]);
  expect(r.niveaux).toEqual([25, 50, 75, 37, 43]);
  expect(E.niveauSerie(r.e, 0)).toBe(46);
});

test('exemple de l’utilisateur : Q4 ratée → Q5 = 31 (entre 25 et 37)', () => {
  const r = jouer('maths', [true, false, false, false]);
  expect(r.niveaux).toEqual([25, 50, 75, 37]);
  E.poser(r.e);
  expect(r.e.niveaux[4]).toBe(31);
  E.repondre(r.e, false);                         // ratée → intervalle 25-31 → 28
  expect(E.niveauSerie(r.e, 0)).toBe(28);
});

test('question 4 : milieu de l’intervalle de réussite, arrondi vers le bas, on s’arrête au premier raté', () => {
  expect(serieSeule([true, true, false])[3]).toBe(62);   // entre 50 et 75
  expect(serieSeule([true, false, false])[3]).toBe(37);  // entre 25 et 50
  expect(serieSeule([false, false, false])[3]).toBe(12); // entre 0 et 25
  expect(serieSeule([true, true, true])[3]).toBe(87);    // entre 75 et 100
  expect(serieSeule([false, true, true])[3]).toBe(12);   // choix de l'utilisateur : réussites après le 1er raté ignorées
  expect(serieSeule([true, false, true])[3]).toBe(37);
});

test('les niveaux restent entre 1 et 100, tout juste → haut, tout faux → bas', () => {
  const haut = jouer('maths', Array(10).fill(true));
  expect(Math.max(...haut.niveaux)).toBeLessThanOrEqual(100);
  expect(haut.series.every((n) => n >= 95 && n <= 100)).toBe(true);
  const bas = jouer('maths', Array(10).fill(false));
  expect(Math.min(...bas.niveaux)).toBeGreaterThanOrEqual(1);
  expect(bas.series.every((n) => n >= 1 && n <= 5)).toBe(true);
});

test('séries : Français 15 questions (3 séries), Maths 10 (2), Histoire 15 (3), Géographie 20 (4)', () => {
  const nb = (m) => { const e = E.nouvelle(m); return [E.nbQuestions(e), e.series.length]; };
  expect(nb('francais')).toEqual([15, 3]);
  expect(nb('maths')).toEqual([10, 2]);
  expect(nb('histoire')).toEqual([15, 3]);
  expect(nb('geographie')).toEqual([20, 4]);
  expect(E.SERIES.francais.map((x) => x.id)).toEqual(['orthographe', 'conjugaison', 'grammaire']);
  expect(E.SERIES.histoire.map((x) => x.subs)).toEqual([['pre', 'ant'], ['mag', 'ren', 'mod'], ['xix', 'xx']]);
  expect(E.SERIES.geographie.map((x) => x.id)).toEqual(['cartes', 'france', 'monde', 'nature']);
});

test('chaque sous-matière du profil est dans une série (et une seule) de sa matière', () => {
  J.MATIERES.forEach((m) => {
    const dansSeries = [].concat(...E.SERIES[m.id].map((x) => x.subs));
    expect(dansSeries.slice().sort()).toEqual(m.subs.map((x) => x.id).sort());
  });
});

test('une évaluation est terminée seulement après la dernière réponse ; la série change tous les 5', () => {
  const e = E.nouvelle('francais');
  for (let k = 0; k < 14; k++) { E.poser(e); E.repondre(e, true); }
  expect(E.terminee(e)).toBe(false);
  E.poser(e);
  expect(E.terminee(e)).toBe(false);
  E.repondre(e, false);
  expect(E.terminee(e)).toBe(true);
  expect(E.reussies(e)).toBe(14);
  expect([1, 5, 6, 10, 11, 15].map((n) => E.serieDe(e, n).id)).toEqual(['orthographe', 'orthographe', 'conjugaison', 'conjugaison', 'grammaire', 'grammaire']);
  expect([1, 5, 6, 15].map((n) => E.rangDansSerie(e, n))).toEqual([1, 5, 1, 5]);
});

test('chaque série repart de zéro : 25, 50, 75 à la 6e question', () => {
  const r = jouer('histoire', [true, true, true, true, true, false, false, false, false, false, true, false, false, true, true]);
  expect(r.niveaux.slice(5, 8)).toEqual([25, 50, 75]);
  expect(r.series.length).toBe(3);
});

test('plan : plus bas → monte, plus haut → demande, pareil → inchangé', () => {
  const subs = [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }, { id: 'c', nom: 'C' }];
  const p = E.plan({ a: 10, b: 90, c: 50 }, subs, 50);
  expect(p.map((x) => x.action)).toEqual(['monte', 'demande', 'egal']);
  expect(p[0]).toMatchObject({ actuel: 10, propose: 50 });
});

// ---------- Joueurs : fixer un niveau et le fusionner ----------
test('fixerScore baisse un niveau et date la décision ; la fusion garde la décision la plus récente', () => {
  const etat = { joueurs: [] };
  const { joueur } = J.creer(etat, 'Léa', 'lea', new Date('2026-11-01T10:00:00Z'));
  J.ajouterPoints(etat, joueur.id, 'maths', 'calcul', 85, new Date('2026-11-02T10:00:00Z'));
  const ancien = JSON.parse(JSON.stringify(joueur)); // l'autre appareil, resté à 85
  expect(J.fixerScore(etat, joueur.id, 'maths', 'calcul', 40, new Date('2026-11-24T10:00:00Z'))).toBe(40);
  expect(joueur.niv['maths.calcul']).toBe(40);
  expect(joueur.nivT['maths.calcul']).toBe('2026-11-24T10:00:00.000Z');
  expect(J.fixerScore(etat, joueur.id, 'maths', 'inconnue', 40)).toBe(-1);
  // Sans la date, le « plus haut des deux » rendrait 85 : avec elle, 40 reste.
  expect(J.fusionner([joueur], [ancien])[0].niv['maths.calcul']).toBe(40);
  expect(J.fusionner([ancien], [joueur])[0].niv['maths.calcul']).toBe(40);
  // Sans décision datée, la règle d'avant ne change pas : le plus haut des deux.
  const a = { id: 'j-1', nom: 'A', perso: 'lea', maj: '1', niv: { 'maths.calcul': 10 } }, b = { id: 'j-1', nom: 'A', perso: 'lea', maj: '2', niv: { 'maths.calcul': 30 } };
  const f = J.fusionner([a], [b])[0];
  expect(f.niv['maths.calcul']).toBe(30);
  expect(f.nivT).toBeUndefined();
});

// ---------- Parcours complet dans le navigateur ----------
const JOUEUR = (niv) => ({ id: 'j-1', nom: 'Léa', perso: 'lea', cree: '2026-11-01T00:00:00Z', maj: '2026-11-01T00:00:00Z', niv });
async function ouvrirCompte(page, niv) {
  await rapide(page, { autoDe: 60, pause: 60 });
  await page.addInitScript((j) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', JSON.stringify({ v: 1, total: 0, joueurs: [j] })); } catch (x) { /* */ }
  }, JOUEUR(niv));
  await ouvrirNeuf(page);
  await page.locator('#btn-compte').click();
  await page.locator('.joueur-carte').first().getByRole('button', { name: 'Statistiques' }).click();
}
const enregistre = (page) => page.evaluate(() => { const e = JSON.parse(localStorage.getItem('ludoaventura-etoiles')); return { niv: e.joueurs[0].niv, nivT: e.joueurs[0].nivT || {}, st: e.joueurs[0].st || {}, total: e.total }; });
// Répond à la question affichée (calcul ou problème de Maths) : juste, ou volontairement faux ; renvoie le niveau demandé.
async function repondreMaths(page, juste) {
  await page.locator('#reponse-joueur').waitFor({ state: 'visible' });
  const niveau = await page.evaluate(() => window.Aventura.partie.eval.niveau);
  const texte = await page.evaluate((j) => { const r = window.Aventura.partie.carte.resultat; return String(j ? r : r + 7).replace('.', ','); }, juste);
  await page.locator('#reponse-joueur').fill(texte);
  await page.locator('#btn-valider-reponse').click();
  if (!juste) await page.getByRole('button', { name: /J.ai compris/ }).click();
  return niveau;
}
async function evaluerMaths(page, reponses) {
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Maths/ }).click();
  await expect(page.locator('#eval-compte')).toContainText('Question 1 sur 10');
  const niveaux = [];
  for (let k = 0; k < reponses.length; k++) {
    await expect(page.locator('#eval-compte')).toContainText('Question ' + (k + 1) + ' sur 10');
    niveaux.push(await repondreMaths(page, reponses[k]));
  }
  return niveaux;
}

// Calcul : ✓ ✗ ✗ ✓ ✓ → 25, 50, 75, 37, 43 → niveau 46 ; Problèmes : ✓ ✓ ✗ ✓ ✗ → 25, 50, 75, 62, 68 → niveau 65.
const REPONSES_MATHS = [true, false, false, true, true, true, true, false, true, false];
const NIVEAUX_MATHS = [25, 50, 75, 37, 43, 25, 50, 75, 62, 68];
test('Évaluer Maths : 2 séries de 5 questions sans plateau, niveaux 25 / 50 / 75 puis dichotomie, un niveau par série', async ({ page }) => {
  await ouvrirCompte(page, {});
  // Chaque matière a son bouton « Évaluer » (5 matières depuis l'Anglais, v11.24).
  await expect(page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer / })).toHaveCount(5);
  const reponses = REPONSES_MATHS;
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Maths/ }).click();
  // Sans plateau : le plateau est caché, la question et le numéro sont là.
  await expect(page.locator('#plateau')).toBeHidden();
  await expect(page.locator('#eval-titre')).toHaveText('Évaluation · Maths · Léa');
  const niveaux = [];
  for (let k = 0; k < reponses.length; k++) {
    await expect(page.locator('#eval-compte')).toContainText('Question ' + (k + 1) + ' sur 10');
    niveaux.push(await repondreMaths(page, reponses[k]));
  }
  expect(niveaux).toEqual(NIVEAUX_MATHS);
  // Bilan : 6 réussies sur 10, calcul 46 et problèmes 65 ; les deux sous-matières (à 0) montent d'office.
  await expect(page.locator('#eval-fin')).toBeVisible();
  await expect(page.locator('#eval-fin-texte')).toContainText('6 questions sur 10');
  await expect(page.locator('#eval-fin-liste li.monte')).toHaveCount(2);
  await page.getByRole('button', { name: 'Enregistrer ma progression' }).click();
  // On revient sur Mon compte, statistiques ouvertes.
  await expect(page.locator('#ecran-compte')).toBeVisible();
  const s = await enregistre(page);
  expect(s.niv).toEqual({ 'maths.calcul': 46, 'maths.probleme': 65 });
  // Ni étoiles, ni statistiques de parties, ni point de niveau en plus.
  expect(s.total).toBe(0);
  expect(s.st).toEqual({});
  await expect(page.locator('.joueur-carte').first().locator('.jm.m-maths .jm-val')).toContainText('Niv.');
});

test('Évaluer : une sous-matière déjà plus haute demande « garder » ou « prendre », les plus basses montent', async ({ page }) => {
  await ouvrirCompte(page, { 'maths.calcul': 90, 'maths.probleme': 20 });
  // Niveaux trouvés : calcul 46, problèmes 65. Calcul (90) est plus haut : on demande ; problèmes (20) est plus bas : il monte tout seul.
  await evaluerMaths(page, REPONSES_MATHS);
  await expect(page.locator('#eval-fin')).toBeVisible();
  await expect(page.locator('#eval-fin-liste li.monte')).toHaveCount(1);       // problèmes : 20 → 65
  await expect(page.locator('#eval-fin-liste li.demande')).toHaveCount(1);     // calcul : 90 > 46
  await expect(page.locator('#eval-fin-liste li.demande legend')).toContainText('déjà à 90');
  // Par défaut on garde le niveau déjà acquis.
  await expect(page.locator('#eval-fin-liste li.demande input[value="garder"]')).toBeChecked();
  await page.getByRole('button', { name: 'Enregistrer ma progression' }).click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
  const s = await enregistre(page);
  expect(s.niv).toEqual({ 'maths.calcul': 90, 'maths.probleme': 65 });
  expect(s.nivT).toEqual({});
});

test('Évaluer : « Passer à » baisse la sous-matière plus haute, et la décision est datée', async ({ page }) => {
  await ouvrirCompte(page, { 'maths.calcul': 90, 'maths.probleme': 90 });
  await evaluerMaths(page, REPONSES_MATHS);
  await expect(page.locator('#eval-fin-liste li.demande')).toHaveCount(2);
  await page.locator('#eval-fin-liste li.demande').first().locator('input[value="prendre"]').check();
  await page.getByRole('button', { name: 'Enregistrer ma progression' }).click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
  const s = await enregistre(page);
  expect(s.niv).toEqual({ 'maths.calcul': 46, 'maths.probleme': 90 });
  expect(Object.keys(s.nivT)).toEqual(['maths.calcul']);
});

test('Évaluer : « Ne rien enregistrer » laisse la progression comme elle était', async ({ page }) => {
  await ouvrirCompte(page, { 'maths.calcul': 30 });
  await evaluerMaths(page, Array(10).fill(false));
  await expect(page.locator('#eval-fin-texte')).toContainText('0 question sur 10');
  await page.getByRole('button', { name: 'Ne rien enregistrer' }).click();
  const s = await enregistre(page);
  expect(s.niv).toEqual({ 'maths.calcul': 30 });
});

test('Évaluer : « Quitter l’évaluation » demande confirmation et n’enregistre rien', async ({ page }) => {
  await ouvrirCompte(page, { 'maths.calcul': 30 });
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Maths/ }).click();
  await repondreMaths(page, true);
  await page.getByRole('button', { name: 'Quitter l’évaluation' }).click();
  await expect(page.locator('#dlg-confirmer')).toBeVisible();
  await page.getByRole('button', { name: 'Oui, quitter' }).click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  expect((await enregistre(page)).niv).toEqual({ 'maths.calcul': 30 });
});

test('Évaluer : l’écran ne déborde pas (plateau caché, question visible) sur les 4 formats', async ({ page }) => {
  await ouvrirCompte(page, {});
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Maths/ }).click();
  await page.locator('#reponse-joueur').waitFor({ state: 'visible' });
  const m = await page.evaluate(() => {
    const d = document.documentElement, r = document.querySelector('#eval-entete').getBoundingClientRect(), v = document.querySelector('#carte-piochee').getBoundingClientRect();
    return { debordeX: d.scrollWidth > d.clientWidth + 1, enteteVisible: r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 1, carteDansEcran: v.left >= -1 && v.right <= window.innerWidth + 1 };
  });
  expect(m.debordeX).toBe(false);
  expect(m.enteteVisible).toBe(true);
  expect(m.carteDansEcran).toBe(true);
});

test('Évaluer : chaque matière pose son nombre de questions (15 / 10 / 15 / 20) sans erreur, première question au niveau 25, dans la bonne série', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await ouvrirCompte(page, { 'maths.calcul': 10 });
  const attendu = { 'Français': [15, 'Orthographe'], 'Maths': [10, 'Calcul'], 'Histoire': [15, 'Préhistoire et Antiquité'], 'Géographie': [20, 'Cartes'] };
  for (const m of Object.keys(attendu)) {
    await page.locator('.joueur-carte').first().getByRole('button', { name: new RegExp('^Évaluer ' + m) }).click();
    await expect(page.locator('#eval-compte')).toContainText('Question 1 sur ' + attendu[m][0] + ' · ' + attendu[m][1] + ' (1/5)');
    await expect(page.locator('#eval-pastilles i')).toHaveCount(attendu[m][0]);
    await expect(page.locator('#carte-piochee')).toBeVisible();
    // La partie « évaluation » ne touche ni aux étoiles ni aux statistiques, et ne se reprend pas après un rechargement.
    expect(await page.evaluate(() => !!window.Aventura.partie.eval && window.Aventura.partie.eval.niveau)).toBe(25);
    await page.reload();
    await expect(page.locator('#ecran-accueil')).toBeVisible();
    await page.locator('#btn-compte').click();
    await page.locator('.joueur-carte').first().getByRole('button', { name: 'Statistiques' }).click();
  }
  expect(erreurs).toEqual([]);
});

test('Évaluer Géographie (20 questions) : les pastilles et l’en-tête ne débordent pas sur les 4 formats', async ({ page }) => {
  await ouvrirCompte(page, {});
  await page.locator('.joueur-carte').first().getByRole('button', { name: /^Évaluer Géographie/ }).click();
  await expect(page.locator('#eval-pastilles i')).toHaveCount(20);
  const m = await page.evaluate(() => {
    const d = document.documentElement, r = document.querySelector('#eval-pastilles').getBoundingClientRect();
    return { debordeX: d.scrollWidth > d.clientWidth + 1, pastillesDansEcran: r.left >= -1 && r.right <= window.innerWidth + 1 };
  });
  expect(m.debordeX).toBe(false);
  expect(m.pastillesDansEcran).toBe(true);
});

// v11.79 (demande du 15/12/2026) : la fin d'une évaluation ne recharge plus la page, le plein écran reste (Android).
test('Évaluer : en plein écran, « Enregistrer ma progression » et « Ne rien enregistrer » gardent le plein écran, sans recharger', async ({ page }) => {
  const plein = () => page.evaluate(() => !!(document.fullscreenElement || document.webkitFullscreenElement));
  await ouvrirCompte(page, { 'maths.calcul': 30 });
  test.skip(!(await page.evaluate(() => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled))), 'plein écran indisponible');
  await page.evaluate(() => { window.__sansRechargement = true; });
  await page.evaluate(() => document.documentElement.requestFullscreen()).catch(() => {});
  if (!(await plein())) { await page.locator('#btn-plein-ecran').click({ force: true }).catch(() => {}); }
  test.skip(!(await plein()), 'plein écran non obtenu dans ce navigateur de test');
  await evaluerMaths(page, REPONSES_MATHS);
  await page.getByRole('button', { name: 'Enregistrer ma progression' }).click();
  await expect(page.locator('#ecran-compte')).toBeVisible();
  expect(await page.evaluate(() => window.__sansRechargement === true)).toBe(true);
  expect(await plein()).toBe(true);
  expect((await enregistre(page)).niv['maths.calcul']).toBeGreaterThan(30);
  // Le niveau a monté d'un rang : « Nouveau blason ! » (26/12/2026), on le referme avant de continuer.
  await expect(page.locator('#blason-titre')).toHaveText('Nouveau blason !');
  await page.locator('#dlg-blason button').click();
  // Deuxième évaluation, « Ne rien enregistrer » : retour à l'accueil, toujours en plein écran.
  await evaluerMaths(page, Array(10).fill(false));
  await page.getByRole('button', { name: 'Ne rien enregistrer' }).click();
  await expect(page.locator('#ecran-accueil')).toBeVisible();
  expect(await page.evaluate(() => window.__sansRechargement === true)).toBe(true);
  expect(await plein()).toBe(true);
});
