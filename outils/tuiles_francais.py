#!/usr/bin/env python3
"""Tuiles provisoires des mini-jeux de français (img/minijeux/tuiles/meles-francais.webp et pendu-francais.webp), v11.81.

Même style que les tuiles d'anglais (400 × 308, dégradé bleu, coins arrondis, nom du jeu en bas). Dessinées par Claude :
à remplacer par les illustrations de l'utilisateur. Relancer :  python3 outils/tuiles_francais.py
"""
from PIL import Image, ImageDraw, ImageFont

S = 3                      # dessin ×3 puis réduction (lissage)
W, H = 400 * S, 308 * S
GRAS = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def fond():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    haut, bas = (143, 207, 245), (65, 145, 225)
    deg = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(deg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(haut[i] + (bas[i] - haut[i]) * t) for i in range(3)) + (255,))
    masque = Image.new('L', (W, H), 0)
    ImageDraw.Draw(masque).rounded_rectangle([2 * S, 2 * S, W - 2 * S, H - 2 * S], radius=56 * S, fill=255)
    im.paste(deg, (0, 0), masque)
    ImageDraw.Draw(im).rounded_rectangle([2 * S, 2 * S, W - 2 * S, H - 2 * S], radius=56 * S, outline=(150, 170, 205, 255), width=2 * S)
    return im

def titre(im, texte):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(GRAS, 46 * S)
    w = d.textlength(texte, font=f)
    d.text(((W - w) / 2, 218 * S), texte, font=f, fill=(24, 32, 50, 255))

def pendu():
    im = fond(); d = ImageDraw.Draw(im)
    cou = [(227, 38, 42), (255, 230, 0), (47, 158, 91), (28, 52, 115), (232, 86, 42), (143, 200, 234)]
    base = (135 * S, 160 * S)
    for i, c in enumerate(cou):
        x, y = (70 + i * 26) * S, (74 + (i % 2) * 8 - 4) * S
        d.line([base, (x, y + 20 * S)], fill=(60, 45, 40, 255), width=S)
        d.ellipse([x - 13 * S, y - 17 * S, x + 13 * S, y + 17 * S], fill=c + (255,), outline=(40, 30, 25, 255), width=2 * S)
    d.rounded_rectangle([base[0] - 17 * S, base[1], base[0] + 17 * S, base[1] + 22 * S], radius=4 * S, fill=(160, 112, 42, 255), outline=(60, 45, 40, 255), width=2 * S)
    f = ImageFont.truetype(GRAS, 44 * S)
    for i, l in enumerate(['C', 'H', 'A', '']):
        x = (232 + i * 42) * S                      # un trait de 32 px par lettre, 10 px entre deux traits
        if l: d.text((x + (32 * S - d.textlength(l, font=f)) / 2, 58 * S), l, font=f, fill=(24, 32, 50, 255))
        d.line([(x, 118 * S), (x + 32 * S, 118 * S)], fill=(24, 32, 50, 255), width=4 * S)
    titre(im, 'Le pendu')
    return im

def meles():
    im = fond(); d = ImageDraw.Draw(im)
    lettres = ['MOPLU', 'CHENE', 'SALTI', 'RDVAB']
    chemins = [([(1, 0), (1, 1), (0, 2), (1, 3)], (47, 158, 91)),   # C H O? remplacé plus bas
               ([(2, 1), (2, 2), (2, 3)], (232, 86, 42))]
    # grille 5 colonnes × 4 lignes, chemins : CHAT (vert) et LIT (rouge)
    g = [list(l) for l in lettres]
    g[1][0], g[1][1], g[0][2], g[1][3] = 'C', 'H', 'A', 'T'
    g[3][0], g[3][1], g[3][2] = 'L', 'I', 'T'
    chemins = [([(1, 0), (1, 1), (0, 2), (1, 3)], (47, 158, 91)), ([(3, 0), (3, 1), (3, 2)], (232, 86, 42))]
    x0, y0, c = 100 * S, 18 * S, 41 * S
    for r in range(4):
        for k in range(5):
            x, y = x0 + k * c, y0 + r * c
            d.rounded_rectangle([x, y, x + c - 4 * S, y + c - 4 * S], radius=6 * S, fill=(215, 235, 250, 255))
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    for pts, col in chemins:
        xy = [(x0 + k * c + (c - 4 * S) / 2, y0 + r * c + (c - 4 * S) / 2) for r, k in pts]
        od.line(xy, fill=col + (140,), width=int(c * .55), joint='curve')
        for p in xy: od.ellipse([p[0] - c * .275, p[1] - c * .275, p[0] + c * .275, p[1] + c * .275], fill=col + (140,))
    im = Image.alpha_composite(im, ov); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(GRAS, 24 * S)
    for r in range(4):
        for k in range(5):
            l = g[r][k]; w = d.textlength(l, font=f)
            d.text((x0 + k * c + (c - 4 * S - w) / 2, y0 + r * c + 6 * S), l, font=f, fill=(24, 32, 50, 255))
    titre(im, 'Mots mêlés')
    return im

for nom, fn in (('pendu-francais', pendu), ('meles-francais', meles)):
    im = fn().resize((400, 308), Image.LANCZOS)
    im.save('img/minijeux/tuiles/%s.webp' % nom, 'WEBP', quality=85, method=6)
    print(nom, im.size)
