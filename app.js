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
let S={v:1,items:{},custom:{},edits:{},photos:{}}, tmp=new Map(), tous=[];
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
const TEINTES=[['#6d1b27','#f3e2bd'],['#1f4a31','#f3e2bd'],['#ecdcb6','#5a1620'],['#3a2013','#e0b565'],['#e9d8ae','#1f4a31'],['#23303c','#e6cf9c'],['#8c4a1f','#f7ead0'],['#b98a3a','#2c170d'],['#4a1a2c','#e6cf9c'],['#f0e4c8','#3a2013']];
const DENTS=(()=>{let p='';for(let i=0;i<84;i++){const a=i/84*2*Math.PI,r=47+2.6*Math.cos(21*a);p+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}return p+'Z'})();
const hache=s=>{let h=7;for(const c of s)h=(h*31+c.codePointAt(0))>>>0;return h};
function capsule(b){const [f,t]=TEINTES[hache(b.br||b.nom)%TEINTES.length];
 const mots=b.nom.replace(/[()«»"0-9%.,]/g,' ').split(/[\s\-'’]+/).filter(m=>m&&!/^(la|le|les|de|du|des|the|a|l|d|of|and|et|bière|biere|brasserie|brewery|st|s)$/i.test(m));
 const m=(mots[0]||b.nom).slice(0,11),taille=Math.min(29,Math.floor(150/Math.max(m.length,3)));
 return `<svg class="cap" viewBox="0 0 100 100" aria-hidden="true"><path d="${DENTS}" fill="${f}"/><path d="${DENTS}" fill="#000" opacity=".22"/><circle cx="50" cy="50" r="41" fill="${f}"/><circle cx="50" cy="50" r="35" fill="none" stroke="${STY[b.style]?.col||'#d9a43a'}" stroke-width="4"/><path d="M19 39A33 33 0 0 1 45 15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><text x="50" y="${50+taille*.33}" font-size="${taille}" text-anchor="middle" fill="${t}">${esc(m)}</text></svg>`}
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
function bouteille(b){const ph=S.photos[b.id];if(ph?.mode==='debout')return `<img class="vraie" src="${esc(ph.src)}" alt="">`;return dessin(b,ph?.mode==='etiq'?ph.src:'')}
function dessin(b,photo){const t=typeBouteille(b),F=FORMES[t.forme==='clip'?'longue':t.forme],[y,H,w]=F.e,h=hache(b.br||b.nom),[fond,encre]=TEINTES[h%TEINTES.length],or=fond==='#b98a3a'?'#5a1620':'#cfa255';
 const l=couper(b.nom,10),px=Math.min(13,(w*2-5)/(Math.max(...l.map(x=>x.length))*.5)),x0=40-w,L=w*2;
 const et=[`<rect x="${x0}" y="${y}" width="${L}" height="${H}" rx="3" F/>`,`<ellipse cx="40" cy="${y+H/2}" rx="${w}" ry="${H/2}" F/>`,`<path d="M${x0} ${y+12}Q40 ${y-10} ${40+w} ${y+12}V${y+H-8}Q40 ${y+H+8} ${x0} ${y+H-8}Z" F/>`,`<path d="M${x0} ${y}H${40+w}V${y+H*.62}Q${40+w} ${y+H*.86} 40 ${y+H}Q${x0} ${y+H*.86} ${x0} ${y+H*.62}Z" F/>`][t.h%4];
 const verre=`<path d="${F.d}" fill="url(#v-${t.verre})"/>`,capsuleH=F.h,cm=y+H*.56;
 const bouchon=t.forme==='clip'?`<path d="M33 ${capsuleH}q7-14 14 0z" fill="#efe7d6"/><path d="M31 ${capsuleH+12}L33 ${capsuleH-3}Q40 ${capsuleH-12} 47 ${capsuleH-3}L49 ${capsuleH+12}" fill="none" stroke="#b9b2a4" stroke-width="1.600"/><rect x="31" y="${capsuleH-1}" width="18" height="3" fill="#8a2030"/>`
  :t.forme==='grande'?`<path d="M34 ${capsuleH+2}V${capsuleH-9}q6-5 12 0V${capsuleH+2}z" fill="#b98d5a"/><path d="M32 ${capsuleH+30}V${capsuleH}q8-4 16 0V${capsuleH+30}q-8 4-16 0z" fill="${or}"/><path d="M34 ${capsuleH-9}l12 10M46 ${capsuleH-9}l-12 10" stroke="#d8d0bf" stroke-width="1"/>`
  :`<path d="M30 ${capsuleH+3}l1.500-9q8.500-3 17 0l1.500 9-2.200 1.500-2.200-1.500-2 1.500-2-1.500-1.600 1.500-1.600-1.500-2 1.500-2-1.500-2.200 1.500z" fill="${fond}" stroke="#0005" stroke-width=".6"/><path d="M33 ${capsuleH-4.500}q4-1.500 7-1.500" stroke="#fff9" fill="none" stroke-width="1.200"/>`;
 const seule=verre+(t.forme==='grande'?'':`<rect x="32" y="${F.col[0]}" width="16" height="${F.col[1]}" fill="${fond}"/><rect x="32" y="${F.col[0]}" width="16" height="1.500" fill="${or}"/><rect x="32" y="${F.col[0]+F.col[1]-1.500}" width="16" height="1.500" fill="${or}"/>`)+bouchon;
 const contenu=photo?`<svg x="${x0-1}" y="${y-4}" width="${L+2}" height="${H+8}"><image href="${esc(photo)}" width="${L+2}" height="${H+8}" preserveAspectRatio="xMidYMid slice"/></svg>`
  :`${et.replace('F/>',`fill="${fond}" stroke="${or}" stroke-width="1.600"/>`)}
 <g transform="translate(0 ${y+7})" fill="none" stroke="${or}" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(8 0) scale(.8)" d="${EMB[(h>>>4)%EMB.length]}"/></g>
 <text text-anchor="middle" font-family="Playball,Georgia,serif" font-size="${px.toFixed(1)}" fill="${encre}">${l.map((x,i)=>`<tspan x="40" y="${(cm+px*.3+(i-(l.length-1)/2)*px*1.05).toFixed(1)}">${esc(x)}</tspan>`).join('')}</text>
 ${b.abv?`<text x="40" y="${y+H-9}" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-weight="700" font-size="7" fill="${encre}">${fr(b.abv)} %</text>`:''}`;
 return `<svg class="bt-svg" viewBox="0 0 80 240" aria-hidden="true"><ellipse cx="40" cy="235" rx="36" ry="6" fill="url(#v-sol)"/>${seule}${contenu}
 <path d="${F.d}" fill="url(#v-ombre)"/><path d="M${x0+5} ${y-3}V${y+H+8}" stroke="#fff" stroke-opacity=".3" stroke-width="2.500" stroke-linecap="round"/><path d="M35 ${capsuleH+10}V${F.col[0]+18}" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></svg>`}

/* ---------- décor ---------- */
const VOUTE=(()=>{const T=['#8a6f55','#78604b','#957a5d','#6d5744','#83694f'],n=13;let s='';const P=(r,ry,a)=>[(180+r*Math.cos(a)).toFixed(1),(128-ry*Math.sin(a)).toFixed(1)].join(' ');
 for(let i=0;i<n;i++){const a=Math.PI*(1-i/n),b=Math.PI*(1-(i+1)/n),k=i===6;s+=`<path d="M${P(160,92,a)}L${P(k?190:183,k?126:118,a)}L${P(k?190:183,k?126:118,b)}L${P(160,92,b)}Z" fill="${k?'#a38762':T[i*3%5]}" stroke="#1d120b" stroke-width="2.500" stroke-linejoin="round"/>`}
 return `<svg class="voute" viewBox="0 0 360 128" aria-hidden="true"><defs><radialGradient id="lueur" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".95"/><stop offset=".25" stop-color="#e8963a" stop-opacity=".5"/><stop offset="1" stop-color="#2a1509" stop-opacity="0"/></radialGradient></defs>
 <path d="M20 129A160 92 0 0 1 340 129Z" fill="#0e0703" opacity=".6"/><path d="M20 129A160 92 0 0 1 340 129Z" fill="url(#lueur)"/>${s}
 <path d="M180 36V62" stroke="#120a05" stroke-width="2"/><path d="M168 70q12-16 24 0z" fill="#1c100a"/><path d="M169 70h22l-3 28h-16z" fill="#ffd98a"/><path d="M180 78c5 6 4 14 0 16-4-2-5-10 0-16z" fill="#fff6d8"/><path d="M169 70h22l-3 28h-16zM180 70v28" fill="none" stroke="#1c100a" stroke-width="2"/><path d="M168 98h24v4h-24z" fill="#1c100a"/></svg>`})();
const TONNEAU=x=>`<g transform="translate(${x} 0)"><circle cx="50" cy="50" r="47" fill="#26130a"/><circle cx="50" cy="50" r="43" fill="#7a4a27"/>${[14,26,38,50,62,74,86].map((v,i)=>{const d=Math.sqrt(Math.max(0,41*41-(v-50)**2));return `<path d="M${v} ${50-d}V${50+d}" stroke="#3b2010" stroke-width="1.800"/>`}).join('')}<circle cx="50" cy="50" r="43" fill="none" stroke="#4d4640" stroke-width="5"/><circle cx="50" cy="50" r="45.500" fill="none" stroke="#8b8278" stroke-width="1"/><path d="M12 44H88V58H12z" fill="#5a3318" stroke="#2c170d"/><circle cx="50" cy="78" r="4" fill="#cfa255"/><path d="M47 78h6v12h-6z" fill="#cfa255"/></g>`;
const SOL=`<svg class="sol" viewBox="0 0 360 112" aria-hidden="true"><path d="M0 92H360V112H0z" fill="#1a0f08"/>${TONNEAU(18)}${TONNEAU(130)}${TONNEAU(242)}<path d="M0 96H360" stroke="#000" stroke-opacity=".5" stroke-width="3"/></svg>`;
const ligne=(b,extra='')=>{const it=S.items[b.id];return `<button class="lig" data-id="${esc(b.id)}">${capsule(b)}<div><b>${esc(b.nom)}</b><span>${drapeau(b.pays)} ${esc(b.br||'Brasserie inconnue')}</span><span>${esc(STY[b.style]?.nom)}${it?.qty?`<br><span class="ok" style="display:inline">En cave</span>`:''}</span>${extra}</div><em>${b.abv||b.style==='sansalcool'?fr(b.abv)+'°':''}</em></button>`};
const etoiles=n=>`<span style="color:light-dark(#a8741d,#cfa255);font-size:17px" aria-label="${fr(n)} sur 5">${'★'.repeat(Math.floor(n))}${n%1?'½':''}</span>`;

/* ---------- vues ---------- */
let vue='cave',ong='cave',nouveau=null;
function aller(v){vue=v;for(const s of ['cave','catalogue','bilan'])$(s).hidden=s!==v;for(const b of document.querySelectorAll('nav button'))b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');rendre();scrollTo(0,0)}
function rendre(){vue==='cave'?rCave():vue==='catalogue'?rListe():rBilan()}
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
   h+='<div class="rang">'+r.map((x,k)=>x?`<button class="place${nouveau===x.b.id?' pop':''}" data-id="${esc(x.b.id)}" aria-label="${esc(x.b.nom)}">${bouteille(x.b)}</button>`:`<button class="place vide" data-aller aria-label="Place libre, ajouter une bière">${i+k===c.length?'<i>+</i>':''}</button>`).join('')+'</div><div class="noms">'+r.map(x=>x?`<div><span>${esc(x.b.nom)}</span><button class="bue" data-bue="${esc(x.b.id)}" aria-label="J'ai bu ${esc(x.b.nom)}">Bue</button></div>`:'<div></div>').join('')+'</div>'}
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
 montrer(`<div class="une"><div id="hero">${hero(b)}</div><h2>${esc(b.nom)}</h2><p>${esc([b.br,nomPays(b.pays)].filter(Boolean).join(', '))} ${drapeau(b.pays)}</p>
 <div class="chif"><div><b>${b.abv||b.style==='sansalcool'?fr(b.abv)+'°':'?'}</b><small>alcool</small></div><div><b>${b.ibu||'?'}</b><small>IBU</small></div><div><b><svg width="26" height="26" style="vertical-align:-3px"><circle cx="13" cy="13" r="11" fill="${s.col}" stroke="#fff" stroke-width="2"/></svg></b><small>robe</small></div></div></div>
 <div class="corps"><div class="actions" id="act">${actions(id)}</div>
 <div><h3>Mon avis</h3><div class="nl"><div class="note"><span>★★★★★</span><span class="p" id="np" style="width:${it.rating*20}%">★★★★★</span><input id="nr" type="range" min="0" max="5" step="0.5" value="${it.rating}" aria-label="Note sur 5"></div><b id="nt">${it.rating?fr(it.rating)+'/5':'Pas notée'}</b></div>
 <textarea id="nn" maxlength="2000" aria-label="Mon commentaire" placeholder="Goût, occasion, avec qui, où l'acheter…">${esc(it.note)}</textarea>
 <p class="src" id="bues">${txtBues(it)}</p></div>
 ${b.desc?`<div><h3>La bière</h3><p>${esc(b.desc)}${/[.!?»]$/.test(b.desc)?'':'.'}</p></div>`:''}
 <div><h3>Infos</h3><dl>${infos.map(([k,v])=>`<dt>${k}</dt><dd>${v?esc(v):'Non renseigné'}</dd>`).filter((x,i)=>infos[i][1]||i<7).join('')}</dl></div>
 ${s.gout?`<div><h3>Bien la déguster</h3><dl><dt>Goût du style</dt><dd>${esc(s.gout)}</dd><dt>Température</dt><dd>${esc(s.temp)}</dd><dt>Verre</dt><dd>${esc(s.verre)}</dd><dt>Avec</dt><dd>${esc(s.accords)}</dd></dl></div>`:''}
 <p class="src">${SRC[b.src]||''}${b.modif?' Fiche modifiée par toi.':''}</p>
 <div class="form"><button class="bt sec" data-photos="${esc(id)}">Changer la photo de la bouteille</button><button class="bt sec" data-modif="${esc(id)}">Corriger ou compléter la fiche</button>${b.src===9?`<button class="bt sup" data-suppr="${esc(id)}">Supprimer cette bière</button>`:b.modif?`<button class="bt sup" data-origine="${esc(id)}">Revenir à la fiche d'origine</button>`:''}</div></div>`);
 d.scrollTop=0}
const txtBues=it=>it.bues?.length?`${pl(it.bues.length,'dégustation')}, la dernière le ${new Date(it.bues.at(-1)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}`:'';
const actions=id=>S.items[id]?.qty>0?`<p class="encave">Dans ta cave</p><button class="bt jaune" data-bue="${esc(id)}">Je l'ai bue</button><button class="bt sec" data-retirer="${esc(id)}">Retirer de ma cave</button>`:`<button class="bt" data-ajouter="${esc(id)}">Ajouter à ma cave</button>`;
const hero=b=>(S.photos[b.id]?.mode||'non')==='non'&&(b.photo||b.img)?`<img src="${esc(b.photo||b.img)}" alt="${esc(b.nom)}">`:bouteille(b);
d.addEventListener('input',e=>{if(e.target.id==='nr'){const v=+e.target.value;$('np').style.width=v*20+'%';$('nt').textContent=v?fr(v)+'/5':'Pas notée';item(ouvert).rating=v}
 else if(e.target.id==='nn')item(ouvert).note=e.target.value;else return;clearTimeout(d.t);const id=ouvert;d.t=setTimeout(()=>{sauver()},300)});
d.addEventListener('close',()=>{for(const id in S.items)menage(id);sauver()});

/* ---------- vraies photos ---------- */
const charger=(src,cors)=>new Promise((ok,non)=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=non;i.src=src});
// Détoure la bouteille si le fond est uni. Sinon la photo sert d'étiquette sur une bouteille dessinée.
async function traiter(src){let i;try{i=await charger(src,!src.startsWith('data:'))}catch{await charger(src);return {mode:'etiq',src}}
 const k=Math.min(1,460/i.height,460/i.width),w=Math.round(i.width*k),h=Math.round(i.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);
 const im=x.getImageData(0,0,w,h),p=im.data,bord=[];for(let a=0;a<w;a++)bord.push(a);for(let b=0;b<h;b++)bord.push(b*w,b*w+w-1);
 const med=o=>{const v=bord.map(n=>p[n*4+o]).sort((a,b)=>a-b);return v[v.length>>1]},f=[med(0),med(1),med(2)],loin=n=>Math.abs(p[n*4]-f[0])+Math.abs(p[n*4+1]-f[1])+Math.abs(p[n*4+2]-f[2]);
 const transp=bord.filter(n=>p[n*4+3]<20).length>bord.length*.7;
 if(transp||bord.filter(n=>loin(n)<60).length>bord.length*.82){const vu=new Uint8Array(w*h),pile=[];const voir=n=>{if(!vu[n]&&(transp?p[n*4+3]<20:loin(n)<66)){vu[n]=1;pile.push(n)}};
  bord.forEach(voir);for(let a=0;a<w;a++)voir((h-1)*w+a);while(pile.length){const n=pile.pop(),a=n%w;if(a)voir(n-1);if(a<w-1)voir(n+1);if(n>=w)voir(n-w);if(n<w*(h-1))voir(n+w)}
  // étiquette blanche sur fond blanc : on rebouche entre les bords de la bouteille, ligne par ligne
  const G=new Array(h).fill(w),D=new Array(h).fill(-1);for(let b=0;b<h;b++){let nb=0;for(let a=0;a<w;a++)if(!vu[b*w+a])nb++;if(nb>w*.02)for(let a=0;a<w;a++)if(!vu[b*w+a]){G[b]=Math.min(G[b],a);D[b]=a}}
  const gh=[],gb=[],dh=[],db=[];for(let b=0;b<h;b++){gh[b]=Math.min(G[b],gh[b-1]??w);dh[b]=Math.max(D[b],dh[b-1]??-1)}for(let b=h-1;b>=0;b--){gb[b]=Math.min(G[b],gb[b+1]??w);db[b]=Math.max(D[b],db[b+1]??-1)}
  for(let b=0;b<h;b++)for(let a=Math.max(gh[b],gb[b]);a<=Math.min(dh[b],db[b]);a++)vu[b*w+a]=0;
  // bornes : on ignore les poussières isolées
  const col=new Uint32Array(w),lig=new Uint32Array(h);let reste=0;for(let n=0;n<w*h;n++)if(!vu[n]){col[n%w]++;lig[n/w|0]++;reste++}
  const g=col.findIndex(v=>v>h*.02),dr=w-1-[...col].reverse().findIndex(v=>v>h*.02),ha=lig.findIndex(v=>v>w*.02),ba=h-1-[...lig].reverse().findIndex(v=>v>w*.02),W=dr-g+1,H=ba-ha+1;
  if(g>=0&&reste>w*h*.06&&reste>W*H*.5&&H>W*1.45){for(let n=0;n<w*h;n++){if(vu[n])p[n*4+3]=0;else if(vu[n-1]||vu[n+1]||vu[n-w]||vu[n+w])p[n*4+3]=130}x.putImageData(im,0,0);
   const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,g,ha,W,H,0,0,W,H);return {mode:'debout',src:o.toDataURL('image/webp',.85)}}}
 const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(i,0,0,w,h);return {mode:'etiq',src:o.toDataURL('image/webp',.8)}}
