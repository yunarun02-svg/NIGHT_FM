// Tableau des morceaux + menu contextuel « + ».
import { $, esc, norm, dt, thumb, sv } from '../core/utils.js';
import { S, bus } from '../core/state.js';
import { play } from '../player/player.js';
import { newPl, addToPl, renderPls } from '../library/playlists.js';

export function renderTable(){const q=norm($('#q').value);
  const rows=S.pl.map((t,i)=>({t,i})).filter(({t})=>!q||norm(t.title+' '+t.artist).includes(q));
  S.tot=rows.length;
  $('#tb').innerHTML=rows.length?rows.slice(0,S.lim).map(({t,i})=>`<tr class="t ${t===S.cur?'play':''} ${t.bad?'bad':''}" data-i="${i}"><td><div class="tt">${thumb(t)}<span title="${esc(dt(t))}">${esc(dt(t))}</span>${S.mood.has(t.path)?'<b class="hrt">♥</b>':''}</div></td><td>${esc(t.artist||'…')}</td><td class="ac"><button data-a="menu" title="Actions">+</button></td></tr>`).join('')+(S.tot>S.lim?`<tr data-more class="t"><td colspan="3" style="text-align:center;padding:12px;color:var(--a)">▼ Afficher plus (${S.tot-S.lim})</td></tr>`:''):`<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">${S.all.length?'Aucun morceau ici.':'Sélectionne un dossier pour commencer.'}</td></tr>`}

$('#q').oninput=()=>{S.lim=200;renderTable()};
$('main').addEventListener('scroll',e=>{const m=e.target;if(S.tot>S.lim&&$('#pv').style.display!=='none'&&m.scrollTop+m.clientHeight>m.scrollHeight-400){S.lim+=200;renderTable()}});

$('#tb').onclick=e=>{if(e.target.closest('tr[data-more]')){S.lim+=200;return renderTable()}
  const tr=e.target.closest('tr[data-i]');if(!tr)return;const t=S.pl[+tr.dataset.i];
  if(!e.target.closest('button'))return play(t);
  const inPl=S.view.startsWith('pl:'),m=$('#menu'),inM=S.mood.has(t.path);
  m.innerHTML=`<div data-k="next">↰ Lire ensuite</div><div data-k="end">⇲ Ajouter à la file d'attente</div><div data-k="mood">${inM?'✕ Retirer du Mood':'♥ Ajouter au Mood'}</div>`+(S.plists.length?'<div class="sep">PLAYLISTS</div>':'')+S.plists.map(p=>`<div data-k="pl:${p.id}">♫ ${esc(p.name)}</div>`).join('')+'<div class="sep">NOUVEAU</div><div data-k="new">+ Nouvelle playlist</div>'+(inPl?'<div class="sep">CETTE PLAYLIST</div><div data-k="rm">✕ Retirer de cette playlist</div>':'');
  m.style.display='block';const r=e.target.getBoundingClientRect();m.style.left=Math.max(4,Math.min(r.right-200,innerWidth-210))+'px';m.style.top=Math.max(4,Math.min(r.bottom+4,innerHeight-m.offsetHeight-100))+'px';e.stopPropagation();
  m.onclick=ev=>{const k=ev.target.dataset.k;if(!k)return;m.style.display='none';
    if(k==='next'){S.queue.unshift(t);bus.emit('queue:changed')}else if(k==='end'){S.queue.push(t);bus.emit('queue:changed')}
    else if(k==='mood'){inM?S.mood.delete(t.path):S.mood.add(t.path);sv('mood',[...S.mood]);if(S.view==='MOOD')bus.emit('view:set','MOOD');else renderTable()}
    else if(k==='rm'){const p=S.plists.find(x=>'pl:'+x.id===S.view);p.paths=p.paths.filter(x=>x!==t.path);sv('plists',S.plists);renderPls();bus.emit('view:set',S.view)}
    else{const p=k==='new'?newPl():S.plists.find(x=>'pl:'+x.id===k||x.id===k.slice(3));if(p)addToPl(p,t)}}};

document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('#menu').style.display='none'});
bus.on('track:change',renderTable);
bus.on('tags:updated',renderTable);
