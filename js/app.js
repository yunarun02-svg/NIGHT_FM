import { $, $$, ls, sv, esc, norm, dt, thumb, fmt } from './core/utils.js';
import { idb } from './core/storage.js';

const AUD=/\.(mp3|wav|ogg|flac|m4a|opus|aac)$/i,A=$('#au');
let folders={},all=[],pl=[],view='ALL',queue=[],cur=null,shuf=false,deck=[],hist=[],hp=-1,ctx,bass,comp,an,raf,src,buf,last=0,lim=200,tot=0;
let mood=new Set(ls('mood',ls('cyber_mood_paths',[]))),plists=ls('plists',[]),wish=ls('wish',ls('cyber_wishlist',[]));
let cfg=Object.assign({c:'#00ff66',scan:1,pulse:1,key:localStorage.getItem('lastfm_api_key')||'',bass:'off',vol:.7},ls('cfg',{}));
const save=()=>sv('cfg',cfg);

/* ---------- Paramètres ---------- */
const COLORS=['#00ff66','#00e5ff','#ff2bd6','#ffb000','#ff3030','#9d6bff'];
function applyCfg(keep){document.documentElement.style.setProperty('--a',cfg.c);document.body.classList.toggle('noscan',!cfg.scan);$('#cc').value=cfg.c;if(!keep)$('#hx').value=cfg.c;$('#hx').classList.remove('bad');$('#key').value=cfg.key;$('#scan').checked=!!cfg.scan;$('#pulse').checked=!!cfg.pulse;A.volume=cfg.vol;$('#vol').value=cfg.vol;setBassUI()}
$('#sw').innerHTML=COLORS.map(c=>`<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
$('#sw').onclick=e=>{const c=e.target.dataset.c;if(c){cfg.c=c;save();applyCfg()}};
const parseHex=v=>{v=v.trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(v))v=v.replace(/./g,'$&$&');return /^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():null};
$('#hx').oninput=e=>{const c=parseHex(e.target.value);e.target.classList.toggle('bad',!c&&e.target.value.trim()!=='');if(c){cfg.c=c;save();applyCfg(true)}};
$('#cc').oninput=e=>{cfg.c=e.target.value;save();applyCfg()};
$('#key').onchange=e=>{cfg.key=e.target.value.trim();save()};
$('#scan').onchange=e=>{cfg.scan=+e.target.checked;save();applyCfg()};
$('#pulse').onchange=e=>{cfg.pulse=+e.target.checked;save();if(!raf)raf=requestAnimationFrame(pulse)};
$('#gear').onclick=()=>$('#modal').classList.add('on');
$('#close').onclick=()=>$('#modal').classList.remove('on');
$('#modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('on')};
$('#vol').oninput=e=>{cfg.vol=+e.target.value;A.volume=cfg.vol;save()};

/* ---------- Dossiers ---------- */

function addTrack(file,path,folder){const t={file,path,folder,title:file.name.replace(/\.[^.]+$/,''),artist:'',cover:'',tagged:false};(folders[folder]??=[]).push(t);all.push(t)}
async function walk(dir,prefix,top){for await(const [n,h] of dir.entries()){if(h.kind==='directory')await walk(h,prefix+n+'/',top||n);else if(AUD.test(n))addTrack(await h.getFile(),prefix+n,top||'Racine')}}
async function loadHandle(h){folders={};all=[];$('#cnt').textContent='Analyse...';await walk(h,h.name+'/',null);afterLoad()}
function afterLoad(){$('#recon').style.display='none';$('#cnt').textContent=`${all.length} morceau${all.length>1?'x':''} chargé${all.length>1?'s':''}`;renderFolders();renderPls();setView(view in folders||view==='ALL'||view==='MOOD'||view.startsWith('pl:')?view:'ALL')}
$('#pick').onclick=async()=>{if(window.showDirectoryPicker){try{const h=await showDirectoryPicker();await idb('set',h);await loadHandle(h)}catch{}}else $('#fin').click()};
$('#fin').onchange=e=>{folders={};all=[];[...e.target.files].forEach(f=>{const p=f.webkitRelativePath.split('/');if(p.length>=2&&AUD.test(f.name))addTrack(f,f.webkitRelativePath,p.length===2?'Racine':p[1])});afterLoad()};
(async()=>{const h=await idb('get');if(!h)return;const b=$('#recon');b.textContent=`[ RECONNECTER ${h.name.toUpperCase()} ]`;b.style.display='block';
 const go=async()=>{if(await h.requestPermission({mode:'read'})==='granted')loadHandle(h)};
 b.onclick=go;try{if(await h.queryPermission({mode:'read'})==='granted')loadHandle(h)}catch{}})();
function renderFolders(){const k=Object.keys(folders);$('#folders').innerHTML=k.length?k.map(n=>`<button class="item" data-v="F:${esc(n)}">💾 ${esc(n)} (${folders[n].length})</button>`).join(''):'<p class="dim">Aucun dossier musical.</p>'}

/* ---------- Vues & playlists ---------- */
const byPath=()=>new Map(all.map(t=>[t.path,t]));
function setView(v){view=v;deck=[];const m=byPath();let title;
 if(v==='ALL'){pl=all;title='ALL TRACKS'}else if(v==='MOOD'){pl=all.filter(t=>mood.has(t.path));title='MOOD'}
 else if(v.startsWith('F:')){pl=folders[v.slice(2)]||[];title='DOSSIER // '+v.slice(2)}
 else{const p=plists.find(x=>'pl:'+x.id===v);pl=p?p.paths.map(x=>m.get(x)).filter(Boolean):[];title='PLAYLIST // '+(p?p.name:'')}
 $('#vt').textContent=title;$('#q').value='';lim=200;mt('pv');renderTable();hilite();tagAll(pl)}
function hilite(){$$('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===view))}
function renderPls(){$('#pls').innerHTML=plists.length?plists.map(p=>`<div class="row"><button class="item" data-v="pl:${p.id}">♫ ${esc(p.name)} (${p.paths.length})</button><button data-ren="${p.id}" title="Renommer">✎</button><button data-del="${p.id}" title="Supprimer">✕</button></div>`).join(''):'<p class="dim">Aucune playlist.</p>';hilite()}
function newPl(){const n=(prompt('Nom de la playlist ?')||'').trim();if(!n)return null;const p={id:Date.now().toString(36),name:n,paths:[]};plists.push(p);sv('plists',plists);renderPls();return p}
function addToPl(p,t){if(!p.paths.includes(t.path)){p.paths.push(t.path);sv('plists',plists);renderPls()}}
$('#newpl').onclick=newPl;
$('#pls').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.v)return setView(b.dataset.v);
 const p=plists.find(x=>x.id===(b.dataset.ren||b.dataset.del));if(!p)return;
 if(b.dataset.ren){const n=(prompt('Nouveau nom ?',p.name)||'').trim();if(n)p.name=n}
 else if(confirm(`Supprimer « ${p.name} » ?`)){plists=plists.filter(x=>x!==p);if(view==='pl:'+p.id)view='ALL'}
 sv('plists',plists);renderPls();setView(view)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&!e.target.closest('#pls'))setView(b.dataset.v);if(!e.target.closest('#menu'))$('#menu').style.display='none'});

/* ---------- Onglets ---------- */
$$('[data-lt]').forEach(b=>b.onclick=()=>{$$('[data-lt]').forEach(x=>x.classList.toggle('on',x===b));$('#p-fold').style.display=b.dataset.lt==='fold'?'':'none';$('#p-reco').style.display=b.dataset.lt==='reco'?'':'none'});
function mt(id){$$('[data-mt]').forEach(x=>x.classList.toggle('on',x.dataset.mt===id));['pv','qv','wv'].forEach(v=>$('#'+v).style.display=v===id?'':'none');if(id==='qv')renderQueue();if(id==='wv')renderWish()}
$$('[data-mt]').forEach(b=>b.onclick=()=>mt(b.dataset.mt));

/* ---------- Tableaux ---------- */
function renderTable(){const q=norm($('#q').value),inPl=view.startsWith('pl:');
 const rows=pl.map((t,i)=>({t,i})).filter(({t})=>!q||norm(t.title+' '+t.artist).includes(q));
 tot=rows.length;$('#tb').innerHTML=rows.length?rows.slice(0,lim).map(({t,i})=>`<tr class="t ${t===cur?'play':''}" data-i="${i}"><td><div class="tt">${thumb(t)}<span title="${esc(dt(t))}">${esc(dt(t))}</span>${mood.has(t.path)?'<b class="hrt">♥</b>':''}</div></td><td>${esc(t.artist||'…')}</td><td class="ac"><button data-a="menu" title="Actions">+</button></td></tr>`).join('')+(tot>lim?`<tr data-more class="t"><td colspan="3" style="text-align:center;padding:12px;color:var(--a)">▼ Afficher plus (${tot-lim})</td></tr>`:''):`<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">${all.length?'Aucun morceau ici.':'Sélectionne un dossier pour commencer.'}</td></tr>`}
$('#q').oninput=()=>{lim=200;renderTable()};
$('main').addEventListener('scroll',e=>{const m=e.target;if(tot>lim&&$('#pv').style.display!=='none'&&m.scrollTop+m.clientHeight>m.scrollHeight-400){lim+=200;renderTable()}});
$('#tb').onclick=e=>{if(e.target.closest('tr[data-more]')){lim+=200;return renderTable()}const tr=e.target.closest('tr[data-i]');if(!tr)return;const t=pl[+tr.dataset.i];
 if(!e.target.closest('button'))return play(t);
 const inPl=view.startsWith('pl:'),m=$('#menu'),inM=mood.has(t.path);
 m.innerHTML=`<div data-k="next">↰ Lire ensuite</div><div data-k="end">⇲ Ajouter à la file d'attente</div><div data-k="mood">${inM?'✕ Retirer du Mood':'♥ Ajouter au Mood'}</div>`+(plists.length?'<div class="sep">PLAYLISTS</div>':'')+plists.map(p=>`<div data-k="pl:${p.id}">♫ ${esc(p.name)}</div>`).join('')+'<div class="sep">NOUVEAU</div><div data-k="new">+ Nouvelle playlist</div>'+(inPl?'<div class="sep">CETTE PLAYLIST</div><div data-k="rm">✕ Retirer de cette playlist</div>':'');
 m.style.display='block';const r=e.target.getBoundingClientRect();m.style.left=Math.max(4,Math.min(r.right-200,innerWidth-210))+'px';m.style.top=Math.max(4,Math.min(r.bottom+4,innerHeight-m.offsetHeight-100))+'px';e.stopPropagation();
 m.onclick=ev=>{const k=ev.target.dataset.k;if(!k)return;m.style.display='none';
  if(k==='next'){queue.unshift(t);qc()}else if(k==='end'){queue.push(t);qc()}
  else if(k==='mood'){inM?mood.delete(t.path):mood.add(t.path);sv('mood',[...mood]);if(view==='MOOD')setView('MOOD');else renderTable()}
  else if(k==='rm'){const p=plists.find(x=>'pl:'+x.id===view);p.paths=p.paths.filter(x=>x!==t.path);sv('plists',plists);renderPls();setView(view)}
  else{const p=k==='new'?newPl():plists.find(x=>'pl:'+x.id===k||x.id===k.slice(3));if(p)addToPl(p,t)}}};
const qc=()=>{$('#qc').textContent=queue.length;if($('#qv').style.display!=='none')renderQueue()};
function renderQueue(){$('#qb').innerHTML=queue.length?queue.map((t,i)=>`<tr data-q="${i}"><td><div class="tt">${thumb(t)}<span>${esc(dt(t))}</span></div></td><td>${esc(t.artist)}</td><td class="ac"><button data-a="up">▲</button><button data-a="dn">▼</button><button data-a="x" class="hot">✕</button></td></tr>`).join(''):'<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">La file est vide. Ajoute des morceaux avec ↰ ou ⇲.</td></tr>'}
$('#qb').onclick=e=>{const tr=e.target.closest('tr[data-q]'),a=e.target.closest('button')?.dataset.a;if(!tr||!a)return;const i=+tr.dataset.q;
 if(a==='x')queue.splice(i,1);else{const j=a==='up'?i-1:i+1;if(j<0||j>=queue.length)return;[queue[i],queue[j]]=[queue[j],queue[i]]}qc()};
function renderWish(){$('#wb').innerHTML=wish.length?wish.map((w,i)=>`<tr data-w="${i}"><td>${esc(w.title)}</td><td>${esc(w.artist)}</td><td class="ac"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(w.artist+' '+w.title)}" target="_blank" rel="noopener" style="color:var(--a)">▶ chercher</a> <button class="hot" data-a="x">✕</button></td></tr>`).join(''):'<tr><td colspan="3" class="dim" style="padding:30px;text-align:center">Wishlist vide. Ajoute des suggestions avec ★.</td></tr>'}
$('#wb').onclick=e=>{const tr=e.target.closest('tr[data-w]');if(tr&&e.target.dataset.a==='x'){wish.splice(+tr.dataset.w,1);sv('wish',wish);renderWish()}};

/* ---------- Tags ID3 ---------- */
const small=pic=>new Promise(res=>{try{const u=URL.createObjectURL(new Blob([new Uint8Array(pic.data)],{type:pic.format})),i=new Image();
 i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=112;const k=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-k)/2,(i.height-k)/2,k,k,0,0,112,112);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.75))};
 i.onerror=()=>{URL.revokeObjectURL(u);res('')};i.src=u}catch{res('')}});