const ACCES='https://world.openfoodfacts.org/cgi/search.pl';
async function photosDe(b){const vides=/^(biere|bieres|beer|brasserie|brewery|brouwerij|brauerei|abbaye|de|du|des|la|le|les|the|et|and|d|l)$/,mots=s=>plat(s).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(m=>m&&!vides.test(m));
 const nom=mots(b.nom),q=nom.length>1?nom:[...new Set([...nom,...mots(b.br).slice(0,1)])];
 const r=await fetch(`${ACCES}?search_terms=${encodeURIComponent(q.join(' '))}&tagtype_0=categories&tag_contains_0=contains&tag_0=beers&json=1&page_size=24&fields=code,product_name,product_name_fr,brands,image_front_url,unique_scans_n`,{signal:AbortSignal.timeout?.(20000)});
 if(!r.ok)throw Error('service');const l=(await r.json()).products||[];
 return l.filter(p=>/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_url||'')).map(p=>{const m=mots([p.product_name_fr||p.product_name,p.brands].join(' ')),pn=mots(p.product_name_fr||p.product_name||'');
  return {src:p.image_front_url,nom:p.product_name_fr||p.product_name||p.brands||'',sur:nom.every(x=>m.includes(x)),pts:pn.filter(x=>!nom.includes(x)&&!mots(b.br).includes(x)&&!/^\d/.test(x)&&!/^(cl|ml|vol|pack|bouteille|btle)$/.test(x)).length-Math.min(1,(p.unique_scans_n||0)/500)}}).sort((x,y)=>y.sur-x.sur||x.pts-y.pts)}
