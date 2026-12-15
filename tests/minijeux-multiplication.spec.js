// Mini-jeux « Course aux étoiles » et « Aventure des multiplications » (v10.44, demande du 24/11/2026) : repris du dépôt
// florito32/minijeux, dans la charte d'Aventura. Chaque partie terminée (gagnée ou perdue) rapporte 10 étoiles, sans toucher à la progression.
const { test, expect } = require('./base');
const { rapide, creerJoueurs, quiJoue } = require('./aide');

async function accueil(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
}
const compte = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ludoaventura-etoiles')).total);
const debordements = (page) => page.evaluate(() => {
  const w = window.innerWidth, out = [];
  if (document.documentElement.scrollWidth > w + 1) out.push('page large : ' + document.documentElement.scrollWidth + ' > ' + w);
  document.querySelectorAll('.ecran:not([hidden]) button, .ecran:not([hidden]) canvas').forEach((e) => {
    if (e.closest('.mj-rail') && e.closest('.mj-rail').scrollWidth > e.closest('.mj-rail').clientWidth + 1) return; // v10.91 : ligne à faire défiler sur téléphone
    const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) out.push((e.textContent || e.tagName).trim().slice(0, 20));
  });
  return out.slice(0, 5);
});
async function ouvrir(page, nom) {
  if (await page.locator('#btn-minijeux').isVisible()) await page.locator('#btn-minijeux').click(); // déjà sur la liste sinon
  await page.locator('.minijeu-carte', { hasText: nom }).first().click();
  await quiJoue(page);
  await expect(page.locator('#titre-minijeu')).toHaveText(nom);
}

/* ---------- Course aux étoiles ---------- */
const etoiles = (page) => page.evaluate(() => window.__mjEtoiles.etat());
async function demarrerEtoiles(page, tables = [3]) {
  await ouvrir(page, 'Course aux étoiles');
  await expect(page.locator('[data-demarrer]')).toBeDisabled(); // aucune table choisie
  for (const t of tables) await page.locator('.mj-etoiles [data-table="' + t + '"]').click();
  await page.locator('[data-demarrer]').click();
  await expect.poll(async () => (await etoiles(page)).enCours).toBe(true);
}
async function repondreEtoiles(page, juste) {
  const q = (await etoiles(page)).question;
  const v = juste ? q.bonne : q.choix.find((c) => c !== q.bonne);
  await page.locator('.mj-reponse', { hasText: new RegExp('^' + v + '$') }).click();
}

test('Course aux étoiles : tables, 3 réponses, 30 bonnes réponses, +10 étoiles sans toucher aux niveaux @smoke', async ({ page }) => {
  test.setTimeout(90000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  const avant = await compte(page);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.minijeu-carte', { hasText: 'Course aux étoiles' }).first()).not.toContainText('+10');
  expect(await debordements(page)).toEqual([]);
  await demarrerEtoiles(page, [3]);
  expect(await debordements(page)).toEqual([]);
  const e0 = await etoiles(page);
  expect(e0.question.choix).toHaveLength(3);
  expect(e0.question.a === 3 || e0.question.b === 3).toBe(true); // la table choisie
  expect(e0.question.choix).toContain(e0.question.bonne);
  for (let i = 1; i <= 30; i++) {
    await repondreEtoiles(page, true);
    if (i < 30) await expect.poll(async () => (await etoiles(page)).score).toBe(i);
    if (i < 30) await expect.poll(async () => (await etoiles(page)).question.bonne !== undefined && !(await page.locator('.mj-reponse.bonne').count())).toBe(true);
  }
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles', { timeout: 5000 });
  await expect(page.locator('.minijeu-fin')).toContainText('Ton temps');
  expect((await compte(page)) - avant).toBe(10);
  expect(await debordements(page)).toEqual([]);
  // Le record est gardé (un seul par joueur, v10.69) : il revient au choix des tables, quelles que soient les tables choisies.
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('[data-record]')).toContainText('Ton record : ');
  const record = await page.locator('[data-record]').textContent();
  await page.locator('.mj-etoiles [data-table="7"]').click();
  await expect(page.locator('[data-record]')).toHaveText(record);
  expect(erreurs).toEqual([]);
});

