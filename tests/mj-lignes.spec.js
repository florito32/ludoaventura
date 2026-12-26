// Mini-jeux : la liste en lignes par catégorie, les favoris (étoile) et la recherche (v10.91, demande du 02/12/2026).
// Une ligne par catégorie (un jeu peut être dans plusieurs) ; téléphone : la ligne défile de droite à gauche, tablette et ordinateur :
// elle passe à la ligne ; étoile en haut à gauche de la tuile (comme le « i » en haut à droite) → la ligne « Favoris » en premier ;
// recherche par début de nom, de thème ou de mot-clé.
const { test, expect } = require('./base');
const { rapide, creerJoueurs } = require('./aide');

async function liste(page) {
  await rapide(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('ludo-vu', '1'); } catch (e) { /* */ } });
  await page.goto('./');
  await creerJoueurs(page, 1);
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne').first()).toBeVisible();
}
const ligne = (page, cat) => page.locator('.mj-ligne[data-cat="' + cat + '"]');
const noms = (page, cat) => ligne(page, cat).locator('.minijeu-nom').allTextContents();
const estTelephone = (page) => page.evaluate(() => matchMedia('(max-width: 600px), (max-height: 520px) and (orientation: landscape)').matches);

test('Liste : 14 lignes dans l’ordre validé (« Lire l’heure » juste après « Quiz », v11.19 ; « Anglais » juste après, v11.46 ; « Français » ensuite, v11.81), un jeu peut figurer dans plusieurs lignes @smoke', async ({ page }) => {
  await liste(page);
  const titres = await page.locator('.mj-ligne-titre').allTextContents();
  expect(titres.map((t) => t.trim().replace(/^\S+\s+/, ''))).toEqual(['Lettres', 'Chiffres', 'Quiz', 'Lire l’heure', 'Anglais', 'Français', 'Calcul', 'Multiplication', 'Écouter', 'Sons et phonèmes', '60 secondes', 'Attraper', 'Action', 'Relier']);
  await expect(page.locator('.mj-ligne[data-cat="favoris"]')).toHaveCount(0); // pas de favori : pas de ligne
  expect(await noms(page, 'lettres')).toEqual(['La fabrique à mots', 'Chasse aux lettres', 'Alphabet dans l’ordre', 'La lettre qui manque', 'J’entends la lettre', 'La première lettre', 'Grandes et petites', 'Voyelle ou consonne', 'Les syllabes', 'Un son, des écritures', 'Mots mêlés']); // v11.51 : + « Mots mêlés » (anglais)
  expect(await ligne(page, 'chiffres').locator('.minijeu-carte').count()).toBe(10);
  expect(await noms(page, 'multiplication')).toEqual(['Course aux étoiles', 'Aventure des multiplications']);
  expect(await noms(page, 'calcul')).toContain('Course aux étoiles'); // « Course aux étoiles » : Calcul ET Multiplication
  expect(await noms(page, 'action')).toEqual(['Aventure des multiplications', 'Aventure des additions', 'Aventure des sons', 'Aventure des capitales']); // v11.81
  expect(await ligne(page, 'minute').locator('.minijeu-carte').count()).toBe(20); // v11.50 : + « Vrai ou faux express »
  expect(await noms(page, 'attraper')).toEqual(['Chasse aux lettres', 'Attrape le chiffre', 'Les bulles', 'Alphabet dans l’ordre']);
  expect(await noms(page, 'relier')).toEqual(['Les sons', 'Relier dés et chiffres', 'Grandes et petites']);
  expect(await noms(page, 'ecouter')).toContain('Les sons');
  expect(await noms(page, 'phonemes')).toEqual(['La fabrique à mots', 'Les sons', 'Aventure des sons', 'Les syllabes', 'Un son, des écritures']); // v11.81
  const quiz = await noms(page, 'quiz');
  expect(quiz[0]).toBe('Quiz Culture générale');
  expect(quiz).toHaveLength(12);
  expect(quiz).toContain('Quiz Renaissance');
  expect(quiz).toContain('Quiz Géo France');
  expect(await noms(page, 'francais')).toEqual(['Mots mêlés', 'Le pendu', 'Former des phrases', 'Contraires et synonymes', 'Trie les mots', 'Le train des verbes', 'Le bon homophone']); // v11.81 : mini-jeux de français ; v11.89 : + Former des phrases
  expect(await noms(page, 'anglais')).toContain('Former des phrases'); // v11.89 : même nom, ligne « Anglais » (avec le drapeau)
  expect(await noms(page, 'heure')).toEqual(['Lire l’heure']); // v11.19 : une catégorie à elle, avec un seul jeu
});