function rafraichir(id){if(ouvert===id&&$('hero'))$('hero').innerHTML=hero(biere(id));else if(!d.open&&vue==='cave')rCave()}
async function autoPhoto(id){const b=biere(id);if(!b||S.photos[id]||!navigator.onLine)return;
 try{if(b.photo||b.img)S.photos[id]=await traiter(b.photo||b.img);else{const l=await photosDe(b),m=l[0];S.photos[id]=m?.sur&&m.pts<=1?await traiter(m.src):{mode:'non'}}
  sauver();rafraichir(id)}catch{}}
async function choisirPhoto(id){const b=biere(id);ouvert=null;
 montrer(`<div class="corps"><h2 style="font-size:32px;padding-right:56px">Photo de ${esc(b.nom)}</h2><label class="bt" style="text-align:center;cursor:pointer">Prendre ou choisir ma photo<input type="file" id="maph" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label><button class="bt sec" data-dessin="${esc(id)}">Garder la bouteille dessinée</button><div id="choix"><p class="src">Recherche des photos sur Open Food Facts…</p></div></div>`);d.scrollTop=0;d.dataset.photo=id;
 try{const l=await photosDe(b);if(!$('choix'))return;$('choix').innerHTML=l.length?`<h3>Photos trouvées</h3><div class="grille">${l.map(p=>`<button data-prendre="${esc(p.src)}"><img src="${esc(p.src)}" alt="" loading="lazy"><span>${esc(p.nom)}</span></button>`).join('')}</div><p class="src">Photos Open Food Facts, licence CC BY-SA.</p>`:'<p class="src">Aucune photo trouvée pour cette bière. Prends la tienne : pose la bouteille devant un mur uni pour qu’elle soit bien détourée.</p>'}
 catch{if($('choix'))$('choix').innerHTML='<p class="src">Open Food Facts ne répond pas pour le moment. Réessaie plus tard ou prends ta propre photo.</p>'}}
