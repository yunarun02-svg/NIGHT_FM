// File d'attente.
import { $, esc, dt, thumb } from '../core/utils.js';
import { S, bus } from '../core/state.js';

function renderQueue(){$('#qb').innerHTML=S.queue.length?S.queue.map((t,i)=>`<tr data-q="${i}"><td><div class="tt">${thumb(t)}<span>${esc(dt(t))}</span></div></td><td>${esc(t.artist)}</td><td class="ac"><button data-a="up">▲</button><button data-a="dn">▼</button><button data-a="x" class="hot">✕</button></td></tr>`).join(''):'<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">La file est vide. Ajoute des morceaux avec ↰ ou ⇲.</td></tr>'}
const qc=()=>{$('#qc').textContent=S.queue.length;if($('#qv').style.display!=='none')renderQueue()};
$('#qb').onclick=e=>{const tr=e.target.closest('tr[data-q]'),a=e.target.closest('button')?.dataset.a;if(!tr||!a)return;const i=+tr.dataset.q;
  if(a==='x')S.queue.splice(i,1);else{const j=a==='up'?i-1:i+1;if(j<0||j>=S.queue.length)return;[S.queue[i],S.queue[j]]=[S.queue[j],S.queue[i]]}qc()};
bus.on('queue:changed',qc);
bus.on('tab:qv',renderQueue);
