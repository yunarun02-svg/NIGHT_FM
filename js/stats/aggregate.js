// Calculs de statistiques (fonctions pures, testables sans navigateur).
const p2=n=>String(n).padStart(2,'0');
export const monthKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
export const yearKey=ts=>String(new Date(ts).getFullYear());
export const monthLabel=k=>k.slice(5)+'/'+k.slice(2,4);          // '2026-11' → '11/26'
export const dayLabel=k=>k.slice(8)+'/'+k.slice(5,7)+'/'+k.slice(2,4);

export function periods(plays,now=Date.now()){
  const m=new Set([monthKey(now)]),y=new Set([yearKey(now)]);
  for(const p of plays){m.add(monthKey(p.ts));y.add(yearKey(p.ts))}
  return {months:[...m].sort().reverse(),years:[...y].sort().reverse()}}

export function inPeriod(plays,mode,key){if(mode==='all')return plays;const f=mode==='month'?monthKey:yearKey;return plays.filter(p=>f(p.ts)===key)}

const argmax=a=>{let k=-1,m=0;a.forEach((v,i)=>{if(v>m){m=v;k=i}});return k};

export function summarize(list,mode,key){
  const tracks=new Map(),artists=new Map(),hours=Array(24).fill(0),wd=Array(7).fill(0),days=new Map(),months=new Map();
  let n=0,sec=0;
  for(const p of list){n++;sec+=p.sec||0;
    let t=tracks.get(p.path);if(!t){t={path:p.path,title:p.title,artist:p.artist,n:0,sec:0,last:0};tracks.set(p.path,t)}
    t.n++;t.sec+=p.sec||0;if(p.ts>=t.last){t.last=p.ts;t.title=p.title;t.artist=p.artist}
    const an=p.artist||'Artiste inconnu';let a=artists.get(an);if(!a){a={artist:an,n:0,sec:0,paths:new Set(),last:0};artists.set(an,a)}
    a.n++;a.sec+=p.sec||0;a.paths.add(p.path);if(p.ts>a.last)a.last=p.ts;
    const d=new Date(p.ts);hours[d.getHours()]++;wd[(d.getDay()+6)%7]++;
    const dk=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());days.set(dk,(days.get(dk)||0)+1);
    const mk=monthKey(p.ts);months.set(mk,(months.get(mk)||0)+1)}

  // Chronologie : jours du mois / 12 mois de l'année / mois de tout l'historique (années si > 36 mois)
  let tl={labels:[],values:[],title:''};
  if(mode==='month'){const y=+key.slice(0,4),m=+key.slice(5),N=new Date(y,m,0).getDate();
    tl={labels:Array.from({length:N},(_,i)=>String(i+1)),values:Array.from({length:N},(_,i)=>days.get(key+'-'+p2(i+1))||0),title:'ÉCOUTES PAR JOUR'}}
  else if(mode==='year'){tl={labels:Array.from({length:12},(_,i)=>p2(i+1)),values:Array.from({length:12},(_,i)=>months.get(key+'-'+p2(i+1))||0),title:'ÉCOUTES PAR MOIS'}}
  else if(months.size){const ks=[...months.keys()].sort(),[y0,m0]=[+ks[0].slice(0,4),+ks[0].slice(5)],[y1,m1]=[+ks.at(-1).slice(0,4),+ks.at(-1).slice(5)];
    const all=[];for(let y=y0,m=m0;y<y1||(y===y1&&m<=m1);m===12?(y++,m=1):m++)all.push(y+'-'+p2(m));
    if(all.length>36){const ys=[...new Set(all.map(k=>k.slice(0,4)))];tl={labels:ys,values:ys.map(y=>[...months].filter(([k])=>k.startsWith(y)).reduce((s,[,v])=>s+v,0)),title:'ÉCOUTES PAR ANNÉE'}}
    else tl={labels:all.map(monthLabel),values:all.map(k=>months.get(k)||0),title:'ÉCOUTES PAR MOIS'}}

  let bestDay=null;for(const [k,v] of days)if(!bestDay||v>bestDay.n)bestDay={key:k,n:v};
  const fh=argmax(hours);
  return {n,sec,tracks:[...tracks.values()],artists:[...artists.values()].map(a=>({artist:a.artist,n:a.n,sec:a.sec,tn:a.paths.size,last:a.last})),
    hours,wd,timeline:tl,bestDay,favHour:fh<0?null:fh}}
