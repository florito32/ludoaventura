// Script de outils/propositions-preparation.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function(){
'use strict';
/* ---------- Données : celles du jeu (matières, sous-choix, niveaux 1 à 10) ---------- */
var MATIERES=[
 {id:'maths',nom:'Mathématiques',em:'➕',sous:[['calcul','Calcul mental'],['probleme','Problèmes']]},
 {id:'francais',nom:'Français',em:'✏️',sous:[['orthographe','Orthographe'],['conjugaison','Conjugaison'],['grammaire','Grammaire']]},
 {id:'geographie',nom:'Géographie',em:'🌍',sous:[['quiz','Quiz'],['normal','Normal']]},
 {id:'histoire',nom:'Histoire',em:'🏛️',sous:[['quiz','Quiz'],['normal','Normal']]},
 {id:'lettres',nom:'Lettres',em:'🔤',sous:[]},   /* sans niveau ni progression */
 {id:'chiffres',nom:'Chiffres',em:'🔢',sous:[]}  /* sans niveau ni progression */
];
function mat(id){return MATIERES.filter(function(m){return m.id===id;})[0];}
function nomSous(m,s){var r=m.sous.filter(function(x){return x[0]===s;})[0];return r?r[1]:'';}
var $=function(i){return document.getElementById(i);};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function bouton(cls,txt,onclick){var b=el('button',cls,txt);b.type='button';b.addEventListener('click',onclick);return b;}
function texte(id){return $(id).value;}
/* Boutons illustrés : fichiers dans img-preparation/ (maths.webp, quiz.webp…). */
var IMG_MAT={maths:'maths',francais:'francais',geographie:'geographie',histoire:'histoire',lettres:'lettres',chiffres:'chiffres'};
var IMG_SOUS={calcul:'calcul',probleme:'probleme',quiz:'quiz',normal:'normal',orthographe:'orthographe',conjugaison:'conjugaison',grammaire:'grammaire'};
function useImg(cle){var v=$('s-img').value;return v==='toutes'||(v==='d'&&cle==='D');}
function btnImg(fichier,nom,pressed,onclick,grand){
  var b=el('button','btn-img'+(grand?' grand':''));b.type='button';b.setAttribute('aria-pressed',String(pressed));b.setAttribute('aria-label',nom);
  var i=el('img');i.src='img-preparation/'+fichier+'.webp';i.alt='';i.draggable=false;b.appendChild(i);b.addEventListener('click',onclick);return b;}
function separateur(m){if(!mat(m.mat).sous.length)return null;var t=texte('x-prec');return t?el('p','sep',t):null;}

/* ---------- Une apparence = un modèle (matière, sous-choix, niveau) + une fonction d'affichage ---------- */
var demos=[];
function creerDemo(cle,titre,devise,dessiner){
  var m={mat:'maths',sous:'calcul',niv:3,ouvert:'mat',fait:''};
  var racine=el('article','demo');
  racine.appendChild(el('h3',null,cle+' — '+titre));
  racine.appendChild(el('p','devise',devise));
  var ecran=el('div','ecran');racine.appendChild(ecran);
  var d={cle:cle,m:m,racine:racine,ecran:ecran,
    choisirMat:function(id){m.mat=id;var x=mat(id);m.sous=x.sous.length?x.sous[0][0]:'';d.maj();},
    choisirSous:function(s){m.sous=s;d.maj();},
    choisirNiv:function(n){m.niv=n;d.maj();},
    resume:function(){var x=mat(m.mat);return x.nom+(m.sous?' · '+nomSous(x,m.sous):'')+(x.sous.length&&m.mat!=='lettres'?' · niveau '+m.niv:'');},
    maj:function(){ecran.textContent='';var carte=el('div','carte'+(mat(m.mat).sous.length?'':' pas-niveau'));
      carte.appendChild(el('h4',null,texte('x-titre')));
      var s=texte('x-sous');if(s)carte.appendChild(el('p','sous',s));
      dessiner(d,carte,m);
      var msg=el('p','msg');msg.setAttribute('role','status');
      var go=bouton('btn go',texte('x-go'),function(){msg.textContent='✔ '+d.resume();});
      carte.appendChild(go);carte.appendChild(msg);ecran.appendChild(carte);}};
  demos.push(d);$('galerie').appendChild(racine);return d;
}
/* Aides communes */
function pastillesSous(d,m){var x=mat(m.mat);if(!x.sous.length)return null;
  var img=useImg(d.cle);var g=el('div','ligne'+(img?' imgs':''));
  x.sous.forEach(function(s){var clic=function(){d.choisirSous(s[0]);},pr=m.sous===s[0];
    if(img&&IMG_SOUS[s[0]]){g.appendChild(btnImg(IMG_SOUS[s[0]],s[1],pr,clic,s[0]==='quiz'||s[0]==='normal'));return;}
    var b=bouton('btn'+(img?' texte-img':''),'',clic);b.textContent=s[1];b.setAttribute('aria-pressed',String(pr));g.appendChild(b);});return g;}
