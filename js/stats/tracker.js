// Comptage des écoutes.
// Une écoute est comptabilisée quand le morceau a été réellement ÉCOUTÉ pendant 30 s
// (temps cumulé de lecture : les sauts dans la barre de progression ne comptent pas).
// Morceau de moins de 60 s : seuil = la moitié de sa durée.
// Relancer un morceau (fin → relecture, ou bouton ⟳) crée une nouvelle écoute.
// Chaque écoute est enregistrée avec sa date ; son temps d'écoute total est mis à jour jusqu'à la fin du morceau.
import { dt } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';
import { dbAll, dbPut } from '../core/storage.js';

export const MIN_SEC=30;
export const needed=d=>d>0&&d<2*MIN_SEC?d/2:MIN_SEC;     // NaN / durée inconnue → 30 s

let tr=null;   // suivi du morceau en cours : {t, acc, last, rec, dirty, idp}

export async function loadPlays(){S.plays=(await dbAll('plays'))||[]}

function persist(x){if(!x.rec)return;x.rec.sec=Math.round(x.acc);x.dirty=false;
  // Les écritures sont chaînées pour garantir qu'un enregistrement n'est jamais créé deux fois.
  x.idp=(x.idp||Promise.resolve()).then(async()=>{
    if(x.rec.id===undefined){const id=await dbPut('plays',x.rec);if(id!==undefined)x.rec.id=id}
    else await dbPut('plays',x.rec)})}
export function flush(){if(tr&&tr.rec&&tr.dirty)persist(tr)}

function commit(){const t=tr.t;
  tr.rec={ts:Date.now(),path:t.path,title:dt(t),artist:t.artist||'Artiste inconnu',dur:Math.round(A.duration)||0,sec:Math.round(tr.acc)};
  S.plays.push(tr.rec);persist(tr);bus.emit('stats:changed')}

function start(t){flush();tr={t,acc:0,last:0,rec:null,dirty:false,idp:null}}

A.addEventListener('timeupdate',()=>{if(!tr)return;
  const c=A.currentTime,d=c-tr.last;tr.last=c;
  if(d>0&&d<3){tr.acc+=d;tr.dirty=true;if(!tr.rec&&tr.acc>=needed(A.duration))commit()}});   // d ≥ 3 s : saut manuel, ignoré
A.addEventListener('seeked',()=>{if(tr)tr.last=A.currentTime});
A.addEventListener('ended',flush);
A.addEventListener('pause',flush);
bus.on('track:start',start);
bus.on('track:replay',t=>start(t));
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
addEventListener('pagehide',flush);
setInterval(flush,30000);