async function poserPhoto(id,src){toast('Préparation de la photo…');try{S.photos[id]=await traiter(src);if(tmp.has(id)&&!S.custom[id]){S.custom[id]=tmp.get(id);indexer()}sauver();fiche(id);toast('Photo ajoutée')}catch{toast('Cette photo ne peut pas être chargée. Essaie avec une autre.')}}

/* ---------- cave et dégustations ---------- */
function annulable(id,texte,fait){const avant=S.items[id]?structuredClone(S.items[id]):null;fait();sauver();if(d.open)d.close();else rendre();toast(texte,()=>{if(avant)S.items[id]=avant;else delete S.items[id];sauver();rendre()})}
function ajouter(id){const it=item(id);it.qty=1;it.date=Date.now();nouveau=id;sauver();navigator.storage?.persist?.();$('act').innerHTML=actions(id);toast('Ajoutée à ta cave');autoPhoto(id)}
const boire=id=>annulable(id,'Santé ! Elle est dans « Goûtées ».',()=>{const it=item(id);it.qty=0;(it.bues??=[]).push(Date.now())});
const retirer=id=>annulable(id,'Retirée de ta cave',()=>{item(id).qty=0;menage(id)});
const oter=id=>annulable(id,'Enlevée de tes bières goûtées',()=>{const it=item(id);it.rating=0;it.note='';it.bues=[];menage(id)});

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
 <button class="bt">${id?'Enregistrer':'Ajouter la bière'}</button></form>`);$('fm').dataset.avant=photo;d.scrollTop=0}
d.addEventListener('change',async e=>{if(e.target.id==='maph'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);const id=d.dataset.photo;try{const i=await charger(u),k=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);await poserPhoto(id,c.toDataURL('image/jpeg',.88))}catch{toast('Cette photo ne peut pas être lue. Essaie avec une autre.')}URL.revokeObjectURL(u);return}
 if(e.target.id!=='ph'||!e.target.files[0])return;try{const u=URL.createObjectURL(e.target.files[0]),i=new Image();i.src=u;await i.decode();const k=Math.min(1,640/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8);URL.revokeObjectURL(u);$('phv').src=photo;$('phv').hidden=false}catch{toast('Cette photo ne peut pas être lue. Essaie avec une autre.')}});
d.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),num=x=>Math.max(0,parseFloat(String(x).replace(',','.'))||0);
 const o={nom:v.nom.trim(),br:v.br.trim(),ville:v.ville.trim(),pays:v.pays,style:v.style,abv:Math.min(num(v.abv),70),ibu:Math.round(Math.min(num(v.ibu),999)),desc:v.desc.trim(),...(photo?{photo}:{})};if(!o.nom)return;
 let id=f.dataset.id;if(!id){id='moi'+Date.now().toString(36);S.custom[id]={id,src:9,...o}}else if(S.custom[id]?.src===9)Object.assign(S.custom[id],o);else{if(tmp.has(id)&&!S.custom[id])S.custom[id]=tmp.get(id);S.edits[id]=o}
 if(photo&&photo!==f.dataset.avant){const pid=id;traiter(photo).then(p=>{S.photos[pid]=p;sauver();rafraichir(pid)}).catch(()=>{})}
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
 <div class="bloc"><h2>Le catalogue</h2><p>${fr(tous.length,0)} bières de ${new Set(tous.map(b=>b.pays)).size} pays. Données : fiches MyBeerCave, <a href="https://github.com/brewdega/open-beer-database-dumps">Open Beer Database</a> (licence ODbL), <a href="https://github.com/openbeer">beer.db</a> (domaine public) et <a href="https://world.openfoodfacts.org">Open Food Facts</a> (licence ODbL, photos CC BY-SA).</p></div>
 <div class="bloc"><p class="src">Réservé aux adultes. L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p></div>`}
