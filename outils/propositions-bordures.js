// Script de outils/propositions-bordures.html, sorti de la page pour la CSP (audit M3, 10/12/2026).
(function(){
'use strict';
/* ---------- Réglages ---------- */
var DEFS=[
  {id:'cb',  nom:'Contour des boutons',            min:0,max:5, pas:.5},
  {id:'cc',  nom:'Contour des cadres et fenêtres', min:0,max:5, pas:.5},
  {id:'ct',  nom:'Contour des tuiles, pastilles, avatars', min:0,max:5, pas:.5},
  {id:'ci',  nom:'Contour des champs, jauges, mots', min:0,max:5, pas:.5},
  {id:'sep', nom:'Séparateurs pointillés',          min:0,max:4, pas:.5},
  {id:'ob',  nom:'Ombre sous les boutons et tuiles', min:0,max:8, pas:1},
  {id:'oc',  nom:'Ombre sous les cadres',            min:0,max:8, pas:1},
  {id:'r',   nom:'Arrondi des angles',               min:0,max:24,pas:1}
];
var PRESETS=[
  {id:'actuel', nom:'Actuel (3 px)',        v:{cb:3,  cc:3,  ct:3,  ci:2,  sep:2,  ob:4,oc:4,r:14}},
  {id:'fin',    nom:'Fin (2 px)',           v:{cb:2,  cc:2,  ct:2,  ci:1.5,sep:1.5,ob:3,oc:3,r:14}},
  {id:'tresfin',nom:'Très fin (1,5 px)',    v:{cb:1.5,cc:1.5,ct:1.5,ci:1,  sep:1,  ob:2,oc:2,r:14}},
  {id:'minimal',nom:'Minimal (1 px, cadres sans trait)', v:{cb:1,cc:0,ct:1,ci:1,sep:1,ob:2,oc:0,r:14}},
  {id:'sans',   nom:'Sans traits (relief doux)',         v:{cb:0,cc:0,ct:0,ci:.5,sep:0,ob:3,oc:0,r:14}}
];
var TRAITS={encre:'#3b2a1e',douce:'#7a6552',bord:'#b79f72'};
var etat={preset:'fin',trait:'encre',scene:'accueil',v:Object.assign({},PRESETS[1].v)};
var ACTUEL=PRESETS[0].v;

/* ---------- Scènes (HTML) ---------- */
var SCENES={
 accueil:{nom:'Accueil',html:function(){return ''+
  '<div class="cadre" style="align-items:stretch;text-align:center"><h3 style="font-size:1.6rem">Ludoaventura</h3><p>Le jeu d\'aventure pour apprendre en jouant</p>'+
  '<button class="btn rouge">Commencer l\'aventure</button><button class="btn bleu">Défi du jour</button><button class="btn jaune">Mini-jeux</button>'+
  '<div class="rangee"><button class="btn petit">👤 Mon compte</button><button class="btn petit">⚙️ Paramètres</button></div></div>'+
  '<div class="pied"><span>Aventura</span><span class="v">v10.62</span></div>';}},
 joueurs:{nom:'Qui joue ?',html:function(){return ''+
  '<div class="cadre"><h3>Qui joue ?</h3>'+
  '<div class="cadre doux"><div class="ligne"><div class="avatar">🧭</div><div style="flex:1"><b>Lina</b><div class="jauge" style="margin-top:6px"><span style="width:55%"></span></div></div></div>'+
  '<div class="rangee"><button class="btn petit">Suivre ma progression</button><button class="btn petit">Personnaliser</button></div></div>'+
  '<hr class="sep">'+
  '<div class="cadre doux"><div class="ligne"><div class="avatar">🎩</div><div style="flex:1"><b>Hugo</b><div class="jauge" style="margin-top:6px"><span style="width:30%"></span></div></div></div>'+
  '<div class="rangee"><button class="btn petit">Suivre ma progression</button><button class="btn petit">Personnaliser</button></div></div>'+
  '<button class="btn rouge">Choisir l\'aventure</button></div>';}},
 question:{nom:'Question',html:function(){return ''+
  '<div class="cadre"><h3>Conjugaison</h3><p>Écris le verbe au présent :</p><div class="mot">ils (chanter)</div>'+
  '<input class="champ" value="ils chantent" aria-label="Réponse">'+
  '<hr class="sep"><div class="reponses"><button class="btn">chantent</button><button class="btn vert">✔ chantes</button><button class="btn faux">✘ chanter</button><button class="btn">chantons</button></div>'+
  '<button class="btn jaune">Valider</button></div>';}},
 minijeux:{nom:'Mini-jeux',html:function(){return ''+
  '<div class="cadre"><h3>Mini-jeux</h3><p>Chaque partie finie rapporte des étoiles.</p>'+
  '<div class="tuiles">'+
  ['🔤|Chasse aux lettres','🎵|Les sons','⭐|Course','🧮|Tables','🏛️|Quiz','🗺️|Cartes'].map(function(t){var p=t.split('|');return '<div class="tuile"><span class="i">i</span><span class="em">'+p[0]+'</span><span>'+p[1]+'</span></div>';}).join('')+
  '</div><select class="champ" aria-label="Profil"><option>Joueur : Lina</option></select>'+
  '<button class="btn rouge">Jouer</button></div>';}},
 compte:{nom:'Mon compte',html:function(){return ''+
  '<div class="cadre"><h3>Mon compte</h3>'+
  '<div class="cadre doux"><div class="ligne"><div class="avatar">🧭</div><div style="flex:1"><b>Lina</b><p>⭐ 1 240 · niveau 4</p></div><button class="btn petit" aria-label="Modifier">✏️</button></div>'+
  '<hr class="sep plein"><p>Français</p><div class="jauge"><span style="width:62%"></span></div><p>Maths</p><div class="jauge"><span style="width:35%"></span></div>'+
  '<div class="rangee"><button class="btn petit">📊 Statistiques</button><button class="btn petit">🧰 Mes coffres</button></div></div>'+
  '<button class="btn">＋ Créer un joueur</button></div>';}},
 fenetre:{nom:'Fenêtre',html:function(){return ''+
  '<div class="cadre" style="opacity:.55"><h3>Ludoaventura</h3><button class="btn rouge">Commencer l\'aventure</button></div>'+
  '<div class="voile"><div class="cadre"><h3>Se connecter</h3><input class="champ" placeholder="Adresse e-mail" aria-label="E-mail"><input class="champ" placeholder="Mot de passe" type="password" aria-label="Mot de passe">'+
  '<button class="btn rouge">Se connecter</button><hr class="sep"><div class="rangee"><button class="btn petit">Créer un compte</button><button class="btn petit">Plus tard</button></div></div></div>';}}
};

/* ---------- Application des réglages ---------- */
function appliquer(el,v,traitHex){
  var px=function(n){return n+'px';};
  el.style.setProperty('--cb',px(v.cb));el.style.setProperty('--cc',px(v.cc));el.style.setProperty('--ct',px(v.ct));
  el.style.setProperty('--ci',px(v.ci));el.style.setProperty('--sep',px(v.sep));
  el.style.setProperty('--ob',px(v.ob));el.style.setProperty('--oc',px(v.oc));el.style.setProperty('--r',px(v.r));
  el.style.setProperty('--trait',traitHex);
  el.style.setProperty('--sc-b',v.cb>0?traitHex:'rgb(0 0 0/.3)');
  el.style.setProperty('--sc-c',v.cc>0?traitHex:'rgb(0 0 0/.3)');
  el.style.setProperty('--sc-t',v.ct>0?traitHex:'rgb(0 0 0/.3)');
  el.classList.toggle('sans-cadre',v.cc===0);
  el.classList.toggle('sans-tuile',v.ct===0);
  el.classList.toggle('sans-bouton',v.cb===0);
}
function dessiner(){
  var h=SCENES[etat.scene].html();
  var A=document.getElementById('sceneA'),B=document.getElementById('sceneB');
  A.innerHTML=h;B.innerHTML=h;
  var L=document.getElementById('largeur').value+'px';
  A.style.setProperty('--largeur',L);B.style.setProperty('--largeur',L);
  appliquer(A,ACTUEL,TRAITS.encre);
  appliquer(B,etat.v,TRAITS[etat.trait]);
  A.querySelectorAll('button,input,select').forEach(function(x){x.tabIndex=-1;});
  sortie();
}
function fmt(n){return String(n).replace('.',',')+' px';}
function texte(){
  var p=PRESETS.filter(function(x){return x.id===etat.preset;})[0];
  var l=['Bordures — mes choix (page de test v1.0)','Base : '+(p?p.nom:'personnalisé')+(p&&JSON.stringify(p.v)!==JSON.stringify(etat.v)?' (puis modifiée)':'')];
  DEFS.forEach(function(d){l.push('- '+d.nom+' : '+(d.id==='r'?etat.v[d.id]+' px':fmt(etat.v[d.id])));});
  l.push('- Couleur du trait : '+({encre:'brun foncé (actuel)',douce:'brun adouci',bord:'brun clair (parchemin foncé)'})[etat.trait]);
  var c=document.getElementById('commentaire').value.trim();
  if(c)l.push('Commentaire : '+c);
  return l.join('\n');
}
function sortie(){document.getElementById('sortie').textContent=texte();}

/* ---------- Interface ---------- */
var pr=document.getElementById('presets');
PRESETS.forEach(function(p){
  var b=document.createElement('button');b.type='button';b.textContent=p.nom;b.dataset.id=p.id;
  b.addEventListener('click',function(){etat.preset=p.id;etat.v=Object.assign({},p.v);majCurseurs();majPresets();dessiner();});
  pr.appendChild(b);
});
function majPresets(){pr.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.id===etat.preset);});}
var cu=document.getElementById('curseurs');
DEFS.forEach(function(d){
  var lab=document.createElement('label');lab.className='ch';
  lab.innerHTML='<span>'+d.nom+' <output id="o-'+d.id+'"></output></span><input type="range" id="r-'+d.id+'" min="'+d.min+'" max="'+d.max+'" step="'+d.pas+'">';
  cu.appendChild(lab);
  lab.querySelector('input').addEventListener('input',function(e){etat.v[d.id]=parseFloat(e.target.value);etat.preset='perso';majCurseurs();majPresets();dessiner();});
});
var lt=document.createElement('label');lt.className='ch';
lt.innerHTML='<span>Couleur du trait</span><select id="trait"><option value="encre">Brun foncé (actuel)</option><option value="douce">Brun adouci</option><option value="bord">Brun clair</option></select>';
cu.appendChild(lt);
lt.querySelector('select').addEventListener('change',function(e){etat.trait=e.target.value;dessiner();});
function majCurseurs(){DEFS.forEach(function(d){document.getElementById('r-'+d.id).value=etat.v[d.id];document.getElementById('o-'+d.id).textContent=d.id==='r'?etat.v[d.id]+' px':fmt(etat.v[d.id]);});}
var sc=document.getElementById('scenes');
Object.keys(SCENES).forEach(function(k){
  var b=document.createElement('button');b.type='button';b.textContent=SCENES[k].nom;b.dataset.id=k;
  b.addEventListener('click',function(){etat.scene=k;sc.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.id===k);});dessiner();});
  b.setAttribute('aria-pressed',k===etat.scene);sc.appendChild(b);
});
document.getElementById('largeur').addEventListener('change',dessiner);
document.getElementById('commentaire').addEventListener('input',sortie);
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
majCurseurs();majPresets();dessiner();
})();
