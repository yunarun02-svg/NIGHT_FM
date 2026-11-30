// État partagé de l'application + petit bus d'événements.
// Les modules ne s'appellent pas entre eux quand ça créerait des dépendances circulaires :
// ils passent par bus.emit / bus.on.
//
// Événements utilisés :
//   track:start (t)    un morceau vient d'être lancé       track:replay (t)  relecture du même morceau
//   track:ready (t)    tags du morceau courant disponibles track:change      l'affichage du morceau a changé
//   tags:updated       des tags viennent d'être lus        queue:changed     la file a changé
//   view:set (v)       demande de changement de vue        library:loaded    la bibliothèque est (re)chargée
//   tab:<id>           un onglet principal est affiché     cfg:applied       réglages appliqués
//   pulse:kick         relancer l'animation des basses     stats:changed     nouvelle écoute comptabilisée
//   data:imported      import d'une sauvegarde terminé
import { ls } from './utils.js';

export const A = document.querySelector('#au');

export const S = {
  folders:{}, all:[], pl:[], view:'ALL', queue:[], cur:null, shuf:false, deck:[], hist:[], hp:-1, lim:200, tot:0,
  mood:new Set(ls('mood',ls('cyber_mood_paths',[]))),
  plists:ls('plists',[]),
  wish:ls('wish',ls('cyber_wishlist',[])),
  cfg:Object.assign({c:'#00ff66',scan:1,pulse:1,key:localStorage.getItem('lastfm_api_key')||'',bass:'off',vol:.7},ls('cfg',{})),
  plays:[]            // historique des écoutes (chargé depuis IndexedDB)
};

const h={};
export const bus={
  on(e,f){(h[e]??=[]).push(f)},
  emit(e,...a){(h[e]||[]).forEach(f=>f(...a))}
};
