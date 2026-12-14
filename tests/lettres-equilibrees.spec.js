// v11.65 (demande du 14/12/2026, backlog 791) : des lettres proposées sur 2 lignes (ou plus) sont réparties à égalité, à une lettre près ;
// sinon toutes sur une seule ligne. Jamais « toutes sauf une, puis une lettre seule ».
const { test, expect } = require('./base');

// Fabrique, dans la vraie page (vrai CSS), une rangée de n lettres dans une carte de largeur donnée.
async function rangee(page, n, largeur, classe) {
  await page.evaluate(({ n, largeur, classe }) => {
    document.querySelectorAll('#banc').forEach((e) => e.remove());
    const banc = document.createElement('div');
    banc.id = 'banc';
    banc.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#fff;width:' + largeur + 'px';
    const r = document.createElement('div');
    r.className = classe;
    r.style.setProperty('--n', n);
    for (let i = 0; i < n; i++) {
      const b = document.createElement('button');
      b.className = classe === 'lettres-rangee' ? 'lettre-tuile' : 'touche-test';
      if (classe !== 'lettres-rangee') b.style.cssText = 'width:40px;height:40px';
      b.textContent = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26];
      r.appendChild(b);
    }
    banc.appendChild(r);
    document.body.appendChild(banc);
    window.EquilibreLignes.tout(banc);
  }, { n, largeur, classe });
  return page.evaluate(() => {
    const t = {};
    document.querySelectorAll('#banc [class]').forEach(() => {});
    const r = document.querySelector('#banc > div');
    Array.from(r.children).forEach((e) => { const k = Math.round(e.getBoundingClientRect().top); t[k] = (t[k] || 0) + 1; });
    return Object.keys(t).map(Number).sort((a, b) => a - b).map((k) => t[k]);
  });
}

for (const classe of ['lettres-rangee', 'baby-touches']) {
  test(`${classe} : lignes de même longueur, pas de lettre orpheline`, async ({ page }) => {
    await page.goto('./');
    await page.waitForFunction(() => window.EquilibreLignes);
    let vuDeuxLignes = 0;
    for (const largeur of [240, 300, 360, 420, 520]) {
      for (let n = 3; n <= 16; n++) {
        const l = await rangee(page, n, largeur, classe);
        const msg = `${n} lettres, carte de ${largeur}px → ${JSON.stringify(l)}`;
        if (l.length > 1) {
          vuDeuxLignes++;
          // Sur 2 lignes : égalité à une lettre près. Sur 3 lignes ou plus : jamais une lettre seule à la fin.
          if (l.length === 2) expect(Math.max(...l) - Math.min(...l), msg).toBeLessThanOrEqual(1);
          expect(l[l.length - 1], msg).toBeGreaterThan(1);
        }
      }
    }
    expect(vuDeuxLignes).toBeGreaterThan(10); // le banc d'essai a bien produit des rangées sur plusieurs lignes
  });
}

test('mot mélangé de 9 lettres sur 2 lignes : 5 et 4, pas 8 et 1', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.EquilibreLignes);
  const l = await rangee(page, 9, 300, 'lettres-rangee');
  expect(l.length).toBe(2);
  expect(l).toEqual([5, 4]);
});
