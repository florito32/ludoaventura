// Exporte les contenus d'anglais écrits par Claude (homophones, phrases, écoute, expressions, faux amis, verbes, échelles des
// niveaux) dans un seul fichier JSON pour la page de relecture (artifact « Anglais : relecture des contenus »).
// Lit directement les modules du jeu : la page montre exactement ce qui est en ligne.
// Usage : node outils/anglais/exporter_relecture.js chemin/de/sortie.json
'use strict';
const fs = require('fs');
const path = require('path');
const js = f => path.join(__dirname, '..', '..', 'js', f);
const H = require(js('anglais-homophones.js'));
const P = require(js('anglais-phrases.js'));
const E = require(js('anglais-ecoute.js'));
const X = require(js('anglais-expressions.js'));
const F = require(js('anglais-faux-amis.js'));
const C = require(js('anglais-conjugaison.js'));

// Un élément : { id (stable, sert aux signalements), s (section), b (banque), lo, hi (niveaux), dire (texte lu par la voix),
//               l : [[étiquette, texte], …] }
const items = [];
const plage = (lo, hi) => ({ lo: lo, hi: hi });
const fausses = t => t.join(' · ');

H.GROUPES.forEach((g, i) => items.push(Object.assign({ id: 'homo-' + i, s: 'homo', b: 'Homophones', dire: g[1].map(m => m[0]).join(', '),
  l: [['Mots', g[1].map(m => m[0] + ' = ' + m[1]).join(' · ')]].concat(g[2].map(p => ['Phrase', p[0] + '  →  ' + p[1]])) }, plage(g[0], g[0]))));

P.PHRASES.forEach((e, i) => items.push(Object.assign({ id: 'phr-' + i, s: 'phr', b: 'Ordre des mots / Trouver l’erreur', dire: e[2],
  l: [['Juste', e[2]], ['Fausses', fausses(e[3])], ['Explication', e[4]]] }, plage(e[0], e[1]))));
P.MANQUE.forEach((e, i) => items.push(Object.assign({ id: 'phrm-' + i, s: 'phr', b: 'Le petit mot qui manque', dire: e[2].replace('___', e[3]),
  l: [['Phrase', e[2]], ['Juste', e[3]], ['Fausses', fausses(e[4])], ['Explication', e[5]]] }, plage(e[0], e[1]))));
P.LIEN.forEach((e, i) => items.push(Object.assign({ id: 'phrl-' + i, s: 'phr', b: 'Relier deux idées', dire: e[2].replace('___', e[3]),
  l: [['Phrase', e[2]], ['Juste', e[3]], ['Fausses', fausses(e[4])], ['Explication', e[5]]] }, plage(e[0], e[1]))));
P.ADJ.forEach((e, i) => items.push(Object.assign({ id: 'phra-' + i, s: 'phr', b: 'Place des adjectifs et adverbes', dire: e[2],
  l: [['Juste', e[2]], ['Fausses', fausses(e[3])], ['Explication', e[4]]] }, plage(e[0], e[1]))));

E.TRADUCTION.forEach((e, i) => items.push(Object.assign({ id: 'ecot-' + i, s: 'eco', b: 'Phrase entendue → traduction', dire: e[2],
  l: [['Entendu', e[2]], ['Juste', e[3]], ['Fausses', fausses(e[4])]] }, plage(e[0], e[1]))));
E.VRAI_FAUX.forEach((e, i) => items.push(Object.assign({ id: 'ecov-' + i, s: 'eco', b: 'Vrai ou faux', dire: e[2],
  l: [['Entendu', e[2]], ['Vrai', e[3]], ['Faux', e[4]]] }, plage(e[0], e[1]))));
E.DIALOGUE.forEach((e, i) => items.push(Object.assign({ id: 'ecod-' + i, s: 'eco', b: 'Dialogues', dire: e[2].split('|').map(t => t.trim()).join(' … '),
  l: [['Dialogue', e[2].split('|').map(t => '— ' + t.trim()).join('\n')], ['Question', e[3]], ['Juste', e[4]], ['Fausses', fausses(e[5])], ['Explication', e[6]]] }, plage(e[0], e[1]))));
