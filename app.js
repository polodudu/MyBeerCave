{
'use strict';
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const plat=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/œ/g,'oe').replace(/['’`.\-]/g,' ').replace(/\s+/g,' ').trim();
const fr=(n,d=1)=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:d});
const pl=(n,s,p)=>fr(n,0)+' '+(n>1?(p||s+'s'):s);
const regions=new Intl.DisplayNames(['fr'],{type:'region'});
const nomPays=c=>{try{return c?regions.of(c):''}catch{return c}};

/* ---------- catalogue ---------- */
const FAM={blonde:'Blondes',ambree:'Ambrées',brune:'Brunes et noires',blanche:'Blanches',houblon:'IPA et pale ales',forte:'Fortes et triples',acide:'Acides et lambics',fruitee:'Fruitées et aromatisées',sansalcool:'Sans alcool',inconnu:'Non classées'};
const STY={}; for(const [k,nom,fam,col,gout,temp,verre,accords] of DB.styles) STY[k]={nom,fam,col,gout,temp,verre,accords};
const base=new Map();
for(const [id,nom,b,s,abv,ibu,src,desc] of DB.beers){const [br,pays,ville]=DB.breweries[b];base.set(id,{id,nom,br,pays,ville,style:DB.styles[s][0],abv,ibu,src,desc:desc||''})}
let S={v:1,items:{},custom:{},edits:{},photos:{},bars:{custom:{},infos:{},favoris:[],photos:{},piliers:{}},geo:{}}, tmp=new Map(), tous=[];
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
const TEINTES=[['#6b322d','#e8dcc2'],['#33463a','#e8dcc2'],['#e3d6b9','#6b322d'],['#2e241d','#d0ae74'],['#dccda9','#33463a'],['#3b4346','#ddd0b2'],['#7f5234','#efe5cf'],['#a98545','#2b2019'],['#4d2d33','#ddcba8'],['#e8dec8','#2e241d']];
const hache=s=>{let h=7;for(const c of s)h=(h*31+c.codePointAt(0))>>>0;return h};
// Un verre par famille de bière, rempli à la couleur de sa robe
const VERRES={pinte:['M11 6.500Q12 30 14.600 54q9 2.600 18.600-.4Q36 30 37.600 6','M12 17.500q.7 18 3.300 34.500 8.500 2 17-.3Q35.200 34 36.300 17z','M11.300 9q4.500-4 9-1.600t8-1.200 8.700 2.200l-.8 9.600q-12.500 1.800-24.300-.2z'],
 chope:['M8.500 10q.6 21 .4 42 11.500 3.400 23 .2.8-21 .2-42M32.300 18.500q10.500-1.800 10.300 7.700-.2 5-.1 10-1 8.500-10.300 7.800','M10.200 20q.5 15 .3 30.500 10 2 20 .1.500-15 .1-30.500z','M7.600 13q1.700-7.600 8-5.300 5.600-5 9.800-.2 7-1.200 7.300 5.700l-1 8q-11 1.800-22.300.1z'],
 tulipe:['M12.300 8q-4.200 20 3.900 28 5 4 7.300 5.200l.3 12M36.200 8q3.800 20-4.300 28.300-4 3.700-7 4.900M13.600 56q10.500-3.800 21.300.2','M11.300 18.500q-.2 12.500 6.200 17.600 6.300 4.300 12.900-.2 6.700-5.600 6.300-17.300z','M11.800 10q5.600-4 12-1.500t12.300-.4l.7 10.200q-12.500 1.900-25.400.3z'],
 flute:['M16.200 5q.4 24 2 45 5.800 1.900 11.900-.1Q31.700 28 32.300 5M15 55.600q9.200-2.800 18.200.2','M17.200 15.500q.4 18 1.700 33 5.200 1.500 10.500 0 1.500-15.500 2-33z','M16.500 8q7-4 15.500-.4l-.3 8.200q-7.300 1.500-14.700 0z'],
 weizen:['M13 5q-2.200 16 4 26.200 2 8-1.100 22 8.500 3 17.300-.1-3.200-14-1.100-22Q37 21 35.200 5','M12.500 17.500q.9 8 5 14.600 2 8-1 20 7.500 2 15 0-3-12-1.100-20.200 4-6.600 4.700-14.400z','M13 8q5.300-4 10.200-1.500t12-.2l.2 11.400q-11.500 2-23 0z']};
const familleVerre=v=>/weizen/.test(v)?'weizen':/chope|grès/i.test(v)?'chope':/flûte|stange|Petit/i.test(v)?'flute':/tulipe|calice|pied|coupe|dégustation|chardon/i.test(v)?'tulipe':'pinte';
function verre(b){const s=STY[b.style]||STY.inconnu,[o,l,m]=VERRES[familleVerre(s.verre||'')],a=(hache(b.nom)%7-3)*.7;return `<svg class="vr" viewBox="0 0 48 60" aria-hidden="true"><g transform="rotate(${a.toFixed(1)} 24 56)"><path d="${l}" style="fill:color-mix(in srgb,${s.col} 78%,#6a5b48)"/><path d="${m}" fill="#efe6d0"/><path d="${o}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`}

/* ---------- bouteilles ---------- */
// Chaque forme : contour du verre, haut du goulot, étiquette (y, hauteur, demi-largeur)
const FORMES={
 longue:{d:'M32 18H48V64C48 86 66 90 66 116V226Q66 235 57 235H23Q14 235 14 226V116C14 90 32 86 32 64Z',h:18,e:[128,82,26],col:[46,24]},
 belge:{d:'M31 62H49V88C49 106 70 108 70 134V224Q70 235 59 235H21Q10 235 10 224V134C10 108 31 106 31 88Z',h:62,e:[142,74,30],col:[78,14]},
 grande:{d:'M33 16H47V66C47 98 69 104 69 142V223Q69 235 57 235H23Q11 235 11 223V142C11 104 33 98 33 66Z',h:16,e:[142,78,29],col:[40,30]},
 trapue:{d:'M31 46H49V72C49 96 68 98 68 124V225Q68 235 58 235H22Q12 235 12 225V124C12 98 31 96 31 72Z',h:46,e:[132,84,28],col:[62,18]}};
const EMB=['M40 0c3 4 8 5 8 10s-4 6-8 6-8-1-8-6 5-6 8-10zM40 16v5','M40 0l2.6 6 6.4.5-5 4.200 1.700 6.300L40 13.700 34.300 17l1.700-6.300-5-4.200 6.400-.5z','M30 14V4l5 4 5-7 5 7 5-4v10zM30 17h20','M40 9c-6-9-13 0-5 3-7 1-2 9 5 2 7 7 12-1 5-2 8-3 1-12-5-3zM40 14l2 7','M40 0v20M40 5l-6-3M40 5l6-3M40 10l-7-3M40 10l7-3M40 15l-7-3M40 15l7-3','M31 2h18v7c0 6-4 9-9 11-5-2-9-5-9-11z'];
function typeBouteille(b){const s=b.style,h=hache(b.nom+b.br),n=plat(b.nom+' '+b.br);
 const forme=/grolsch|fischer|flensburger|monchshof|hopus|bernard|tegernsee/.test(n)?'clip':/gueuze|lambic|saison|barrel|special|garde/.test(s)?'grande':(/tripel|dubbel|quad|forte|kriek|oudbruin|blonde|ambree|noel/.test(s)&&/^(BE|FR|LU|NL)$/.test(b.pays))?'belge':/bitter|esb|pale|scotch|stout|porter|red|brown|mild/.test(s)&&h%2?'trapue':'longue';
 const verre=/lagermx|aromatisee/.test(s)||/newcastle|miller high|sol\b/.test(n)?'clair':/heineken|carlsberg|grolsch|stella artois|beck|pilsner urquell|tuborg|jever|perrier|rolling rock|tsingtao|steinlager|1664|kronenbourg|peroni|gueuze|saison dupont/.test(n)||s==='gueuze'||(/^(pils|lager)$/.test(s)&&h%3===0)?'vert':'brun';
 return {forme,verre,h}}
