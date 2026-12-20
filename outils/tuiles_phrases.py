#!/usr/bin/env python3
"""Tuiles provisoires des mini-jeux « Former des phrases » (img/minijeux/tuiles/phrases-francais.webp et phrases-anglais.webp), v11.89.

Même style que les autres tuiles de français et d'anglais (400 × 308, dégradé bleu, coins arrondis, nom du jeu en bas) : une phrase
en bulles et un haut-parleur (la phrase à écouter). Dessinées par Claude : à remplacer par les illustrations de l'utilisateur.
Relancer :  python3 outils/tuiles_phrases.py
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
    f = ImageFont.truetype(GRAS, 30 * S)
    w = d.textlength(texte, font=f)
    d.text(((W - w) / 2, 232 * S), texte, font=f, fill=(24, 32, 50, 255))

def haut_parleur(d, x, y):
    """Petit haut-parleur bleu foncé avec deux ondes, centré en (x, y)."""
    c = (28, 52, 115, 255)
    d.polygon([(x - 22 * S, y - 9 * S), (x - 9 * S, y - 9 * S), (x + 5 * S, y - 22 * S), (x + 5 * S, y + 22 * S), (x - 9 * S, y + 9 * S), (x - 22 * S, y + 9 * S)], fill=c)
    for r in (14, 25):
        d.arc([x + 6 * S - r * S * 0.2, y - r * S, x + 6 * S + r * S * 1.2, y + r * S], start=-50, end=50, fill=c, width=4 * S)

def bulles(im, mots, cou, y):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(GRAS, 30 * S)
    larg = [d.textlength(m, font=f) + 30 * S for m in mots]
    total = sum(larg) + 10 * S * (len(mots) - 1)
    x = (W - total) / 2
    for m, l, c in zip(mots, larg, cou):
        d.rounded_rectangle([x, y, x + l, y + 52 * S], radius=26 * S, fill=c + (255,), outline=(40, 30, 25, 255), width=2 * S)
        d.text((x + 15 * S, y + 6 * S), m, font=f, fill=(24, 32, 50, 255))
        x += l + 10 * S

def tuile(mots):
    im = fond(); d = ImageDraw.Draw(im)
    haut_parleur(d, 200 * S, 52 * S)
    bulles(im, mots[:2], [(255, 230, 0), (255, 255, 255)], 98 * S)      # la phrase en construction
    bulles(im, mots[2:], [(255, 255, 255), (255, 230, 0)], 160 * S)      # les bulles qui restent
    titre(im, 'Former des phrases')
    return im

for nom, mots in (('phrases-francais', ['Le', 'chat', 'dort', 'bien']), ('phrases-anglais', ['The', 'cat', 'sleeps', 'well'])):
    im = tuile(mots).resize((400, 308), Image.LANCZOS)
    im.save('img/minijeux/tuiles/%s.webp' % nom, 'WEBP', quality=85, method=6)
    print(nom, im.size)
