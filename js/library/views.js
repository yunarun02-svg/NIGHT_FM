// Vues : ALL / MOOD / dossier / playlist.
import { $ } from '../core/utils.js';
import { S, bus } from '../core/state.js';
import { tagAll } from './tags.js';
import { renderTable } from '../interface/table.js';
import { mt } from '../interface/tabs.js';
import { renderPls, hilite } from './playlists.js';

export const byPath=()=>new Map(S.all.map(t=>[t.path,t]));

export function setView(v){S.view=v;S.deck=[];const m=byPath();let title;
  if(v==='ALL'){S.pl=S.all;title='ALL TRACKS'}else if(v==='MOOD'){S.pl=S.all.filter(t=>S.mood.has(t.path));title='MOOD'}
  else if(v.startsWith('F:')){S.pl=S.folders[v.slice(2)]||[];title='DOSSIER // '+v.slice(2)}
  else{const p=S.plists.find(x=>'pl:'+x.id===v);S.pl=p?p.paths.map(x=>m.get(x)).filter(Boolean):[];title='PLAYLIST // '+(p?p.name:'')}
  $('#vt').textContent=title;$('#q').value='';S.lim=200;mt('pv');renderTable();hilite();tagAll(S.pl)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&!e.target.closest('#pls'))setView(b.dataset.v)});
bus.on('view:set',setView);
bus.on('library:loaded',()=>{renderPls();const v=S.view;setView(v in S.folders||v==='ALL'||v==='MOOD'||v.startsWith('pl:')?v:'ALL')});
bus.on('data:imported',()=>{renderPls();setView(S.view)});
