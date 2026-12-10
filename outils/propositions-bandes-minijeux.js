// Script de outils/propositions-bandes-minijeux.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function(){
'use strict';
/* ---------- Données ---------- */
var ACTUEL={coul1:'#3f7a46',op1:14,coul2:'#b5651d',op2:12};          /* css/site.css, v10.94 */
var PRESETS=[
  {id:'actuel',nom:'Actuel (très transparent)',v:ACTUEL},
  {id:'doux',nom:'Un peu plus marquées',v:{coul1:'#3f7a46',op1:25,coul2:'#b5651d',op2:22}},
  {id:'net',nom:'Marquées',v:{coul1:'#3f7a46',op1:40,coul2:'#b5651d',op2:35}},
  {id:'franc',nom:'Franches',v:{coul1:'#3f7a46',op1:60,coul2:'#b5651d',op2:55}}
];
var CATS=[
  {n:'Lettres',t:[['🔤','Alphabet'],['👂','J’entends'],['🔡','Majuscules'],['🧩','Syllabes'],['✏️','Écritures']]},
  {n:'Chiffres',t:[['🔢','Bulles'],['🍎','Compte'],['🖐️','Les doigts'],['➕','J’en ajoute'],['⚖️','Le plus']]},
  {n:'Quiz',t:[['🏰','Histoire'],['🌍','Géographie'],['🔊','Les sons'],['⭐','Étoiles'],['🎲','Aventure']]},
  {n:'Calcul',t:[['✖️','Tables'],['➗','Partage'],['🧮','Mental'],['⏱️','Chrono'],['🎯','Cible']]}
];
var etat={preset:'net',v:Object.assign({},PRESETS[2].v)};

/* ---------- Utilitaires ---------- */
function rgba(hex,pc){
  var n=parseInt(hex.slice(1),16);
  return 'rgba('+(n>>16&255)+', '+(n>>8&255)+', '+(n&255)+', '+(Math.round(pc)/100)+')';
}
function scene(el,v){
  el.style.setProperty('--c1',rgba(v.coul1,v.op1));
  el.style.setProperty('--c2',rgba(v.coul2,v.op2));
  if(!el.firstChild){
    var h='<div class="parchemin"><h3>Mini-jeux</h3>';
    CATS.forEach(function(c){
      h+='<section class="mj-ligne"><h4>'+c.n+'</h4><div class="mj-rail">';
      c.t.forEach(function(t){h+='<div class="tuile"><span aria-hidden="true">'+t[0]+'</span>'+t[1]+'</div>';});
      h+='</div></section>';
    });
    el.innerHTML=h+'</div>';
  }
}
function texte(){
  var v=etat.v,c=document.getElementById('commentaire').value.trim();
  return 'Bandes des mini-jeux (page de test v1.0)\n'
    +'Bandes 1, 3, 5… : couleur '+v.coul1+', opacité '+v.op1+' %  →  '+rgba(v.coul1,v.op1)+'\n'
    +'Bandes 2, 4, 6… : couleur '+v.coul2+', opacité '+v.op2+' %  →  '+rgba(v.coul2,v.op2)
    +(c?'\nCommentaire : '+c:'');
}
function dessiner(){
  scene(document.getElementById('sceneA'),ACTUEL);
  scene(document.getElementById('sceneB'),etat.v);
  document.getElementById('sortie').textContent=texte();
}
function majControles(){
  ['coul1','coul2'].forEach(function(k){document.getElementById(k).value=etat.v[k];});
  ['op1','op2'].forEach(function(k){document.getElementById(k).value=etat.v[k];document.getElementById('o-'+k).textContent=etat.v[k]+' %';});
  document.querySelectorAll('#presets button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.id===etat.preset);});
}

/* ---------- Interface ---------- */
var pr=document.getElementById('presets');
PRESETS.forEach(function(p){
  var b=document.createElement('button');b.type='button';b.textContent=p.nom;b.dataset.id=p.id;
  b.addEventListener('click',function(){etat.preset=p.id;etat.v=Object.assign({},p.v);majControles();dessiner();});
  pr.appendChild(b);
});
function modifie(k,val){
  etat.v[k]=val;
  if(document.getElementById('lier').checked&&(k==='op1'||k==='op2')){etat.v.op1=val;etat.v.op2=val;}
  etat.preset='perso';majControles();dessiner();
}
['coul1','coul2'].forEach(function(k){document.getElementById(k).addEventListener('input',function(e){modifie(k,e.target.value);});});
['op1','op2'].forEach(function(k){document.getElementById(k).addEventListener('input',function(e){modifie(k,parseFloat(e.target.value));});});
document.getElementById('lier').addEventListener('change',function(){if(this.checked)modifie('op2',etat.v.op1);});
document.getElementById('commentaire').addEventListener('input',dessiner);
document.getElementById('copier').addEventListener('click',function(){
  var t=texte(),e=document.getElementById('etat');
  function ok(){e.textContent='Copié ✔ — colle-le dans la discussion.';}
  function repli(){var s=document.getElementById('sortie'),r=document.createRange();r.selectNodeContents(s);var g=getSelection();g.removeAllRanges();g.addRange(r);
    try{document.execCommand('copy')?ok():e.textContent='Texte sélectionné : fais « Copier » à la main.';}catch(x){e.textContent='Texte sélectionné : fais « Copier » à la main.';}}
  try{navigator.clipboard.writeText(t).then(ok,repli);}catch(x){repli();}
});
var dlg=document.getElementById('dlg');
document.getElementById('version').addEventListener('click',function(){dlg.showModal();});
document.getElementById('fermer').addEventListener('click',function(){dlg.close();});
majControles();dessiner();
})();