E.MANQUE.forEach((e, i) => items.push(Object.assign({ id: 'ecom-' + i, s: 'eco', b: 'Le mot qui manque (écoute)', dire: e[2].replace('___', e[3]),
  l: [['Phrase', e[2]], ['Juste', e[3]], ['Fausses', fausses(e[4])], ['Explication', e[5]]] }, plage(e[0], e[1]))));

X.EXPRESSIONS.forEach((e, i) => items.push(Object.assign({ id: 'expr-' + i, s: 'expr', b: 'Expression en situation', dire: e[3],
  l: [['Situation', e[2]], ['Juste', e[3]], ['Fausses', fausses(e[4])], ['Explication', e[5]]] }, plage(e[0], e[1]))));

F.FAUX_AMIS.forEach((e, i) => items.push(Object.assign({ id: 'fa-' + i, s: 'fa', b: 'Faux amis', dire: e[0],
  l: [['Anglais', e[0]], ['Vraie traduction', e[1]], ['Piège (mot français)', e[3]]] }, plage(e[2], e[2]))));

C.VERBES.forEach((v, i) => items.push(Object.assign({ id: 'vb-' + v.b, s: 'vb', b: v.irr ? 'Verbes irréguliers' : 'Verbes réguliers',
  dire: v.irr ? [v.f.b, v.f.p, v.f.pp].join(', ') : v.f.b,
  l: [['Verbe', v.f.b + ' = ' + v.fr], ['Formes', [v.f.s, v.f.p, v.f.pp, v.f.ing].join(' · ')], ['Complément', (v.c || '—') + (v.etat ? ' (verbe d’état : pas de -ing)' : '')]] }, plage(1, 100))));

// Échelles des niveaux encore « à valider » : le bloc de commentaire de chaque module.
function echelle(fichier) {
  const t = fs.readFileSync(js(fichier), 'utf8').split('\n');
  const d = t.findIndex(l => /Échelle des niveaux/.test(l));
  if (d < 0) return null;
  const r = [];
  for (let k = d + 1; k < t.length && /^\/\/ {2,}/.test(t[k]); k++) r.push(t[k].replace(/^\/\/\s+/, ''));
  return r.join(' ').split(/\s·\s|\s(?=\d{1,3}-\d{1,3}\s)/).join('\n');
}
[['Structure des phrases', 'anglais-phrases.js'], ['Écoute', 'anglais-ecoute.js'], ['Expression en situation', 'anglais-expressions.js']]
  .forEach(([nom, f], i) => { const e = echelle(f); if (e) items.push({ id: 'ech-' + i, s: 'ech', b: 'Échelles des niveaux', lo: 1, hi: 100, l: [['Sous-matière', nom], ['Échelle', e]] }); });
items.push({ id: 'ech-homo', s: 'ech', b: 'Échelles des niveaux', lo: 1, hi: 100, l: [['Sous-matière', 'Orthographe, homophones'], ['Échelle', 'Chaque groupe a un seul niveau (de 20 à 95, voir l’onglet Homophones) ; le jeu pioche les phrases des groupes proches du niveau du joueur.']] });
items.push({ id: 'ech-fa', s: 'ech', b: 'Échelles des niveaux', lo: 1, hi: 100, l: [['Sous-matière', 'Vocabulaire, Relier les paires (faux amis)'], ['Échelle', 'Niveaux 66 à 80 : les faux amis les plus connus\nNiveaux 81 à 100 : les plus fins\n1 carte « Relier les paires » sur 3 est faite de faux amis à ces niveaux']] });

const sortie = process.argv[2] || 'contenus.json';
fs.writeFileSync(sortie, JSON.stringify(items));
const parSection = {};
items.forEach(x => { parSection[x.s] = (parSection[x.s] || 0) + 1; });
console.log(items.length + ' éléments', parSection);
