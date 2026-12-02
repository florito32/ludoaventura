#!/usr/bin/env python3
"""Efface le « i » olive dessiné dans le coin haut droit des tuiles de mini-jeux (img/minijeux/tuiles/*.webp).

Les vrais boutons « i » (rouge) et « favori » (étoile) sont posés par le code (js/minijeux.js) : ceux dessinés dans l'image faisaient doublon
(demande du 02/12/2026). Le coin est refait ainsi : le cadre de la tuile (bande de 12 px) est recopié en miroir depuis le coin haut gauche, alpha
compris ; l'intérieur est comblé par diffusion des pixels voisins (sans traînées).
Usage : python3 outils/retirer_pastilles_tuiles.py img/minijeux/tuiles/*.webp
"""
import sys
import cv2
import numpy as np
from PIL import Image

CX, CY, R = 375, 25, 48   # disque olive (avec contour et ombre) : centre et rayon, pour une tuile de 400 × 308
CADRE = 12                # épaisseur du cadre recopié, en pixels


def nettoyer(chemin):
    im = np.array(Image.open(chemin).convert('RGBA'))
    h, w = im.shape[:2]
    rgb, alpha = im[:, :, :3].copy(), im[:, :, 3].copy()
    yy, xx = np.mgrid[0:h, 0:w]
    zone = (xx >= w - 90) & (yy <= 85)
    disque = (((xx - CX) ** 2 + (yy - CY) ** 2) <= R ** 2) & zone
    # pixels à refaire : le disque et tout ce qui est transparent dans le coin (leur couleur n'est pas fiable)
    a_refaire = (disque | (zone & (alpha < 250))).astype(np.uint8) * 255
    a_refaire = cv2.dilate(a_refaire, np.ones((3, 3), np.uint8))
    # intérieur : on résout une diffusion (chaque pixel à refaire = moyenne de ses voisins, les pixels connus restent fixes) sur le coin seulement
    x0, y1 = w - 115, 105
    carte = rgb[:y1, x0:].astype(np.float32)
    inconnu = (a_refaire[:y1, x0:] > 0)
    comble_c = carte.copy()
    comble_c[inconnu] = carte[~inconnu].mean(axis=0)
    for _ in range(4000):
        lisse = cv2.blur(comble_c, (3, 3), borderType=cv2.BORDER_REPLICATE)
        comble_c[inconnu] = lisse[inconnu]
    comble = rgb.astype(np.float32)
    comble[:y1, x0:] = comble_c
    # cadre et forme du coin : recopiés depuis le coin haut gauche, retourné
    m_rgb, m_alpha = rgb[:, ::-1].astype(np.float32), alpha[:, ::-1]
    interieur = cv2.distanceTransform((m_alpha > 128).astype(np.uint8), cv2.DIST_L2, 3)
    poids_cadre = np.clip((CADRE + 2 - interieur) / 3.0, 0, 1)[:, :, None]  # 1 sur le cadre, fondu vers l'intérieur
    refait = a_refaire > 0
    melange = comble * (1 - poids_cadre) + m_rgb * poids_cadre
    rgb = rgb.astype(np.float32)
    rgb[refait] = melange[refait]
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    # le coin arrondi : forme du coin haut gauche
    alpha[refait] = m_alpha[refait]
    Image.fromarray(np.dstack([rgb, alpha])).save(chemin, 'WEBP', quality=92, method=6)


if __name__ == '__main__':
    for f in sys.argv[1:]:
        nettoyer(f)
