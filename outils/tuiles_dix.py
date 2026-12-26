#!/usr/bin/env python3
"""Tuiles provisoires des mini-jeux « partie de 10 » (v11.92) : à remplacer par les illustrations de l'utilisateur.
Relancer :  python3 outils/tuiles_dix.py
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

def bulle(d, x, y, texte, couleur, taille=30):
    """Étiquette centrée en (x, y)."""
    f = ImageFont.truetype(GRAS, taille * S)
    l = d.textlength(texte, font=f) + 30 * S
    d.rounded_rectangle([x * S - l / 2, (y - 26) * S, x * S + l / 2, (y + 26) * S], radius=26 * S, fill=couleur, outline=(40, 30, 25, 255), width=2 * S)
    d.text((x * S, y * S), texte, font=f, fill=(24, 32, 50, 255), anchor='mm')

JAUNE, BLANC = (255, 230, 0, 255), (255, 255, 255, 255)

def relier(nom, a, b, c, e):
    def dessin(d):
        for y in (72, 160):
            d.line([(130 * S, y * S), (270 * S, (232 - y) * S)], fill=(28, 52, 115, 255), width=6 * S)
        bulle(d, 100, 72, a, JAUNE); bulle(d, 300, 72, b, BLANC); bulle(d, 100, 160, c, BLANC); bulle(d, 300, 160, e, JAUNE)
    return dessin

def trier(mot, a, b):
    def dessin(d):
        bulle(d, 200, 62, mot, JAUNE, 34)
        d.line([(175 * S, 92 * S), (110 * S, 140 * S)], fill=(28, 52, 115, 255), width=6 * S)
        for x, t in ((105, a), (295, b)):
            d.polygon([((x - 70) * S, 150 * S), ((x + 70) * S, 150 * S), ((x + 52) * S, 215 * S), ((x - 52) * S, 215 * S)], fill=(214, 164, 92, 255), outline=(40, 30, 25, 255), width=3 * S)
            d.text((x * S, 182 * S), t, font=ImageFont.truetype(GRAS, 26 * S), fill=(24, 32, 50, 255), anchor='mm')
    return dessin

def train(a, b):
    def dessin(d):
        noir = (40, 30, 25, 255)
        d.rectangle([40 * S, 92 * S, 120 * S, 155 * S], fill=(198, 52, 48, 255), outline=noir, width=3 * S)
        d.rectangle([48 * S, 52 * S, 82 * S, 92 * S], fill=(198, 52, 48, 255), outline=noir, width=3 * S)
        d.rectangle([98 * S, 62 * S, 114 * S, 92 * S], fill=noir)
        for x0, t, c in ((134, a, JAUNE), (256, b, BLANC)):
            d.rounded_rectangle([x0 * S, 98 * S, (x0 + 108) * S, 155 * S], radius=10 * S, fill=c, outline=noir, width=3 * S)
            d.text(((x0 + 54) * S, 126 * S), t, font=ImageFont.truetype(GRAS, 24 * S), fill=(24, 32, 50, 255), anchor='mm')
        for x in (60, 102, 156, 220, 278, 342):
            d.ellipse([(x - 16) * S, 148 * S, (x + 16) * S, 180 * S], fill=noir)
        d.line([(20 * S, 183 * S), (380 * S, 183 * S)], fill=(28, 52, 115, 255), width=5 * S)
    return dessin

def haut_parleur(d, x, y):
    c = (28, 52, 115, 255)
    d.polygon([(x - 22 * S, y - 9 * S), (x - 9 * S, y - 9 * S), (x + 5 * S, y - 22 * S), (x + 5 * S, y + 22 * S), (x - 9 * S, y + 9 * S), (x - 22 * S, y + 9 * S)], fill=c)
    for r in (14, 25):
        d.arc([x + 6 * S - r * S * 0.2, y - r * S, x + 6 * S + r * S * 1.2, y + r * S], start=-50, end=50, fill=c, width=4 * S)

def homophones(d):
    bulle(d, 200, 66, 'Il va ___ l’école.', BLANC, 28)
    bulle(d, 130, 160, 'a', BLANC, 40); bulle(d, 270, 160, 'à', JAUNE, 40)

def ecoute(d):
    haut_parleur(d, 200 * S, 52 * S)
    for x, nom, c in ((88, '1f436', BLANC), (200, '1f431', JAUNE), (312, '1f42e', BLANC)):
        d.rounded_rectangle([(x - 50) * S, 100 * S, (x + 50) * S, 200 * S], radius=18 * S, fill=c, outline=(40, 30, 25, 255), width=3 * S)
        d.ellipse([(x - 4) * S, 146 * S, (x + 4) * S, 154 * S], fill=c)

def images(im):
    """Pose les dessins Twemoji sur les trois cases de la tuile « Écoute et touche »."""
    import io, cairosvg
    for x, nom in ((88, '1f436'), (200, '1f431'), (312, '1f42e')):
        png = cairosvg.svg2png(url='img/twemoji/%s.svg' % nom, output_width=72 * S, output_height=72 * S)
        a = Image.open(io.BytesIO(png)).convert('RGBA')
        im.alpha_composite(a, ((x - 36) * S, 114 * S))

JEUX = {
    'homophones-francais': ('Le bon homophone', homophones),
    'ecoute-anglais': ('Écoute et touche', ecoute),
    'train-francais': ('Le train des verbes', train('je vais', 'tu vas')),
    'train-anglais': ('Verb train', train('go', 'went')),
    'trier-francais': ('Trie les mots', trier('chien', 'Nom', 'Verbe')),
    'trier-anglais': ('Trie en anglais', trier('dog', 'Animals', 'Food')),
    'contraires-francais': ('Contraires', relier('fr', 'chaud', 'petit', 'grand', 'froid')),
    'opposites-anglais': ('Opposites', relier('en', 'up', 'cold', 'hot', 'down')),
}
for nom, (nom_affiche, dessin) in JEUX.items():
    im = fond(); dessin(ImageDraw.Draw(im)); titre(im, nom_affiche)
    if dessin is ecoute:
        images(im)
    im.resize((400, 308), Image.LANCZOS).save('img/minijeux/tuiles/%s.webp' % nom, 'WEBP', quality=85, method=6)
    print(nom)
