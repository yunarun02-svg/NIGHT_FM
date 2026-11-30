// Accès IndexedDB — base « nfm », version 2.
// Stores : k (handle du dossier musique), tags (cache ID3 + pochettes),
//          lyrics (cache des paroles), plays (historique des écoutes).
// Si IndexedDB est indisponible, toutes les fonctions résolvent undefined sans planter.
let dbp;
const open=()=>dbp??=new Promise(res=>{try{
  const q=indexedDB.open('nfm',2);
  q.onupgradeneeded=()=>{const d=q.result;
    for(const s of ['k','tags','lyrics'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s);
    if(!d.objectStoreNames.contains('plays'))d.createObjectStore('plays',{keyPath:'id',autoIncrement:true})};
  q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();res(q.result)};
  q.onerror=q.onblocked=()=>res(null)}catch{res(null)}});
const run=(store,mode,fn)=>open().then(db=>db?new Promise(res=>{try{
  const tx=db.transaction(store,mode),r=fn(tx.objectStore(store));
  tx.oncomplete=()=>res(r?r.result:undefined);tx.onerror=tx.onabort=()=>res()}catch{res()}}):undefined);

const dbGet=(s,k)=>run(s,'readonly',o=>o.get(k));
const dbAll=s=>run(s,'readonly',o=>o.getAll());
const dbPut=(s,v,k)=>run(s,'readwrite',o=>k===undefined?o.put(v):o.put(v,k));      // renvoie la clé
const dbPutMany=(s,entries)=>run(s,'readwrite',o=>{for(const [k,v] of entries)o.put(v,k)});
const dbAddMany=(s,list)=>run(s,'readwrite',o=>{for(const v of list)o.put(v)});
const dbClear=s=>run(s,'readwrite',o=>o.clear());

// Compatibilité avec l'ancien code : handle du dossier musique
const idb=(m,v)=>m==='get'?dbGet('k','h'):dbPut('k',v,'h');

export { idb, dbGet, dbAll, dbPut, dbPutMany, dbAddMany, dbClear };
