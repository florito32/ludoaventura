// v11.17 (demande du 03/12/2026) : chaque aventure a son plateau illustré (img/plateaux/<id>.webp).
// Le joueur choisit son histoire, valide, et la partie commence sur le plateau correspondant.
// Les 10 plateaux ont le même parcours : DÉPART, 4 croix et l'arrivée tombent sur les croix rouges de chaque image.
const { test, expect } = require('./base');
const { lancerPartie } = require('./aide');

const AVENTURES = [
  ['Viking', 'viking'], ['Chevalier', 'chevalier'], ['Préhistoire', 'prehistoire'], ['Mayas', 'mayas'], ['Savane', 'savane'],
  ['Égypte', 'egypte'], ['Chine', 'chine'], ['Far West', 'far-west'], ['Druides', 'druides'], ['Incas', 'incas'],
];

test.describe('un plateau par aventure', () => {
  // Une partie par aventure : un seul format d'écran suffit pour la logique ; l'affichage est vérifié sur les 4 formats ci-dessous.
  for (const [nom, id] of AVENTURES) {
    test(nom + ' : le plateau ' + id + '.webp s\'affiche, entier, avec ses pions et son parchemin', async ({ page }) => {
      await lancerPartie(page, { joueurs: 2, aventure: nom });
      const img = page.locator('#plateau-img');
      await expect(img).toHaveAttribute('src', 'img/plateaux/' + id + '.webp');
      await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth === 1200 && i.naturalHeight === 896)).toBe(true);
      // Le plateau tient dans l'écran (pas de défilement horizontal) et les pions sont posés sur DÉPART, dans l'image.
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw).toBeLessThanOrEqual(page.viewportSize().width);
      const plateau = await page.locator('#plateau').boundingBox();
      for (const pion of await page.locator('.pion').all()) {
        const b = await pion.boundingBox();
        expect(b.x).toBeGreaterThanOrEqual(plateau.x);
        expect(b.x + b.width).toBeLessThanOrEqual(plateau.x + plateau.width);
        expect(b.y + b.height).toBeLessThanOrEqual(plateau.y + plateau.height);
      }
      // La construction de l'aventure est posée sur le parchemin blanc (v11.18), à l'intérieur de l'image du plateau ;
      // le nom de l'aventure n'est plus écrit dessus, il reste pour les lecteurs d'écran.
      const rouleau = await page.locator('#parchemin-cadre').boundingBox();
      await expect(page.locator('#rouleau-nom')).toHaveText(nom);
      expect(rouleau.x).toBeGreaterThan(plateau.x + plateau.width * 0.37);
      expect(rouleau.x + rouleau.width).toBeLessThan(plateau.x + plateau.width * 0.6);
      expect(rouleau.y).toBeGreaterThan(plateau.y + plateau.height * 0.61);
      expect(rouleau.y + rouleau.height).toBeLessThan(plateau.y + plateau.height * 0.83);
    });
  }

  test('les cases et le tracé tombent sur les croix rouges de chaque plateau', async ({ page }) => {
    test.skip(test.info().project.name !== 'ordinateur', 'test de logique : un seul format suffit');
    await page.goto('./');
    // Croix rouges relevées sur les 10 images (centre de chaque croix, en %) ; tolérance de 2,5 % (1 % d'écart entre plateaux).
    const rouges = await page.evaluate(async (ids) => {
      const cases = window.Aventura.cases;
      const res = {};
      for (const id of ids) {
        const im = new Image(); im.src = 'img/plateaux/' + id + '.webp'; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        res[id] = cases.map((cs) => {
          // Pixels « rouge croix » dans un carré de 5 % autour de la case : il doit y en avoir (la croix est là).
          const cx = cs.x / 100 * c.width, cy = cs.y / 100 * c.height, r = 0.05 * c.width;
          const d = g.getImageData(Math.max(0, cx - r), Math.max(0, cy - r), 2 * r, 2 * r).data;
          let n = 0;
          for (let k = 0; k < d.length; k += 4) if (d[k] > 140 && d[k] - d[k + 1] > 80 && d[k + 2] < 90) n++;
          return n;
        });
      }
      return res;
    }, AVENTURES.map((a) => a[1]).filter((id) => id !== 'savane')); // Savane : empreintes, plus de croix (test suivant)
    for (const [id, nombres] of Object.entries(rouges)) {
      // DÉPART : la flèche rouge (pas toujours présente, ex. Far West) ; croix 1 à 4 et ARRIVÉE : toujours une croix rouge.
      // Exception connue (v11.17, backlog) : sur le plateau Préhistoire, un campement est dessiné à la place de la croix d'ARRIVÉE.
      nombres.slice(1).forEach((n, i) => { if (id === 'prehistoire' && i === 4) return; expect(n, id + ' case ' + (i + 1)).toBeGreaterThan(150); });
    }
  });

  test('Savane : la 3e étape et l\'ARRIVÉE sont décalées, les autres plateaux ne changent pas', async ({ page }) => {
    await lancerPartie(page, { aventure: 'Savane' });
    const cases = page.locator('#cases li');
    await expect(cases.nth(3)).toHaveText('Étape 3');
    await expect(cases.nth(3)).toHaveAttribute('style', /left: 76\.2%; top: 25%/);
    await expect(cases.nth(5)).toHaveAttribute('style', /left: 73\.4%; top: 76\.8%/);
    const fin = await page.evaluate(() => window.Aventura.trajet(0, 5).pop());
    expect(fin).toEqual([73.4, 76.8]);
  });
});
