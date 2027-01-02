// v11.81 (demande du 18/12/2026) : sur la carte d'un profil, le nom n'est jamais coupé (« Maxim / e ») et tout tient sur la hauteur
// du visage : « Personnage : … » reste sur une ligne, le bouton « Ouvrir mon coffre » aussi.
const { test, expect } = require('./base');

const ETAT = (total) => JSON.stringify({ v: 1, total, journal: [], parJour: {}, coffresJour: {}, coffresNiveau: {}, defis: {}, parties: [] });

async function ouvrir(page, w, h) {
  await page.addInitScript(([etat]) => {
    try { localStorage.setItem('ludo-vu', '1'); if (!localStorage.getItem('ludoaventura-etoiles')) localStorage.setItem('ludoaventura-etoiles', etat); } catch (e) { /* */ }
  }, [ETAT(175)]); // 175 étoiles : un coffre à ouvrir
  await page.setViewportSize({ width: w, height: h });
  await page.goto('./');
  await page.locator('#btn-compte').click();
  await page.locator('[data-act="creer"]').click();
  await page.locator('#champ-edition').fill('Maxime');
  await page.locator('.joueur-form button[type="submit"]').click();
  await expect(page.locator('.joueur-carte')).toHaveCount(2);
  await page.locator('[data-act="creer"]').click();
  await page.locator('#champ-edition').fill('Maximilienne'); // nom long : jamais coupé, même si la carte passe sur deux lignes
  await page.locator('.joueur-form button[type="submit"]').click();
  await expect(page.locator('.joueur-carte')).toHaveCount(3);
}

for (const f of [
  { nom: 'téléphone en paysage', w: 915, h: 412 },
  { nom: 'téléphone moyen en paysage', w: 800, h: 390 },
  { nom: 'tablette en paysage', w: 1138, h: 712 },
  { nom: 'ordinateur', w: 1366, h: 800 },
]) {
  test(`carte d'un profil sur ${f.nom} : nom entier, tout sur la hauteur du visage`, async ({ page }) => {
    await ouvrir(page, f.w, f.h);
    for (const c of await page.locator('.joueur-carte').all()) {
      const nom = await c.locator('.joueur-nom').evaluate((e) => ({ lignes: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)), dep: e.scrollWidth - e.clientWidth, long: e.textContent.length > 8 }));
      expect(nom.lignes, 'nom sur une ligne').toBe(1);
      expect(nom.dep, 'nom non coupé').toBeLessThanOrEqual(0);
      const perso = await c.locator('.joueur-qui .petit').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
      expect(perso, '« Personnage » sur une ligne').toBe(1);
      if (nom.long) continue;
      const av = (await c.locator('.joueur-avatar').boundingBox()).height;
      const carte = (await c.boundingBox()).height;
      expect(carte, 'carte un peu plus haute depuis les bandeaux (choix du 02/01/2027)').toBeLessThan(av + 70);
      const coffre = c.locator('[data-act="coffres"]');
      if (await coffre.count()) expect((await coffre.boundingBox()).height, 'bouton coffre sur une ligne').toBeLessThan(60);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}
