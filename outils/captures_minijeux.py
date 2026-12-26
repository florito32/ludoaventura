#!/usr/bin/env python3
"""Captures d'écran des mini-jeux (img/minijeux/<id>.webp), montrées dans la fenêtre « i » de js/minijeux.js.

À relancer quand un mini-jeu est ajouté ou change d'aspect :
    python3 -m http.server 4173 --bind 127.0.0.1 &      # depuis la racine du dépôt
    python3 outils/captures_minijeux.py [id …]           # sans id : tous les mini-jeux
Chaque capture est prise au milieu d'une partie, sur un format de téléphone en paysage (780 × 360), puis réduite en WebP.
Pour un nouveau mini-jeu : ajouter une entrée dans ETAPES (gestes à faire pour arriver « au milieu du jeu »).
"""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:4173/'
SORTIE = 'img/minijeux/'
LARGEUR = 640  # largeur finale de la capture (px) : paysage 780 × 360 → 640 × 295

def qui_joue(page):
    f = page.get_by_role('dialog', name='Qui joue ?')
    f.wait_for()
    while f.locator('.cj-ligne.vide [data-ouvrir]').count():
        f.locator('.cj-ligne.vide [data-ouvrir]').first.click()
        f.locator('.cj-profil[data-choisir]:not([disabled])').first.click()
    f.get_by_role('button', name='C’est parti').click()

# Gestes pour arriver au milieu du jeu (après « Qui joue ? »).
def fabrique(page):
    page.locator('.baby-touche').nth(0).click()
    page.locator('.baby-touche').nth(3).click()

def sons(page):
    # La capture montre toujours « Relier son ↔ écriture » (le jeu le plus parlant), pas un jeu tiré au hasard.
    page.evaluate("() => window.Minijeux.lancer('sons', window.Joueurs.duCompte()[0].id, 'relier')")
    page.wait_for_timeout(600)

def etoiles(page):
    page.locator('.mj-etoiles [data-table="3"]').click()
    page.locator('[data-demarrer]').click()
    page.wait_for_timeout(600)

def aventure(page):
    page.locator('.mj-aventure [data-table="3"]').click()  # une table de multiplication
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(2600)  # la bannière « Niveau 1 » disparaît
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(500); page.keyboard.up('ArrowRight')
    page.wait_for_timeout(600)

def aventure_add(page):
    page.locator('.mj-aventure [data-table="3"]').click()  # le nombre à ajouter
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(2600)
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(500); page.keyboard.up('ArrowRight')
    page.wait_for_timeout(600)

def aventure_sons(page):
    page.locator('.mj-aventure [data-table="S"]').click()  # le son [ʃ]
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(2600)
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(500); page.keyboard.up('ArrowRight')
    page.wait_for_timeout(600)

def aventure_cap(page):
    page.locator('.mj-aventure [data-table="f"]').click()  # pays faciles
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(2600)
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(500); page.keyboard.up('ArrowRight')
    page.wait_for_timeout(600)

def quiz(page):
    page.locator('#quiz-lancer').click()
    page.wait_for_timeout(600)

def reperes(page):
    page.locator('.rep-touche[data-l="b"]').click()
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la grille

def chiffres(page):
    page.locator('.rep-touche[data-c="6"]').click()
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la grille

