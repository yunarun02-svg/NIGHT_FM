// Lecture : play / next / prev / aléatoire, contrôles, Media Session, raccourcis clavier.
import { $, dt, fmt } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';
import { tag } from '../library/tags.js';
import { ensureAudio, kick } from './audio.js';

let url='';
export async function play(t,fromHist){if(!t)return;S.cur=t;S.deck=S.deck.filter(x=>x!==t);
  if(!fromHist){S.hist.length=S.hp+1;S.hist.push(t);S.hp=S.hist.length-1}
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(t.file);A.src=url;
  bus.emit('track:start',t);
  ensureAudio();
  $('#ti').textContent=dt(t);$('#ar').textContent='Lecture...';
  try{await A.play()}catch{}
  tag(t).then(()=>{if(S.cur===t){ui();bus.emit('track:ready',t)}bus.emit('track:change')});
  ui();setPlayIcon(true);kick();bus.emit('track:change')}

function ui(){const t=S.cur;if(!t)return;$('#ti').textContent=dt(t);$('#ar').textContent=t.artist||'—';document.title=`${t.title} · NIGHT_FM`;
  const c=$('#cov');c.style.backgroundImage=t.cover?`url("${t.cover}")`:'none';c.textContent=t.cover?'':'N/A';
  $('#ly').style.display='inline-block';
  if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist||''})}
export const setPlayIcon=p=>{$('#pb').textContent=p?'⏸':'▶'};

function pickShuffle(){
  if(!S.deck.length){const n=Math.min(10,S.pl.length>>1),rec=S.hist.slice(-n);const d=S.pl.slice();for(let i=d.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
    S.deck=d.filter(x=>!rec.includes(x)).concat(d.filter(x=>rec.includes(x)))}
  let k=S.deck.findIndex(x=>x!==S.cur&&!(S.cur&&x.artist&&x.artist===S.cur.artist));if(k<0)k=S.deck.findIndex(x=>x!==S.cur);if(k<0)k=0;
  return S.deck.splice(k,1)[0]}
export function next(){if(S.queue.length){const t=S.queue.shift();bus.emit('queue:changed');return play(t)}
  if(S.hp<S.hist.length-1)return play(S.hist[++S.hp],true);
  if(!S.pl.length)return;
  if(S.shuf)return play(pickShuffle());
  const i=S.pl.indexOf(S.cur);play(S.pl[(i+1)%S.pl.length])}
export function prev(){if(A.currentTime>3){A.currentTime=0;return}
  if(S.hp>0)return play(S.hist[--S.hp],true);
  if(!S.pl.length)return;const i=S.pl.indexOf(S.cur);play(S.pl[(i<=0?S.pl.length:i)-1])}
function toggle(){if(!S.cur)return next();if(A.paused){ensureAudio();A.play();setPlayIcon(true)}else{A.pause();setPlayIcon(false)}}

$('#pb').onclick=toggle;$('#nx').onclick=next;$('#pv2').onclick=prev;
$('#rp').onclick=()=>{if(S.cur){A.currentTime=0;A.play();setPlayIcon(true);bus.emit('track:replay',S.cur)}};
$('#sh').onclick=()=>{S.shuf=!S.shuf;S.deck=[];$('#sh').classList.toggle('on',S.shuf)};
A.onended=next;
A.ontimeupdate=()=>{if(isNaN(A.duration))return;$('#bf').style.width=A.currentTime/A.duration*100+'%';$('#ct').textContent=fmt(A.currentTime);$('#du').textContent=fmt(A.duration)};
$('#bar').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();if(A.duration)A.currentTime=(e.clientX-r.left)/r.width*A.duration};
if('mediaSession' in navigator){const m=navigator.mediaSession;m.setActionHandler('play',toggle);m.setActionHandler('pause',toggle);m.setActionHandler('previoustrack',prev);m.setActionHandler('nexttrack',next)}
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;
  if(e.key===' '){e.preventDefault();toggle()}else if(e.key==='ArrowRight'){e.preventDefault();next()}else if(e.key==='ArrowLeft'){e.preventDefault();prev()}});