// v10.69 (30/11/2026) : un seul record de temps par joueur, gardé dans Supabase (jeu « etoiles », temps_ms de la table commune des mini-jeux).
test('Course aux étoiles : le temps est enregistré dans Supabase (jeu, temps, tables) ; le record du serveur (1 s) n\'est pas battu', async ({ page }) => {
  test.setTimeout(90000);
  await accueil(page);
  await page.evaluate(() => {
    window.__appels = [];
    window.Compte.rpc = (nom, corps) => {
      window.__appels.push([nom, corps]);
      if (nom === 'record_mj') return Promise.resolve({ score: null, temps_ms: 1000 });
      if (nom === 'enregistrer_mj') return Promise.resolve({ record_avant: 1000, record: 1000, joueurs: 3, battus: 0, pourcentage: 0 });
      return Promise.resolve(null);
    };
  });
  await demarrerEtoiles(page, [3]);
  for (let i = 1; i <= 30; i++) {
    await repondreEtoiles(page, true);
    if (i < 30) await expect.poll(async () => (await etoiles(page)).score).toBe(i);
    if (i < 30) await expect.poll(async () => (await etoiles(page)).question.bonne !== undefined && !(await page.locator('.mj-reponse.bonne').count())).toBe(true);
  }
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles', { timeout: 6000 });
  await expect(page.locator('.minijeu-fin')).toContainText('Ton record : 0:01.0');
  await expect(page.locator('.minijeu-fin')).not.toContainText('Nouveau record');
  await expect(page.locator('.minijeu-fin')).not.toContainText('mieux que');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'etoiles', p_score: null, p_erreurs: 0, p_variante: '3' });
  expect(envoi[0][1].p_temps_ms).toBeGreaterThan(0);
});

test('Course aux étoiles : 3 erreurs = partie perdue, +10 étoiles quand même', async ({ page }) => {
  await accueil(page);
  const avant = await compte(page);
  await demarrerEtoiles(page, [2, 5]);
  await page.evaluate(() => window.__mjEtoiles.delaiErreur(60));
  for (let i = 0; i < 3; i++) {
    await expect.poll(async () => (await etoiles(page)).vies).toBe(3 - i);
    await repondreEtoiles(page, false);
    await expect(page.locator('.mj-reponse.bonne')).toHaveCount(1); // la bonne réponse est montrée
    // La question suivante n'arrive qu'après la correction : on attend qu'elle soit là avant de répondre encore.
    if (i < 2) { await expect.poll(async () => (await etoiles(page)).vies).toBe(2 - i); await expect(page.locator('.mj-reponse.bonne')).toHaveCount(0); }
  }
  await expect(page.locator('.minijeu-fin')).toContainText('Plus de vies');
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles');
  expect((await compte(page)) - avant).toBe(10);
});

test('Course aux étoiles : « Arrêter la partie » ne rapporte rien, le retour revient à la liste', async ({ page }) => {
  await accueil(page);
  const avant = await compte(page);
  await demarrerEtoiles(page, [4]);
  await repondreEtoiles(page, true);
  await page.locator('[data-arreter]').click();
  await expect(page.locator('[data-ecran="choix"]')).toBeVisible();
  await page.locator('#minijeu-retour').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
  expect((await compte(page)) - avant).toBe(0);
});

