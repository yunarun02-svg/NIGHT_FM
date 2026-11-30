import { $, sv } from '../core/utils.js';
import { A, S, bus } from '../core/state.js';

const COLORS=['#00ff66','#00e5ff','#ff2bd6','#ffb000','#ff3030','#9d6bff'];
export const save=()=>sv('cfg',S.cfg);
export const parseHex=v=>{v=v.trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(v))v=v.replace(/./g,'$&$&');return /^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():null};

export function applyCfg(keep){const cfg=S.cfg;
  document.documentElement.style.setProperty('--a',cfg.c);document.body.classList.toggle('noscan',!cfg.scan);
  $('#cc').value=cfg.c;if(!keep)$('#hx').value=cfg.c;$('#hx').classList.remove('bad');
  $('#key').value=cfg.key;$('#scan').checked=!!cfg.scan;$('#pulse').checked=!!cfg.pulse;
  A.volume=cfg.vol;$('#vol').value=cfg.vol;bus.emit('cfg:applied')}

$('#sw').innerHTML=COLORS.map(c=>`<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
$('#sw').onclick=e=>{const c=e.target.dataset.c;if(c){S.cfg.c=c;save();applyCfg()}};
$('#hx').oninput=e=>{const c=parseHex(e.target.value);e.target.classList.toggle('bad',!c&&e.target.value.trim()!=='');if(c){S.cfg.c=c;save();applyCfg(true)}};
$('#cc').oninput=e=>{S.cfg.c=e.target.value;save();applyCfg()};
$('#key').onchange=e=>{S.cfg.key=e.target.value.trim();save()};
$('#scan').onchange=e=>{S.cfg.scan=+e.target.checked;save();applyCfg()};
$('#pulse').onchange=e=>{S.cfg.pulse=+e.target.checked;save();bus.emit('pulse:kick')};
$('#gear').onclick=()=>$('#modal').classList.add('on');
$('#close').onclick=()=>$('#modal').classList.remove('on');
$('#modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('on')};
$('#vol').oninput=e=>{S.cfg.vol=+e.target.value;A.volume=S.cfg.vol;save()};
