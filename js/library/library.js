// Sélection / scan du dossier de musique, reconnexion au dossier mémorisé.
import { $, esc } from '../core/utils.js';
import { S, bus } from '../core/state.js';
import { idb } from '../core/storage.js';
import { loadTagCache, applyCache } from './tags.js';

const AUD=/\.(mp3|wav|ogg|flac|m4a|opus|aac)$/i;

function addTrack(file,path,folder){const t={file,path,folder,title:file.name.replace(/\.[^.]+$/,''),artist:'',album:'',cover:'',tagged:false};(S.folders[folder]??=[]).push(t);S.all.push(t)}
async function walk(dir,prefix,top){for await(const [n,h] of dir.entries()){if(h.kind==='directory')await walk(h,prefix+n+'/',top||n);else if(AUD.test(n))addTrack(await h.getFile(),prefix+n,top||'Racine')}}
async function loadHandle(h){S.folders={};S.all=[];$('#cnt').textContent='Analyse...';await walk(h,h.name+'/',null);afterLoad()}

async function afterLoad(){
  $('#recon').style.display='none';
  await loadTagCache();applyCache(S.all);
  const n=S.all.length;$('#cnt').textContent=`${n} morceau${n>1?'x':''} chargé${n>1?'s':''}`;
  renderFolders();bus.emit('library:loaded')}

function renderFolders(){const k=Object.keys(S.folders);
  $('#folders').innerHTML=k.length?k.map(n=>`<button class="item" data-v="F:${esc(n)}">💾 ${esc(n)} (${S.folders[n].length})</button>`).join(''):'<p class="dim">Aucun dossier musical.</p>'}

$('#pick').onclick=async()=>{if(window.showDirectoryPicker){try{const h=await showDirectoryPicker();await idb('set',h);await loadHandle(h)}catch{}}else $('#fin').click()};
$('#fin').onchange=e=>{S.folders={};S.all=[];[...e.target.files].forEach(f=>{const p=f.webkitRelativePath.split('/');if(p.length>=2&&AUD.test(f.name))addTrack(f,f.webkitRelativePath,p.length===2?'Racine':p[1])});afterLoad()};

// Appelé au démarrage : propose de reconnecter le dernier dossier (ou le recharge si la permission est déjà accordée).
export async function restoreLibrary(){const h=await idb('get');if(!h)return;
  const b=$('#recon');b.textContent=`[ RECONNECTER ${h.name.toUpperCase()} ]`;b.style.display='block';
  const go=async()=>{if(await h.requestPermission({mode:'read'})==='granted')loadHandle(h)};
  b.onclick=go;try{if(await h.queryPermission({mode:'read'})==='granted')loadHandle(h)}catch{}}