/* Les matières : en boutons illustrés ou en boutons de code (cls = classe du conteneur de secours, fab = fabrique du bouton de code) */
function rangeeMatieres(d,m,clsCode,fab){
  if(useImg(d.cle)){var g=el('div','ligne imgs');MATIERES.forEach(function(x){g.appendChild(btnImg(IMG_MAT[x.id],x.nom,m.mat===x.id,function(){d.choisirMat(x.id);}));});return g;}
  var t=el('div',clsCode);MATIERES.forEach(function(x){t.appendChild(fab(x));});return t;}
function aideNiveau(m){return el('p','aide','Niveau '+m.niv+' = niveaux '+((m.niv-1)*10+1)+' à '+m.niv*10+' de ta progression.');}
function avecEmoji(b,em){var e=el('span','ent',em);e.setAttribute('aria-hidden','true');b.insertBefore(e,b.firstChild);}

/* A — Tuiles : grosses tuiles de matières, puis ronds numérotés */
creerDemo('A','Tuiles','Grandes tuiles à toucher, niveau en 10 ronds numérotés.',function(d,carte,m){
  var g=el('div','groupe');g.appendChild(el('p','titre-bloc',texte('x-mat')));
  g.appendChild(rangeeMatieres(d,m,'tuiles',function(x){var b=bouton('btn tuile','',function(){d.choisirMat(x.id);});
    b.appendChild(el('span',null,x.nom));avecEmoji(b,x.em);b.setAttribute('aria-pressed',String(m.mat===x.id));return b;}));
  var sp=separateur(m);if(sp)g.appendChild(sp);var ss=pastillesSous(d,m);if(ss)g.appendChild(ss);carte.appendChild(g);
  var n=el('div','groupe bloc-niveau');n.appendChild(el('p','titre-bloc',texte('x-niv')));
  var r=el('div','ronds');for(var i=1;i<=10;i++)(function(i){var b=bouton('btn rond',String(i),function(){d.choisirNiv(i);});
    b.setAttribute('aria-pressed',String(m.niv===i));b.setAttribute('aria-label','Niveau '+i);r.appendChild(b);})(i);
  n.appendChild(r);n.appendChild(aideNiveau(m));carte.appendChild(n);
});

/* B — Sentier : matières en pastilles, niveau = chemin de 10 étapes vers un fanion */
creerDemo('B','Sentier','Pastilles pour la matière, niveau = un chemin jusqu\'au drapeau.',function(d,carte,m){
  var g=el('div','groupe');g.appendChild(el('p','titre-bloc',texte('x-mat')));
  g.appendChild(rangeeMatieres(d,m,'ligne',function(x){var b=bouton('btn','',function(){d.choisirMat(x.id);});
    b.appendChild(el('span',null,x.nom));avecEmoji(b,x.em);b.setAttribute('aria-pressed',String(m.mat===x.id));return b;}));
  var sp=separateur(m);if(sp)g.appendChild(sp);var ss=pastillesSous(d,m);if(ss)g.appendChild(ss);carte.appendChild(g);
  var n=el('div','groupe bloc-niveau');n.appendChild(el('p','titre-bloc',texte('x-niv')));
  var s=el('div','sentier');for(var i=1;i<=10;i++)(function(i){var b=bouton('btn rond'+(m.niv>=i?' on':''),String(i),function(){d.choisirNiv(i);});
    b.setAttribute('aria-pressed',String(m.niv===i));b.setAttribute('aria-label','Niveau '+i);
    if(i>5)b.style.gridRow='2';if(i>5)b.style.gridColumn=String(11-i);s.appendChild(b);})(i);
  n.appendChild(s);var f=el('div','fanion','🚩');f.setAttribute('aria-hidden','true');n.appendChild(f);n.appendChild(aideNiveau(m));carte.appendChild(n);
});

