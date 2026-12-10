// v11.28 : les sommets du dé 3D sont opaques (avant : les coins arrondis des faces laissaient voir le plateau à travers).
const { test, expect } = require('./base');

// Pose un dé (mêmes classes que le jeu) sur un fond vert vif, sommet tourné vers l'écran, et photographie son centre.
async function photoDeSommet(page, extra) {
  await page.goto('index.html');
  await page.evaluate((x) => {
    const fond = document.createElement('div');
    fond.id = 'fond-test';
    fond.style.cssText = 'position:fixed;left:0;top:0;width:260px;height:260px;background:#00ff00;z-index:99999';
    fond.innerHTML = '<div class="de-plateau"><div class="de3d">' +
      ['avant', 'droite', 'arriere', 'gauche', 'haut', 'bas'].map((c, k) => '<span class="face face-' + c + '"><i></i></span>').join('') +
      ['avant', 'droite', 'arriere', 'gauche', 'haut', 'bas'].map(c => '<span class="noyau noyau-' + c + '"></span>').join('') +
      '</div></div>';
    document.body.appendChild(fond);
    // La CSP du site interdit les attributs style : on pose les styles par le CSSOM (autorisé).
    const plateau = fond.firstChild; plateau.style.cssText = 'left:50%;top:50%;transform:none';
    plateau.firstChild.style.transform = x;
  }, extra);
  return page.locator('#fond-test').screenshot();
}

// Vrai si un pixel vert (le fond) apparaît dans le disque de rayon r autour du centre : le dé serait transparent.
async function fondVisibleAuCentre(page, png, r) {
  return page.evaluate(async ([b64, rayon]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const cx = img.width / 2, cy = img.height / 2; let vert = 0;
    for (let y = -rayon; y <= rayon; y++) for (let x = -rayon; x <= rayon; x++) {
      if (x * x + y * y > rayon * rayon) continue;
      const d = g.getImageData(Math.round(cx + x), Math.round(cy + y), 1, 1).data;
      if (d[1] > 200 && d[0] < 60 && d[2] < 60) vert++;
    }
    return vert;
  }, [png.toString('base64'), r]);
}

for (const [nom, rot] of [
  ['sommet face à l’écran', 'rotateX(-35.26deg) rotateY(45deg)'],
  ['sommet légèrement décalé', 'rotateX(-30deg) rotateY(40deg)'],
]) {
  test('dé 3D : ' + nom + ', rien de transparent au centre', async ({ page }) => {
    const png = await photoDeSommet(page, rot);
    expect(await fondVisibleAuCentre(page, png, 8)).toBe(0);
  });
}
