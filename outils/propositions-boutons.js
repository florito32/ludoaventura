// Script de outils/propositions-boutons.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function(){
'use strict';
var STYLES=[
 {n:1,nom:'Plat net',           dev:'Aplat de couleur, un trait fin, aucune ombre. Le plus sobre.'},
 {n:2,nom:'Relief doux',        dev:'Léger dégradé, reflet en haut, ombre diffuse. Style « application ».'},
 {n:3,nom:'Bonbon brillant',    dev:'Forme en pastille, reflet glossy, ombre dure de la couleur du bouton.'},
 {n:4,nom:'Papier grainé',      dev:'Texture de papier fin, contour brun, ombre dure : le plus proche du jeu actuel.'},
 {n:5,nom:'Bois',               dev:'Veines de bois, biseau clair en haut et sombre en bas.'},
 {n:6,nom:'Pierre taillée',     dev:'Grain de pierre, biseau marqué : bouton « gravé ».'},
 {n:7,nom:'Autocollant',        dev:'Liseré blanc épais façon sticker, ombre portée, sans trait brun.'},
 {n:8,nom:'Cuir cousu',         dev:'Grain de cuir et coutures en pointillés à l\'intérieur.'}
];
var FAMILLES=[
 {id:'principal',nom:'Principal (rouge)',      cls:'rouge', txt:'Commencer l\'aventure'},
 {id:'defi',     nom:'Défi du jour (bleu)',    cls:'bleu',  txt:'Défi du jour'},
 {id:'mini',     nom:'Mini-jeux (jaune)',      cls:'jaune', txt:'Mini-jeux'},
 {id:'second',   nom:'Secondaires (blanc)',    cls:'blanc', txt:'Mon compte'},
 {id:'rep',      nom:'Bonne réponse (vert)',   cls:'vert',  txt:'chantent'},
 {id:'tuile',    nom:'Tuiles de mini-jeux',    cls:'jaune', txt:''},
 {id:'rond',     nom:'Pastille « i »',         cls:'rouge', txt:'i'}
];
var DEFS=[
 {id:'prof', nom:'Profondeur de l\'ombre', min:0,max:10,pas:1,  unit:'px', def:4},
 {id:'ct',   nom:'Épaisseur du trait',     min:0,max:4, pas:.5, unit:'px', def:2},
 {id:'rad',  nom:'Arrondi',                min:0,max:30,pas:1,  unit:'px', def:14},
 {id:'gloss',nom:'Brillance (reflets)',    min:0,max:100,pas:5, unit:'%',  def:70},
 {id:'grain',nom:'Texture (grain)',        min:0,max:100,pas:5, unit:'%',  def:35}
];
var v={};DEFS.forEach(function(d){v[d.id]=d.def;});
var choix={};FAMILLES.forEach(function(f){choix[f.id]=4;});
var fond='vert';
var FONDS={vert:'#3f7a46',parchemin:'#f6eedb',blanc:'#ffffff'};