function couper(nom,max){const l=[];for(const m of nom.split(/\s+/)){const d=l.at(-1);if(d&&(d+' '+m).length<=max)l[l.length-1]=d+' '+m;else l.push(m)}if(l.length>3){l.length=3;l[2]=l[2].slice(0,max-1)+'…'}return l}
function bouteille(b){const t=typeBouteille(b),F=FORMES[t.forme==='clip'?'longue':t.forme],[y,H,w]=F.e,h=hache(b.br||b.nom),[fond,encre]=TEINTES[h%TEINTES.length],or=fond==='#b98a3a'?'#5a1620':'#cfa255';
 const l=couper(b.nom,10),px=Math.min(13,(w*2-5)/(Math.max(...l.map(x=>x.length))*.72)),x0=40-w,L=w*2;
 const et=[`<rect x="${x0}" y="${y}" width="${L}" height="${H}" rx="3" F/>`,`<ellipse cx="40" cy="${y+H/2}" rx="${w}" ry="${H/2}" F/>`,`<path d="M${x0} ${y+12}Q40 ${y-10} ${40+w} ${y+12}V${y+H-8}Q40 ${y+H+8} ${x0} ${y+H-8}Z" F/>`,`<path d="M${x0} ${y}H${40+w}V${y+H*.62}Q${40+w} ${y+H*.86} 40 ${y+H}Q${x0} ${y+H*.86} ${x0} ${y+H*.62}Z" F/>`][t.h%4];
 const verre=`<path d="${F.d}" fill="url(#v-${t.verre})"/>`,capsuleH=F.h,cm=y+H*.56;
 const bouchon=t.forme==='clip'?`<path d="M33 ${capsuleH}q7-14 14 0z" fill="#efe7d6"/><path d="M31 ${capsuleH+12}L33 ${capsuleH-3}Q40 ${capsuleH-12} 47 ${capsuleH-3}L49 ${capsuleH+12}" fill="none" stroke="#b9b2a4" stroke-width="1.600"/><rect x="31" y="${capsuleH-1}" width="18" height="3" fill="#8a2030"/>`
  :t.forme==='grande'?`<path d="M34 ${capsuleH+2}V${capsuleH-9}q6-5 12 0V${capsuleH+2}z" fill="#b98d5a"/><path d="M32 ${capsuleH+30}V${capsuleH}q8-4 16 0V${capsuleH+30}q-8 4-16 0z" fill="${or}"/><path d="M34 ${capsuleH-9}l12 10M46 ${capsuleH-9}l-12 10" stroke="#d8d0bf" stroke-width="1"/>`
  :`<path d="M30 ${capsuleH+3}l1.500-9q8.500-3 17 0l1.500 9-2.200 1.500-2.200-1.500-2 1.500-2-1.500-1.600 1.500-1.600-1.500-2 1.500-2-1.500-2.200 1.500z" fill="${fond}" stroke="#0005" stroke-width=".6"/><path d="M33 ${capsuleH-4.500}q4-1.500 7-1.500" stroke="#fff9" fill="none" stroke-width="1.200"/>`;
 const seule=verre+(t.forme==='grande'?'':`<rect x="32" y="${F.col[0]}" width="16" height="${F.col[1]}" fill="${fond}"/><rect x="32" y="${F.col[0]}" width="16" height="1.500" fill="${or}"/><rect x="32" y="${F.col[0]+F.col[1]-1.500}" width="16" height="1.500" fill="${or}"/>`)+bouchon;
 const contenu=`${et.replace('F/>',`fill="${fond}" stroke="${or}" stroke-width="1.600"/>`)}
 <g transform="translate(0 ${y+7})" fill="none" stroke="${or}" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(8 0) scale(.8)" d="${EMB[(h>>>4)%EMB.length]}"/></g>
 <text text-anchor="middle" font-family="Celte2,Georgia,serif" font-size="${px.toFixed(1)}" fill="${encre}">${l.map((x,i)=>`<tspan x="40" y="${(cm+px*.3+(i-(l.length-1)/2)*px*1.05).toFixed(1)}">${esc(x)}</tspan>`).join('')}</text>
 ${b.abv?`<text x="40" y="${y+H-9}" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-weight="700" font-size="7" fill="${encre}">${fr(b.abv)} %</text>`:''}`;
 return `<svg class="bt-svg" viewBox="0 0 80 240" aria-hidden="true"><ellipse cx="40" cy="235" rx="36" ry="6" fill="url(#v-sol)"/>${seule}<g transform="rotate(${(((t.h>>>3)%9-4)*.4).toFixed(1)} 40 ${y+H/2})">${contenu}</g>
 <path d="${F.d}" fill="url(#v-ombre)"/><path d="M${x0+5} ${y-3}V${y+H+8}" stroke="#fff" stroke-opacity=".16" stroke-width="2" stroke-linecap="round"/><path d="M35 ${capsuleH+10}V${F.col[0]+18}" stroke="#fff" stroke-opacity=".24" stroke-width="1.700" stroke-linecap="round"/></svg>`}

/* ---------- décor ---------- */
const VOUTE=(()=>{const T=['#7c6f60','#6c6054','#857767','#635849','#75695a'],n=13;let s='';const P=(r,ry,a)=>[(180+r*Math.cos(a)).toFixed(1),(128-ry*Math.sin(a)).toFixed(1)].join(' ');
 for(let i=0;i<n;i++){const a=Math.PI*(1-i/n),b=Math.PI*(1-(i+1)/n),k=i===6;s+=`<path d="M${P(160,92,a)}L${P(k?190:183,k?126:118,a)}L${P(k?190:183,k?126:118,b)}L${P(160,92,b)}Z" fill="${k?'#8d7f6c':T[i*3%5]}" stroke="#1d120b" stroke-width="2.500" stroke-linejoin="round"/>`}
 return `<svg class="voute" viewBox="0 0 360 128" aria-hidden="true"><defs><radialGradient id="lueur" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#d9b67c" stop-opacity=".34"/><stop offset=".45" stop-color="#a98050" stop-opacity=".12"/><stop offset="1" stop-color="#2a1f16" stop-opacity="0"/></radialGradient></defs>
 <path d="M20 129A160 92 0 0 1 340 129Z" fill="#0e0703" opacity=".6"/><path d="M20 129A160 92 0 0 1 340 129Z" fill="url(#lueur)"/>${s}
 <path d="M180 36V62" stroke="#120a05" stroke-width="2"/><path d="M168 70q12-16 24 0z" fill="#1c100a"/><path d="M169 70h22l-3 28h-16z" fill="#d8bd88"/><path d="M180 78c5 6 4 14 0 16-4-2-5-10 0-16z" fill="#efe2c0"/><path d="M169 70h22l-3 28h-16zM180 70v28" fill="none" stroke="#1c100a" stroke-width="2"/><path d="M168 98h24v4h-24z" fill="#1c100a"/></svg>`})();
const TONNEAU=x=>`<g transform="translate(${x} 0)"><circle cx="50" cy="50" r="47" fill="#26130a"/><circle cx="50" cy="50" r="43" fill="#5f4531"/>${[14,26,38,50,62,74,86].map((v,i)=>{const d=Math.sqrt(Math.max(0,41*41-(v-50)**2));return `<path d="M${v} ${50-d}V${50+d}" stroke="#3b2010" stroke-width="1.800"/>`}).join('')}<circle cx="50" cy="50" r="43" fill="none" stroke="#4d4640" stroke-width="5"/><circle cx="50" cy="50" r="45.500" fill="none" stroke="#8b8278" stroke-width="1"/><path d="M12 44H88V58H12z" fill="#4a3424" stroke="#2c170d"/><circle cx="50" cy="78" r="4" fill="#8f7449"/><path d="M47 78h6v12h-6z" fill="#8f7449"/></g>`;
const SOL=`<svg class="sol" viewBox="0 0 360 112" aria-hidden="true"><path d="M0 92H360V112H0z" fill="#1a0f08"/>${TONNEAU(18)}${TONNEAU(130)}${TONNEAU(242)}<path d="M0 96H360" stroke="#000" stroke-opacity=".5" stroke-width="3"/></svg>`;
const ligne=(b,extra='')=>{const it=S.items[b.id];return `<button class="lig" data-id="${esc(b.id)}">${verre(b)}<div><b>${esc(b.nom)}</b><span>${esc([b.br||'Brasserie inconnue',nomPays(b.pays)].filter(Boolean).join(', '))}</span><span>${esc(STY[b.style]?.nom)}${it?.qty?`<br><span class="ok" style="display:inline">En cave</span>`:''}</span>${extra}</div><em>${b.abv||b.style==='sansalcool'?fr(b.abv)+'°':''}</em></button>`};
const etoiles=n=>`<span style="color:light-dark(#a8741d,#cfa255);font-size:17px" aria-label="${fr(n)} sur 5">${'★'.repeat(Math.floor(n))}${n%1?'½':''}</span>`;

