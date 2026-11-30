// Wishlist.
import { $, esc, sv } from '../core/utils.js';
import { S, bus } from '../core/state.js';

function renderWish(){$('#wb').innerHTML=S.wish.length?S.wish.map((w,i)=>`<tr data-w="${i}"><td>${esc(w.title)}</td><td>${esc(w.artist)}</td><td class="ac"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(w.artist+' '+w.title)}" target="_blank" rel="noopener" style="color:var(--a)">▶ chercher</a> <button class="hot" data-a="x">✕</button></td></tr>`).join(''):'<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">Wishlist vide. Ajoute des suggestions avec ★.</td></tr>'}
$('#wb').onclick=e=>{const tr=e.target.closest('tr[data-w]');if(tr&&e.target.dataset.a==='x'){S.wish.splice(+tr.dataset.w,1);sv('wish',S.wish);renderWish()}};
bus.on('tab:wv',renderWish);
bus.on('data:imported',()=>{if($('#wv').style.display!=='none')renderWish()});
