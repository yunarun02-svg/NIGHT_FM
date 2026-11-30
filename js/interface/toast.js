import { $ } from '../core/utils.js';
let tm;
export function toast(msg,ms=3500){const e=$('#toast');e.textContent=msg;e.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>e.classList.remove('on'),ms)}