function appliquer(){
  var r=document.documentElement.style;
  r.setProperty('--prof',v.prof+'px');r.setProperty('--ct',v.ct+'px');r.setProperty('--rad',v.rad+'px');
  r.setProperty('--gloss',v.gloss/100);r.setProperty('--grain',v.grain/100);
  document.querySelectorAll('.carte').forEach(function(c){c.style.setProperty('--fond',FONDS[fond]);
    var sombre=fond==='vert';c.style.setProperty('--tc',sombre?'#fff':'');c.style.setProperty('--tc2',sombre?'#e6f0e7':'');});
  document.querySelectorAll('output[data-o]').forEach(function(o){var d=DEFS.filter(function(x){return x.id===o.dataset.o;})[0];o.textContent=v[d.id]+(d.unit==='%'?' %':' px');});
  sortie();
}
function bouton(cls,st,fam,txt){
  if(fam==='tuile')return '<button class="bt tuile jaune st'+st+'" type="button"><span><b class="em">🔤</b>Chasse aux lettres</span></button>';
  if(fam==='rond')return '<button class="bt rond rouge st'+st+'" type="button" aria-label="Informations"><span>i</span></button>';
  return '<button class="bt '+cls+' st'+st+'" type="button"><span>'+txt+'</span></button>';
}
/* Galerie */
var g=document.getElementById('galerie');
STYLES.forEach(function(s){
  var c=document.createElement('article');c.className='carte';
  c.innerHTML='<h3>'+s.n+' · '+s.nom+'</h3><p class="devise">'+s.dev+'</p>'+
   '<div class="ligne col">'+
     '<button class="bt rouge st'+s.n+'" type="button"><span>Commencer l\'aventure</span></button>'+
     '<button class="bt bleu st'+s.n+'" type="button"><span>Défi du jour</span></button>'+
     '<button class="bt jaune st'+s.n+'" type="button"><span>Mini-jeux</span></button>'+
   '</div>'+
   '<div class="ligne">'+
     '<button class="bt blanc petit st'+s.n+'" type="button"><span>Mon compte</span></button>'+
     '<button class="bt vert petit st'+s.n+'" type="button"><span>✔ chantent</span></button>'+
     '<button class="bt blanc petit enfonce st'+s.n+'" type="button"><span>Enfoncé</span></button>'+
     '<button class="bt blanc petit st'+s.n+'" type="button" disabled><span>Désactivé</span></button>'+
   '</div>'+
   '<div class="ligne">'+
     '<button class="bt rond rouge st'+s.n+'" type="button" aria-label="Informations"><span>i</span></button>'+
     '<button class="bt tuile jaune st'+s.n+'" type="button"><span><b class="em">🔤</b>Chasse aux lettres</span></button>'+
     '<button class="bt tuile blanc st'+s.n+'" type="button"><span><b class="em">🎵</b>Les sons</span></button>'+
   '</div>';
  g.appendChild(c);
});
/* Curseurs + fond */
var cu=document.getElementById('curseurs');
DEFS.forEach(function(d){
  var l=document.createElement('label');l.className='ch';
  l.innerHTML='<span>'+d.nom+' <output data-o="'+d.id+'"></output></span><input type="range" min="'+d.min+'" max="'+d.max+'" step="'+d.pas+'" value="'+d.def+'">';
  l.querySelector('input').addEventListener('input',function(e){v[d.id]=parseFloat(e.target.value);appliquer();});
  cu.appendChild(l);
});
var lf=document.createElement('label');lf.className='ch';
lf.innerHTML='<span>Fond derrière les boutons</span><select><option value="vert">Vert du jeu</option><option value="parchemin">Parchemin</option><option value="blanc">Blanc</option></select>';
lf.querySelector('select').addEventListener('change',function(e){fond=e.target.value;appliquer();});
cu.appendChild(lf);
var rz=document.createElement('div');rz.style.alignSelf='end';
rz.innerHTML='<button type="button" class="action" id="raz">Remettre les réglages par défaut</button>';
rz.querySelector('button').addEventListener('click',function(){DEFS.forEach(function(d,i){v[d.id]=d.def;cu.querySelectorAll('input')[i].value=d.def;});appliquer();});
cu.appendChild(rz);
/* Choix par famille */
var as=document.getElementById('assignation');
FAMILLES.forEach(function(f){
  var l=document.createElement('label');l.className='ch';
  l.innerHTML='<span>'+f.nom+'</span><select>'+STYLES.map(function(s){return '<option value="'+s.n+'"'+(s.n===4?' selected':'')+'>'+s.n+' · '+s.nom+'</option>';}).join('')+'</select>';
  l.querySelector('select').addEventListener('change',function(e){choix[f.id]=parseInt(e.target.value,10);mixte();sortie();});
  as.appendChild(l);
});
/* Aperçu mixte */
function F(id){return FAMILLES.filter(function(f){return f.id===id;})[0];}
function mixte(){
  var B=function(id,txt,extra){var f=F(id);return bouton(f.cls+(extra||''),choix[id],id,txt||f.txt);};
  document.getElementById('ecran').innerHTML=
   '<div class="cadre"><h3>Ludoaventura</h3>'+B('principal')+B('defi')+B('mini')+
   '<div class="rangee">'+B('second','👤 Mon compte',' petit')+B('second','⚙️ Paramètres',' petit')+'</div></div>'+
   '<div class="cadre"><h3>Mini-jeux</h3><div class="tuiles">'+
     ['','',''].map(function(){return B('tuile');}).join('')+'</div>'+
   '<div class="rangee">'+B('rep','✔ chantent',' petit')+B('rond','i')+'</div></div>';
}
function texte(){
  var l=['Boutons — mes choix (page de test v1.0)','Réglages : profondeur d\'ombre '+v.prof+' px · trait '+String(v.ct).replace('.',',')+' px · arrondi '+v.rad+' px · brillance '+v.gloss+' % · texture '+v.grain+' %'];
  FAMILLES.forEach(function(f){var s=STYLES[choix[f.id]-1];l.push('- '+f.nom+' : style '+s.n+' « '+s.nom+' »');});
  var c=document.getElementById('commentaire').value.trim();if(c)l.push('Commentaire : '+c);
  return l.join('\n');
}
function sortie(){document.getElementById('sortie').textContent=texte();}
document.getElementById('commentaire').addEventListener('input',sortie);
document.getElementById('copier').addEventListener('click',function(){
  var t=texte(),e=document.getElementById('etat');
  function ok(){e.textContent='Copié ✔ — colle-le dans la discussion.';}
  function repli(){var s=document.getElementById('sortie'),r=document.createRange();r.selectNodeContents(s);var q=getSelection();q.removeAllRanges();q.addRange(r);
    try{document.execCommand('copy')?ok():e.textContent='Texte sélectionné : fais « Copier » à la main.';}catch(x){e.textContent='Texte sélectionné : fais « Copier » à la main.';}}
  try{navigator.clipboard.writeText(t).then(ok,repli);}catch(x){repli();}
});
var dlg=document.getElementById('dlg');
document.getElementById('version').addEventListener('click',function(){dlg.showModal();});
document.getElementById('fermer').addEventListener('click',function(){dlg.close();});
mixte();appliquer();
})();
