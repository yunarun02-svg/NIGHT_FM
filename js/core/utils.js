const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ls=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},sv=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dt=t=>t.title.replace(/^\s*\d{1,3}\s*[.\-–_)]\s*/,'')||t.title;
const thumb=t=>t.cover?`<div class="th" style="background-image:url('${t.cover}')"></div>`:'<div class="th">♪</div>';
const fmt=s=>isNaN(s)?'00:00':String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
export {$, $$, ls, sv, esc, norm, dt, thumb, fmt};