/* ---------- Aventure des multiplications ---------- */
// v10.72 (30/11/2026) : aventure sans fin (nombre à trouver qui change, barrière, rond noir entre les niveaux, difficulté par paliers, étoiles).
const jeu = (page) => page.evaluate(() => window.__mjAventure.etat());
async function demarrerAventure(page) {
  await ouvrir(page, 'Aventure des multiplications');
  await expect(page.locator('[data-jouer]')).toBeDisabled();
  await page.locator('.mj-aventure [data-toutes]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
}
// Place le personnage sous la caisse i, attend qu'il soit posé, puis saute jusqu'à ce que « fait » soit vrai.
async function frapper(page, i, fait) {
  await page.evaluate((n) => window.__mjAventure.placerSous(n), i);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('Space');
  await expect.poll(fait, { timeout: 4000 }).toBe(true);
  await page.keyboard.up('Space');
}
// v11.74 : une caisse d'étage 2 (b.etage === 2), rare, peut s'ajouter à une manche : les tests de base ne comptent que celles du sol.
const casser = (page, i) => frapper(page, i, async () => (await jeu(page)).caisses[i].broken);
async function casserBonne(page) {   // casse la bonne caisse du moment ; attend que le score monte
  const s = await jeu(page), i = s.caisses.findIndex((b) => b.correct && !b.broken && b.etage === 1);
  expect(i).toBeGreaterThanOrEqual(0);
  await frapper(page, i, async () => (await jeu(page)).score === s.score + 1);
}
const finirNiveau = async (page) => { for (let m = 0; m < 5; m++) await casserBonne(page); };

test('Aventure : nombre à trouver, une seule bonne caisse, barrière après 4 caisses, trous de 40 px, tout tient à l’écran @smoke', async ({ page }) => {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  await accueil(page);
  await ouvrir(page, 'Aventure des multiplications');
  expect(await debordements(page)).toEqual([]);
  await page.locator('.mj-aventure [data-toutes]').click();
  await page.locator('[data-jouer]').click();
  const s = await jeu(page);
  await expect(page.locator('[data-cible]')).toHaveText(String(s.cible));
  await expect(page.locator('[data-mj-niveau]')).toHaveText('1');
  const sol = s.caisses.filter((b) => b.etage === 1), bonnes = sol.map((b, i) => (b.correct ? i : -1)).filter((i) => i >= 0);
  expect(bonnes.length).toBe(1);                       // une seule bonne caisse par manche
  expect(sol.length).toBe(bonnes[0] + 5);        // puis 4 caisses : la barrière est derrière la 4e
  expect(s.barriere.x).toBeGreaterThan(sol[sol.length - 1].x);
  expect(s.barriere.x).toBeLessThan(sol[sol.length - 1].x + 130);
  expect(s.trouW).toBe(40);
  for (const t of s.trous) expect(t.w).toBe(40);
  for (const b of s.caisses) expect(b.a * b.b === s.cible).toBe(b.correct);
  expect(s.theme).toBeTruthy(); expect(s.teinte).toBeTruthy();
  // Le canvas est bien dessiné (pas vide) et le nombre est sous le jeu.
  await expect.poll(() => page.locator('[data-canvas]').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4000) if (d[i + 3]) n++; return n; })).toBeGreaterThan(0);
  const [cv, cible] = [await page.locator('[data-canvas]').boundingBox(), await page.locator('.mj-cible').boundingBox()];
  expect(cible.y).toBeGreaterThanOrEqual(cv.y + cv.height - 1);
  expect(await debordements(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('Aventure : la barrière bloque le joueur ; la bonne caisse change le nombre, fait apparaître de nouvelles caisses à droite et lève la barrière @smoke', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  const s = await jeu(page), derniere = s.caisses.length - 1;
  // Avant la bonne caisse cassée : on court vers la barrière sans pouvoir la franchir.
  await page.evaluate((x) => window.__mjAventure.placerA(x, 60), s.barriere.x - 70);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(900);
  await page.keyboard.up('ArrowRight');
  const bloque = await jeu(page);
  expect(bloque.joueur.x + 20).toBeLessThanOrEqual(s.barriere.x + 0.5);
  expect(bloque.joueur.x + 20).toBeGreaterThan(s.barriere.x - 6);
  // On casse la bonne caisse.
  await casserBonne(page);
  const apres = await jeu(page);
  expect(apres.score).toBe(1);
  expect(apres.cible).not.toBe(s.cible);
  expect(apres.manche).toBe(1);
  expect(apres.caisses.length).toBeGreaterThan(s.caisses.length);
  for (const b of apres.caisses.slice(s.caisses.length)) expect(b.x).toBeGreaterThan(s.barriere.x);
  expect(apres.barriere.x).toBeGreaterThan(s.barriere.x);
  expect(apres.caisses.filter((b) => !b.broken && b.correct && b.etage === 1 && b.x > s.barriere.x).length).toBe(1);
  await expect(page.locator('[data-score]')).toHaveText('1');
  await expect(page.locator('[data-cible]')).toHaveText(String(apres.cible));
  // L'ancienne barrière est ouverte : on passe de l'autre côté.
  await page.evaluate((x) => window.__mjAventure.placerA(x, 60), s.barriere.x - 40);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await jeu(page)).joueur.x, { timeout: 4000 }).toBeGreaterThan(s.barriere.x + 30);
  await page.keyboard.up('ArrowRight');
  expect(derniere).toBeGreaterThan(0);
});

