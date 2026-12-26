{
'use strict';
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const plat=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/œ/g,'oe').replace(/['’`.\-]/g,' ').replace(/\s+/g,' ').trim();
const fr=(n,d=1)=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:d});
const pl=(n,s,p)=>fr(n,0)+' '+(n>1?(p||s+'s'):s);
const regions=new Intl.DisplayNames(['fr'],{type:'region'});
const nomPays=c=>{try{return c?regions.of(c):''}catch{return c}};
const drapeau=c=>/^[A-Z]{2}$/.test(c||'')?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'';

/* ---------- catalogue ---------- */
const FAM={blonde:'Blondes',ambree:'Ambrées',brune:'Brunes et noires',blanche:'Blanches',houblon:'IPA et pale ales',forte:'Fortes et triples',acide:'Acides et lambics',fruitee:'Fruitées et aromatisées',sansalcool:'Sans alcool',inconnu:'Non classées'};
const STY={}; for(const [k,nom,fam,col,gout,temp,verre,accords] of DB.styles) STY[k]={nom,fam,col,gout,temp,verre,accords};
const base=new Map();
for(const [id,nom,b,s,abv,ibu,src,desc] of DB.beers){const [br,pays,ville]=DB.breweries[b];base.set(id,{id,nom,br,pays,ville,style:DB.styles[s][0],abv,ibu,src,desc:desc||''})}
let S={v:1,items:{},custom:{},edits:{}}, tmp=new Map(), tous=[];
const biere=id=>{const b=S.custom[id]||base.get(id)||tmp.get(id);return b&&S.edits[id]?{...b,...S.edits[id],modif:true}:b};
function indexer(){tous=[...Object.keys(S.custom),...base.keys()].map(biere);for(const b of tous){b.cle=plat([b.nom,b.br,b.ville,nomPays(b.pays),STY[b.style]?.nom].join(' '));b.cn=plat(b.nom)}}

/* ---------- stockage ---------- */
const bdd=new Promise(r=>{try{const o=indexedDB.open('mybeercave',1);o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onsuccess=()=>r(o.result);o.onerror=()=>r(null)}catch{r(null)}});
async function lire(){const d=await bdd;if(!d)try{return JSON.parse(localStorage.mybeercave)}catch{return null}
 return new Promise(r=>{const q=d.transaction('kv').objectStore('kv').get('etat');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})}
async function sauver(){const copie=structuredClone(S);const d=await bdd;
 try{if(!d){localStorage.mybeercave=JSON.stringify(copie);return}
  await new Promise((r,j)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(copie,'etat');t.oncomplete=r;t.onerror=t.onabort=()=>j(t.error)})}
 catch{toast('Enregistrement impossible : la mémoire du téléphone est pleine ou bloquée.')}}

