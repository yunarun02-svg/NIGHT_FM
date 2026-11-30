// Playlists (stockées par chemin de fichier dans localStorage).
import { $, $$, esc, sv } from '../core/utils.js';
import { S, bus } from '../core/state.js';

export function hilite(){$$('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===S.view))}
export function renderPls(){$('#pls').innerHTML=S.plists.length?S.plists.map(p=>`<div class="row"><button class="item" data-v="pl:${p.id}">♫ ${esc(p.name)} (${p.paths.length})</button><button data-ren="${p.id}" title="Renommer">✎</button><button data-del="${p.id}" title="Supprimer">✕</button></div>`).join(''):'<p class="dim">Aucune playlist.</p>';hilite()}
export function newPl(){const n=(prompt('Nom de la playlist ?')||'').trim();if(!n)return null;const p={id:Date.now().toString(36),name:n,paths:[]};S.plists.push(p);sv('plists',S.plists);renderPls();return p}
export function addToPl(p,t){if(!p.paths.includes(t.path)){p.paths.push(t.path);sv('plists',S.plists);renderPls()}}

$('#newpl').onclick=newPl;
$('#pls').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v)return bus.emit('view:set',b.dataset.v);
  const p=S.plists.find(x=>x.id===(b.dataset.ren||b.dataset.del));if(!p)return;
  if(b.dataset.ren){const n=(prompt('Nouveau nom ?',p.name)||'').trim();if(n)p.name=n}
  else if(confirm(`Supprimer « ${p.name} » ?`)){S.plists=S.plists.filter(x=>x!==p);if(S.view==='pl:'+p.id)S.view='ALL'}
  sv('plists',S.plists);renderPls();bus.emit('view:set',S.view)};