async function exporter(){if(self!==top){toast('La sauvegarde marche dans la version installée sur ton téléphone.');return}
 const j=new Date(),nom=`mybeercave-${j.getFullYear()}-${String(j.getMonth()+1).padStart(2,'0')}-${String(j.getDate()).padStart(2,'0')}.json`,f=new File([JSON.stringify({appli:'MyBeerCave',...S})],nom,{type:'application/json'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);toast('Sauvegarde créée')}
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let n;try{n=JSON.parse(await f.text());if(n.appli!=='MyBeerCave'||!n.items)throw 0}catch{toast('Ce fichier n’est pas une sauvegarde MyBeerCave.');return}
 montrer(`<div class="corps"><h2 style="font-size:32px;padding-right:56px">Restaurer cette sauvegarde ?</h2><p>Elle contient ${pl(Object.keys(n.items).length,'bière')}. Ta cave actuelle (${pl(entrees().length,'bière')}) sera remplacée.</p><button class="bt" id="oui">Remplacer ma cave</button><button class="bt sec" data-fermer>Annuler</button></div>`);
 $('oui').onclick=()=>{S={v:1,items:{},custom:{},edits:{},photos:{}};
  for(const [k,f] of Object.entries(n.photos||{}))if(['debout','etiq'].includes(f?.mode)&&/^(data:image\/|https:\/\/images\.openfoodfacts\.org\/)/.test(f.src))S.photos[k]={mode:f.mode,src:String(f.src)};
  for(const [k,i] of Object.entries(n.items))if(i&&typeof i==='object')S.items[k]={qty:Math.max(0,Math.floor(+i.qty)||0),rating:Math.min(5,Math.max(0,+i.rating||0)),note:String(i.note||''),bues:Array.isArray(i.bues)?i.bues.map(Number).filter(Boolean):[],date:+i.date||0};
  const net=(o,id)=>({...o,id,nom:String(o.nom||'?'),br:String(o.br||''),abv:+o.abv||0,ibu:+o.ibu||0,style:STY[o.style]?o.style:'inconnu'});
  for(const [k,b] of Object.entries(n.custom||{}))S.custom[k]=net(b,k);for(const [k,b] of Object.entries(n.edits||{}))S.edits[k]=net(b,k);
  indexer();sauver();d.close();toast('Cave restaurée')}};

