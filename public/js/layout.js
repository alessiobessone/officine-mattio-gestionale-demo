/** Responsabilità del modulo: Supporto applicativo: layout.
 * API principali: applySidebarLayout, toggleSidebar, toggleSidebarPin.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiAttribute,setUiText,translate} from './i18n.js';
const preferenceKey='om-sidebar-collapsed';
let media,collapsed=false,initialized=false,peek=false;

function updateLayout(){
 const shell=document.querySelector('.shell'),sidebar=document.querySelector('.sidebar');
 if(!shell||!sidebar)return;
 const mobile=media?.matches??false;
 shell.classList.toggle('sidebar-collapsed',!mobile&&collapsed);
 shell.classList.toggle('sidebar-peek',!mobile&&collapsed&&peek);
 const pin=document.querySelector('[data-sidebar-pin]');
 if(pin){pin.setAttribute('aria-pressed',String(!collapsed));setUiText(pin,collapsed?'♧ Fissa menu':'📌 Menu bloccato');}
 const expanded=mobile?sidebar.classList.contains('open'):!collapsed||peek;
 sidebar.inert=!expanded;
 const button=document.querySelector('.sidebar-toggle');
 if(button){
  const label=mobile?(expanded?'Chiudi menu':'Apri menu'):(expanded?'Nascondi barra laterale':'Mostra barra laterale');
  button.setAttribute('aria-expanded',String(expanded));
  setUiAttribute(button,'aria-label',label);
  setUiAttribute(button,'title',label);
 }
}

export function applySidebarLayout(){
 if(!initialized){
  initialized=true;
  try{collapsed=localStorage.getItem(preferenceKey)==='yes';}catch{}
  media=window.matchMedia('(max-width: 760px)');
  const onResize=()=>{document.querySelector('.sidebar')?.classList.remove('open');updateLayout();};
  if(media.addEventListener)media.addEventListener('change',onResize);
  else media.addListener?.(onResize);
 }
 if(typeof document.addEventListener==='function'&&!document.__omSidebarPeek){
  document.__omSidebarPeek=true;
  document.addEventListener('pointermove',event=>{if(media?.matches||!collapsed||event.pointerType==='touch')return;const sidebar=document.querySelector('.sidebar');if(event.clientX<=8&&!document.querySelector('dialog[open]')){if(!peek){peek=true;updateLayout();}}else if(peek&&event.clientX>(sidebar?.offsetWidth||280)+18){peek=false;updateLayout();}});
 }
 updateLayout();
}

export function toggleSidebar(){
 if(media?.matches)document.querySelector('.sidebar')?.classList.toggle('open');
 else{
  collapsed=!collapsed;peek=false;
  try{localStorage.setItem(preferenceKey,collapsed?'yes':'no');}catch{}
 }
 updateLayout();
}

export function toggleSidebarPin(){collapsed=!collapsed;peek=false;try{localStorage.setItem(preferenceKey,collapsed?'yes':'no');}catch{}updateLayout();}