def bulles(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les 10 bulles
    page.evaluate("() => { const j = window.MJBulles.courant(); j.bulles.slice(0, 3).forEach(b => b.el.click()); }")  # 3 éclatées : on voit le jeu en cours
    page.wait_for_timeout(400)

def alphabet(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les 10 bulles
    page.evaluate("() => { const j = window.MJAlphabet.courant(); j.bulles.slice(0, 3).forEach(b => b.el.click()); }")

def compte(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la première question

def manque(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la première suite

def ordre(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les premiers chiffres
    page.evaluate("() => { const q = window.MJOrdre.courant().q; document.querySelector('.mjo-tuile[data-n=\"' + q.bon[0] + '\"]').click(); }")
    page.wait_for_timeout(300)

def plus(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les deux paniers

def ajoute(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la phrase et les objets

def doigts(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les mains

def relier(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les dés et les chiffres

def entends(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis le bouton 🔊

def lmanque(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la suite de lettres

def lentends(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis le bouton 🔊 et les 4 lettres

def premiere(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis l'image et les 4 lettres

def grandes(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis les majuscules et les minuscules

def voyelle(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis la lettre et les deux boutons

def syllabes(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis le bouton 🔊 et les 4 syllabes

def ecritures(page):
    page.locator('[data-jouer]').click()
    page.wait_for_timeout(4200)  # décompte 3-2-1, puis le bouton 🔊 et les 4 écritures

def heures(page):
    page.locator('input[name="mjh-niveau"][value="4"]').check(force=True)  # niveau 4 (minutes de 5 en 5) : un cadran et quatre heures
    page.locator('#mjh-lancer').click()
    page.wait_for_timeout(600)

def memory_anglais(page):
    page.locator('input[name="mjm-niveau"][value="1"]').check(force=True)
    page.locator('#mjm-lancer').click()
    ps = page.evaluate('window.MJMemoryAnglais.courant().cartes.map(c => c.p)')
    i = [k for k, x in enumerate(ps) if x == ps[0]]  # une paire trouvée, puis une carte retournée
    page.locator('.mjm-carte').nth(i[0]).click(); page.locator('.mjm-carte').nth(i[1]).click()
    page.locator('.mjm-carte').nth(next(k for k in range(12) if k not in i)).click()
    page.wait_for_timeout(400)

def pendu_anglais(page):
    page.locator('input[name="mjp-niveau"][value="1"]').check(force=True)
    page.locator('#mjp-lancer').click()
    mot = page.evaluate('window.MJPenduAnglais.courant().mots[0].en')
    faux = [l for l in 'zqxjk' if l not in mot][:2]
    for l in [mot[0]] + faux: page.locator('.mjp-touche[data-l="%s"]' % l).click()
    page.wait_for_timeout(300)

def abeille_anglais(page):
    page.locator('input[name="mjs-niveau"][value="1"]').check(force=True)
    page.locator('#mjs-lancer').click()
    p = page.evaluate('(() => { const p = window.MJAbeilleAnglais.courant(); return { en: p.mots[0].en, l: p.lettres }; })()')
    pris = []
    for c in p['en'][:2]:
        k = next(i for i, x in enumerate(p['l']) if x == c and i not in pris); pris.append(k)
        page.locator('.mjs-tuile[data-t="%d"]' % k).click()
    page.wait_for_timeout(300)

def vraifaux_anglais(page):
    page.locator('input[name="mjv-niveau"][value="1"]').check(force=True)
    page.locator('#mjv-lancer').click()
    for _ in range(2):  # deux bonnes réponses : série × 2, puis la carte suivante
        v = page.evaluate('window.MJVraiFauxAnglais.courant().c.vrai')
        page.locator('.mjv-rep.%s' % ('vrai' if v else 'faux')).click()
        page.wait_for_timeout(1000)

def meles_anglais(page):
    page.locator('input[name="mjx-niveau"][value="1"]').check(force=True)
    page.locator('#mjx-lancer').click()
    cases = page.evaluate('window.MJMelesAnglais.courant().g.mots[0].cases')
    for k in cases: page.locator('.mjx-case[data-k="%d"]' % k).press('Enter')  # un mot trouvé
    autre = page.evaluate('window.MJMelesAnglais.courant().g.mots[1].cases')
    for k in autre[:3]: page.locator('.mjx-case[data-k="%d"]' % k).press('Enter')  # un mot en cours de tracé
    page.wait_for_timeout(400)

def pendu_francais(page):
    page.locator('input[name="mjq-niveau"][value="1"]').check(force=True)
    page.locator('#mjq-lancer').click()
    mot = page.evaluate('window.MJPenduFrancais.courant().mots[0].cle')
    faux = [l for l in 'zqxjk' if l not in mot][:2]
    for l in [mot[0]] + faux: page.locator('.mjp-touche[data-l="%s"]' % l).click()
    page.locator('.mjp-indice-btn').click()  # le thème révélé
    page.wait_for_timeout(300)

def meles_francais(page):
    page.locator('input[name="mjf-niveau"][value="1"]').check(force=True)
    page.locator('#mjf-lancer').click()
    cases = page.evaluate('window.MJMelesFrancais.courant().g.mots[0].cases')
    for k in cases: page.locator('.mjx-case[data-k="%d"]' % k).press('Enter')  # un mot trouvé
    autre = page.evaluate('window.MJMelesFrancais.courant().g.mots[1].cases')
    for k in autre[:3]: page.locator('.mjx-case[data-k="%d"]' % k).press('Enter')  # un mot en cours de tracé
    page.wait_for_timeout(400)

def phrases(page, champ, module):
    page.locator('input[name="%s-niveau"][value="4"]' % champ).check(force=True)
    page.locator('#%s-lancer' % champ).click()
    st = page.evaluate("() => { const p = window.%s.courant(); return { t: p.phrases[p.k].texte, ordre: p.ordre, mots: p.mots }; }" % module)
    pris = []
    for m in st['t'].split(' ')[:3]:  # les trois premiers mots sont déjà placés
        t = next(i for i, k in enumerate(st['ordre']) if st['mots'][k] == m and i not in pris); pris.append(t)
        page.locator('.mjf-bulle[data-t="%d"]' % t).click()
    page.wait_for_timeout(300)

def phrases_francais(page): phrases(page, 'mjpf', 'MJPhrasesFrancais')

def phrases_anglais(page): phrases(page, 'mjpe', 'MJPhrasesAnglais')

def dix(page, champ):
    page.locator('input[name="%s-niveau"][value="2"]' % champ).check(force=True)
    page.locator('#%s-lancer' % champ).click()
    page.wait_for_timeout(300)

def contraires_francais(page): dix(page, 'mjco')

def opposites_anglais(page): dix(page, 'mjop')

def trier_francais(page): dix(page, 'mjtf')

def trier_anglais(page): dix(page, 'mjte')

def train_francais(page): dix(page, 'mjtr')

def train_anglais(page): dix(page, 'mjtn')

def homophones_francais(page): dix(page, 'mjho')

def ecoute_anglais(page): dix(page, 'mjet')

ETAPES = {'homophones-francais': homophones_francais, 'ecoute-anglais': ecoute_anglais, 'train-francais': train_francais, 'train-anglais': train_anglais, 'trier-francais': trier_francais, 'trier-anglais': trier_anglais, 'contraires-francais': contraires_francais, 'opposites-anglais': opposites_anglais, 'fabrique': fabrique, 'sons': sons, 'etoiles': etoiles, 'aventure': aventure, 'aventure-add': aventure_add, 'aventure-sons': aventure_sons, 'aventure-cap': aventure_cap, 'quiz': quiz, 'reperes': reperes, 'chiffres': chiffres, 'bulles': bulles, 'alphabet': alphabet, 'compte': compte, 'manque': manque, 'ordre': ordre, 'plus': plus, 'ajoute': ajoute, 'doigts': doigts, 'relier': relier, 'entends': entends, 'lmanque': lmanque, 'lentends': lentends, 'premiere': premiere, 'grandes': grandes, 'voyelle': voyelle, 'syllabes': syllabes, 'ecritures': ecritures, 'heures': heures, 'memory-anglais': memory_anglais, 'pendu-anglais': pendu_anglais, 'abeille-anglais': abeille_anglais, 'vraifaux-anglais': vraifaux_anglais, 'meles-anglais': meles_anglais, 'pendu-francais': pendu_francais, 'meles-francais': meles_francais, 'phrases-francais': phrases_francais, 'phrases-anglais': phrases_anglais}

def main(ids):
    with sync_playwright() as p:
        nav = p.chromium.launch(args=['--no-sandbox'])
        for jeu in ids:
            ctx = nav.new_context(viewport={'width': 780, 'height': 360}, device_scale_factor=2, is_mobile=True, has_touch=True, reduced_motion='reduce')
            page = ctx.new_page()
            page.add_init_script("window.AVENTURA_TESTS_SANS_FENETRE=true;window.AVENTURA_TESTS_SANS_PLEIN=true;window.AVENTURA_PAUSE=80;window.AVENTURA_DUREE_DE=0;window.AVENTURA_AUTO_DE=600000;window.AVENTURA_SANS_BANDE=true;try{localStorage.setItem('ludo-vu','1')}catch(e){}")
            page.goto(URL)
            page.evaluate("""() => { const J = window.Joueurs, c = window.Recompenses.compte, A = window.Aventuriers.LISTE;
              const l = J.duCompte(); if (l.length === 1 && l[0].nom === 'Joueur 1') J.renommer(c.etat, l[0].id, A[0].nom);
              localStorage.setItem(window.Etoiles.CLE, JSON.stringify(c.etat)); }""")
            page.locator('#btn-minijeux').click()
            page.locator('.minijeu-carte[data-jeu="%s"]' % ('quiz-culture' if jeu == 'quiz' else jeu)).first.click()  # v10.91 : la capture « quiz » est commune aux 12 tuiles de quiz
            qui_joue(page)
            ETAPES[jeu](page)
            png = page.screenshot()  # le haut de l'écran (780 × 360), sans défiler
            im = Image.open(io.BytesIO(png)).convert('RGB')
            im = im.resize((LARGEUR, round(im.height * LARGEUR / im.width)), Image.LANCZOS)
            im.save(SORTIE + jeu + '.webp', 'WEBP', quality=80, method=6)
            print(jeu, im.size)
            ctx.close()
        nav.close()

if __name__ == '__main__':
    main(sys.argv[1:] or list(ETAPES))