test('Téléphone : chaque ligne défile de droite à gauche ; tablette et ordinateur : la ligne passe à la ligne @smoke', async ({ page }) => {
  await liste(page);
  const rail = ligne(page, 'minute').locator('.mj-rail');
  const m = await rail.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, ox: getComputedStyle(e).overflowX, wrap: getComputedStyle(e).flexWrap }));
  if (await estTelephone(page)) {
    expect(m.ox).toBe('auto');
    expect(m.wrap).toBe('nowrap');
    expect(m.sw).toBeGreaterThan(m.cw + 20); // 19 tuiles : il faut faire défiler
    await rail.evaluate((e) => { e.scrollLeft = e.scrollWidth; });
    expect(await rail.evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
    // La page, elle, ne défile pas en largeur.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  } else {
    expect(m.wrap).toBe('wrap');
    expect(m.sw).toBeLessThanOrEqual(m.cw + 1); // aucun défilement horizontal
    for (const cat of ['lettres', 'chiffres', 'quiz', 'minute']) {
      const r = ligne(page, cat).locator('.mj-rail');
      expect(await r.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), cat).toBe(true);
    }
  }
  // La liste défile verticalement dans son cadre, pas la page. v11.2 : le cadre est la carte parchemin (fixe), plus le corps de la page.
  const v = await page.locator('#minijeux-corps .carte-page.minijeux').evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflowY }));
  expect(v.ov).toBe('auto');
  expect(v.sh).toBeGreaterThan(v.ch);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
});