/* C — Phrase à trous : une phrase à compléter, on touche un trou pour le remplir */
creerDemo('C','Phrase à trous','Une phrase à compléter : très clair, presque rien à lire.',function(d,carte,m){
  var x=mat(m.mat);var p=el('p','phrase');var modele=texte('x-phrase');
  var parts=modele.split(/(\{matière\}|\{niveau\})/);
  parts.forEach(function(part){
    if(part==='{matière}'){var t=bouton('trou',x.nom+(m.sous?' ('+nomSous(x,m.sous)+')':''),function(){m.ouvert=m.ouvert==='mat'?'':'mat';d.maj();});
      t.setAttribute('aria-expanded',String(m.ouvert==='mat'));p.appendChild(t);}
    else if(part==='{niveau}'){if(!x.sous.length||m.mat==='lettres'||m.mat==='chiffres'){p.appendChild(document.createTextNode('(sans niveau)'));return;}
      var t2=bouton('trou',String(m.niv),function(){m.ouvert=m.ouvert==='niv'?'':'niv';d.maj();});
      t2.setAttribute('aria-expanded',String(m.ouvert==='niv'));p.appendChild(t2);}
    else if(part)p.appendChild(document.createTextNode(part));});
  carte.appendChild(p);
  var pm=el('div','panneau-choix groupe');pm.hidden=m.ouvert!=='mat';
  pm.appendChild(rangeeMatieres(d,m,'ligne',function(y){var b=bouton('btn','',function(){d.choisirMat(y.id);if(!mat(y.id).sous.length)m.ouvert='';else m.ouvert='mat';d.maj();});
    b.appendChild(el('span',null,y.nom));avecEmoji(b,y.em);b.setAttribute('aria-pressed',String(m.mat===y.id));return b;}));
  var ss=pastillesSous(d,m);if(ss){var sp=separateur(m);if(sp)pm.appendChild(sp);pm.appendChild(ss);}carte.appendChild(pm);
  var pn=el('div','panneau-choix groupe');pn.hidden=m.ouvert!=='niv'||!x.sous.length;
  var r=el('div','ronds');for(var i=1;i<=10;i++)(function(i){var b=bouton('btn rond',String(i),function(){d.choisirNiv(i);m.ouvert='';d.maj();});
    b.setAttribute('aria-pressed',String(m.niv===i));b.setAttribute('aria-label','Niveau '+i);r.appendChild(b);})(i);
  pn.appendChild(r);pn.appendChild(aideNiveau(m));carte.appendChild(pn);
});

/* D — Couleurs : un gros bouton de couleur par matière, niveau = 10 étoiles à toucher */
creerDemo('D','Couleurs','Une couleur par matière, niveau en étoiles (comme une note).',function(d,carte,m){
  var g=el('div','groupe');g.appendChild(el('p','titre-bloc',texte('x-mat')));
  g.appendChild(rangeeMatieres(d,m,'gros',function(x){var b=bouton('btn c-'+x.id,'',function(){d.choisirMat(x.id);});
    b.appendChild(el('span',null,x.nom));avecEmoji(b,x.em);b.setAttribute('aria-pressed',String(m.mat===x.id));return b;}));
  var sp=separateur(m);if(sp)g.appendChild(sp);var ss=pastillesSous(d,m);if(ss)g.appendChild(ss);carte.appendChild(g);
  var n=el('div','groupe bloc-niveau');n.appendChild(el('p','titre-bloc',texte('x-niv')));
  var e=el('div','etoiles');for(var i=1;i<=10;i++)(function(i){var b=bouton('btn etoile'+(i<=m.niv?' on':''),'⭐',function(){d.choisirNiv(i);});
    b.setAttribute('aria-label','Niveau '+i);b.setAttribute('aria-pressed',String(m.niv===i));e.appendChild(b);})(i);
  n.appendChild(e);n.appendChild(aideNiveau(m));carte.appendChild(n);
});

/* ---------- Réglages en direct ---------- */
var G=$('galerie');
var REGLAGES=[
 ['c-fond','--fond'],['c-carte','--carte'],['c-txt','--txt'],['c-action','--action'],['c-choix','--choix'],['c-accent','--accent']];
