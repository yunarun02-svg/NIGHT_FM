// Onglet STATS : période (mois / année / tout), cartes de synthèse, graphiques, tableaux complets.
import { $, esc } from '../core/utils.js';
import { S, bus } from '../core/state.js';
import { dbClear } from '../core/storage.js';
import { play } from '../player/player.js';
import { toast } from '../interface/toast.js';
import { periods, inPeriod, summarize, monthKey, monthLabel, dayLabel } from './aggregate.js';

const st={mode:'month',key:monthKey(Date.now()),tab:'tracks',sort:'n',dir:-1,lim:100};
const p2=n=>String(n).padStart(2,'0');
const dur=s=>s>=3600?`${Math.floor(s/3600)}h ${p2(Math.floor(s%3600/60))}min`:s>=60?`${Math.floor(s/60)} min`:`${s} s`;
const dateFr=ts=>ts?new Date(ts).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'2-digit'}):'—';
const WD=['L','M','M','J','V','S','D'];

const bars=(vals,labels,title)=>{const mx=Math.max(1,...vals);
  return `<div class="chart"><p class="dim">${title}</p><div class="bars">${vals.map((v,i)=>`<i style="height:${v?Math.max(4,v/mx*100):1}%" title="${esc(labels[i])} : ${v}"></i>`).join('')}</div><div class="bl">${labels.map(l=>`<span>${esc(l)}</span>`).join('')}</div></div>`};
const card=(k,v)=>`<div class="card"><span class="dim">${k}</span><b>${v}</b></div>`;

// Tri : clé numérique ou texte
const cmp=(k,dir)=>(a,b)=>{const x=a[k],y=b[k];return (typeof x==='string'?x.localeCompare(y,'fr',{sensitivity:'base'}):(x||0)-(y||0))*dir};
const th=(k,label,w)=>`<th data-ss="${k}" style="${w?`width:${w}px;`:''}cursor:pointer">${label}${st.sort===k?(st.dir<0?' ▼':' ▲'):''}</th>`;
const more=(shown,total,cols)=>total>shown?`<tr data-more class="t"><td colspan="${cols}" style="text-align:center;padding:12px;color:var(--a)">▼ Afficher plus (${total-shown})</td></tr>`:'';

function tracksTable(sm){const rows=sm.tracks.slice().sort(cmp(st.sort,st.dir)),top=rows.slice(0,st.lim);
  if(!rows.length)return '<p class="dim" style="padding:24px 0">Aucune écoute sur cette période. Une écoute compte après 30 s de lecture.</p>';
  return `<table><thead><tr><th style="width:44px">#</th>${th('title','TITRE')}${th('artist','ARTISTE',190)}${th('n','ÉCOUTES',86)}${th('sec','TEMPS',92)}${th('last','DERNIÈRE',92)}</tr></thead><tbody>`+
    top.map((t,i)=>`<tr class="t" data-p="${esc(t.path)}"><td class="dim">${i+1}</td><td title="${esc(t.title)}">${esc(t.title)}</td><td>${esc(t.artist)}</td><td>${t.n}</td><td>${dur(t.sec)}</td><td>${dateFr(t.last)}</td></tr>`).join('')+more(top.length,rows.length,6)+'</tbody></table>'}

function artistsTable(sm){const rows=sm.artists.slice().sort(cmp(st.sort,st.dir)),top=rows.slice(0,st.lim);
  if(!rows.length)return '<p class="dim" style="padding:24px 0">Aucune écoute sur cette période.</p>';
  return `<table><thead><tr><th style="width:44px">#</th>${th('artist','ARTISTE')}${th('n','ÉCOUTES',86)}${th('sec','TEMPS',92)}${th('tn','MORCEAUX',92)}${th('last','DERNIÈRE',92)}</tr></thead><tbody>`+
    top.map((a,i)=>`<tr><td class="dim">${i+1}</td><td title="${esc(a.artist)}">${esc(a.artist)}</td><td>${a.n}</td><td>${dur(a.sec)}</td><td>${a.tn}</td><td>${dateFr(a.last)}</td></tr>`).join('')+more(top.length,rows.length,6)+'</tbody></table>'}

function neverList(sm){const heard=new Set(sm.tracks.map(t=>t.path));return S.all.filter(t=>!heard.has(t.path))}
function neverTable(list){
  if(!S.all.length)return '<p class="dim" style="padding:24px 0">Charge ta bibliothèque (onglet DOSSIERS) pour voir les morceaux jamais écoutés.</p>';
  if(!list.length)return '<p class="dim" style="padding:24px 0">Tous les morceaux de ta bibliothèque ont été écoutés sur cette période.</p>';
  const top=list.slice(0,st.lim);
  return `<table><thead><tr><th style="width:44px">#</th><th>TITRE</th><th style="width:190px">ARTISTE</th><th style="width:150px">DOSSIER</th></tr></thead><tbody>`+
    top.map((t,i)=>`<tr class="t" data-p="${esc(t.path)}"><td class="dim">${i+1}</td><td title="${esc(t.title)}">${esc(t.title)}</td><td>${esc(t.artist||'…')}</td><td>${esc(t.folder)}</td></tr>`).join('')+more(top.length,list.length,4)+'</tbody></table>'}