function tag(t){return t.tagged?Promise.resolve():new Promise(r=>{t.tagged=true;if(!window.jsmediatags){t.artist='Artiste inconnu';return r()}
 jsmediatags.read(t.file,{onSuccess:({tags})=>{t.title=tags.title||t.title;t.artist=tags.artist||'Artiste inconnu';if(tags.picture)small(tags.picture).then(u=>{t.cover=u;r()});else r()},onError:()=>{t.artist='Artiste inconnu';r()}})})}
let tagRun=0;async function tagAll(list){const id=++tagRun;let n=0;for(const t of list){if(id!==tagRun)return;if(!t.tagged){await tag(t);if(++n%60===0)renderTable()}}if(id===tagRun&&n)renderTable()}

/* ---------- Audio & bass boost ---------- */
const BASS={off:0,low:4,mid:8,high:12},BL={off:'OFF',low:'FAIBLE',mid:'MOYEN',high:'ÉLEVÉ'};
function initAudio(){if(ctx)return;ctx=new (window.AudioContext||window.webkitAudioContext)();src=ctx.createMediaElementSource(A);
 bass=ctx.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=150;
 comp=ctx.createDynamicsCompressor();comp.knee.value=8;comp.attack.value=.003;comp.release.value=.25;comp.threshold.value=-14;comp.ratio.value=8;
 an=ctx.createAnalyser();an.fftSize=256;setBass(cfg.bass)}