test('Aventure : 5 bonnes caisses = niveau 2, un cœur de plus (3 au plus), décor tiré au hasard @smoke', async ({ page }) => {
  await accueil(page);                     // mouvement réduit : pas de rond noir, le niveau change d’un coup
  await demarrerAventure(page);
  const s0 = await jeu(page);
  const faux = s0.caisses.findIndex((b) => !b.correct && b.etage === 1);
  await casser(page, faux);
  expect((await jeu(page)).coeurs).toBe(2);
  await finirNiveau(page);
  await expect.poll(async () => (await jeu(page)).niveau).toBe(2);
  const s = await jeu(page);
  expect(s.coeurs).toBe(3); expect(s.score).toBe(5); expect(s.manche).toBe(0);
  expect(s.statut).toBe('playing');
  await expect(page.locator('[data-mj-niveau]')).toHaveText('2');
  await expect(page.locator('[data-score]')).toHaveText('5');
  // Troisième niveau avec 3 cœurs : on ne dépasse pas 3.
  await finirNiveau(page);
  await expect.poll(async () => (await jeu(page)).niveau).toBe(3);
  expect((await jeu(page)).coeurs).toBe(3);
  expect(await debordements(page)).toEqual([]);
});

test('Aventure : entre deux niveaux, un rond noir se referme sur le personnage puis se rouvre @smoke', async ({ page }) => {
  await accueil(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await demarrerAventure(page);
  for (let m = 0; m < 4; m++) await casserBonne(page);
  const s = await jeu(page), i = s.caisses.findIndex((b) => b.correct && !b.broken && b.etage === 1);
  await page.evaluate((n) => window.__mjAventure.placerSous(n), i);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await jeu(page)).iris, { intervals: [30], timeout: 4000 }).toBe('ferme');
  await page.keyboard.up('Space');
  expect((await jeu(page)).statut).toBe('iris');
  // Le coin de l'écran est noir quand le rond est refermé.
  await expect.poll(() => page.locator('[data-canvas]').evaluate((c) => { const d = c.getContext('2d').getImageData(2, 2, 1, 1).data; return d[0] + d[1] + d[2] === 0 && d[3] === 255; }), { intervals: [30], timeout: 3000 }).toBe(true);
  await expect.poll(async () => (await jeu(page)).iris, { intervals: [30], timeout: 3000 }).toBe('ouvre');
  expect((await jeu(page)).niveau).toBe(2);
  await expect.poll(async () => (await jeu(page)).statut, { timeout: 3000 }).toBe('playing');
});

test('Aventure : difficulté par paliers (1-10, puis jusqu’à 20, puis 20-30)', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  const bornes = async (n) => {
    let max = 0, sup10 = 0, sup20 = 0;
    for (let k = 0; k < 3; k++) {
      await page.evaluate((x) => window.__mjAventure.allerAuNiveau(x), n);
      const s = await jeu(page);
      expect(s.palier).toBe(n <= 5 ? 0 : n <= 10 ? 1 : 2);
      for (const b of s.caisses) {
        const [p, g] = [Math.min(b.a, b.b), Math.max(b.a, b.b)];
        expect(p).toBeLessThanOrEqual(10);
        max = Math.max(max, g); if (g > 10) sup10++; if (g >= 20) sup20++;
        if (n >= 11) expect(g).toBeGreaterThanOrEqual(20);
      }
    }
    return { max, sup10, sup20 };
  };
  expect((await bornes(5)).max).toBeLessThanOrEqual(10);
  const p1 = await bornes(6); expect(p1.max).toBeLessThanOrEqual(20); expect(p1.sup10).toBeGreaterThan(0);
  const p1b = await bornes(10); expect(p1b.max).toBeLessThanOrEqual(20);
  const p2 = await bornes(11); expect(p2.max).toBeLessThanOrEqual(30); expect(p2.sup20).toBeGreaterThan(0);
});

