#!/usr/bin/env python3
"""Tuiles PROVISOIRES des aventures additions / sons / capitales (img/minijeux/tuiles/<id>.webp, 400 x 308).

Le jeu les affiche en attendant les vraies tuiles illustrées de l'utilisateur (même nom de fichier : elles les remplacent).
    python3 outils/tuiles_aventures.py
"""
from PIL import Image, ImageDraw, ImageFont

ENCRE = (59, 42, 30, 255)
JEUX = [
    ('aventure-add', ['Aventure des', 'additions'], '3 + 4', (122, 184, 120)),
    ('aventure-sons', ['Aventure', 'des sons'], '[ʃ]  chat', (240, 184, 90)),
    ('aventure-cap', ['Aventure des', 'capitales'], 'Italie → Rome', (118, 170, 214)),
]
GRAS = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'

def tuile(nom, lignes, exemple, couleur):
    W, H = 400, 308
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, W - 5, H - 5), 46, fill=(251, 240, 214, 255), outline=ENCRE, width=5)
    d.rounded_rectangle((20, 20, W - 21, 150), 20, fill=couleur + (255,), outline=ENCRE, width=3)
    f = ImageFont.truetype(GRAS, 40 if len(exemple) > 8 else 56)
    w = d.textlength(exemple, font=f)
    d.text(((W - w) / 2, 62), exemple, font=f, fill=ENCRE)
    f2 = ImageFont.truetype(GRAS, 40)
    for i, t in enumerate(lignes):
        w = d.textlength(t, font=f2)
        d.text(((W - w) / 2, 172 + i * 52), t, font=f2, fill=ENCRE)
    im.save('img/minijeux/tuiles/%s.webp' % nom, 'WEBP', quality=85)

for j in JEUX:
    tuile(*j)
print('3 tuiles provisoires faites')