function route(){src.disconnect();bass.disconnect();comp.disconnect();if(cfg.bass==='off'){src.connect(ctx.destination);src.connect(an)}else{src.connect(bass);bass.connect(comp);comp.connect(ctx.destination);comp.connect(an)}}
function setBassUI(){const b=$('#bb');b.textContent=BL[cfg.bass];b.classList.toggle('on',cfg.bass!=='off');$$('#bm div').forEach(d=>d.classList.toggle('on',d.dataset.b===cfg.bass))}
function setBass(l){cfg.bass=l;save();setBassUI();if(!ctx)return;bass.gain.value=BASS[l];route()}
$('#bb').onclick=e=>{e.stopPropagation();$('#bm').classList.toggle('on')};
$('#bm').onclick=e=>{if(e.target.dataset.b)setBass(e.target.dataset.b)};
document.addEventListener('click',()=>$('#bm').classList.remove('on'));
function pulse(t){raf=0;const F=$('footer');if(A.paused||document.hidden||!an||!cfg.pulse){F.style.setProperty('--p',0);return}
 raf=requestAnimationFrame(pulse);if(t-last<33)return;last=t;buf??=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(buf);let s=0;for(let i=0;i<5;i++)s+=buf[i];F.style.setProperty('--p',Math.max(0,(s/5/255-.55)*2.2).toFixed(2))}