test('Aventure : 2 étoiles à ramasser par niveau, ajoutées aux 10 étoiles de la partie', async ({ page }) => {
  await accueil(page);
  const avant = await compte(page);
  await demarrerAventure(page);
  await page.evaluate(() => window.__mjAventure.allerAuNiveau(1));   // les étoiles apparaissent avec la manche concernée
  let total = 0;
  for (let m = 0; m < 5; m++) {
    const e = (await jeu(page)).etoilesNiveau; total = e.length;
    if (e.length && !e.some((x) => x.prise)) break;
    await casserBonne(page);
  }
  const e = (await jeu(page)).etoilesNiveau.find((x) => !x.prise);
  expect(total).toBeGreaterThan(0);
  await page.evaluate((x) => window.__mjAventure.placerA(x.x - 10, x.y - 15), e);
  await expect.poll(async () => (await jeu(page)).etoiles).toBe(1);
  await expect(page.locator('[data-etoiles]')).toHaveText('1');
  // On perd la partie avec 3 mauvaises caisses : 10 étoiles + 1 ramassée.
  const fausses = (await jeu(page)).caisses.map((b, i) => (b.correct || b.broken || b.etage !== 1 ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
  for (const i of fausses) await casser(page, i);
  await expect(page.locator('.minijeu-fin')).toContainText('+11 étoiles', { timeout: 8000 });
  expect((await compte(page)) - avant).toBe(11);
});

test('Aventure : 3 mauvaises caisses = plus de cœurs, +10 étoiles quand même ; Rejouer relance', async ({ page }) => {
  await accueil(page);
  const avant = await compte(page);
  await demarrerAventure(page);
  const s = await jeu(page);
  const fausses = s.caisses.map((b, i) => (b.correct || b.etage !== 1 ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
  for (const i of fausses) await casser(page, i);
  await expect(page.locator('.minijeu-fin')).toContainText('+10 étoiles', { timeout: 8000 });
  await expect(page.locator('.minijeu-bravo')).toContainText('Dommage');
  expect((await compte(page)) - avant).toBe(10);
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('[data-ecran="choix"]')).toBeVisible(); // retour au choix des tables : nouvelle partie
  await expect(page.locator('.minijeu-fin')).toHaveCount(0);
});

test('Aventure : le score est le nombre de bonnes caisses cassées (affiché à la fin)', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  await casserBonne(page); await casserBonne(page);
  const fausses = (await jeu(page)).caisses.map((b, i) => (b.correct || b.broken || b.etage !== 1 ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
  for (const i of fausses) await casser(page, i);
  await expect(page.locator('.minijeu-fin')).toContainText('Tu as cassé 2 bonnes caisses', { timeout: 8000 });
  await expect(page.locator('.minijeu-bravo')).toContainText('Bravo');
  expect(await debordements(page)).toEqual([]);
});

test('Aventure : le bouton retour arrête le jeu sans étoiles, le clavier ne bouge plus rien', async ({ page }) => {
  await accueil(page);
  const avant = await compte(page);
  await demarrerAventure(page);
  await page.locator('#minijeu-retour').click();
  await expect(page.locator('.minijeu-carte').first()).toBeVisible();
  expect(await page.evaluate(() => typeof window.__mjAventure)).toBe('undefined'); // jeu démonté
  const y = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space'); // plus capturé par le jeu
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(y);
  expect((await compte(page)) - avant).toBe(0);
});

// Backlog ligne 582 : le score de l'Aventure est enregistré dans la table commune des mini-jeux (jeu « aventure ») ; un record par profil.
test('Aventure : record lu (record_mj) au choix des tables, score enregistré (enregistrer_mj), nouveau record et « mieux que X % » @smoke', async ({ page }) => {
  await accueil(page);
  await page.evaluate(() => {
    window.__appels = [];
    window.Compte.rpc = (nom, corps) => {
      window.__appels.push([nom, corps]);
      if (nom === 'record_mj') return Promise.resolve({ score: 1, temps_ms: null });
      if (nom === 'enregistrer_mj') return Promise.resolve({ record_avant: 1, record: Math.max(1, corps.p_score), joueurs: 5, battus: 4, pourcentage: 80 });
      return Promise.resolve(null);
    };
  });
  await ouvrir(page, 'Aventure des multiplications');
  await expect(page.locator('.mj-aventure [data-record]')).toContainText('Ton record : 1 bonne caisse');
  await page.locator('.mj-aventure [data-toutes]').click();
  await page.locator('[data-jouer]').click();
  await expect.poll(async () => (await jeu(page)).statut).toBe('playing');
  await casserBonne(page); await casserBonne(page);
  const fausses = (await jeu(page)).caisses.map((b, i) => (b.correct || b.broken || b.etage !== 1 ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
  for (const i of fausses) await casser(page, i);
  await expect(page.locator('.minijeu-fin')).toContainText('Nouveau record', { timeout: 8000 });
  await expect(page.locator('.minijeu-fin')).toContainText('mieux que 80 %');
  const envoi = (await page.evaluate(() => window.__appels)).filter((a) => a[0] === 'enregistrer_mj');
  expect(envoi).toHaveLength(1);
  expect(envoi[0][1]).toMatchObject({ p_jeu: 'aventure', p_score: 2, p_temps_ms: null, p_erreurs: 3, p_variante: '1,2,3,4,5,6,7,8,9,10' });
  // Rejouer : le record de l'appareil (2) est affiché au choix des tables.
  await page.locator('#minijeu-rejouer').click();
  await expect(page.locator('.mj-aventure [data-record]')).toContainText('Ton record : 2 bonnes caisses');
  expect(await debordements(page)).toEqual([]);
});

/* ---------- v11.74 (demande du 15/12/2026) : trous isolés, 2e étage de caisses, étoiles en hauteur ---------- */
// Génère n niveaux (manche 1) et renvoie leur état : les règles de placement ne dépendent pas de la manche.
async function niveaux(page, n, garde) {
  const res = [];
  for (let k = 0; k < n; k++) {
    await page.evaluate(() => window.__mjAventure.allerAuNiveau(1));
    const s = await jeu(page); res.push(s);
    if (garde && garde(s)) break;
  }
  return res;
}

test('Aventure : aucun trou à moins de 70 px d’une caisse ou d’une marche (avant : 2 px)', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  let trous = 0;
  for (const s of await niveaux(page, 80)) {
    for (const t of s.trous) {
      trous++;
      for (const b of [...s.caisses, ...s.marches]) {
        const l = b.w == null ? 0 : b.w, dist = b.x >= t.x + t.w ? b.x - (t.x + t.w) : t.x - (b.x + l);
        expect(dist, `trou ${t.x} / objet ${b.x}`).toBeGreaterThanOrEqual(70);
      }
    }
  }
  expect(trous).toBeGreaterThan(0);   // il reste bien des trous
});

test('Aventure : caisse d’étage 2 rare, hors de portée du sol, atteinte en montant sur la caisse du dessous', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  const tous = await niveaux(page, 60);
  const avec = tous.filter((s) => s.caisses.some((b) => b.etage === 2));
  expect(avec.length).toBeLessThan(tous.length * 0.6);   // rare
  const s = (await niveaux(page, 400, (n) => n.caisses.some((b) => b.etage === 2))).pop();
  const haut = s.caisses.find((b) => b.etage === 2), dessous = s.caisses.find((b) => b.etage === 1 && b.x === haut.x);
  expect(dessous).toBeTruthy();
  expect(haut.y + 30).toBeLessThanOrEqual(70);   // le saut du sol monte la tête à 73 au plus : le sol n'y arrive pas
  expect(dessous.y - (haut.y + 30)).toBeGreaterThanOrEqual(40);   // et debout sur la caisse du dessous, on y arrive en sautant
  await page.evaluate((c) => window.__mjAventure.placerA(c.x + 16, c.y - 31), dessous);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await jeu(page)).caisses.find((b) => b.etage === 2 && b.x === haut.x).broken, { timeout: 4000 }).toBe(true);
  await page.keyboard.up('Space');
});

test('Aventure : étoile en hauteur au-dessus d’une caisse, ramassée depuis cette caisse', async ({ page }) => {
  await accueil(page);
  await demarrerAventure(page);
  const s = (await niveaux(page, 400, (n) => n.etoilesNiveau.some((e) => e.haute))).pop();
  const e = s.etoilesNiveau.find((x) => x.haute), c = s.caisses.find((b) => b.etage === 1 && Math.abs(b.x + 26 - e.x) < 1);
  expect(c).toBeTruthy();
  expect(e.y).toBeLessThan(64);   // trop haut pour le sol (la tête monte à 73 au plus)
  const avant = (await jeu(page)).etoiles;
  await page.evaluate((x) => window.__mjAventure.placerA(x.x + 16, x.y - 31), c);
  await expect.poll(async () => (await jeu(page)).joueur.onGround).toBe(true);
  await page.keyboard.down('Space');
  await expect.poll(async () => (await jeu(page)).etoiles, { timeout: 4000 }).toBe(avant + 1);
  await page.keyboard.up('Space');
});
