// Web Audio : bass boost + compresseur, analyseur pour la pulsation du footer.
import { $, $$ } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';
import { save } from '../settings/settings.js';

let ctx,bass,comp,an,raf,src,buf,last=0;
const BASS={off:0,low:4,mid:8,high:12},BL={off:'OFF',low:'FAIBLE',mid:'MOYEN',high:'ÉLEVÉ'};
export const BASS_LEVELS=Object.keys(BASS);

function initAudio(){if(ctx)return;ctx=new (window.AudioContext||window.webkitAudioContext)();src=ctx.createMediaElementSource(A);
  bass=ctx.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=150;
  comp=ctx.createDynamicsCompressor();comp.knee.value=8;comp.attack.value=.003;comp.release.value=.25;comp.threshold.value=-14;comp.ratio.value=8;
  an=ctx.createAnalyser();an.fftSize=256;setBass(S.cfg.bass)}
export function ensureAudio(){initAudio();if(ctx.state==='suspended')ctx.resume()}
function route(){src.disconnect();bass.disconnect();comp.disconnect();
  if(S.cfg.bass==='off'){src.connect(ctx.destination);src.connect(an)}else{src.connect(bass);bass.connect(comp);comp.connect(ctx.destination);comp.connect(an)}}
function setBassUI(){const b=$('#bb');b.textContent=BL[S.cfg.bass];b.classList.toggle('on',S.cfg.bass!=='off');$$('#bm div').forEach(d=>d.classList.toggle('on',d.dataset.b===S.cfg.bass))}
function setBass(l){S.cfg.bass=l;save();setBassUI();if(!ctx)return;bass.gain.value=BASS[l];route()}
$('#bb').onclick=e=>{e.stopPropagation();$('#bm').classList.toggle('on')};
$('#bm').onclick=e=>{if(e.target.dataset.b)setBass(e.target.dataset.b)};
document.addEventListener('click',()=>$('#bm').classList.remove('on'));

function pulse(t){raf=0;const F=$('footer');if(A.paused||document.hidden||!an||!S.cfg.pulse){F.style.setProperty('--p',0);return}
  raf=requestAnimationFrame(pulse);if(t-last<33)return;last=t;buf??=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(buf);
  let s=0;for(let i=0;i<5;i++)s+=buf[i];F.style.setProperty('--p',Math.max(0,(s/5/255-.55)*2.2).toFixed(2))}
export const kick=()=>{if(!raf)raf=requestAnimationFrame(pulse)};

bus.on('cfg:applied',setBassUI);
bus.on('pulse:kick',kick);
A.addEventListener('play',kick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!A.paused)kick()});
