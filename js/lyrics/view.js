// Onglet PAROLES : paroles synchronisées qui défilent, ou texte simple si non synchronisées.
// Les paroles ne sont cherchées que lorsque l'onglet est ouvert (aucune requête sinon).
import { $, esc, dt } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';
import { getLyrics, parseLrc } from './api.js';
import { mt } from '../interface/tabs.js';

let shown=null,lines=[],els=[],idx=-1,ctl=null,hold=0;
const visible=()=>$('#lv').style.display!=='none';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const msg=h=>{$('#lb').innerHTML=`<p class="dim">${h}</p>`};
const credit=syn=>`<p class="dim lcr">Source : lrclib.net · paroles ${syn?'synchronisées':'non synchronisées'}</p>`;
const googleUrl=t=>'https://www.google.com/search?q='+encodeURIComponent((t.artist&&t.artist!=='Artiste inconnu'?t.artist+' ':'')+dt(t)+' paroles');

async function show(t){if(!t)return;shown=t;ctl?.abort();ctl=new AbortController();lines=[];els=[];idx=-1;
  $('#lt').textContent='PAROLES // '+dt(t);msg('Recherche des paroles...');
  let r;try{r=await getLyrics(t,A.duration,ctl.signal)}catch(e){if(e.name==='AbortError')return;r=null}
  if(shown!==t)return;
  if(!r)return msg('Impossible de joindre lrclib.net. <button id="lret">RÉESSAYER</button>');
  if(r.instr)return msg('♪ Morceau instrumental.');
  if(r.miss)return msg(`Aucune parole trouvée pour ce morceau. <a href="${googleUrl(t)}" target="_blank" rel="noopener" style="color:var(--a)">Chercher sur Google</a>`);
  lines=r.syn?parseLrc(r.syn):[];
  if(lines.length){$('#lb').innerHTML='<div class="syn">'+lines.map((l,i)=>`<div class="ln" data-i="${i}">${esc(l.s)||'♪'}</div>`).join('')+'</div>'+credit(true);
    els=[...$('#lb').querySelectorAll('.ln')];hold=0;sync(true)}
  else $('#lb').innerHTML=`<div class="plain">${esc(r.plain)}</div>`+credit(false)}

function sync(force){if(!lines.length)return;
  const c=A.currentTime+.2;let lo=0,hi=lines.length-1,i=-1;
  while(lo<=hi){const m=(lo+hi)>>1;if(lines[m].t<=c){i=m;lo=m+1}else hi=m-1}
  if(i===idx&&!force)return;
  els[idx]?.classList.remove('on');idx=i;if(i<0)return;
  els[i].classList.add('on');
  if(visible()&&Date.now()>hold)els[i].scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})}

A.addEventListener('timeupdate',()=>{if(visible())sync()});
A.addEventListener('seeked',()=>{if(visible())sync()});
$('#lv').addEventListener('wheel',()=>{hold=Date.now()+4000},{passive:true});
$('#lv').addEventListener('touchmove',()=>{hold=Date.now()+4000},{passive:true});
$('#lb').onclick=e=>{
  if(e.target.id==='lret'){if(S.cur)show(S.cur);return}
  const l=e.target.closest('.ln');if(l&&lines[+l.dataset.i])A.currentTime=lines[+l.dataset.i].t};
$('#ly').onclick=()=>mt('lv');

bus.on('track:start',()=>{ctl?.abort();shown=null;lines=[];els=[];idx=-1;if(visible())msg('Chargement...')});
bus.on('track:ready',t=>{if(visible())show(t)});
bus.on('tab:lv',()=>{if(!S.cur)return msg('Lance un morceau pour afficher ses paroles.');
  if(shown!==S.cur){if(S.cur.tagged)show(S.cur);else msg('Chargement...')}else if(lines.length){hold=0;sync(true)}});