/* ---------- Lecture ---------- */
let url='';
async function play(t,fromHist){if(!t)return;cur=t;deck=deck.filter(x=>x!==t);
 if(!fromHist){hist.length=hp+1;hist.push(t);hp=hist.length-1}
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(t.file);A.src=url;
 initAudio();if(ctx.state==='suspended')ctx.resume();
 $('#ti').textContent=dt(t);$('#ar').textContent='Lecture...';
 try{await A.play()}catch{}
 tag(t).then(()=>{if(cur===t){ui();reco(t)}renderTable()});ui();setPlayIcon(true);if(!raf)raf=requestAnimationFrame(pulse);renderTable()}
function ui(){const t=cur;if(!t)return;$('#ti').textContent=dt(t);$('#ar').textContent=t.artist||'—';document.title=`${t.title} · NIGHT_FM`;
 const c=$('#cov');c.style.backgroundImage=t.cover?`url("${t.cover}")`:'none';c.textContent=t.cover?'':'N/A';
 const l=$('#ly');l.href='https://www.google.com/search?q='+encodeURIComponent((t.artist&&t.artist!=='Artiste inconnu'?t.artist+' ':'')+t.title+' paroles');l.style.display='inline';
 if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist||''})}
const setPlayIcon=p=>{$('#pb').textContent=p?'⏸':'▶'};
function pickShuffle(){
 if(!deck.length){const n=Math.min(10,pl.length>>1),rec=hist.slice(-n);const d=pl.slice();for(let i=d.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  deck=d.filter(x=>!rec.includes(x)).concat(d.filter(x=>rec.includes(x)))}
 let k=deck.findIndex(x=>x!==cur&&!(cur&&x.artist&&x.artist===cur.artist));if(k<0)k=deck.findIndex(x=>x!==cur);if(k<0)k=0;
 return deck.splice(k,1)[0]}
function next(){if(queue.length){const t=queue.shift();qc();return play(t)}
 if(hp<hist.length-1)return play(hist[++hp],true);
 if(!pl.length)return;
 if(shuf)return play(pickShuffle());
 const i=pl.indexOf(cur);play(pl[(i+1)%pl.length])}
function prev(){if(A.currentTime>3){A.currentTime=0;return}
 if(hp>0)return play(hist[--hp],true);
 if(!pl.length)return;const i=pl.indexOf(cur);play(pl[(i<=0?pl.length:i)-1])}
function toggle(){if(!cur)return next();if(A.paused){initAudio();ctx.resume();A.play();setPlayIcon(true)}else{A.pause();setPlayIcon(false)}}
$('#pb').onclick=toggle;$('#nx').onclick=next;$('#pv2').onclick=prev;
$('#rp').onclick=()=>{if(cur){A.currentTime=0;A.play();setPlayIcon(true)}};
$('#sh').onclick=()=>{shuf=!shuf;deck=[];$('#sh').classList.toggle('on',shuf)};
A.onended=next;A.addEventListener('play',()=>{if(!raf)raf=requestAnimationFrame(pulse)});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!A.paused&&!raf)raf=requestAnimationFrame(pulse)});
A.ontimeupdate=()=>{if(isNaN(A.duration))return;$('#bf').style.width=A.currentTime/A.duration*100+'%';$('#ct').textContent=fmt(A.currentTime);$('#du').textContent=fmt(A.duration)};
$('#bar').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();if(A.duration)A.currentTime=(e.clientX-r.left)/r.width*A.duration};
if('mediaSession' in navigator){const m=navigator.mediaSession;m.setActionHandler('play',toggle);m.setActionHandler('pause',toggle);m.setActionHandler('previoustrack',prev);m.setActionHandler('nexttrack',next)}
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;
 if(e.key===' '){e.preventDefault();toggle()}else if(e.key==='ArrowRight'){e.preventDefault();next()}else if(e.key==='ArrowLeft'){e.preventDefault();prev()}});