/* ---------- capsules ---------- */
const TEINTES=[['#c9321f','#fff'],['#1f4e9e','#fff'],['#f4efe0','#10291f'],['#1a7a4c','#fff'],['#e9e9e4','#b92d1a'],['#121212','#f5b81c'],['#7b2440','#fff'],['#e06a1b','#fff'],['#2a8fa8','#fff'],['#c8a24a','#121212']];
const DENTS=(()=>{let p='';for(let i=0;i<84;i++){const a=i/84*2*Math.PI,r=47+2.6*Math.cos(21*a);p+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}return p+'Z'})();
function capsule(b){let h=7;for(const c of b.br||b.nom)h=(h*31+c.codePointAt(0))>>>0;const [f,t]=TEINTES[h%TEINTES.length];
 const mots=b.nom.replace(/[()«»"0-9%.,]/g,' ').split(/[\s\-'’]+/).filter(m=>m&&!/^(la|le|les|de|du|des|the|a|l|d|of|and|et|bière|biere|brasserie|brewery|st|s)$/i.test(m));
 const m=(mots[0]||b.nom).slice(0,11),taille=Math.min(34,Math.floor(118/Math.max(m.length,3)));
 return `<svg class="cap" viewBox="0 0 100 100" aria-hidden="true"><path d="${DENTS}" fill="${f}"/><path d="${DENTS}" fill="#000" opacity=".22"/><circle cx="50" cy="50" r="41" fill="${f}"/><circle cx="50" cy="50" r="35" fill="none" stroke="${STY[b.style]?.col||'#d9a43a'}" stroke-width="4"/><path d="M19 39A33 33 0 0 1 45 15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><text x="50" y="${50+taille*.33}" font-size="${taille}" text-anchor="middle" fill="${t}">${esc(m)}</text></svg>`}
const ligne=(b,extra='')=>{const it=S.items[b.id];return `<button class="lig" data-id="${esc(b.id)}">${capsule(b)}<div><b>${esc(b.nom)}</b><span>${drapeau(b.pays)} ${esc(b.br||'Brasserie inconnue')}</span><span>${esc(STY[b.style]?.nom)}${it?.qty?`<br><span class="ok" style="display:inline">${it.qty} en cave</span>`:''}</span>${extra}</div><em>${b.abv||b.style==='sansalcool'?fr(b.abv)+'°':''}</em></button>`};
const etoiles=n=>`<span style="color:#f5b81c;font-size:17px" aria-label="${fr(n)} sur 5">${'★'.repeat(Math.floor(n))}${n%1?'½':''}</span>`;

/* ---------- vues ---------- */
let vue='cave',ong='cave',nouveau=null;
function aller(v){vue=v;for(const s of ['cave','catalogue','bilan'])$(s).hidden=s!==v;for(const b of document.querySelectorAll('nav button'))b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');rendre();scrollTo(0,0)}
function rendre(){vue==='cave'?rCave():vue==='catalogue'?rListe():rBilan()}
const entrees=()=>Object.entries(S.items).map(([id,it])=>({b:biere(id),it})).filter(e=>e.b);
const goutee=it=>it.rating||it.note||it.bues?.length;
function rCave(){
 const e=entrees(),c=e.filter(x=>x.it.qty>0).sort((a,b)=>b.it.date-a.it.date),g=e.filter(x=>goutee(x.it)).sort((a,b)=>(b.it.rating||0)-(a.it.rating||0)||b.it.date-a.it.date);
 const n=c.reduce((s,x)=>s+x.it.qty,0);
 $('cave-res').textContent=n?`${pl(n,'bouteille')}, ${pl(c.length,'bière différente','bières différentes')}`:'Ta cave à bières numérique';
 $('seg-cave').textContent=`En cave (${c.length})`;$('seg-gout').textContent=`Goûtées (${g.length})`;
 $('seg-cave').setAttribute('aria-pressed',ong==='cave');$('seg-gout').setAttribute('aria-pressed',ong!=='cave');
 if(ong==='cave'){let h=c.length?'':`<div class="vid"><h2>Ton premier casier est vide</h2><p>Choisis une bière dans le catalogue, puis indique combien de bouteilles tu as.</p></div>`;
  const total=Math.max(12,Math.ceil((c.length+1)/12)*12);
  for(let i=0;i<total;i+=12){h+='<div class="casier"><div class="poignee"></div><div class="trous">';
   for(let j=i;j<i+12;j++){const x=c[j];h+=x?`<button class="trou${nouveau===x.b.id?' pop':''}" data-id="${esc(x.b.id)}">${capsule(x.b)}<b>${esc(x.b.nom)}</b><span class="n" aria-label="${pl(x.it.qty,'bouteille')}">${x.it.qty}</span></button>`:`<button class="trou vide" data-aller aria-label="Emplacement vide, ajouter une bière"><i>${j===c.length?'+':''}</i></button>`}
   h+='</div></div>'}
  $('cave-corps').innerHTML=h;nouveau=null}
 else $('cave-corps').innerHTML=g.length?g.map(x=>ligne(x.b,(x.it.rating?etoiles(x.it.rating):'')+(x.it.note?`<q>${esc(x.it.note)}</q>`:''))).join(''):`<div class="vid"><h2>Aucune bière goûtée</h2><p>Ouvre une bière et donne-lui une note : elle apparaîtra ici, même quand tu n'en as plus en cave.</p><button class="bt jaune" data-aller>Ouvrir le catalogue</button></div>`}

let fam='',res=[],montre=0;
function filtrer(){const mots=plat($('q').value).split(' ').filter(Boolean),p=$('f-pays').value,s=$('f-style').value,a=$('f-abv').value,t=$('f-tri').value;let [mi,ma]=a?a.split('-').map(Number):[];
 res=tous.filter(b=>{if(fam&&STY[b.style]?.fam!==fam||p&&b.pays!==p||s&&b.style!==s)return false;
  if(a){if(!b.abv&&b.style!=='sansalcool')return false;if(b.abv<mi||b.abv>ma)return false}
  return mots.every(m=>b.cle.includes(m))});
 const q=mots.join(' ');const pts=b=>(b.src===9||b.src===3?-1:b.src)-(q&&b.cn.startsWith(q)?10:q&&mots.every(m=>b.cn.includes(m))?5:0);
 if(t==='nom')res.sort((x,y)=>x.cn<y.cn?-1:1);else if(t==='abv')res.sort((x,y)=>y.abv-x.abv);else if(t==='abv2')res=res.filter(b=>b.abv||b.style==='sansalcool').sort((x,y)=>x.abv-y.abv);
 else{const m=new Map(res.map(b=>[b,pts(b)]));res.sort((x,y)=>m.get(x)-m.get(y))}
 $('b-filtres').classList.toggle('on',!!(p||s||a||t))}
function rListe(garde){const n=garde?montre:60;filtrer();montre=0;$('liste').innerHTML='';$('compte').textContent=res.length?pl(res.length,'bière'):'Aucune bière trouvée dans le catalogue. Essaie Open Food Facts ou ajoute-la à la main.';plus(n);if(!garde){$('off').innerHTML='';}$('b-ligne').hidden=!$('q').value.trim()}
function plus(n=60){if(montre>=res.length)return;$('liste').insertAdjacentHTML('beforeend',res.slice(montre,montre+n).map(b=>ligne(b)).join(''));montre+=n}
new IntersectionObserver(e=>e[0].isIntersecting&&vue==='catalogue'&&plus(),{rootMargin:'900px'}).observe($('fin'));

/* ---------- Open Food Facts ---------- */
const CATS=[['non-alcoholic','sansalcool'],['alcohol-free','sansalcool'],['india-pale','ipa'],['stout','stout'],['porter','porter'],['triple','tripel'],['tripel','tripel'],['abbey','blonde'],['wheat','wit'],['white-beer','wit'],['fruit','fruit'],['flavoured','aromatisee'],['flavored','aromatisee'],['amber','ambree'],['brown','brown'],['dark','brown'],['pils','pils'],['pale-ale','pale'],['blonde','blonde'],['lager','lager']];
const PAYS_OFF={france:'FR',belgium:'BE',germany:'DE','united-kingdom':'GB',ireland:'IE',netherlands:'NL',spain:'ES',italy:'IT',portugal:'PT','united-states':'US',canada:'CA',mexico:'MX','czech-republic':'CZ',switzerland:'CH',austria:'AT',japan:'JP',poland:'PL',denmark:'DK',luxembourg:'LU'};
function deOFF(p){const cats=(p.categories_tags||[]).join(' ');const marque=(p.brands||'').split(',')[0].trim();let nom=(p.product_name_fr||p.product_name||'').trim()||marque;if(!nom)return null;
 const o=(p.origins_tags||[]).concat(p.manufacturing_places_tags||[]).map(x=>PAYS_OFF[x.replace(/^..:/,'')]).find(Boolean)||'';
 const img=/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url||'')?p.image_front_small_url:'';
 let abv=Number(p.alcohol_100g??p.nutriments?.alcohol_100g??0)||0;if(abv>20)abv=0;
 return {id:'off'+String(p.code).replace(/\D/g,''),nom,br:marque,pays:o,ville:'',style:(CATS.find(([c])=>cats.includes(c))||[,'inconnu'])[1],abv:Math.round(abv*10)/10,ibu:0,src:3,desc:'',cont:p.quantity||'',code:String(p.code),img}}
async function enLigne(){const q=$('q').value.trim();if(!q)return;const bt=$('b-ligne');bt.disabled=true;bt.textContent='Recherche en cours…';
 const ch='code,product_name,product_name_fr,brands,alcohol_100g,nutriments,categories_tags,quantity,image_front_small_url,origins_tags,manufacturing_places_tags',H='https://world.openfoodfacts.org/';
 try{let l;const code=q.replace(/\s/g,'');
  if(/^\d{8,14}$/.test(code)){const r=await fetch(`${H}api/v2/product/${code}.json?fields=${ch}`);if(!r.ok&&r.status!==404)throw 0;const j=await r.json();l=j.product?[{code,...j.product}]:[]}
  else{const r=await fetch(`${H}cgi/search.pl?search_terms=${encodeURIComponent(q)}&tagtype_0=categories&tag_contains_0=contains&tag_0=beers&json=1&page_size=40&fields=${ch}`,{signal:AbortSignal.timeout?.(20000)});if(!r.ok)throw 0;l=(await r.json()).products||[]}
  const vus=new Set();l=l.map(deOFF).filter(b=>{if(!b)return false;const k=plat(b.nom+b.br);if(vus.has(k))return false;vus.add(k);return true});for(const b of l)tmp.set(b.id,b);
  $('off').innerHTML=l.length?`<p>${pl(l.length,'résultat')} sur Open Food Facts</p>`+l.map(b=>ligne(biere(b.id))).join(''):'<p>Rien sur Open Food Facts non plus. Tu peux ajouter cette bière à la main.</p>'}
 catch{$('off').innerHTML='<p>Open Food Facts ne répond pas. Vérifie ta connexion et réessaie dans une minute.</p>'}
 bt.disabled=false;bt.textContent='Chercher sur Open Food Facts'}

/* ---------- fiche ---------- */
const SRC={0:'Fiche écrite pour MyBeerCave. Le degré peut varier selon le pays et l’année.',1:'Source : Open Beer Database, une base libre qui date de 2010. Certaines infos ont pu changer.',2:'Source : beer.db, base libre du domaine public. Certaines infos ont pu changer.',3:'Source : Open Food Facts, base remplie par des bénévoles.',9:'Bière ajoutée par toi.'};
const d=$('dlg');let ouvert=null;
function item(id){if(tmp.has(id)&&!S.custom[id]){S.custom[id]=tmp.get(id);indexer()}return S.items[id]??={qty:0,rating:0,note:'',bues:[],date:Date.now()}}
function menage(id){const i=S.items[id];if(i&&!i.qty&&!goutee(i))delete S.items[id]}
function montrer(html){const deja=d.open;d.innerHTML=`<div class="fx"><button data-fermer aria-label="Fermer">✕</button></div>`+html;if(!deja)d.showModal();document.documentElement.style.overflow='hidden'}
d.addEventListener('close',()=>{document.documentElement.style.overflow='';ouvert=null;vue==='catalogue'?rListe2():rendre()});
function rListe2(){for(const el of document.querySelectorAll('#liste .lig,#off .lig')){const b=biere(el.dataset.id);if(b)el.outerHTML=ligne(b);else el.remove()}}
d.addEventListener('click',e=>{if(e.target===d)d.close()});
function fiche(id){const b=biere(id);if(!b)return;ouvert=id;const it=S.items[id]||{qty:0,rating:0,note:'',bues:[]},s=STY[b.style]||STY.inconnu;
 const infos=[['Brasserie',b.br],['Ville',b.ville],['Pays',nomPays(b.pays)],['Style',s.nom],['Famille',FAM[s.fam]],['Alcool',b.abv||b.style==='sansalcool'?fr(b.abv,2)+' %':''],['Amertume',b.ibu?b.ibu+' IBU':''],['Contenance',b.cont],['Code-barres',b.code]];
 montrer(`<div class="une">${b.photo||b.img?`<img src="${esc(b.photo||b.img)}" alt="${esc(b.nom)}">`:capsule(b)}<h2>${esc(b.nom)}</h2><p>${esc([b.br,nomPays(b.pays)].filter(Boolean).join(', '))} ${drapeau(b.pays)}</p>
 <div class="chif"><div><b>${b.abv||b.style==='sansalcool'?fr(b.abv)+'°':'?'}</b><small>alcool</small></div><div><b>${b.ibu||'?'}</b><small>IBU</small></div><div><b><svg width="26" height="26" style="vertical-align:-3px"><circle cx="13" cy="13" r="11" fill="${s.col}" stroke="#fff" stroke-width="2"/></svg></b><small>robe</small></div></div></div>
 <div class="corps"><div class="qte"><span>Bouteilles en cave</span><div class="pas"><button data-q="-1" aria-label="Retirer une bouteille">−</button><output id="qn">${it.qty}</output><button data-q="1" aria-label="Ajouter une bouteille">+</button></div></div>
 <button class="bt jaune" id="bue" ${it.qty?'':'hidden'}>J'en ai bu une</button>
 <div><h3>Mon avis</h3><div class="nl"><div class="note"><span>★★★★★</span><span class="p" id="np" style="width:${it.rating*20}%">★★★★★</span><input id="nr" type="range" min="0" max="5" step="0.5" value="${it.rating}" aria-label="Note sur 5"></div><b id="nt">${it.rating?fr(it.rating)+'/5':'Pas notée'}</b></div>
 <textarea id="nn" maxlength="2000" aria-label="Mon commentaire" placeholder="Goût, occasion, avec qui, où l'acheter…">${esc(it.note)}</textarea>
 <p class="src" id="bues">${txtBues(it)}</p></div>
 ${b.desc?`<div><h3>La bière</h3><p>${esc(b.desc)}${/[.!?»]$/.test(b.desc)?'':'.'}</p></div>`:''}
 <div><h3>Infos</h3><dl>${infos.map(([k,v])=>`<dt>${k}</dt><dd>${v?esc(v):'Non renseigné'}</dd>`).filter((x,i)=>infos[i][1]||i<7).join('')}</dl></div>
 ${s.gout?`<div><h3>Bien la déguster</h3><dl><dt>Goût du style</dt><dd>${esc(s.gout)}</dd><dt>Température</dt><dd>${esc(s.temp)}</dd><dt>Verre</dt><dd>${esc(s.verre)}</dd><dt>Avec</dt><dd>${esc(s.accords)}</dd></dl></div>`:''}
 <p class="src">${SRC[b.src]||''}${b.modif?' Fiche modifiée par toi.':''}</p>
 <div class="form"><button class="bt sec" data-modif="${esc(id)}">Corriger ou compléter la fiche</button>${b.src===9?`<button class="bt sup" data-suppr="${esc(id)}">Supprimer cette bière</button>`:b.modif?`<button class="bt sup" data-origine="${esc(id)}">Revenir à la fiche d'origine</button>`:''}</div></div>`);
 majQ(it.qty);d.scrollTop=0}
const txtBues=it=>it.bues?.length?`${pl(it.bues.length,'dégustation')}, la dernière le ${new Date(it.bues.at(-1)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}`:'';
const majQ=q=>{$('qn').textContent=q;d.querySelector('[data-q="-1"]').disabled=!q;$('bue').hidden=!q};
d.addEventListener('input',e=>{if(e.target.id==='nr'){const v=+e.target.value;$('np').style.width=v*20+'%';$('nt').textContent=v?fr(v)+'/5':'Pas notée';item(ouvert).rating=v}
 else if(e.target.id==='nn')item(ouvert).note=e.target.value;else return;clearTimeout(d.t);const id=ouvert;d.t=setTimeout(()=>{sauver()},300)});
d.addEventListener('close',()=>{for(const id in S.items)menage(id);sauver()});

/* ---------- formulaire ---------- */
let photo='';
function form(id){const b=id?biere(id):{nom:$('q').value.trim().replace(/^\d+$/,''),pays:'FR',style:'blonde',abv:''};photo=b.photo||'';
 const pays=[...new Set(tous.map(x=>x.pays).filter(Boolean))].map(c=>[c,nomPays(c)]).sort((x,y)=>x[1].localeCompare(y[1],'fr'));
 const op=(l,v)=>l.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${esc(n)}</option>`).join('');
 ouvert=null;
 montrer(`<form class="corps form" id="fm" data-id="${esc(id||'')}"><h2 style="font-size:32px;padding-right:56px">${id?'Modifier la fiche':'Ajouter une bière'}</h2>
 <label>Nom de la bière<input name="nom" required maxlength="80" value="${esc(b.nom)}"></label>
 <label>Brasserie<input name="br" maxlength="80" value="${esc(b.br)}"></label>
 <div class="duo"><label>Ville<input name="ville" maxlength="60" value="${esc(b.ville)}"></label><label>Pays<select name="pays"><option value="">Inconnu</option>${op(pays,b.pays)}</select></label></div>
 <label>Style<select name="style">${op(Object.entries(STY).map(([k,s])=>[k,s.nom]).sort((x,y)=>x[1].localeCompare(y[1],'fr')),b.style)}</select></label>
 <div class="duo"><label>Alcool (%)<input name="abv" inputmode="decimal" value="${b.abv?fr(b.abv,2):''}"></label><label>Amertume (IBU)<input name="ibu" inputmode="numeric" value="${b.ibu||''}"></label></div>
 <label>Description<textarea name="desc" maxlength="1000">${esc(b.desc)}</textarea></label>
 <label>Photo<input type="file" id="ph" accept="image/*"></label><img id="phv" alt="" style="max-height:160px;border-radius:12px;justify-self:start" ${photo?`src="${esc(photo)}"`:'hidden'}>
 <button class="bt">${id?'Enregistrer':'Ajouter la bière'}</button></form>`);d.scrollTop=0}
d.addEventListener('change',async e=>{if(e.target.id!=='ph'||!e.target.files[0])return;try{const u=URL.createObjectURL(e.target.files[0]),i=new Image();i.src=u;await i.decode();const k=Math.min(1,640/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8);URL.revokeObjectURL(u);$('phv').src=photo;$('phv').hidden=false}catch{toast('Cette photo ne peut pas être lue. Essaie avec une autre.')}});
d.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),num=x=>Math.max(0,parseFloat(String(x).replace(',','.'))||0);
 const o={nom:v.nom.trim(),br:v.br.trim(),ville:v.ville.trim(),pays:v.pays,style:v.style,abv:Math.min(num(v.abv),70),ibu:Math.round(Math.min(num(v.ibu),999)),desc:v.desc.trim(),...(photo?{photo}:{})};if(!o.nom)return;
 let id=f.dataset.id;if(!id){id='moi'+Date.now().toString(36);S.custom[id]={id,src:9,...o}}else if(S.custom[id]?.src===9)Object.assign(S.custom[id],o);else{if(tmp.has(id)&&!S.custom[id])S.custom[id]=tmp.get(id);S.edits[id]=o}
 indexer();sauver();toast(f.dataset.id?'Fiche enregistrée':'Bière ajoutée au catalogue');if(vue==='catalogue')rListe(true);fiche(id)});

/* ---------- bilan ---------- */
function rBilan(){const e=entrees(),c=e.filter(x=>x.it.qty>0),g=e.filter(x=>goutee(x.it)),n=e.filter(x=>x.it.rating);
 const compte=f=>Object.entries(e.reduce((o,x)=>{const k=f(x.b);if(k)o[k]=(o[k]||0)+1;return o},{})).sort((a,b)=>b[1]-a[1]);
 const barres=l=>l.slice(0,8).map(([k,v])=>`<div class="barre"><span>${esc(k)}</span><i style="width:${v/l[0][1]*100}%"></i><b>${v}</b></div>`).join('');
 const pays=compte(b=>nomPays(b.pays)),fams=compte(b=>FAM[STY[b.style]?.fam]),top=[...n].sort((a,b)=>b.it.rating-a.it.rating).slice(0,5);
 $('bilan-corps').innerHTML=`<div class="gros"><div><b>${c.reduce((s,x)=>s+x.it.qty,0)}</b><span>bouteilles en cave</span></div><div><b>${g.length}</b><span>bières goûtées</span></div><div><b>${n.length?fr(n.reduce((s,x)=>s+x.it.rating,0)/n.length):'?'}</b><span>note moyenne sur 5</span></div><div><b>${pays.length}</b><span>pays représentés</span></div></div>
 ${top.length?`<div class="bloc"><h2>Tes mieux notées</h2>${top.map(x=>ligne(x.b,etoiles(x.it.rating))).join('')}</div>`:''}
 ${pays.length?`<div class="bloc"><h2>Pays</h2>${barres(pays)}</div><div class="bloc"><h2>Familles</h2>${barres(fams)}</div>`:'<div class="bloc"><p>Range ou note une première bière pour voir tes pays et tes styles préférés.</p></div>'}
 <div class="bloc"><h2>Sauvegarde</h2><p>Ta cave est enregistrée uniquement sur ce téléphone. Garde une copie de temps en temps pour ne pas la perdre.</p><div class="bas"><button class="bt" id="exp">Sauvegarder ma cave</button><button class="bt sec" id="rest">Restaurer une sauvegarde</button></div></div>
 <div class="bloc"><h2>Le catalogue</h2><p>${fr(tous.length,0)} bières de ${new Set(tous.map(b=>b.pays)).size} pays. Données : fiches MyBeerCave, <a href="https://github.com/brewdega/open-beer-database-dumps">Open Beer Database</a> (licence ODbL), <a href="https://github.com/openbeer">beer.db</a> (domaine public) et <a href="https://world.openfoodfacts.org">Open Food Facts</a> (licence ODbL).</p></div>
 <div class="bloc"><p class="src">Réservé aux adultes. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p></div>`}
async function exporter(){if(self!==top){toast('La sauvegarde marche dans la version installée sur ton téléphone.');return}
 const j=new Date(),nom=`mybeercave-${j.getFullYear()}-${String(j.getMonth()+1).padStart(2,'0')}-${String(j.getDate()).padStart(2,'0')}.json`,f=new File([JSON.stringify({appli:'MyBeerCave',...S})],nom,{type:'application/json'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);toast('Sauvegarde créée')}
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let n;try{n=JSON.parse(await f.text());if(n.appli!=='MyBeerCave'||!n.items)throw 0}catch{toast('Ce fichier n’est pas une sauvegarde MyBeerCave.');return}
 montrer(`<div class="corps"><h2 style="font-size:32px;padding-right:56px">Restaurer cette sauvegarde ?</h2><p>Elle contient ${pl(Object.keys(n.items).length,'bière')}. Ta cave actuelle (${pl(entrees().length,'bière')}) sera remplacée.</p><button class="bt" id="oui">Remplacer ma cave</button><button class="bt sec" data-fermer>Annuler</button></div>`);
 $('oui').onclick=()=>{S={v:1,items:{},custom:{},edits:{}};
  for(const [k,i] of Object.entries(n.items))if(i&&typeof i==='object')S.items[k]={qty:Math.max(0,Math.floor(+i.qty)||0),rating:Math.min(5,Math.max(0,+i.rating||0)),note:String(i.note||''),bues:Array.isArray(i.bues)?i.bues.map(Number).filter(Boolean):[],date:+i.date||0};
  const net=(o,id)=>({...o,id,nom:String(o.nom||'?'),br:String(o.br||''),abv:+o.abv||0,ibu:+o.ibu||0,style:STY[o.style]?o.style:'inconnu'});
  for(const [k,b] of Object.entries(n.custom||{}))S.custom[k]=net(b,k);for(const [k,b] of Object.entries(n.edits||{}))S.edits[k]=net(b,k);
  indexer();sauver();d.close();toast('Cave restaurée')}};

/* ---------- événements ---------- */
let tt;function toast(m){const t=$('toast');t.textContent=m;try{t.hidePopover()}catch{}try{t.showPopover()}catch{}clearTimeout(tt);tt=setTimeout(()=>{try{t.hidePopover()}catch{}},3200)}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const o=t.dataset;
 if(o.v)aller(o.v);else if('aller' in o){aller('catalogue')}else if('fermer' in o)d.close();else if(o.id)fiche(o.id);
 else if(o.q){const it=item(ouvert);if(!it.qty&&o.q>0){it.date=Date.now();nouveau=ouvert}it.qty=Math.max(0,it.qty+ +o.q);majQ(it.qty);sauver();navigator.storage?.persist?.()}
 else if(t.id==='bue'){const it=item(ouvert);if(it.qty){it.qty--;(it.bues??=[]).push(Date.now());majQ(it.qty);$('bues').textContent=txtBues(it);sauver();toast(it.rating?'Santé !':'Santé ! Pense à lui donner une note.')}}
 else if(o.modif)form(o.modif);
 else if(o.origine){delete S.edits[o.origine];indexer();sauver();toast('Fiche d’origine rétablie');fiche(o.origine)}
 else if(o.suppr){if(t.dataset.sur){delete S.custom[o.suppr];delete S.items[o.suppr];indexer();sauver();d.close();toast('Bière supprimée')}else{t.dataset.sur=1;t.textContent='Toucher encore pour supprimer définitivement'}}
 else if(o.fam!==undefined){fam=o.fam;for(const b of $('fam').children)b.setAttribute('aria-pressed',b.dataset.fam===fam);rListe();remonter()}
 else if(t.id==='seg-cave'||t.id==='seg-gout'){ong=t.id==='seg-cave'?'cave':'gout';rCave()}
 else if(t.id==='b-filtres'){const f=$('filtres');f.hidden=!f.hidden;t.setAttribute('aria-expanded',!f.hidden)}
 else if(t.id==='b-ligne')enLigne();else if(t.id==='b-ajout')form();else if(t.id==='exp')exporter();else if(t.id==='rest')$('imp').click()});
const remonter=()=>{const y=document.querySelector('#catalogue .tete').offsetHeight;if(scrollY>y)scrollTo(0,y)};
let tq;$('q').addEventListener('input',()=>{clearTimeout(tq);tq=setTimeout(()=>{rListe();remonter()},140)});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
for(const i of ['f-pays','f-style','f-abv','f-tri'])$(i).addEventListener('change',()=>{rListe();remonter()});

(async()=>{const e=await lire();if(e?.items)S={v:1,items:e.items,custom:e.custom||{},edits:e.edits||{}};indexer();
 $('fam').innerHTML=[['','Toutes'],...Object.entries(FAM)].map(([k,n])=>`<button data-fam="${k}" aria-pressed="${!k}">${n}</button>`).join('');
 const cp={};for(const b of tous)if(b.pays)cp[b.pays]=(cp[b.pays]||0)+1;
 $('f-pays').innerHTML='<option value="">Tous les pays</option>'+Object.keys(cp).sort((a,b)=>nomPays(a).localeCompare(nomPays(b),'fr')).map(c=>`<option value="${c}">${esc(nomPays(c))} (${cp[c]})</option>`).join('');
 $('f-style').innerHTML='<option value="">Tous les styles</option>'+Object.entries(STY).sort((a,b)=>a[1].nom.localeCompare(b[1].nom,'fr')).map(([k,s])=>`<option value="${k}">${esc(s.nom)}</option>`).join('');
 rendre()})();
if('serviceWorker' in navigator&&self===top&&location.hostname.endsWith('github.io')||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
}
