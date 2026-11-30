// Gestion des erreurs de lecture : message discret puis passage au morceau suivant.
// Garde-fou : si plusieurs fichiers de suite sont illisibles, on arrête au lieu de boucler.
import { dt } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';
import { toast } from '../interface/toast.js';
import { next, setPlayIcon } from './player.js';

let fails=0,handled=false;
bus.on('track:start',t=>{t.bad=false;handled=false});   // chaque lancement repart de zéro
A.addEventListener('playing',()=>{fails=0});
A.addEventListener('error',()=>{
  const t=S.cur;if(!t||handled||A.error?.code===1)return;   // code 1 = lecture annulée volontairement (changement de morceau)
  handled=true;t.bad=true;fails++;bus.emit('track:change');
  if(fails>=Math.min(5,S.pl.length||1)){fails=0;setPlayIcon(false);
    return toast('Plusieurs fichiers illisibles de suite : lecture arrêtée. Le dossier a peut-être été déplacé.',6000)}
  toast(`Fichier illisible : ${dt(t)} — passage au suivant`);
  setTimeout(()=>{if(S.cur===t)next()},1200)});
