// Export / import JSON : réglages, favoris (mood), playlists, wishlist, statistiques d'écoute.
// L'import FUSIONNE avec les données existantes (rien n'est supprimé) et valide tout le contenu.
import { $, sv } from '../core/utils.js';
import { S, bus } from '../core/state.js';
import { dbAddMany, dbAll } from '../core/storage.js';
import { applyCfg, save, parseHex } from './settings.js';
import { BASS_LEVELS } from '../player/audio.js';
import { toast } from '../interface/toast.js';

const VER=1, MAX_BYTES=50e6;

function exportData(){
  const data={app:'NIGHT_FM',version:VER,exportedAt:new Date().toISOString(),
    cfg:S.cfg,mood:[...S.mood],playlists:S.plists,wishlist:S.wish,
    stats:S.plays.map(({id,...p})=>p)};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
  a.download=`night_fm_sauvegarde_${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast(`Export terminé : ${S.plists.length} playlist(s), ${S.mood.size} favori(s), ${S.plays.length} écoute(s)`)}

// Validation stricte : on ne garde que des types attendus, avec des longueurs bornées.
export function sanitize(d){
  if(!d||typeof d!=='object'||d.app!=='NIGHT_FM')throw new Error("Ce fichier n'est pas une sauvegarde NIGHT_FM.");
  if(typeof d.version!=='number'||d.version>VER)throw new Error('Version de sauvegarde non supportée.');
  const str=(v,n=500)=>typeof v==='string'?v.slice(0,n):'',num=v=>Number.isFinite(v)&&v>=0?v:0,arr=v=>Array.isArray(v)?v:[];
  const out={cfg:{},mood:[],plists:[],wish:[],plays:[]},c=d.cfg&&typeof d.cfg==='object'?d.cfg:{};
  const hex=parseHex(str(c.c,9));if(hex)out.cfg.c=hex;
  if('scan'in c)out.cfg.scan=c.scan?1:0;
  if('pulse'in c)out.cfg.pulse=c.pulse?1:0;
  if(BASS_LEVELS.includes(c.bass))out.cfg.bass=c.bass;
  if(typeof c.vol==='number'&&c.vol>=0&&c.vol<=1)out.cfg.vol=c.vol;
  if(typeof c.key==='string')out.cfg.key=c.key.trim().slice(0,100);
  out.mood=arr(d.mood).filter(x=>typeof x==='string'&&x).map(x=>x.slice(0,1000));
  out.plists=arr(d.playlists).filter(p=>p&&typeof p.id==='string'&&p.id&&typeof p.name==='string'&&Array.isArray(p.paths))
    .map(p=>({id:p.id.slice(0,40),name:p.name.slice(0,100),paths:p.paths.filter(x=>typeof x==='string').map(x=>x.slice(0,1000))}));
  out.wish=arr(d.wishlist).filter(w=>w&&typeof w.title==='string'&&typeof w.artist==='string')
    .map(w=>({artist:w.artist.slice(0,200),title:w.title.slice(0,200)}));
  out.plays=arr(d.stats).filter(p=>p&&Number.isFinite(p.ts)&&p.ts>0&&typeof p.path==='string'&&p.path)
    .map(p=>({ts:Math.floor(p.ts),path:p.path.slice(0,1000),title:str(p.title,300),artist:str(p.artist,200),dur:num(p.dur),sec:num(p.sec)}));
  return out}

// Fusion dans l'état courant. Renvoie le nombre d'éléments ajoutés.
export async function merge(x){
  const r={mood:0,plists:0,wish:0,plays:0};
  Object.assign(S.cfg,x.cfg);save();
  for(const p of x.mood)if(!S.mood.has(p)){S.mood.add(p);r.mood++}
  for(const p of x.plists){const e=S.plists.find(q=>q.id===p.id);
    if(e){const n=p.paths.filter(a=>!e.paths.includes(a));e.paths.push(...n)}else{S.plists.push(p);r.plists++}}
  for(const w of x.wish)if(!S.wish.some(q=>q.artist===w.artist&&q.title===w.title)){S.wish.push(w);r.wish++}
  const seen=new Set(S.plays.map(p=>p.ts+'|'+p.path)),fresh=x.plays.filter(p=>!seen.has(p.ts+'|'+p.path));
  if(fresh.length){await dbAddMany('plays',fresh);S.plays=(await dbAll('plays'))||S.plays.concat(fresh)}
  r.plays=fresh.length;
  sv('mood',[...S.mood]);sv('plists',S.plists);sv('wish',S.wish);
  return r}

async function importFile(file){
  try{
    if(file.size>MAX_BYTES)throw new Error('Fichier trop volumineux.');
    let d;try{d=JSON.parse(await file.text())}catch{throw new Error("Ce fichier n'est pas un JSON valide.")}
    const x=sanitize(d);
    if(!confirm(`Importer « ${file.name} » ?\n\nLes données seront FUSIONNÉES avec les tiennes (rien n'est supprimé) :\n${x.plists.length} playlist(s), ${x.mood.length} favori(s), ${x.wish.length} wishlist, ${x.plays.length} écoute(s). Les réglages seront remplacés par ceux du fichier.`))return;
    const r=await merge(x);applyCfg();bus.emit('data:imported');
    toast(`Import terminé : +${r.plists} playlist(s), +${r.mood} favori(s), +${r.wish} wishlist, +${r.plays} écoute(s)`,5000)
  }catch(e){toast('Import impossible : '+e.message,5000)}}

$('#exp').onclick=exportData;
$('#imp').onclick=()=>$('#impf').click();
$('#impf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f)};
