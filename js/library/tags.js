// Lecture des tags ID3 (jsmediatags) avec cache persistant dans IndexedDB.
// Une entrée du cache est valide tant que la taille et la date de modification du fichier n'ont pas changé.
import { S, bus } from '../core/state.js';
import { dbAll, dbPutMany } from '../core/storage.js';

const cache=new Map(),pend=new Map();let loaded,tm;

export const loadTagCache=()=>loaded??=dbAll('tags').then(a=>{for(const e of a||[])cache.set(e.path,e)});

// Applique le cache aux morceaux : titre, artiste, album et pochette immédiatement disponibles.
export function applyCache(list){let n=0;
  for(const t of list){const e=cache.get(t.path);
    if(e&&e.size===t.file.size&&e.mtime===t.file.lastModified){t.title=e.title||t.title;t.artist=e.artist;t.album=e.album||'';t.cover=e.cover||'';t.tagged=true;n++}}
  return n}

function queueSave(t){
  const e={path:t.path,size:t.file.size,mtime:t.file.lastModified,title:t.title,artist:t.artist,album:t.album||'',cover:t.cover||''};
  cache.set(t.path,e);pend.set(t.path,e);clearTimeout(tm);tm=setTimeout(flush,1500)}
export function flush(){clearTimeout(tm);if(!pend.size)return;const e=[...pend];pend.clear();return dbPutMany('tags',e)}
addEventListener('pagehide',flush);

const small=pic=>new Promise(res=>{try{const u=URL.createObjectURL(new Blob([new Uint8Array(pic.data)],{type:pic.format})),i=new Image();
  i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=112;const k=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-k)/2,(i.height-k)/2,k,k,0,0,112,112);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.75))};
  i.onerror=()=>{URL.revokeObjectURL(u);res('')};i.src=u}catch{res('')}});

export function tag(t){return t.tagged?Promise.resolve():new Promise(r=>{t.tagged=true;
  if(!window.jsmediatags){t.artist='Artiste inconnu';return r()}          // lib absente : on ne met rien en cache
  const done=()=>{queueSave(t);r()};
  jsmediatags.read(t.file,{
    onSuccess:({tags})=>{t.title=tags.title||t.title;t.artist=tags.artist||'Artiste inconnu';t.album=tags.album||'';
      if(tags.picture)small(tags.picture).then(u=>{t.cover=u;done()});else done()},
    onError:()=>{t.artist='Artiste inconnu';done()}})})}

let tagRun=0;
export async function tagAll(list){const id=++tagRun;let n=0;
  for(const t of list){if(id!==tagRun)return;if(!t.tagged){await tag(t);if(++n%60===0)bus.emit('tags:updated')}}
  if(id===tagRun&&n){bus.emit('tags:updated');flush()}}
