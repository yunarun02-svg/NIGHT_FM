// Onglets de la colonne gauche et de la zone principale.
import { $, $$ } from '../core/utils.js';
import { bus } from '../core/state.js';

const MAIN=['pv','qv','wv','sv','lv'];
export function mt(id){$$('[data-mt]').forEach(x=>x.classList.toggle('on',x.dataset.mt===id));MAIN.forEach(v=>$('#'+v).style.display=v===id?'':'none');bus.emit('tab:'+id)}
$$('[data-mt]').forEach(b=>b.onclick=()=>mt(b.dataset.mt));
$$('[data-lt]').forEach(b=>b.onclick=()=>{$$('[data-lt]').forEach(x=>x.classList.toggle('on',x===b));$('#p-fold').style.display=b.dataset.lt==='fold'?'':'none';$('#p-reco').style.display=b.dataset.lt==='reco'?'':'none'});