/* ---------- vues ---------- */
let vue='menu',ong='cave',nouveau=null;
// Le bouton retour du téléphone revient à l'écran précédent
const etat=()=>({v:vue,ville,ong});
function aller(v,opt={}){vue=v;if(v==='bars')ville=opt.ville||'';if(opt.ong)ong=opt.ong;if(!opt.muet)try{history.pushState(etat(),'')}catch{}
 for(const s of ['menu','cave','catalogue','bars','bilan'])$(s).hidden=s!==v;for(const b of document.querySelectorAll('nav button'))b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');rendre();scrollTo(0,0)}
function rendre(){({menu:rMenu,cave:rCave,catalogue:rListe,bars:rBars,bilan:rBilan})[vue]()}
addEventListener('popstate',e=>{if(d.open){d.close();try{history.pushState(etat(),'')}catch{}return}const s=e.state||{v:'menu'};aller(s.v,{...s,muet:true})});
const entrees=()=>Object.entries(S.items).map(([id,it])=>({b:biere(id),it})).filter(e=>e.b);
const goutee=it=>it.rating||it.note||it.bues?.length;
function rCave(){
 const e=entrees(),c=e.filter(x=>x.it.qty>0).sort((a,b)=>b.it.date-a.it.date),g=e.filter(x=>goutee(x.it)).sort((a,b)=>(b.it.rating||0)-(a.it.rating||0)||b.it.date-a.it.date);
 $('cave-res').textContent=c.length?`${pl(c.length,'bière')} en cave, ${pl(g.length,'goûtée')}`:'Ta cave à bières numérique';
 $('seg-cave').textContent=`En cave (${c.length})`;$('seg-gout').textContent=`Goûtées (${g.length})`;
 $('seg-cave').setAttribute('aria-pressed',ong==='cave');$('seg-gout').setAttribute('aria-pressed',ong!=='cave');
 if(ong==='cave'){let h=c.length?'':`<div class="vid"><h2>Ta cave est vide</h2><p>Choisis une bière dans le catalogue, puis touche « Ajouter à ma cave ».</p></div>`;
  const total=Math.max(6,Math.ceil((c.length+1)/3)*3);
  h+=VOUTE+'<div class="niche">';
  for(let i=0;i<total;i+=3){const r=[c[i],c[i+1],c[i+2]];
   h+='<div class="rang">'+r.map((x,k)=>x?`<button class="place${nouveau===x.b.id?' pop':''}" data-id="${esc(x.b.id)}" aria-label="${esc(x.b.nom)}">${bouteille(x.b)}</button>`:`<button class="place vide" data-aller aria-label="Place libre, ajouter une bière">${i+k===c.length?'<i>ajouter une bière</i>':''}</button>`).join('')+'</div><div class="noms">'+r.map(x=>x?`<div><span>${esc(x.b.nom)}</span><button class="bue" data-bue="${esc(x.b.id)}" aria-label="J'ai bu ${esc(x.b.nom)}">Bue</button></div>`:'<div></div>').join('')+'</div>'}
  h+=SOL+'</div>';
  $('cave-corps').innerHTML=h;nouveau=null}
 else $('cave-corps').innerHTML=g.length?g.map(x=>`<div class="ligx">${ligne(x.b,(x.it.rating?etoiles(x.it.rating):'')+(x.it.note?`<q>${esc(x.it.note)}</q>`:''))}<button class="oter" data-oter="${esc(x.b.id)}" aria-label="Enlever ${esc(x.b.nom)} des bières goûtées">✕</button></div>`).join(''):`<div class="vid"><h2>Aucune bière goûtée</h2><p>Touche « Bue » sous une bouteille de ta cave, ou donne une note à une bière : elle apparaîtra ici.</p><button class="bt jaune" data-aller>Ouvrir le catalogue</button></div>`}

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

/* ---------- menu ---------- */
// Les bières bues, comptées au crayon comme sur un sous-bock
function batons(n){const m=Math.min(n,20);let s='',x=4;for(let i=0;i<m;i++){const g=i%5,d=(i*37%7-3)*.5;if(g===4){s+=`<path d="M${x-41} ${31+d}L${x+2} ${9-d}"/>`;x+=13}else{s+=`<path d="M${x+d} ${5+d}Q${x+1.500-d} 20 ${x-d*.8} ${36-d}"/>`;x+=10}}return `<svg class="batons" viewBox="0 0 ${Math.max(x,20)} 42" aria-hidden="true">${s}</svg>`}
const lino=(f,s='')=>`<span class="lino" aria-hidden="true" style="--i:url(img/${f}.webp);${s}"></span>`;
function rMenu(){const e=entrees(),c=e.filter(x=>x.it.qty>0).length,g=e.filter(x=>goutee(x.it)).length,b=lesBars();
 $('menu-corps').innerHTML=`<button class="m-cave" data-menu="cave">${lino('cave')}<b>Ma<br>cave</b><small>${c?pl(c,'bière')+' au frais':'encore vide'}</small></button>
 <button class="m-bars" data-menu="bars">${lino('enseigne')}<b>Bars</b><small>${b.length} adresses entre Quimper et Penmarch</small></button>
 <button class="m-cat" data-menu="catalogue">${lino('houblon')}<b>Catalogue</b><small>${fr(tous.length,0)} bières</small></button>
 <button class="m-bilan" data-menu="bilan"><span><b>Bilan</b><small>${g?pl(g,'bière goûtée','bières goûtées'):'rien au compteur'}</small></span>${g?batons(g):''}</button>`}

/* ---------- bars ---------- */
const ACT={flechettes:['Fléchettes','<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="3.500"/><path d="m11 13 9-9M17 4v3h3"/>'],billard:['Billard','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="4"/><path d="M11.500 8.500h1v3"/>'],matchs:['Matchs à la télé','<path d="M3 5h18v12H3zM8 21h8M12 17v4"/><circle cx="12" cy="11" r="3"/>'],concerts:['Concerts','<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>'],karaoke:['Karaoké','<circle cx="15" cy="8" r="5"/><path d="M11 11 4 20M12 4.500l6.500 6.500"/>'],societe:['Jeux de société','<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h0M15.500 8.500h0M12 12h0M8.500 15.500h0M15.500 15.500h0" stroke-width="3"/>'],babyfoot:['Baby-foot','<path d="M3 8h18v9H3zM1 12h22M8 8v9M16 8v9"/>'],flipper:['Flipper','<path d="M6 21V6a6 4 0 0 1 12 0v15zM9 17l3 1.500L15 17"/><circle cx="12" cy="9" r="2"/>'],bowling:['Bowling','<circle cx="9" cy="15" r="6"/><path d="M8 13h0M11 13h0M17 21c2-4 0-6 0-9s1-3 1-5a1.700 1.700 0 0 0-3.400 0"/>'],quiz:['Soirées quiz','<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-1 .5-1 1-1 2M12 17h0"/>'],terrasse:['Terrasse','<path d="M3 10a9 6 0 0 1 18 0zM12 10v11M8 21h8"/>'],manger:['On peut y manger','<path d="M7 3v8M4.500 3v5a2.500 2.500 0 0 0 5 0V3M7 11v10M17 21V3c-3 2-3 7-3 10h3"/>']};
/* ---------- bars : favoris, distance, photos, Pilier d'or ---------- */
const ACT_AUTRE='<circle cx="12" cy="12" r="9"/><path d="m12 7 1.500 3.500 3.700.300-2.800 2.400.900 3.600L12 14.800l-3.300 2 .900-3.600-2.800-2.400 3.700-.300z"/>',CHOPE='<path d="M5 9h10v11H5zM15 12h4v5h-4M5 9a3 3 0 0 1 3-5 4 4 0 0 1 6 1 2.600 2.600 0 0 1 1 4M8.500 12.500v4M11.500 12.500v4"/>',ETOILE='<path d="m12 3 2.700 5.800 6.300.700-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.700z"/>';
// Une activité libre s'écrit « x:Pétanque »
const actNom=a=>ACT[a]?.[0]||(a.startsWith('x:')?a.slice(2):''),actPicto=a=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ACT[a]?.[1]||ACT_AUTRE}</svg>`;
const actOk=a=>typeof a==='string'&&(ACT[a]||/^x:.{1,40}$/.test(a));
function changerBar(id,o){if(ajouteBar(id))Object.assign(S.bars.custom[id],o);else S.bars.infos[id]={...S.bars.infos[id],...o};sauver()}
const estFavori=id=>S.bars.favoris.includes(id);
function favori(id){const f=S.bars.favoris,i=f.indexOf(id);i<0?f.push(id):f.splice(i,1);sauver();toast(i<0?'Ajouté à tes favoris':'Enlevé de tes favoris')}
const btFavori=(id,nom,cl='')=>`<button class="fav ${cl}" data-fav="${esc(id)}" aria-pressed="${estFavori(id)}" aria-label="${estFavori(id)?'Enlever':'Ajouter'} ${esc(nom)} ${estFavori(id)?'des':'aux'} favoris"><svg viewBox="0 0 24 24" aria-hidden="true">${ETOILE}</svg></button>`;

let pos=null,posRefus=false,posT=0;
function localiser(force){if(!navigator.geolocation){posRefus=true;return}if(!force&&(posRefus||Date.now()-posT<120000))return;posT=Date.now();
 navigator.geolocation.getCurrentPosition(p=>{pos=[p.coords.latitude,p.coords.longitude];posRefus=false;majDistances();situer()},e=>{posRefus=true;posT=0;if(force)toast(e.code===1?'Autorise la position pour ce site dans les réglages du téléphone, puis réessaie.':'Position introuvable pour le moment. Réessaie dehors ou active le GPS.');if(vue==='bars'&&ville&&!d.open)rBars()},{maximumAge:120000,timeout:12000})}
const cleAdr=b=>[b.adr,b.v].join('|');
function ouEst(b){const o=BARS.find(x=>x.id===b.id);if(o?.p&&(b.adr||'')===(o.adr||'')&&b.v===o.v)return o.p;const g=S.geo[b.id];return g?.q===cleAdr(b)?g.p:undefined}
function km(b){const p=ouEst(b);if(!pos||!p)return null;const r=Math.PI/180,a=Math.sin((p[0]-pos[0])*r/2)**2+Math.cos(pos[0]*r)*Math.cos(p[0]*r)*Math.sin((p[1]-pos[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(a))}
const txtKm=b=>{const k=km(b);return k===null?'':k<.1?'moins de 0,1 km':fr(k,k<10?1:0)+' km'};
function majDistances(){for(const e of document.querySelectorAll('[data-km]')){const b=leBar(e.dataset.km);e.textContent=b?txtKm(b):''}const x=$('b-pos');if(x)x.hidden=!!pos}
// Position des bars sans coordonnées : service public d'adresses, une seule fois par bar
const INSEE={Quimper:'29232','Bénodet':'29006',Fouesnant:'29058',Penmarch:'29158'};let situant=false;
async function situer(){if(situant||!navigator.onLine)return;situant=true;let n=0;
 try{for(const b of lesBars()){if(ouEst(b)!==undefined||!b.adr||ville&&b.v!==ville)continue;
  const q=b.adr.split(',')[0],r=await fetch('https://data.geopf.fr/geocodage/search?limit=1&q='+encodeURIComponent(INSEE[b.v]?q:q+' '+b.v)+(INSEE[b.v]?'&citycode='+INSEE[b.v]:''));if(!r.ok)break;
  const f=(await r.json()).features?.[0],c=f?.geometry?.coordinates,ok=c&&f.properties.score>.5&&['housenumber','street'].includes(f.properties.type);S.geo[b.id]={q:cleAdr(b),p:ok?[c[1],c[0]]:null};n++;majDistances();await new Promise(r=>setTimeout(r,60))}}catch{}
 situant=false;if(n)sauver()}

// Les photos ont chacune leur case de stockage, pour ne pas alourdir le reste
const kv=async(mode,f)=>{const b=await bdd;if(!b)throw Error('stockage');return new Promise((ok,non)=>{const t=b.transaction('kv',mode),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>non(t.error)})};
const lirePhoto=id=>kv('readonly',s=>s.get('photo:'+id)),poserFichier=(id,x)=>kv('readwrite',s=>s.put(x,'photo:'+id)),oterFichier=id=>kv('readwrite',s=>s.delete('photo:'+id)).catch(()=>{});
async function reduire(f,max=1280){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}finally{URL.revokeObjectURL(u)}}
const neuf=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const album=id=>S.bars.photos[id]||[],pilier=id=>S.bars.piliers[id];
function chargerPhotos(){for(const i of d.querySelectorAll('img[data-ph]'))lirePhoto(i.dataset.ph).then(x=>{if(x)i.src=x;else i.alt='Photo introuvable'}).catch(()=>{i.alt='Photo introuvable'})}
async function ajouterPhotos(id,fichiers){let n=0;toast('Ajout en cours…');for(const f of fichiers)try{const p=neuf();await poserFichier(p,await reduire(f));(S.bars.photos[id]??=[]).push(p);n++}catch{}
 sauver();navigator.storage?.persist?.();toast(n===fichiers.length?pl(n,'photo ajoutée','photos ajoutées'):'Une photo n’a pas pu être ajoutée. Le téléphone est peut-être plein.');if(d.dataset.bar===id)resterBar(id)}
async function photoPilier(id,f){try{const p=neuf();await poserFichier(p,await reduire(f,900));const v=pilier(id);if(v?.p)oterFichier(v.p);S.bars.piliers[id]={nom:v?.nom||'',p};sauver();toast('Le Pilier d’or est en place');if(d.dataset.bar===id)resterBar(id)}catch{toast('Cette photo ne peut pas être ajoutée. Essaie avec une autre.')}}
const resterBar=id=>{const y=d.scrollTop;ficheBar(id);d.scrollTop=y};
const ouvrirFichier=(id,txt,plusieurs)=>`<label class="bt sec ajph">${txt}<input type="file" accept="image/*" data-pour="${id}"${plusieurs?' multiple':''}></label>`;
function voirPhoto(bar,p){const or=pilier(bar)?.p===p;montrer(`<div class="corps"><button class="bt sec" data-bar="${esc(bar)}" style="width:auto;justify-self:start">Retour au bar</button><img class="grande" data-ph="${esc(p)}" alt="Photo prise au bar ${esc(leBar(bar)?.nom)}"><button class="bt sup" data-phsuppr="${esc(p)}" data-phbar="${esc(bar)}">${or?'Enlever cette photo du Pilier d’or':'Supprimer cette photo'}</button></div>`);chargerPhotos();d.scrollTop=0}
function supprPhoto(bar,p){if(pilier(bar)?.p===p)delete S.bars.piliers[bar];else S.bars.photos[bar]=album(bar).filter(x=>x!==p);oterFichier(p);sauver();toast('Photo supprimée');ficheBar(bar)}
const toutesPhotos=b=>[...Object.values(b.photos).flat(),...Object.values(b.piliers).map(x=>x.p)].filter(Boolean);

// Ajouts directs depuis la fiche du bar
function ajoutPression(id){$('zone-p').innerHTML='<div class="form"><label>Quelle bière ?<input id="fp-q" autocomplete="off" placeholder="Tape son nom"></label><div class="sugg" id="fp-s"></div></div>';$('fp-q').focus()}
function ajoutActivite(id){const b=leBar(id);$('zone-a').innerHTML=`<div class="tags">${Object.keys(ACT).filter(a=>!b.act.includes(a)).map(a=>`<button data-actplus="${a}">${actPicto(a)}${ACT[a][0]}</button>`).join('')}</div><form class="form" id="fa" style="margin-top:12px"><label>Autre activité<input id="fa-t" maxlength="40" placeholder="Pétanque, blind test…"></label><button class="bt">Ajouter cette activité</button></form>`}
function plusActivite(id,a){const b=leBar(id);if(!actOk(a)||b.act.some(x=>plat(actNom(x))===plat(actNom(a)))){toast('Cette activité y est déjà');return}changerBar(id,{act:[...b.act,a]});toast(actNom(a)+' : ajouté');resterBar(id)}
function plusPression(id,x){const b=leBar(id);if(b.bi.some(y=>x[1]&&y[1]===x[1]||plat(y[0])===plat(x[0]))){toast('Cette bière y est déjà');return}changerBar(id,{bi:[...b.bi,x]});toast(x[0]+' : ajoutée');resterBar(id)}

let ville='',filtreBar='',retourBar='',futs=[];
const ajouteBar=id=>S.bars.custom[id];
function leBar(id){const o=ajouteBar(id)||BARS.find(b=>b.id===id);return o&&{act:[],bi:[],...o,...S.bars.infos[id],perso:!!S.bars.infos[id]||!!ajouteBar(id)}}
const lesBars=()=>[...BARS.map(b=>b.id),...Object.keys(S.bars.custom)].map(leBar);
const villes=l=>[...new Set(l.map(b=>b.v))];
const aPression=b=>b.bi.length||b.lib;
const triBar=n=>n.replace(/^(Le|La|Les|L'|Au) ?/,'');
function rBars(){const l=lesBars();
 if(!ville){$('bars-titre').textContent='Bars';$('bars-sous').textContent='De Quimper à la pointe';
  $('bars-corps').innerHTML=`<div class="villes">${villes(l).map(v=>`<button data-ville="${esc(v)}">${lino({Quimper:'quimper','Bénodet':'benodet',Fouesnant:'fouesnant',Penmarch:'penmarch'}[v]||'ville')}<span><b>${esc(v)}</b><small>${pl(l.filter(b=>b.v===v).length,'bar')}</small></span></button>`).join('')}</div>`
   +`<div class="bas">${l.some(b=>b.perso)?'<button class="bt sec" id="b-partage">Envoyer mes ajouts de bars</button>':''}<button class="bt" id="b-bar">Ajouter un bar oublié</button><p>Listes établies en décembre 2026 avec OpenStreetMap (© contributeurs OpenStreetMap, licence ODbL), les offices de tourisme et des annuaires. Un bar a pu fermer ou changer depuis.</p></div>`;return}
 const m=l.filter(b=>b.v===ville).sort((a,b)=>estFavori(b.id)-estFavori(a.id)||triBar(a.nom).localeCompare(triBar(b.nom),'fr'));
 const f=[['','Tous'],...(m.some(aPression)?[['pression','Pressions connues']]:[]),...Object.entries(ACT).filter(([k])=>m.some(b=>b.act.includes(k))).map(([k,a])=>[k,a[0]])];if(!f.some(x=>x[0]===filtreBar))filtreBar='';
 const vus=m.filter(b=>!filtreBar||(filtreBar==='pression'?aPression(b):b.act.includes(filtreBar)));
 $('bars-titre').textContent=ville;$('bars-sous').textContent=pl(vus.length,'bar');
 $('bars-corps').innerHTML=`<button class="retour" data-villes>Toutes les villes</button><div class="puces">${f.map(([k,n])=>`<button data-fb="${k}" aria-pressed="${k===filtreBar}">${n}</button>`).join('')}</div>`
  +`<button class="bt sec" id="b-pos" style="margin-bottom:12px"${posRefus&&!pos?'':' hidden'}>Afficher les distances</button>`
  +(vus.map(b=>{const jeux=b.act.filter(a=>a!=='terrasse'&&a!=='manger'&&actNom(a)),noms=[...(aPression(b)?['Pressions connues']:[]),...jeux.map(actNom)];return `<div class="barx"><button class="bar" data-bar="${esc(b.id)}"><b>${esc(b.nom)}</b><span>${esc(b.adr||'Adresse à compléter')}</span><span class="pied"><span class="pictos"${noms.length?` role="img" aria-label="${esc(noms.join(', '))}"`:''}>${aPression(b)?`<svg viewBox="0 0 24 24" aria-hidden="true">${CHOPE}</svg>`:''}${jeux.map(actPicto).join('')}</span><small data-km="${esc(b.id)}">${txtKm(b)}</small></span></button>${btFavori(b.id,b.nom)}</div>`}).join('')||'<div class="vid"><h2>Aucun bar</h2><p>Aucun bar connu avec ce filtre pour le moment.</p></div>')
  +`<div class="bas"><button class="bt" id="b-bar">Ajouter un bar oublié</button></div>`;localiser();if(pos)situer()}
function ficheBar(id){const b=leBar(id);if(!b)return;ouvert=null;retourBar='';const act=b.act.filter(actNom),pi=pilier(id),info=S.bars.infos[id];
 const pression=(b.lib?`<p class="acompl">${esc(b.lib)}.</p>`:'')
  +b.bi.map(([n,k])=>{const x=k&&biere(k);return x?ligne(x):`<div class="libre"><div>${esc(n)}<small>Pas de fiche précise dans le catalogue</small></div></div>`}).join('')
  +(b.bi.length?`<p class="src" style="margin-top:8px">${info?.bi||ajouteBar(id)?'Liste complétée par toi.':`Relevé ${b.date?'de '+esc(b.date):'non daté'}, les fûts ont pu changer.`}</p>`:b.lib?'':'<p class="acompl">À compléter : aucune source ne donne les pressions de ce bar.</p>');
 montrer(`<div class="une lieu"><h2>${esc(b.nom)}</h2><p>${esc([b.adr,b.v].filter(Boolean).join(', '))}</p><p data-km="${esc(id)}">${txtKm(b)}</p>${btFavori(id,b.nom,'large')}</div><div class="corps">
 ${b.doute&&!info?'<p class="acompl">Adresse trouvée dans une source ancienne ou incomplète : vérifie que le bar est toujours ouvert.</p>':''}${b.note?`<p>${esc(b.note)}</p>`:''}
 <div><h3>À la pression</h3>${pression}<div id="zone-p"><button class="bt sec plus" data-pplus>+ Ajouter une pression</button></div></div>
 <div><h3>Sur place</h3>${act.length?`<ul class="acts">${act.map(a=>`<li>${actPicto(a)}${esc(actNom(a))}</li>`).join('')}</ul>${info?.act||ajouteBar(id)?'':'<p class="src" style="margin-top:8px">Il peut y avoir d’autres activités non signalées.</p>'}`:'<p class="acompl">À compléter : aucune activité signalée.</p>'}<div id="zone-a"><button class="bt sec plus" data-aplus>+ Ajouter une activité</button></div></div>
 <div class="pilier"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16M4 18 3 7l5 4 4-7 4 7 5-4-1 11"/></svg><h3>Le Pilier d'or</h3>${pi?`<button class="cadre" data-voir="${esc(pi.p)}"><img data-ph="${esc(pi.p)}" alt="Le Pilier d'or du bar"></button><input id="pi-nom" maxlength="40" value="${esc(pi.nom)}" placeholder="Son nom ou son surnom" aria-label="Nom du Pilier d'or">`:'<div class="cadre videp">?</div><p>Qui mérite sa place au comptoir ?</p>'}${ouvrirFichier('pilier',pi?'Changer la photo':'Ajouter sa photo')}<small>Demande-lui son accord. La photo reste sur ton téléphone.</small></div>
 <div><h3>Mes photos</h3>${album(id).length?`<div class="album">${album(id).map(p=>`<button data-voir="${esc(p)}"><img data-ph="${esc(p)}" alt="Photo du bar"></button>`).join('')}</div>`:''}${ouvrirFichier('album','+ Ajouter des photos',1)}</div>
 ${b.h?`<div><h3>Horaires</h3><p style="white-space:pre-line">${esc(b.h)}</p></div>`:''}
 <div class="form"><a class="bt lienb" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent([b.nom,b.adr,b.v].filter(Boolean).join(', '))}" target="_blank" rel="noopener">Itinéraire</a>${b.tel?`<a class="bt sec lienb" href="tel:${esc(b.tel.replace(/[^\d+]/g,''))}">Appeler le ${esc(b.tel)}</a>`:''}<button class="bt sec" data-barmodif="${esc(id)}">Compléter ou corriger ce bar</button>${ajouteBar(id)?`<button class="bt sup" data-barsuppr="${esc(id)}">Supprimer ce bar</button>`:info?`<button class="bt sup" data-barorigine="${esc(id)}">Annuler mes modifications</button>`:''}</div>
 ${b.src?`<p class="src">Sources : ${esc(b.src.join(', '))}.</p>`:''}</div>`);d.dataset.bar=id;chargerPhotos();d.scrollTop=0}
const rFuts=()=>{$('futs').innerHTML=futs.map(([n],i)=>`<div class="fut"><span>${esc(n)}</span><button type="button" data-futoter="${i}" aria-label="Enlever ${esc(n)}">✕</button></div>`).join('')};
function formBar(id){const b=id?leBar(id):{nom:'',adr:'',v:ville||BARS[0].v,tel:'',h:'',note:'',act:[],bi:[]};futs=b.bi.map(x=>[...x]);ouvert=null;
 montrer(`<form class="corps form" id="fb" data-id="${esc(id||'')}"><h2 style="font-size:25px;padding-right:56px">${id?'Compléter '+esc(b.nom):'Ajouter un bar'}</h2>
 <label>Nom du bar<input name="nom" id="fb-nom" required maxlength="80" value="${esc(b.nom)}"></label><label>Ville<input name="v" id="fb-v" required maxlength="60" list="fb-villes" value="${esc(b.v)}"></label><datalist id="fb-villes">${villes(lesBars()).map(v=>`<option value="${esc(v)}">`).join('')}</datalist><label>Adresse<input name="adr" id="fb-adr" maxlength="120" value="${esc(b.adr)}"></label>
 <h3>À la pression</h3><div id="futs"></div><label>Ajouter une bière<input id="fb-q" autocomplete="off" placeholder="Tape son nom"></label><div class="sugg" id="fb-s"></div>
 <h3>Sur place</h3><div class="coche">${Object.entries(ACT).map(([k,a])=>`<label><input type="checkbox" name="act" value="${k}"${b.act.includes(k)?' checked':''}>${a[0]}</label>`).join('')}${b.act.filter(a=>!ACT[a]).map(a=>`<label><input type="checkbox" name="act" value="${esc(a)}" checked>${esc(actNom(a))}</label>`).join('')}</div>
 <label>Horaires<textarea name="h" id="fb-h" maxlength="300" style="min-height:76px">${esc(b.h)}</textarea></label><label>Téléphone<input name="tel" id="fb-tel" inputmode="tel" maxlength="20" value="${esc(b.tel)}"></label><label>Remarque<textarea name="note" id="fb-note" maxlength="500" style="min-height:76px">${esc(b.note)}</textarea></label>
 <button class="bt">Enregistrer le bar</button></form>`);rFuts();d.scrollTop=0}
function suggerer(txt,ici){const Z=$(ici);const q=plat(txt),m=q.split(' ').filter(Boolean);if(!m.length){Z.innerHTML='';return}
 const l=tous.filter(b=>m.every(x=>b.cle.includes(x))).sort((a,b)=>(b.cn.startsWith(q)-a.cn.startsWith(q))||a.src-b.src).slice(0,6);
 Z.innerHTML=l.map(b=>`<button type="button" data-futplus="${esc(b.id)}">${esc(b.nom)} <small>${esc(b.br)}</small></button>`).join('')+`<button type="button" data-futlibre>Ajouter « ${esc(txt.trim())} » tel quel</button>`}
function garderBar(f){const v=new FormData(f),t=k=>String(v.get(k)||'').trim(),o={nom:t('nom'),v:t('v'),adr:t('adr'),tel:t('tel'),h:t('h'),note:t('note'),act:v.getAll('act'),bi:futs};if(!o.nom||!o.v)return;
 let id=f.dataset.id;if(!id){id='monbar'+Date.now().toString(36);S.bars.custom[id]={id,...o}}else if(ajouteBar(id))Object.assign(S.bars.custom[id],o);else S.bars.infos[id]=o;sauver();toast('Bar enregistré');ficheBar(id)}
async function partagerBars(){const t='Mes ajouts de bars Beer2.0\n\n'+lesBars().filter(b=>b.perso).map(b=>`${b.nom} (${[b.adr,b.v].filter(Boolean).join(', ')})\nPressions : ${b.bi.map(x=>x[0]).join(', ')||'à compléter'}\nSur place : ${b.act.map(actNom).filter(Boolean).join(', ')||'à compléter'}${b.h?'\nHoraires : '+b.h.replace(/\n/g,' / '):''}${b.tel?'\nTéléphone : '+b.tel:''}${b.note?'\nRemarque : '+b.note:''}`).join('\n\n');
 if(navigator.share)try{await navigator.share({text:t});return}catch(x){if(x.name==='AbortError')return}
 try{await navigator.clipboard.writeText(t);toast('Texte copié, colle-le où tu veux')}catch{toast('Le partage ne marche pas sur ce navigateur')}}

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
const SRC={0:'Fiche écrite pour Beer2.0. Le degré peut varier selon le pays et l’année.',1:'Source : Open Beer Database, une base libre qui date de 2010. Certaines infos ont pu changer.',2:'Source : beer.db, base libre du domaine public. Certaines infos ont pu changer.',3:'Source : Open Food Facts, base remplie par des bénévoles.',9:'Bière ajoutée par toi.'};
const d=$('dlg');let ouvert=null;
function item(id){if(tmp.has(id)&&!S.custom[id]){S.custom[id]=tmp.get(id);indexer()}return S.items[id]??={qty:0,rating:0,note:'',bues:[],date:Date.now()}}
function menage(id){const i=S.items[id];if(i&&!i.qty&&!goutee(i))delete S.items[id]}
function montrer(html){const deja=d.open;d.innerHTML=`<div class="fx"><button data-fermer aria-label="Fermer">✕</button></div>`+html;if(!deja)d.showModal();document.documentElement.style.overflow='hidden'}
d.addEventListener('close',()=>{document.documentElement.style.overflow='';ouvert=null;retourBar='';delete d.dataset.bar;vue==='catalogue'?rListe2():rendre()});
function rListe2(){for(const el of document.querySelectorAll('#liste .lig,#off .lig')){const b=biere(el.dataset.id);if(b)el.outerHTML=ligne(b);else el.remove()}}
d.addEventListener('click',e=>{if(e.target===d)d.close()});
function fiche(id,bar=''){const b=biere(id);if(!b)return;ouvert=id;retourBar=bar||'';delete d.dataset.bar;const it=S.items[id]||{qty:0,rating:0,note:'',bues:[]},s=STY[b.style]||STY.inconnu;
 const infos=[['Brasserie',b.br],['Ville',b.ville],['Pays',nomPays(b.pays)],['Style',s.nom],['Famille',FAM[s.fam]],['Alcool',b.abv||b.style==='sansalcool'?fr(b.abv,2)+' %':''],['Contenance',b.cont],['Code-barres',b.code]];
 montrer(`<div class="une biere"><div id="hero">${hero(b)}</div><div><h2>${esc(b.nom)}</h2><p>${esc([b.br,b.ville,nomPays(b.pays)].filter(Boolean).join(', '))}</p>${b.abv||b.style==='sansalcool'?`<p class="deg">${fr(b.abv)}° d'alcool</p>`:''}<p class="robe">${verre(b)}${esc(s.nom)}</p></div></div>
 <div class="corps">${retourBar?`<button class="bt sec" data-bar="${esc(retourBar)}">Retour au bar ${esc(leBar(retourBar)?.nom)}</button>`:''}<div class="actions" id="act">${actions(id)}</div>
 <div><h3>Mon avis</h3><div class="nl"><div class="note"><span>★★★★★</span><span class="p" id="np" style="width:${it.rating*20}%">★★★★★</span><input id="nr" type="range" min="0" max="5" step="0.5" value="${it.rating}" aria-label="Note sur 5"></div><b id="nt">${it.rating?fr(it.rating)+'/5':'Pas notée'}</b></div>
 <textarea id="nn" maxlength="2000" aria-label="Mon commentaire" placeholder="Goût, occasion, avec qui, où l'acheter…">${esc(it.note)}</textarea>
 <p class="src" id="bues">${txtBues(it)}</p></div>
 ${b.desc?`<div><h3>La bière</h3><p>${esc(b.desc)}${/[.!?»]$/.test(b.desc)?'':'.'}</p></div>`:''}
 <div><h3>Infos</h3><dl>${infos.map(([k,v])=>`<dt>${k}</dt><dd>${v?esc(v):'Non renseigné'}</dd>`).filter((x,i)=>infos[i][1]||i<6).join('')}</dl></div>
 ${s.gout?`<div><h3>Bien la déguster</h3><dl><dt>Goût du style</dt><dd>${esc(s.gout)}</dd><dt>Température</dt><dd>${esc(s.temp)}</dd><dt>Verre</dt><dd>${esc(s.verre)}</dd><dt>Avec</dt><dd>${esc(s.accords)}</dd></dl></div>`:''}
 <p class="src">${SRC[b.src]||''}${b.modif?' Fiche modifiée par toi.':''}</p>
 <div class="form"><button class="bt sec" data-modif="${esc(id)}">Corriger ou compléter la fiche</button>${b.src===9?`<button class="bt sup" data-suppr="${esc(id)}">Supprimer cette bière</button>`:b.modif?`<button class="bt sup" data-origine="${esc(id)}">Revenir à la fiche d'origine</button>`:''}</div></div>`);
 d.scrollTop=0}
const txtBues=it=>it.bues?.length?`${pl(it.bues.length,'dégustation')}, la dernière le ${new Date(it.bues.at(-1)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}`:'';
const actions=id=>S.items[id]?.qty>0?`<p class="encave">Dans ta cave</p><button class="bt jaune" data-bue="${esc(id)}">Je l'ai bue</button><button class="bt sec" data-retirer="${esc(id)}">Retirer de ma cave</button>`:`<button class="bt" data-ajouter="${esc(id)}">Ajouter à ma cave</button>`;
const hero=b=>b.photo||b.img?`<img src="${esc(b.photo||b.img)}" alt="${esc(b.nom)}">`:bouteille(b);
d.addEventListener('input',e=>{if(e.target.id==='nr'){const v=+e.target.value;$('np').style.width=v*20+'%';$('nt').textContent=v?fr(v)+'/5':'Pas notée';item(ouvert).rating=v}
 else if(e.target.id==='nn')item(ouvert).note=e.target.value;else return;clearTimeout(d.t);const id=ouvert;d.t=setTimeout(()=>{sauver()},300)});
d.addEventListener('close',()=>{for(const id in S.items)menage(id);sauver()});

/* ---------- cave et dégustations ---------- */
function annulable(id,texte,fait){const avant=S.items[id]?structuredClone(S.items[id]):null;fait();sauver();if(d.open)d.close();else rendre();toast(texte,()=>{if(avant)S.items[id]=avant;else delete S.items[id];sauver();rendre()})}
function ajouter(id){const it=item(id);it.qty=1;it.date=Date.now();nouveau=id;sauver();navigator.storage?.persist?.();$('act').innerHTML=actions(id);toast('Ajoutée à ta cave')}
const boire=id=>annulable(id,'Santé ! Elle est dans « Goûtées ».',()=>{const it=item(id);it.qty=0;(it.bues??=[]).push(Date.now())});
const retirer=id=>annulable(id,'Retirée de ta cave',()=>{item(id).qty=0;menage(id)});
const oter=id=>annulable(id,'Enlevée de tes bières goûtées',()=>{const it=item(id);it.rating=0;it.note='';it.bues=[];menage(id)});

/* ---------- formulaire ---------- */
let photo='';
function form(id){const b=id?biere(id):{nom:$('q').value.trim().replace(/^\d+$/,''),pays:'FR',style:'blonde',abv:''};photo=b.photo||'';
 const pays=[...new Set(tous.map(x=>x.pays).filter(Boolean))].map(c=>[c,nomPays(c)]).sort((x,y)=>x[1].localeCompare(y[1],'fr'));
 const op=(l,v)=>l.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${esc(n)}</option>`).join('');
 ouvert=null;
 montrer(`<form class="corps form" id="fm" data-id="${esc(id||'')}"><h2 style="font-size:25px;padding-right:56px">${id?'Modifier la fiche':'Ajouter une bière'}</h2>
 <label>Nom de la bière<input name="nom" required maxlength="80" value="${esc(b.nom)}"></label>
 <label>Brasserie<input name="br" maxlength="80" value="${esc(b.br)}"></label>
 <div class="duo"><label>Ville<input name="ville" maxlength="60" value="${esc(b.ville)}"></label><label>Pays<select name="pays"><option value="">Inconnu</option>${op(pays,b.pays)}</select></label></div>
 <label>Style<select name="style">${op(Object.entries(STY).map(([k,s])=>[k,s.nom]).sort((x,y)=>x[1].localeCompare(y[1],'fr')),b.style)}</select></label>
 <label>Alcool (%)<input name="abv" inputmode="decimal" value="${b.abv?fr(b.abv,2):''}"></label>
 <label>Description<textarea name="desc" maxlength="1000">${esc(b.desc)}</textarea></label>
 <label>Photo<input type="file" id="ph" accept="image/*"></label><img id="phv" alt="" style="max-height:160px;border-radius:12px;justify-self:start" ${photo?`src="${esc(photo)}"`:'hidden'}>
 <button class="bt">${id?'Enregistrer':'Ajouter la bière'}</button></form>`);d.scrollTop=0}
d.addEventListener('change',async e=>{if(e.target.id!=='ph'||!e.target.files[0])return;try{const u=URL.createObjectURL(e.target.files[0]),i=new Image();i.src=u;await i.decode();const k=Math.min(1,640/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8);URL.revokeObjectURL(u);$('phv').src=photo;$('phv').hidden=false}catch{toast('Cette photo ne peut pas être lue. Essaie avec une autre.')}});
d.addEventListener('input',e=>{if(e.target.id==='fb-q')suggerer(e.target.value,'fb-s');else if(e.target.id==='fp-q')suggerer(e.target.value,'fp-s');else if(e.target.id==='pi-nom'){const v=pilier(d.dataset.bar);if(v){v.nom=e.target.value.trim();clearTimeout(d.t);d.t=setTimeout(sauver,300)}}});
d.addEventListener('change',e=>{const t=e.target,id=d.dataset.bar;if(!t.dataset.pour||!t.files.length||!id)return;t.dataset.pour==='pilier'?photoPilier(id,t.files[0]):ajouterPhotos(id,[...t.files])});
d.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='fa'){const v=$('fa-t').value.trim();if(v)plusActivite(d.dataset.bar,(Object.entries(ACT).find(([,a])=>plat(a[0])===plat(v))||['x:'+v])[0]);return}if(e.target.id==='fb'){garderBar(e.target);return}const f=e.target,v=Object.fromEntries(new FormData(f)),num=x=>Math.max(0,parseFloat(String(x).replace(',','.'))||0);
 const o={nom:v.nom.trim(),br:v.br.trim(),ville:v.ville.trim(),pays:v.pays,style:v.style,abv:Math.min(num(v.abv),70),desc:v.desc.trim(),...(photo?{photo}:{})};if(!o.nom)return;
 let id=f.dataset.id;if(!id){id='moi'+Date.now().toString(36);S.custom[id]={id,src:9,...o}}else if(S.custom[id]?.src===9)Object.assign(S.custom[id],o);else{if(tmp.has(id)&&!S.custom[id])S.custom[id]=tmp.get(id);S.edits[id]=o}
 indexer();sauver();toast(f.dataset.id?'Fiche enregistrée':'Bière ajoutée au catalogue');if(vue==='catalogue')rListe(true);fiche(id)});

/* ---------- bilan ---------- */
function rBilan(){const e=entrees(),c=e.filter(x=>x.it.qty>0),g=e.filter(x=>goutee(x.it)),n=e.filter(x=>x.it.rating);
 const compte=f=>Object.entries(e.reduce((o,x)=>{const k=f(x.b);if(k)o[k]=(o[k]||0)+1;return o},{})).sort((a,b)=>b[1]-a[1]);
 const barres=l=>l.slice(0,8).map(([k,v])=>`<div class="barre"><span>${esc(k)}</span><i style="width:${v/l[0][1]*100}%"></i><b>${v}</b></div>`).join('');
 const pays=compte(b=>nomPays(b.pays)),fams=compte(b=>FAM[STY[b.style]?.fam]),top=[...n].sort((a,b)=>b.it.rating-a.it.rating).slice(0,5);
 $('bilan-corps').innerHTML=`<div class="gros"><div><b>${c.length}</b><span>bières en cave</span></div><div><b>${g.length}</b><span>bières goûtées</span></div><div><b>${n.length?fr(n.reduce((s,x)=>s+x.it.rating,0)/n.length):'?'}</b><span>note moyenne sur 5</span></div><div><b>${pays.length}</b><span>pays représentés</span></div></div>
 ${top.length?`<div class="bloc"><h2>Tes mieux notées</h2>${top.map(x=>ligne(x.b,etoiles(x.it.rating))).join('')}</div>`:''}
 ${pays.length?`<div class="bloc"><h2>Pays</h2>${barres(pays)}</div><div class="bloc"><h2>Familles</h2>${barres(fams)}</div>`:'<div class="bloc"><p>Range ou note une première bière pour voir tes pays et tes styles préférés.</p></div>'}
 <div class="bloc"><h2>Sauvegarde</h2><p>Ta cave est enregistrée uniquement sur ce téléphone. Garde une copie de temps en temps pour ne pas la perdre.</p><div class="bas"><button class="bt" id="exp">Sauvegarder ma cave</button><button class="bt sec" id="rest">Restaurer une sauvegarde</button></div></div>
 <div class="bloc"><h2>Le catalogue</h2><p>${fr(tous.length,0)} bières de ${new Set(tous.map(b=>b.pays)).size} pays. Données : fiches Beer2.0, <a href="https://github.com/brewdega/open-beer-database-dumps">Open Beer Database</a> (licence ODbL), <a href="https://github.com/openbeer">beer.db</a> (domaine public) et <a href="https://world.openfoodfacts.org">Open Food Facts</a> (licence ODbL). Bars : <a href="https://www.openstreetmap.org/copyright">© contributeurs OpenStreetMap</a> (licence ODbL). Distances à vol d'oiseau, adresses situées avec la Géoplateforme de l'IGN.</p></div>
 <div class="bloc"><p class="src">Réservé aux adultes. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p></div>`}
async function exporter(){if(self!==top){toast('La sauvegarde marche dans la version installée sur ton téléphone.');return}
 const j=new Date(),nom=`beer2.0-${j.getFullYear()}-${String(j.getMonth()+1).padStart(2,'0')}-${String(j.getDate()).padStart(2,'0')}.json`,ph={};for(const p of toutesPhotos(S.bars))try{ph[p]=await lirePhoto(p)}catch{}
 const f=new File([JSON.stringify({appli:'Beer2.0',...S,fichiers:ph})],nom,{type:'application/json'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);toast('Sauvegarde créée')}
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let n;try{n=JSON.parse(await f.text());if(!['Beer2.0','MyBeerCave'].includes(n.appli)||!n.items)throw 0}catch{toast('Ce fichier n’est pas une sauvegarde Beer2.0.');return}
 montrer(`<div class="corps"><h2 style="font-size:25px;padding-right:56px">Restaurer cette sauvegarde ?</h2><p>Elle contient ${pl(Object.keys(n.items).length,'bière')}. Ta cave actuelle (${pl(entrees().length,'bière')}) sera remplacée.</p><button class="bt" id="oui">Remplacer ma cave</button><button class="bt sec" data-fermer>Annuler</button></div>`);
 $('oui').onclick=()=>{S={v:1,items:{},custom:{},edits:{},photos:{},bars:{custom:{},infos:{},favoris:[],photos:{},piliers:{}},geo:{}};
  const nb=(b,id)=>({...Object.fromEntries(['nom','v','adr','tel','h','note'].filter(k=>id||b?.[k]!==undefined).map(k=>[k,String(b?.[k]||'')])),...(id||Array.isArray(b?.act)?{act:(b.act||[]).filter(actOk)}:{}),...(id||Array.isArray(b?.bi)?{bi:(b.bi||[]).filter(Array.isArray).map(x=>x.slice(0,2).map(String))}:{}),...(id?{id}:{})});
  const okPh=p=>/^[a-z0-9]+$/.test(p)&&/^data:image\/jpeg;base64,/.test(n.fichiers?.[p]||''),nv=n.bars||{};S.bars.favoris=(Array.isArray(nv.favoris)?nv.favoris:[]).map(String);
  for(const [k,l] of Object.entries(nv.photos||{}))S.bars.photos[k]=(Array.isArray(l)?l:[]).filter(okPh);for(const [k,v] of Object.entries(nv.piliers||{}))if(okPh(v?.p))S.bars.piliers[k]={nom:String(v.nom||''),p:v.p};
  (async()=>{for(const p of toutesPhotos(S.bars))await poserFichier(p,n.fichiers[p])})().catch(()=>toast('Certaines photos n’ont pas pu être restaurées.'));
  for(const [k,b] of Object.entries(n.bars?.custom||{}))S.bars.custom[k]=nb(b,k);for(const [k,b] of Object.entries(n.bars?.infos||{}))S.bars.infos[k]=nb(b);
  for(const [k,f] of Object.entries(n.photos||{}))if(['debout','etiq'].includes(f?.mode)&&/^(data:image\/|https:\/\/images\.openfoodfacts\.org\/)/.test(f.src))S.photos[k]={mode:f.mode,src:String(f.src)};
  for(const [k,i] of Object.entries(n.items))if(i&&typeof i==='object')S.items[k]={qty:Math.max(0,Math.floor(+i.qty)||0),rating:Math.min(5,Math.max(0,+i.rating||0)),note:String(i.note||''),bues:Array.isArray(i.bues)?i.bues.map(Number).filter(Boolean):[],date:+i.date||0};
  const net=(o,id)=>({...o,id,nom:String(o.nom||'?'),br:String(o.br||''),abv:+o.abv||0,ibu:+o.ibu||0,style:STY[o.style]?o.style:'inconnu'});
  for(const [k,b] of Object.entries(n.custom||{}))S.custom[k]=net(b,k);for(const [k,b] of Object.entries(n.edits||{}))S.edits[k]=net(b,k);
  indexer();sauver();d.close();toast('Cave restaurée')}};

/* ---------- événements ---------- */
let tt,annuler;function toast(m,a){const t=$('toast');annuler=a;t.innerHTML=`<span>${esc(m)}</span>${a?'<button data-annuler>Annuler</button>':''}`;try{t.hidePopover()}catch{}try{t.showPopover()}catch{}clearTimeout(tt);tt=setTimeout(()=>{try{t.hidePopover()}catch{}},a?6000:3200)}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const o=t.dataset;
 if(o.v)aller(o.v);else if('aller' in o){aller('catalogue')}else if('fermer' in o)d.close();
 else if(o.menu)o.menu==='gout'?aller('cave',{ong:'gout'}):aller(o.menu,o.menu==='cave'?{ong:'cave'}:{});
 else if(o.ville){filtreBar='';aller('bars',{ville:o.ville})}else if('villes' in o)aller('bars');
 else if(o.fb!==undefined){filtreBar=o.fb;const x=document.querySelector('#bars .puces').scrollLeft;rBars();document.querySelector('#bars .puces').scrollLeft=x}
 else if(o.fav){favori(o.fav);if(d.open)resterBar(o.fav);else{const y=scrollY;rBars();scrollTo(0,y)}}
 else if(t.id==='b-pos')localiser(true);else if('pplus' in o)ajoutPression(d.dataset.bar);else if('aplus' in o)ajoutActivite(d.dataset.bar);else if(o.actplus)plusActivite(d.dataset.bar,o.actplus);
 else if(o.voir)voirPhoto(d.dataset.bar,o.voir);else if(o.phsuppr){if(o.sur)supprPhoto(o.phbar,o.phsuppr);else{o.sur=1;t.textContent='Toucher encore pour supprimer définitivement'}}
 else if(o.bar)ficheBar(o.bar);else if(o.barmodif)formBar(o.barmodif);else if(t.id==='b-bar')formBar();else if(t.id==='b-partage')partagerBars();
 else if(o.barorigine){delete S.bars.infos[o.barorigine];sauver();toast('Modifications annulées');ficheBar(o.barorigine)}
 else if(o.barsuppr){if(o.sur){const x=o.barsuppr;for(const p of [...album(x),pilier(x)?.p])if(p)oterFichier(p);delete S.bars.photos[x];delete S.bars.piliers[x];S.bars.favoris=S.bars.favoris.filter(f=>f!==x);delete S.bars.custom[x];sauver();d.close();toast('Bar supprimé')}else{o.sur=1;t.textContent='Toucher encore pour supprimer définitivement'}}
 else if(o.futoter){futs.splice(+o.futoter,1);rFuts()}
 else if(o.futplus||'futlibre' in o){const b=o.futplus&&biere(o.futplus);if($('fp-q')){plusPression(d.dataset.bar,b?[b.nom,b.id]:[$('fp-q').value.trim()]);return}futs.push(b?[b.nom,b.id]:[$('fb-q').value.trim()]);$('fb-q').value='';$('fb-s').innerHTML='';rFuts()}
 else if(o.id)fiche(o.id,t.closest('dialog')&&d.dataset.bar);
 else if('annuler' in o){annuler?.();toast('C’est annulé')}
 else if(o.ajouter)ajouter(o.ajouter);else if(o.bue)boire(o.bue);else if(o.retirer)retirer(o.retirer);else if(o.oter)oter(o.oter);
 else if(o.modif)form(o.modif);
 else if(o.origine){delete S.edits[o.origine];indexer();sauver();toast('Fiche d’origine rétablie');fiche(o.origine)}
 else if(o.suppr){if(t.dataset.sur){delete S.custom[o.suppr];delete S.items[o.suppr];delete S.photos[o.suppr];indexer();sauver();d.close();toast('Bière supprimée')}else{t.dataset.sur=1;t.textContent='Toucher encore pour supprimer définitivement'}}
 else if(o.fam!==undefined){fam=o.fam;for(const b of $('fam').children)b.setAttribute('aria-pressed',b.dataset.fam===fam);rListe();remonter()}
 else if(t.id==='seg-cave'||t.id==='seg-gout'){ong=t.id==='seg-cave'?'cave':'gout';rCave()}
 else if(t.id==='b-filtres'){const f=$('filtres');f.hidden=!f.hidden;t.setAttribute('aria-expanded',!f.hidden)}
 else if(t.id==='b-ligne')enLigne();else if(t.id==='b-ajout')form();else if(t.id==='exp')exporter();else if(t.id==='rest')$('imp').click()});
const remonter=()=>{const y=document.querySelector('#catalogue .tete').offsetHeight;if(scrollY>y)scrollTo(0,y)};
let tq;$('q').addEventListener('input',()=>{clearTimeout(tq);tq=setTimeout(()=>{rListe();remonter()},140)});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
for(const i of ['f-pays','f-style','f-abv','f-tri'])$(i).addEventListener('change',()=>{rListe();remonter()});

(async()=>{const e=await lire();if(e?.items)S={v:1,items:e.items,custom:e.custom||{},edits:e.edits||{},photos:e.photos||{},bars:{custom:{},infos:{},favoris:[],photos:{},piliers:{},...e.bars},geo:e.geo||{}};indexer();
 $('fam').innerHTML=[['','Toutes'],...Object.entries(FAM)].map(([k,n])=>`<button data-fam="${k}" aria-pressed="${!k}">${n}</button>`).join('');
 const cp={};for(const b of tous)if(b.pays)cp[b.pays]=(cp[b.pays]||0)+1;
 $('f-pays').innerHTML='<option value="">Tous les pays</option>'+Object.keys(cp).sort((a,b)=>nomPays(a).localeCompare(nomPays(b),'fr')).map(c=>`<option value="${c}">${esc(nomPays(c))} (${cp[c]})</option>`).join('');
 $('f-style').innerHTML='<option value="">Tous les styles</option>'+Object.entries(STY).sort((a,b)=>a[1].nom.localeCompare(b[1].nom,'fr')).map(([k,s])=>`<option value="${k}">${esc(s.nom)}</option>`).join('');
 try{history.replaceState(etat(),'')}catch{}rendre()})();
if('serviceWorker' in navigator&&self===top&&location.hostname.endsWith('github.io')||location.hostname==='localhost'){const sw=navigator.serviceWorker;if(sw){const avant=!!sw.controller;sw.register('sw.js').catch(()=>{});sw.addEventListener('controllerchange',()=>{if(avant&&!d.open)location.reload()})}}
}