test('Favoris : l’étoile (en haut à gauche, comme le « i » en haut à droite) met le jeu en première ligne, et le retire @smoke', async ({ page }) => {
  await liste(page);
  const fav = ligne(page, 'lettres').locator('.minijeu-fav[data-fav="reperes"]');
  const tuile = ligne(page, 'lettres').locator('.minijeu-carte[data-jeu="reperes"]');
  await expect(fav).toHaveAttribute('aria-pressed', 'false');
  await expect(fav).toHaveAccessibleName('Mettre Chasse aux lettres en favori');
  // Position : coin haut gauche de la tuile ; le « i » est en haut à droite.
  const [t, f, i] = await Promise.all([tuile.boundingBox(), fav.boundingBox(), ligne(page, 'lettres').locator('.minijeu-info[data-info="reperes"]').boundingBox()]);
  expect(f.x + f.width / 2).toBeLessThan(t.x + t.width / 2);
  expect(i.x + i.width / 2).toBeGreaterThan(t.x + t.width / 2);
  expect(f.y + f.height / 2).toBeLessThan(t.y + t.height / 2);
  expect(f.width).toBeLessThanOrEqual(34);
  await fav.click();
  const premiere = page.locator('.mj-ligne').first();
  await expect(premiere).toHaveAttribute('data-cat', 'favoris');
  await expect(premiere.locator('.mj-ligne-titre')).toContainText('Favoris');
  expect(await premiere.locator('.minijeu-nom').allTextContents()).toEqual(['Chasse aux lettres']);
  // Le jeu est marqué dans toutes ses lignes (lettres, 60 secondes, attraper, favoris).
  await expect(page.locator('.minijeu-fav[data-fav="reperes"][aria-pressed="true"]')).toHaveCount(4);
  // Un second favori (un quiz) vient dans la même ligne, dans l'ordre où on les a ajoutés.
  await ligne(page, 'quiz').locator('.minijeu-fav[data-fav="quiz-histoire-ren"]').click();
  expect(await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-nom').allTextContents()).toEqual(['Chasse aux lettres', 'Quiz Renaissance']);
  // Retirer : la ligne se vide, puis disparaît.
  await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-fav[data-fav="reperes"]').click();
  expect(await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-nom').allTextContents()).toEqual(['Quiz Renaissance']);
  await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-fav[data-fav="quiz-histoire-ren"]').click();
  await expect(page.locator('.mj-ligne[data-cat="favoris"]')).toHaveCount(0);
});

test('Favoris : gardés après un rechargement de la page ; un clic sur l’étoile ne lance pas le jeu', async ({ page }) => {
  await liste(page);
  await ligne(page, 'chiffres').locator('.minijeu-fav[data-fav="bulles"]').click();
  await expect(page.getByRole('dialog', { name: 'Qui joue ?' })).toHaveCount(0);
  await expect(page.locator('#ecran-minijeu')).toBeHidden();
  await page.reload();
  await page.locator('#btn-minijeux').click();
  await expect(page.locator('.mj-ligne').first()).toHaveAttribute('data-cat', 'favoris');
  expect(await page.locator('.mj-ligne[data-cat="favoris"] .minijeu-nom').allTextContents()).toEqual(['Les bulles']);
});

test('Recherche dans le bandeau vert, à droite du titre ; le parchemin ne contient que les tuiles (v11.73) @smoke', async ({ page }) => {
  await liste(page);
  const champ = page.getByRole('searchbox', { name: 'Chercher un jeu' });
  await expect(champ).toBeVisible();
  await expect(page.locator('#ecran-minijeux .barre #mj-recherche')).toHaveCount(1); // dans le bandeau
  await expect(page.locator('#ecran-minijeux .carte-page #mj-recherche')).toHaveCount(0); // pas sur le parchemin
  await expect(page.locator('#ecran-minijeux .carte-page .mj-recherche, #ecran-minijeux .carte-page input')).toHaveCount(0);
  const c = await champ.boundingBox();
  const titre = await page.locator('#titre-minijeux').boundingBox();
  const bandeau = await page.locator('#ecran-minijeux .barre').boundingBox();
  expect(c.x).toBeGreaterThanOrEqual(titre.x + titre.width - 1); // à droite du titre « Mini-jeux »
  expect(c.y + c.height).toBeLessThanOrEqual(bandeau.y + bandeau.height + 1); // dans le bandeau
  expect(c.x + c.width).toBeLessThanOrEqual(page.viewportSize().width + 1); // jamais hors de l'écran
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await champ.fill('bulles');
  await expect(page.locator('.mj-trouves .minijeu-carte[data-jeu="bulles"]').first()).toBeVisible();
});

test('Téléphone : tuiles et pastilles à 75 % (93 px au lieu de 124 px) et au moins 2 lignes de tuiles visibles (v11.73) @smoke', async ({ page }) => {
  await liste(page);
  if (!(await estTelephone(page))) return; // la demande ne concerne que le téléphone : tablette et ordinateur gardent 148 px
  const t = await page.locator('.minijeu-carte').first().boundingBox();
  expect(Math.round(t.width)).toBe(93);
  const pastille = await page.locator('.minijeu-info').first().boundingBox();
  expect(Math.abs(pastille.width / t.width - 0.22)).toBeLessThan(0.02); // les pastilles « i », étoile et drapeau suivent la tuile
  const zone = await page.locator('#ecran-minijeux .carte-page.minijeux').boundingBox();
  const bas = await page.locator('.mj-ligne').evaluateAll((l) => l.map((e) => Math.round(e.querySelector('.minijeu-carte').getBoundingClientRect().bottom)));
  expect(bas.filter((b) => b <= zone.y + zone.height + 1).length).toBeGreaterThanOrEqual(2);
});

test('Recherche : début d’un nom, d’un thème ou d’un mot-clé ; les jeux correspondants s’affichent @smoke', async ({ page }) => {
  await liste(page);
  const champ = page.getByRole('searchbox', { name: 'Chercher un jeu' });
  const trouves = () => page.locator('.mj-trouves .minijeu-nom').allTextContents();
  // Un thème : les jeux de multiplication.
  await champ.fill('multi');
  expect((await trouves()).sort()).toEqual(['Aventure des multiplications', 'Course aux étoiles']);
  await expect(page.locator('.mj-ligne')).toHaveCount(0); // les lignes laissent la place aux résultats
  // Le début d'un nom, sans accent ni majuscule.
  await champ.fill('ECOUT');
  expect(await trouves()).toContain('J’entends le chiffre');
  await champ.fill('bul'); // « Les bulles » et « Alphabet dans l’ordre » (mot-clé : bulles)
  expect(await trouves()).toEqual(['Les bulles', 'Alphabet dans l’ordre']);
  // Un mot-clé : « maths » (ni le nom ni la catégorie du jeu), et plusieurs mots à la fois.
  await champ.fill('maths');
  expect(await trouves()).toContain('Course aux étoiles');
  await champ.fill('quiz hist');
  expect((await trouves()).length).toBe(8); // Culture générale + 7 périodes d'Histoire
  await champ.fill('60');
  expect((await trouves()).length).toBe(20); // v11.50 : + « Vrai ou faux express » (60 secondes)
  // Aucun résultat : un message, pas de jeu.
  await champ.fill('zzzz');
  await expect(page.locator('.mj-aucun')).toContainText('Aucun jeu');
  // Effacer : les lignes reviennent.
  await champ.fill('');
  await expect(page.locator('.mj-ligne').first()).toBeVisible();
  await expect(page.locator('.mj-aucun')).toHaveCount(0);
});

test('Recherche : un résultat se joue comme une tuile de la liste et l’étoile y marche aussi', async ({ page }) => {
  await liste(page);
  await page.getByRole('searchbox', { name: 'Chercher un jeu' }).fill('bulles');
  await page.locator('.mj-trouves .minijeu-fav[data-fav="bulles"]').click();
  await expect(page.locator('.mj-trouves .minijeu-fav[data-fav="bulles"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('searchbox', { name: 'Chercher un jeu' })).toHaveValue('bulles'); // le texte tapé reste
  await page.locator('.mj-trouves .minijeu-carte[data-jeu="bulles"]').click();
  await expect(page.getByRole('dialog', { name: 'Qui joue ?' })).toBeVisible();
});

test('Aucun débordement : tuiles, étoiles et pastilles « i » restent dans l’écran', async ({ page }) => {
  await liste(page);
  const tel = await estTelephone(page);
  const sorties = await page.evaluate((tel) => {
    const w = innerWidth, out = [];
    if (document.documentElement.scrollWidth > w + 1) out.push('page large');
    document.querySelectorAll('.mj-ligne .minijeu-case').forEach((c) => {
      if (tel && c.closest('.mj-rail').scrollWidth > c.closest('.mj-rail').clientWidth + 1) return; // téléphone : le reste se découvre en faisant défiler
      const r = c.getBoundingClientRect(), f = c.querySelector('.minijeu-fav').getBoundingClientRect(), i = c.querySelector('.minijeu-info').getBoundingClientRect();
      if (r.right > w + 1 || f.left < -1 || i.right > w + 1) out.push('hors écran : ' + c.textContent.trim());
    });
    return out;
  }, tel);
  expect(sorties).toEqual([]);
});

test('Séparateurs : fonds alternés (vert, ocre), 16 px entre deux lignes, titre à 1,4 rem, sans débordement', async ({ page }) => {
  await liste(page);
  const r = await page.evaluate(() => {
    const ls = [...document.querySelectorAll('.mj-ligne')];
    const fonds = ls.map((l) => getComputedStyle(l).backgroundColor);
    const ecarts = ls.slice(1).map((l, i) => Math.round(l.getBoundingClientRect().top - ls[i].getBoundingClientRect().bottom));
    const titre = parseFloat(getComputedStyle(document.querySelector('.mj-ligne-titre')).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { fonds, ecarts, titre: Math.round(titre * 100) / 100, debord: document.documentElement.scrollWidth > innerWidth };
  });
  expect(r.fonds.length).toBeGreaterThan(5);
  r.fonds.forEach((f, i) => { if (i > 0) expect(f).not.toBe(r.fonds[i - 1]); }); // deux lignes voisines n'ont jamais le même fond
  expect(r.fonds[0]).toBe(r.fonds[2]);
  r.ecarts.forEach((e) => expect(e).toBeGreaterThanOrEqual(15));
  expect(r.titre).toBe(1.4);
  expect(r.debord).toBe(false);
});

// v11.5 (demande du 03/12/2026) : l'étoile « favori » est un dessin SVG à pointes arrondies (60°, choix de l'utilisateur), plus le caractère ★/☆ (36°, trop pointu).
test('Favoris : l’étoile est un SVG arrondi, vide (contour seul) puis pleine, et tient dans la pastille', async ({ page }) => {
  await liste(page);
  const fav = ligne(page, 'lettres').locator('.minijeu-fav[data-fav="reperes"]');
  await expect(fav).not.toContainText(/[★☆]/);
  const etoile = fav.locator('svg.minijeu-etoile');
  await expect(etoile).toHaveCount(1);
  const style = () => etoile.locator('path').evaluate((p) => { const s = getComputedStyle(p); return { fill: s.fill, stroke: s.stroke }; });
  let s = await style();
  expect(s.fill).toBe('none'); // vide : contour seul
  expect(s.stroke).not.toBe('none');
  const [b, e] = await Promise.all([fav.boundingBox(), etoile.boundingBox()]);
  expect(e.width / b.width).toBeGreaterThan(0.55); // 65 % de la pastille (bordure comprise)
  expect(e.width / b.width).toBeLessThan(0.75);
  await fav.click();
  await expect(ligne(page, 'favoris').locator('.minijeu-fav[data-fav="reperes"]')).toHaveAttribute('aria-pressed', 'true');
  s = await ligne(page, 'favoris').locator('.minijeu-fav[data-fav="reperes"] path').evaluate((p) => { const c = getComputedStyle(p); return { fill: c.fill, stroke: c.stroke }; });
  expect(s.fill).not.toBe('none'); // favori : pleine
  expect(s.stroke).toBe('none');
});
