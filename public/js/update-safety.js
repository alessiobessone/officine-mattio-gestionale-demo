/** Responsabilità del modulo: Supporto applicativo: update safety.
 * API principali: registerUpdateGuard, beginUpdateWork, controlHasDraft, updateBlockers.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Shared activity tracking; checking safety never confirms, saves or discards work.
const guards=new Map();let active=0;
const notify=()=>{if(typeof document!=='undefined'&&typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('om-update-safety'));};
export function registerUpdateGuard(key,check){guards.set(key,check);return()=>{if(guards.get(key)===check)guards.delete(key);};}
export function beginUpdateWork(){active++;let ended=false;return()=>{if(ended)return;ended=true;active--;notify();};}
export function controlHasDraft(el){
 if(['hidden','submit','button','reset'].includes(el.type))return false;
 if(el.type==='file')return !!el.files?.length;
 if(['checkbox','radio'].includes(el.type))return el.checked!==el.defaultChecked;
 if(el.tagName==='SELECT'){const options=[...el.options];if(el.multiple)return options.some(o=>o.selected!==o.defaultSelected);return el.value!==(options.find(o=>o.defaultSelected)||options[0])?.value;}
 return typeof el.value==='string'&&el.value!==el.defaultValue;
}
export function updateBlockers(root=globalThis.document){
 const reasons=[];if(active)reasons.push('operazione in corso');
 for(const [key,check]of guards){if(key&&typeof key==='object'&&key.isConnected===false){guards.delete(key);continue;}if(key?.closest?.('dialog')&&!key.closest('dialog').open)continue;try{if(check())reasons.push('modifiche o bozze non salvate');}catch{reasons.push('verifica delle modifiche in corso');}}
 if(root?.querySelector?.('dialog[open]'))reasons.push('finestra aperta');
 if(root?.querySelector?.('[data-todo-inline-editor]:not([hidden])')||String(root?.querySelector?.('[data-dock-title]')?.value||'').trim())reasons.push('modifiche o bozze non salvate');
 if(root?.querySelector?.('[aria-busy="true"]'))reasons.push('operazione in corso');
 if([...root?.querySelectorAll?.('form input,form textarea,form select,[data-todo-inline-editor] input,[data-todo-inline-editor] textarea,[data-todo-inline-editor] select')||[]].filter(el=>!el.closest('dialog')||el.closest('dialog').open).some(controlHasDraft))reasons.push('modifiche o bozze non salvate');
 return [...new Set(reasons)];
}