/* ---------- événements ---------- */
let tt,annuler;function toast(m,a){const t=$('toast');annuler=a;t.innerHTML=`<span>${esc(m)}</span>${a?'<button data-annuler>Annuler</button>':''}`;try{t.hidePopover()}catch{}try{t.showPopover()}catch{}clearTimeout(tt);tt=setTimeout(()=>{try{t.hidePopover()}catch{}},a?6000:3200)}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const o=t.dataset;
 if(o.v)aller(o.v);else if('aller' in o){aller('catalogue')}else if('fermer' in o)d.close();else if(o.id)fiche(o.id);
 else if('annuler' in o){annuler?.();toast('C’est annulé')}
 else if(o.ajouter)ajouter(o.ajouter);else if(o.bue)boire(o.bue);else if(o.retirer)retirer(o.retirer);else if(o.oter)oter(o.oter);
 else if(o.photos)choisirPhoto(o.photos);else if(o.prendre)poserPhoto(d.dataset.photo,o.prendre);
 else if(o.dessin){S.photos[o.dessin]={mode:'non'};const b=biere(o.dessin);if(b.photo||b.img)S.photos[o.dessin]={mode:'dessin'};sauver();fiche(o.dessin)}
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

(async()=>{const e=await lire();if(e?.items)S={v:1,items:e.items,custom:e.custom||{},edits:e.edits||{},photos:e.photos||{}};indexer();
 $('fam').innerHTML=[['','Toutes'],...Object.entries(FAM)].map(([k,n])=>`<button data-fam="${k}" aria-pressed="${!k}">${n}</button>`).join('');
 const cp={};for(const b of tous)if(b.pays)cp[b.pays]=(cp[b.pays]||0)+1;
 $('f-pays').innerHTML='<option value="">Tous les pays</option>'+Object.keys(cp).sort((a,b)=>nomPays(a).localeCompare(nomPays(b),'fr')).map(c=>`<option value="${c}">${esc(nomPays(c))} (${cp[c]})</option>`).join('');
 $('f-style').innerHTML='<option value="">Tous les styles</option>'+Object.entries(STY).sort((a,b)=>a[1].nom.localeCompare(b[1].nom,'fr')).map(([k,s])=>`<option value="${k}">${esc(s.nom)}</option>`).join('');
 rendre();
 // Vraies photos pour les bières déjà en cave, doucement pour respecter Open Food Facts
 for(const x of entrees().filter(x=>x.it.qty>0&&!S.photos[x.b.id]).slice(0,8)){await new Promise(r=>setTimeout(r,7000));await autoPhoto(x.b.id)}})();
if('serviceWorker' in navigator&&self===top&&location.hostname.endsWith('github.io')||location.hostname==='localhost'){const sw=navigator.serviceWorker;if(sw){const avant=!!sw.controller;sw.register('sw.js').catch(()=>{});sw.addEventListener('controllerchange',()=>{if(avant&&!d.open)location.reload()})}}
}
