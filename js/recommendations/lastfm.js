// Suggestions Last.fm (tracks similaires) → wishlist.
import { $, esc, sv } from '../core/utils.js';
import { S, bus } from '../core/state.js';

function reco(t){const box=$('#recos');if(!S.cfg.key||!t.artist||t.artist==='Artiste inconnu'){box.innerHTML='<p class="dim">Scanner inactif : ajoute une clé API Last.fm dans ⚙.</p>';return}
  fetch(`https://ws.audioscrobbler.com/2.0/?method=track.getsimilar&artist=${encodeURIComponent(t.artist)}&track=${encodeURIComponent(t.title)}&api_key=${S.cfg.key}&limit=6&format=json`).then(r=>r.json()).then(d=>{
    const l=d.similartracks?.track||[];box.innerHTML=l.length?l.map(x=>`<div class="reco"><div style="display:flex;justify-content:space-between;gap:6px"><span>${esc(x.name)}</span><button data-wa="${esc(x.artist.name)}" data-wt="${esc(x.name)}" title="Ajouter à la wishlist">★</button></div><span class="dim">${esc(x.artist.name)}</span></div>`).join(''):'<p class="dim">Aucune suggestion trouvée.</p>'}).catch(()=>{box.innerHTML='<p class="dim">Erreur de connexion à Last.fm.</p>'})}
$('#recos').onclick=e=>{const b=e.target.closest('[data-wa]');if(!b)return;if(!S.wish.some(w=>w.artist===b.dataset.wa&&w.title===b.dataset.wt)){S.wish.push({artist:b.dataset.wa,title:b.dataset.wt});sv('wish',S.wish)}b.classList.add('hot')};
bus.on('track:ready',reco);
