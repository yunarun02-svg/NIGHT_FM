// Paroles via lrclib.net (gratuit, sans clé). Résultats (et « introuvable ») mis en cache dans IndexedDB.
import { dbGet, dbPut } from '../core/storage.js';
import { dt, norm } from '../core/utils.js';

const BASE='https://lrclib.net/api/search',MISS_TTL=7*864e5,MAX_GAP=5;   // MAX_GAP : écart de durée toléré (s) pour garder la version synchronisée
const known=t=>t.artist&&t.artist!=='Artiste inconnu'?t.artist:'';
export const lrcKey=t=>norm(known(t)+'|'+dt(t));

// "[01:23.45] texte" → [{t:83.45,s:'texte'}], plusieurs horodatages par ligne possibles, trié par temps.
export function parseLrc(txt){const out=[];
  for(const line of String(txt||'').split(/\r?\n/)){
    const m=[...line.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];if(!m.length)continue;
    const s=line.replace(/\[[^\]]*\]/g,'').trim();
    for(const x of m)out.push({t:+x[1]*60+parseFloat(x[2].replace(':','.')),s})}
  return out.sort((a,b)=>a.t-b.t)}
const stripLrc=txt=>String(txt||'').split(/\r?\n/).map(l=>l.replace(/\[[^\]]*\]/g,'').trim()).filter((l,i,a)=>l||a[i-1]).join('\n').trim();

async function query(params,signal){const r=await fetch(BASE+'?'+new URLSearchParams(params),{signal});if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();return Array.isArray(d)?d:[]}

// Choisit le meilleur résultat : durée proche du fichier, synchronisé de préférence.
export function pick(list,dur){
  const c=list.filter(x=>x&&(x.syncedLyrics||x.plainLyrics||x.instrumental));if(!c.length)return null;
  const gap=x=>dur&&x.duration?Math.abs(x.duration-dur):0;
  c.sort((a,b)=>((gap(a)<=MAX_GAP?0:1)-(gap(b)<=MAX_GAP?0:1))||((b.syncedLyrics?1:0)-(a.syncedLyrics?1:0))||(gap(a)-gap(b)));
  return {x:c[0],gap:gap(c[0])}}

// Renvoie {syn,plain,instr,miss,ts}. Lève une erreur en cas de souci réseau (non mis en cache).
export async function getLyrics(t,dur,signal){
  const key=lrcKey(t),c=await dbGet('lyrics',key);
  if(c&&(!c.miss||Date.now()-c.ts<MISS_TTL))return c;
  const title=dt(t),artist=known(t);
  let list=await query(artist?{track_name:title,artist_name:artist}:{track_name:title},signal);
  if(!list.length&&artist)list=await query({q:artist+' '+title},signal);
  const p=pick(list,dur),rec={ts:Date.now(),syn:'',plain:'',instr:false,miss:false};
  if(!p)rec.miss=true;
  else{const x=p.x;rec.instr=!!x.instrumental&&!x.syncedLyrics&&!x.plainLyrics;
    rec.plain=x.plainLyrics||stripLrc(x.syncedLyrics);
    if(x.syncedLyrics&&p.gap<=MAX_GAP)rec.syn=x.syncedLyrics}   // durée trop différente : texte seul, la synchro serait fausse
  await dbPut('lyrics',rec,key);return rec}
