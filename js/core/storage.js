const idb=(m,v)=>new Promise(r=>{try{const q=indexedDB.open('nfm',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onerror=()=>r();q.onsuccess=()=>{const s=q.result.transaction('k',m==='get'?'readonly':'readwrite').objectStore('k'),x=m==='get'?s.get('h'):s.put(v,'h');x.onsuccess=()=>r(x.result);x.onerror=()=>r()}}catch{r()}});
export { idb };
