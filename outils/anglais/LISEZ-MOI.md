# Matière Anglais — données

Plan complet de la matière : document du projet « anglais-structure » et `BACKLOG.md` (lignes 708 à 717).

## Vocabulaire (sous-matière construite en premier)

- `vocabulaire-lot1.tsv` : 3 300 mots, du niveau 1 au niveau 51 (tout le A1, tout le A2, 725 premiers mots du B1). Colonnes : `id` (rang dans le classement), `en` (forme britannique), `source_cefrj` (mot tel qu'il est dans la liste source), `pos` (nature), `cecrl`, `niveau` (1 à 100), `fr` (traduction), `theme`, `note`.
- `vocabulaire-lot2.tsv` : 3 300 mots suivants, du niveau 51 au niveau 74 (fin du B1, début du B2), mêmes colonnes.
- `vocabulaire-lot3.tsv` : les 3 335 derniers mots, du niveau 74 au niveau 100 (fin du B2, C1, C2), mêmes colonnes. Les niveaux C1 et C2 viennent de l'Octanove Vocabulary Profile (CC BY-SA 4.0) : ce fichier dérivé est partagé sous la même licence.
- `note` : `US` = mot américain (non posé tel quel, l'anglais du jeu est britannique), `SENS` = mot sensible pour des enfants, jamais posé (choix de l'utilisateur du 10/12/2026), `EXCL` = exclu du jeu (jurons, insultes, mots à caractère sexuel ou liés aux troubles alimentaires ; traduction remplacée par « terme exclu » quand le mot est injurieux).
- Lots suivants (choix de l'utilisateur du 10/12/2026) : lot 2 = 3 300 mots suivants, lot 3 = le reste (9 935 mots en tout).

### Source et licence

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Données reprises du dépôt https://github.com/openlanguageprofiles/olp-en-cefrj : « can be used for research and commercial purposes with no charge, provided that you cite the dataset properly » ; droits : Tono Laboratory, TUFS.
- Niveaux C1 et C2 (lot 3) : Octanove Vocabulary Profile C1/C2 (ver 1.0), Octanove Labs, licence Creative Commons Attribution-ShareAlike 4.0 (même dépôt).
- Traductions françaises, thèmes et notes : écrits par Claude, relus et validés par l'utilisateur (page de relecture ; les 3 lots validés le 12/12/2026).

### Classement en niveaux 1 à 100 (hypothèses, à valider)

- Paliers choisis par l'utilisateur : 1-10 Pré-A1, 11-25 A1, 26-45 A2, 46-65 B1, 66-80 B2, 81-92 C1, 93-100 C2.
- La liste CEFR-J n'a pas de niveau Pré-A1 : les 330 mots du Pré-A1 sont pris dans le A1, par thème comme à l'école (salutations et couleurs, nombres, famille, animaux, nourriture, corps, vêtements, maison, école, transports, nature, objets), en écartant les mots peu utiles aux débutants.
- Dans chaque palier : d'abord les mots marqués « Core Inventory » dans la liste CEFR-J, puis les plus courts. Chaque niveau du palier reçoit le même nombre de mots.
- Script : `classer_vocabulaire.py` (refait le classement des 9 935 mots à partir des fichiers CSV de la source).

## Dans le jeu (v11.24)

- `generer_js.py` refait `js/anglais-vocabulaire.js` à partir des 3 lots (sans les mots SENS, EXCL et US) et, si on lui donne le dossier `assets/svg` du dépôt https://github.com/jdecked/twemoji, copie les pictogrammes utiles dans `img/twemoji/` : `python3 outils/anglais/generer_js.py chemin/vers/twemoji/assets/svg`.
- `pictogrammes.tsv` : mot anglais → pictogramme (Twemoji, graphismes CC BY 4.0, cités dans les Crédits du jeu), choisi à la main pour les mots concrets des niveaux 1 à 40 (format « Image → mot »). Écartés : les images ambiguës (deux mots possibles pour la même image, ex. livre / dictionnaire, ballon / basket).
- `js/anglais.js` : sous-matières, formats et plages de niveaux validés, générateur des cartes (Image → mot, Mot anglais → français, Relier les paires, L'intrus). « Relier les paires » : faux amis aux niveaux experts dans `js/anglais-faux-amis.js` (v11.43). « Expression en situation » : banque dans `js/anglais-expressions.js` (v11.42).
- L'intrus (hypothèse à valider) : 3 mots d'un même thème + 1 mot d'un autre thème, de même nature ; seuls les thèmes qui forment une vraie famille (couleurs, animaux, nourriture, corps, métiers…) sont utilisés.

## Relecture des autres contenus (12/12/2026)

- `exporter_relecture.js` lit les modules du jeu (homophones, phrases, écoute, expressions, faux amis, verbes) et écrit `contenus.json` pour la page de relecture « Anglais : relecture des contenus » : `node outils/anglais/exporter_relecture.js contenus.json`. À relancer après chaque correction, puis republier la page.