/* ---------- Last.fm ---------- */
function reco(t){const box=$('#recos');if(!cfg.key||!t.artist||t.artist==='Artiste inconnu'){box.innerHTML='<p class="dim">Scanner inactif : ajoute une clé API Last.fm dans ⚙.</p>';return}
 fetch(`https://ws.audioscrobbler.com/2.0/?method=track.getsimilar&artist=${encodeURIComponent(t.artist)}&track=${encodeURIComponent(t.title)}&api_key=${cfg.key}&limit=6&format=json`).then(r=>r.json()).then(d=>{
  const l=d.similartracks?.track||[];box.innerHTML=l.length?l.map(x=>`<div class="reco"><div style="display:flex;justify-content:space-between;gap:6px"><span>${esc(x.name)}</span><button data-wa="${esc(x.artist.name)}" data-wt="${esc(x.name)}" title="Ajouter à la wishlist">★</button></div><span class="dim">${esc(x.artist.name)}</span></div>`).join(''):'<p class="dim">Aucune suggestion trouvée.</p>'}).catch(()=>{box.innerHTML='<p class="dim">Erreur de connexion à Last.fm.</p>'})}
$('#recos').onclick=e=>{const b=e.target.closest('[data-wa]');if(!b)return;if(!wish.some(w=>w.artist===b.dataset.wa&&w.title===b.dataset.wt)){wish.push({artist:b.dataset.wa,title:b.dataset.wt});sv('wish',wish)}b.classList.add('hot')};

applyCfg();renderPls();renderTable();
