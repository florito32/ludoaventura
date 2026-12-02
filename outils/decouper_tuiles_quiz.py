#!/usr/bin/env python3
"""Découpe les 12 tuiles de quiz d'une planche (7 tuiles en haut, 5 en bas) en img/minijeux/tuiles/<id>.webp (400 × 308, coins arrondis transparents).

La planche fournie le 02/12/2026 a déjà une étoile (en haut à gauche) et un « i » (en haut à droite) dessinés sur chaque tuile. Le code (js/minijeux.js) pose les
vrais boutons : les dessins sont donc effacés ici (comblés par diffusion des pixels voisins), pour qu'on n'en voie qu'un seul de chaque.
Usage : python3 outils/decouper_tuiles_quiz.py planche.jpg [dossier_de_sortie]
"""
import sys
import cv2
import numpy as np
from PIL import Image

IDS = ['quiz-culture', 'quiz-histoire-pre', 'quiz-histoire-ant', 'quiz-histoire-mag', 'quiz-histoire-ren', 'quiz-histoire-mod', 'quiz-histoire-xix',
       'quiz-histoire-xx', 'quiz-geographie-cartes', 'quiz-geographie-france', 'quiz-geographie-monde', 'quiz-geographie-nature']
SORTIE_L, SORTIE_H = 400, 308


def boites():
    """Rectangle de chaque tuile (x0, y0, x1, y1) sur la planche du 02/12/2026 (2101 × 496) : 7 tuiles en haut, 5 en bas, une tous les 290 px."""
    haut = [(63 + 290 * i, 78, 63 + 290 * i + 261, 274) for i in range(7)]
    bas = [(63 + 290 * i, 298, 63 + 290 * i + 261, 491) for i in range(5)]
    return haut + bas


def decouper(chemin, sortie):
    img = np.array(Image.open(chemin).convert('RGB'))
    for ident, (x0, y0, x1, y1) in zip(IDS, boites()):
        tuile = img[y0:y1 + 1, x0:x1 + 1]
        h, w = tuile.shape[:2]
        # pastilles dessinées : étoile (coin haut gauche) et « i » (coin haut droit), centre et rayon relatifs à la largeur
        masque = np.zeros((h, w), np.uint8)
        r = int(round(w * 0.145))
        cv2.circle(masque, (int(w * 0.073), int(h * 0.067)), r, 255, -1)
        cv2.circle(masque, (int(w - w * 0.061), int(h * 0.067)), r, 255, -1)
        # forme : rectangle arrondi
        rayon = int(w * 0.09)
        forme = np.zeros((h, w), np.uint8)
        cv2.rectangle(forme, (rayon, 0), (w - 1 - rayon, h - 1), 255, -1)
        cv2.rectangle(forme, (0, rayon), (w - 1, h - 1 - rayon), 255, -1)
        for cx, cy in [(rayon, rayon), (w - 1 - rayon, rayon), (rayon, h - 1 - rayon), (w - 1 - rayon, h - 1 - rayon)]:
            cv2.circle(forme, (cx, cy), rayon, 255, -1)
        inconnu = (masque > 0) | (forme == 0)
        carte = tuile.astype(np.float32)
        base = carte.copy()
        base[inconnu] = carte[~inconnu].mean(axis=0)
        zone = (masque > 0) | (forme == 0)   # à combler : les pastilles, et le coin hors de la tuile (le parchemin ne doit pas déteindre)
        for _ in range(3000):
            lisse = cv2.blur(base, (3, 3), borderType=cv2.BORDER_REPLICATE)
            base[zone] = lisse[zone]
        rgb = np.where(zone[:, :, None], base, carte).astype(np.uint8)
        alpha = cv2.GaussianBlur(forme, (0, 0), 0.8)
        im = Image.fromarray(np.dstack([rgb, alpha])).resize((SORTIE_L, SORTIE_H), Image.LANCZOS)
        im.save(sortie + '/' + ident + '.webp', 'WEBP', quality=92, method=6)
        print(ident, (x0, y0, x1, y1))


if __name__ == '__main__':
    decouper(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'img/minijeux/tuiles')