function virgule(n){return String(n).replace('.',',');}
function appliquer(){
  REGLAGES.forEach(function(r){G.style.setProperty(r[1],$(r[0]).value);});
  G.style.setProperty('--rayon',$('r-rayon').value+'px');$('o-rayon').textContent=$('r-rayon').value+' px';
  G.style.setProperty('--trait',$('r-trait').value+'px');$('o-trait').textContent=virgule($('r-trait').value)+' px';
  G.style.setProperty('--ombre',$('r-ombre').value+'px');$('o-ombre').textContent=$('r-ombre').value+' px';
  G.style.setProperty('--h-img',$('r-img').value+'px');$('o-img').textContent=$('r-img').value+' px';
  G.style.setProperty('--taille',$('r-taille').value/100);$('o-taille').textContent=$('r-taille').value+' %';
  G.style.setProperty('--police',$('s-police').value);
  G.className='galerie forme-'+$('s-forme').value+($('s-emoji').value==='oui'?' avec-emoji':'');
  demos.forEach(function(d){d.maj();});sortie();
}
var PRE={
 jeu:{'c-fond':'#3f7a46','c-carte':'#f6eedb','c-txt':'#3b2a1e','c-action':'#e3262a','c-choix':'#3b2a1e','c-accent':'#ffe600','r-rayon':14,'r-trait':1.5,'r-ombre':2,'r-taille':100,'s-forme':'normal','s-emoji':'oui','s-img':'d','r-img':56},
 colore:{'c-fond':'#8fc8ea','c-carte':'#fffaf0','c-txt':'#1c3473','c-action':'#e3262a','c-choix':'#2f9e5b','c-accent':'#ffe600','r-rayon':26,'r-trait':3,'r-ombre':4,'r-taille':105,'s-forme':'pilule','s-emoji':'oui','s-img':'toutes','r-img':60},
 sobre:{'c-fond':'#2c5a33','c-carte':'#f6eedb','c-txt':'#3b2a1e','c-action':'#3f7a46','c-choix':'#3b2a1e','c-accent':'#d8c7a0','r-rayon':8,'r-trait':1,'r-ombre':0,'r-taille':100,'s-forme':'carre','s-emoji':'non','s-img':'non','r-img':56}
};
document.querySelectorAll('[data-prereglage]').forEach(function(b){b.addEventListener('click',function(){
  var p=PRE[b.getAttribute('data-prereglage')];Object.keys(p).forEach(function(k){$(k).value=p[k];});appliquer();});});
document.querySelectorAll('input,select,textarea').forEach(function(i){if(i.id!=='copier')i.addEventListener('input',appliquer);});

/* ---------- « Copier mes choix » ---------- */
function sortie(){
  var f=$('s-forme'),po=$('s-police'),em=$('s-emoji');
  var t=['Préparation de partie — mes choix',
   'Apparence préférée : '+($('s-pref').value||'pas encore choisie'),
   'Fond : '+$('c-fond').value+' ; cartes : '+$('c-carte').value+' ; texte et contours : '+$('c-txt').value,
   'Bouton « '+texte('x-go')+' » : '+$('c-action').value+' ; choix retenu : '+$('c-choix').value+' ; accent : '+$('c-accent').value,
   'Arrondi : '+$('r-rayon').value+' px ; contours : '+virgule($('r-trait').value)+' px ; ombre : '+$('r-ombre').value+' px ; taille du texte : '+$('r-taille').value+' %',
   'Forme des boutons : '+f.options[f.selectedIndex].text+' ; police : '+po.options[po.selectedIndex].text+' ; émojis : '+em.options[em.selectedIndex].text,
   'Boutons illustrés : '+$('s-img').options[$('s-img').selectedIndex].text+' ; taille : '+$('r-img').value+' px',
   'Titre : « '+texte('x-titre')+' » ; sous-titre : « '+texte('x-sous')+' »',
   'Questions : « '+texte('x-mat')+' » / « '+texte('x-niv')+' » ; séparateur : « '+texte('x-prec')+' » ; bouton : « '+texte('x-go')+' » ; phrase C : « '+texte('x-phrase')+' »',
   'Réglages avancés : '+$('s-avance').value];
  if($('commentaire').value.trim())t.push('Commentaire : '+$('commentaire').value.trim());
  $('sortie').textContent=t.join('\n');
}
$('copier').addEventListener('click',function(){
  var t=$('sortie').textContent,e=$('etat');
  function ok(){e.textContent='✔ Copié : colle-le dans la discussion.';}
  function repli(){var r=document.createRange();r.selectNodeContents($('sortie'));var s=getSelection();s.removeAllRanges();s.addRange(r);
    try{document.execCommand('copy')?ok():e.textContent='Texte sélectionné : fais « Copier » à la main.';}catch(x){e.textContent='Texte sélectionné : fais « Copier » à la main.';}}
  try{navigator.clipboard.writeText(t).then(ok,repli);}catch(x){repli();}
});
$('version').addEventListener('click',function(){$('dlg').showModal();});
appliquer();
})();

// Boutons « Fermer » des fenêtres (avant : onclick= en ligne, refusé par la CSP).
document.querySelectorAll('[data-fermer-dialog]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });
