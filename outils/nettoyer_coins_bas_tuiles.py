#!/usr/bin/env python3
"""Enlève le liseré beige qui dépasse dans les deux angles du bas des tuiles de mini-jeux (demande du 02/12/2026, v11.1).

Le contour des tuiles avait, dans les angles du bas, une bande claire (ombre de la planche d'origine) hors de la forme arrondie. L'opacité y est rognée de
RAYON pixels au plus profond de l'angle, en fondu vers les côtés droits (sur LONG pixels), pour ne pas laisser de marche.
Usage : python3 outils/nettoyer_coins_bas_tuiles.py img/minijeux/tuiles/*.webp
"""
import sys
import cv2
import numpy as np
from PIL import Image

RAYON = 8   # rognage maximal, en pixels (tuile de 400 × 308)
LONG = 80   # longueur du fondu le long des côtés, en pixels


def nettoyer(chemin):
    im = np.array(Image.open(chemin).convert('RGBA'))
    h, w = im.shape[:2]
    alpha = im[:, :, 3].astype(np.float32)
    noyau = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * RAYON + 1, 2 * RAYON + 1))
    erode = cv2.erode(im[:, :, 3], noyau).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # poids : 1 dans l'angle, 0 à LONG pixels de l'angle (distance au coin le plus proche, en bas)
    dx = np.minimum(xx, w - 1 - xx)
    dy = (h - 1) - yy
    d = np.sqrt(dx ** 2 + dy ** 2)
    poids = np.clip(1 - np.maximum(d - 20, 0) / (LONG - 20), 0, 1)
    poids[: h // 2] = 0
    nouveau = alpha * (1 - poids) + np.minimum(alpha, erode) * poids
    im[:, :, 3] = np.clip(cv2.GaussianBlur(nouveau, (0, 0), 0.7), 0, 255).astype(np.uint8)
    Image.fromarray(im).save(chemin, 'WEBP', quality=92, method=6)


if __name__ == '__main__':
    for f in sys.argv[1:]:
        nettoyer(f)
