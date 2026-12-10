#!/usr/bin/env python3
"""Génère js/anglais-vocabulaire.js et copie les pictogrammes Twemoji utiles dans img/twemoji/.

Entrées (dans ce dossier) :
  vocabulaire-lot1.tsv, -lot2.tsv, -lot3.tsv : la liste de vocabulaire (voir LISEZ-MOI.md) ;
  pictogrammes.tsv : mot anglais -> pictogramme (choisi à la main, mots concrets des niveaux 1 à 40).
Les mots notés SENS (sensibles pour des enfants), EXCL (exclus) et US (américains) ne sont jamais posés : ils ne sont pas
écrits dans le fichier du jeu.

Usage : python3 outils/anglais/generer_js.py [dossier des SVG de Twemoji (assets/svg du dépôt jdecked/twemoji)]
Sans dossier, seul js/anglais-vocabulaire.js est refait (les pictogrammes déjà copiés restent).
"""
import csv, json, os, shutil, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
LOTS = ['vocabulaire-lot1.tsv', 'vocabulaire-lot2.tsv', 'vocabulaire-lot3.tsv']
# Natures abrégées (fichier plus léger) : n nom, v verbe, a adjectif, r adverbe, p préposition, o pronom, d déterminant,
# c conjonction, i interjection, m modal, x autre.
NATURE = {'noun': 'n', 'verb': 'v', 'be-verb': 'v', 'do-verb': 'v', 'have-verb': 'v', 'adjective': 'a', 'adverb': 'r',
          'preposition': 'p', 'pronoun': 'o', 'determiner': 'd', 'conjunction': 'c', 'interjection': 'i',
          'modal auxiliary': 'm', 'number': 'x', 'infinitive-to': 'x'}
THEMES_CORRIGES = {'vern': 'verbe'}


def lire_mots():
    mots = []
    for lot in LOTS:
        with open(os.path.join(ICI, lot), encoding='utf-8') as f:
            for r in csv.DictReader(f, delimiter='\t'):
                if r['id'] == 'id' or r['note'] in ('SENS', 'EXCL', 'US'):
                    continue
                theme = THEMES_CORRIGES.get(r['theme'], r['theme'])
                mots.append([int(r['id']), r['en'], NATURE.get(r['pos'], 'x'), int(r['niveau']), r['fr'], theme])
    mots.sort(key=lambda m: (m[3], m[0]))
    return mots


def lire_pictos():
    with open(os.path.join(ICI, 'pictogrammes.tsv'), encoding='utf-8') as f:
        return {r['en']: r['fichier'] for r in csv.DictReader(f, delimiter='\t')}


def main():
    mots, pictos = lire_mots(), lire_pictos()
    presents = {m[1] for m in mots}
    pictos = {k: v for k, v in pictos.items() if k in presents}
    js = ('// FICHIER GÉNÉRÉ par outils/anglais/generer_js.py : ne pas le modifier à la main.\n'
          '// Vocabulaire anglais du jeu : CEFR-J Wordlist 1.5 (Yukio Tono, TUFS) et Octanove Vocabulary Profile C1/C2\n'
          '// (CC BY-SA 4.0) ; traductions, thèmes et classement en niveaux 1 à 100 : voir outils/anglais/LISEZ-MOI.md.\n'
          '// MOTS : [rang, anglais (britannique), nature, niveau 1-100, français, thème] ; PICTOS : mot -> fichier img/twemoji/*.svg\n'
          '// (Twemoji, graphismes CC BY 4.0). Sans les mots SENS, EXCL et US.\n'
          '(function (racine) {\n  \'use strict\';\n  var api = {\n    MOTS: ' +
          json.dumps(mots, ensure_ascii=False, separators=(',', ':')) + ',\n    PICTOS: ' +
          json.dumps(pictos, ensure_ascii=False, separators=(',', ':')) + '\n  };\n'
          '  if (typeof module !== \'undefined\' && module.exports) module.exports = api;\n'
          '  else racine.AnglaisVocabulaire = api;\n})(this);\n')
    with open(os.path.join(RACINE, 'js', 'anglais-vocabulaire.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    print(len(mots), 'mots,', len(pictos), 'pictogrammes')
    if len(sys.argv) > 1:
        dest = os.path.join(RACINE, 'img', 'twemoji')
        os.makedirs(dest, exist_ok=True)
        for fichier in sorted(set(pictos.values())):
            shutil.copy(os.path.join(sys.argv[1], fichier + '.svg'), os.path.join(dest, fichier + '.svg'))
        print(len(set(pictos.values())), 'SVG copiés dans img/twemoji/')


if __name__ == '__main__':
    main()