export function renderStats(){const box=$('#sv'),P=periods(S.plays);
  const opts=st.mode==='month'?P.months:st.mode==='year'?P.years:[];
  if(st.mode!=='all'&&!opts.includes(st.key))st.key=opts[0];
  const sm=summarize(inPeriod(S.plays,st.mode,st.key),st.mode,st.key),never=neverList(sm);
  const label=st.mode==='all'?'TOUT L\'HISTORIQUE':st.mode==='month'?monthLabel(st.key):st.key;
  const i=opts.indexOf(st.key);
  const nav=st.mode==='all'?'':`<button data-sn="1" title="Période plus ancienne" ${i>=opts.length-1?'disabled':''}>◀</button><select id="sp">${opts.map(k=>`<option value="${k}" ${k===st.key?'selected':''}>${st.mode==='month'?monthLabel(k):k}</option>`).join('')}</select><button data-sn="-1" title="Période plus récente" ${i<=0?'disabled':''}>▶</button>`;
  const body=st.tab==='tracks'?tracksTable(sm):st.tab==='artists'?artistsTable(sm):neverTable(never);
  box.innerHTML=
    `<h2 style="margin-top:0">STATISTIQUES // ${esc(label)}</h2>
     <div class="tabs">${[['month','MOIS'],['year','ANNÉE'],['all','TOUT']].map(([m,l])=>`<button data-sm="${m}" class="${st.mode===m?'on':''}">${l}</button>`).join('')}<span class="sp-nav">${nav}</span></div>
     <div class="cards">${card('ÉCOUTES',sm.n)}${card('TEMPS ÉCOUTÉ',dur(sm.sec))}${card('MORCEAUX DIFFÉRENTS',sm.tracks.length)}${card('ARTISTES DIFFÉRENTS',sm.artists.length)}${card('JOUR LE PLUS ACTIF',sm.bestDay?`${dayLabel(sm.bestDay.key)} <small>(${sm.bestDay.n})</small>`:'—')}${card('HEURE FAVORITE',sm.favHour===null?'—':p2(sm.favHour)+'h')}</div>
     <div class="charts">${bars(sm.timeline.values,sm.timeline.labels,sm.timeline.title||'ÉCOUTES')}${bars(sm.hours,sm.hours.map((_,h)=>p2(h)),'ÉCOUTES PAR HEURE')}${bars(sm.wd,WD,'ÉCOUTES PAR JOUR DE LA SEMAINE')}</div>
     <div class="tabs" style="margin-top:16px">${[['tracks',`MORCEAUX (${sm.tracks.length})`],['artists',`ARTISTES (${sm.artists.length})`],['never',`NON ÉCOUTÉS (${S.all.length?never.length:'—'})`]].map(([k,l])=>`<button data-stab="${k}" class="${st.tab===k?'on':''}">${l}</button>`).join('')}</div>
     ${body}
     <p class="dim" style="margin-top:18px">Une écoute = 30 s réellement écoutées (moitié de la durée pour un morceau de moins de 60 s). « Non écoutés » = morceaux de la bibliothèque chargée sans écoute sur la période.</p>
     <button id="sreset" class="hot" style="margin-top:10px">EFFACER LES STATISTIQUES</button>`}

const reset=()=>{st.lim=100};
$('#sv').addEventListener('click',e=>{const b=e.target.closest('button,th[data-ss],tr[data-more],tr[data-p]');if(!b)return;
  if(b.dataset.sm){st.mode=b.dataset.sm;st.key=st.mode==='year'?yearKeyNow():monthKey(Date.now());st.sort='n';st.dir=-1;reset()}
  else if(b.dataset.sn){const P=periods(S.plays),o=st.mode==='month'?P.months:P.years,j=o.indexOf(st.key)+ +b.dataset.sn;if(j<0||j>=o.length)return;st.key=o[j];reset()}
  else if(b.dataset.stab){st.tab=b.dataset.stab;st.sort=st.tab==='never'?'title':'n';st.dir=st.tab==='never'?1:-1;reset()}
  else if(b.dataset.ss){const k=b.dataset.ss;if(st.sort===k)st.dir=-st.dir;else{st.sort=k;st.dir=(k==='title'||k==='artist')?1:-1}reset()}
  else if('more'in b.dataset)st.lim+=100;
  else if(b.dataset.p){const t=S.all.find(x=>x.path===b.dataset.p);return t?play(t):toast('Ce morceau n\'est pas dans la bibliothèque chargée.')}
  else if(b.id==='sreset'){if(!confirm('Effacer TOUTES les statistiques d\'écoute ?\n\nCette action est irréversible. Pense à exporter une sauvegarde avant (⚙ paramètres).'))return;
    S.plays=[];dbClear('plays');toast('Statistiques effacées.')}
  else return;
  renderStats()});
$('#sv').addEventListener('change',e=>{if(e.target.id==='sp'){st.key=e.target.value;reset();renderStats()}});
const yearKeyNow=()=>String(new Date().getFullYear());

const live=()=>{if($('#sv').style.display!=='none')renderStats()};
bus.on('tab:sv',renderStats);
bus.on('stats:changed',live);
bus.on('data:imported',live);
bus.on('library:loaded',live);
