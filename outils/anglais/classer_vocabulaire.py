"""Classement des 9 935 mots anglais (CEFR-J 1.5 + Octanove C1/C2) en niveaux 1 à 100 (matière Anglais, 10/12/2026).

Usage : python3 classer_vocabulaire.py DOSSIER_OLP_EN_CEFRJ > ordre.tsv
DOSSIER = clone de https://github.com/openlanguageprofiles/olp-en-cefrj.
Sortie : rang, mot source, nature, palier CECRL (ordre de traduction des lots : 1-3300, 3301-6600, 6601-9935).
Le niveau 1 à 100 (Pré-A1 tiré du A1 par thème) est fixé ensuite avec les thèmes des traductions (voir LISEZ-MOI.md).
"""
import csv, sys, os

d = sys.argv[1]
r = list(csv.DictReader(open(os.path.join(d, 'cefrj-vocabulary-profile-1.5.csv'), encoding='utf-8-sig')))
o = list(csv.DictReader(open(os.path.join(d, 'octanove-vocabulary-profile-c1c2-1.0.csv'), encoding='utf-8-sig')))
RANG = {'A1': 0, 'A2': 1, 'B1': 2, 'B2': 3, 'C1': 4, 'C2': 5}
tout = [dict(h=x['headword'], p=x['pos'], c=x['CEFR'], core=1 if x['CoreInventory 1'] or x['CoreInventory 2'] else 0) for x in r]
tout += [dict(h=x['headword'], p=x['pos'], c=x['CEFR'], core=0) for x in o]
# Ordre : palier, puis « Core Inventory » d'abord, puis longueur, puis ordre alphabétique.
tout.sort(key=lambda x: (RANG[x['c']], -x['core'], len(x['h']), x['h'].lower()))
for i, x in enumerate(tout, 1):
    print(f"{i}\t{x['h']}\t{x['p']}\t{x['c']}")
