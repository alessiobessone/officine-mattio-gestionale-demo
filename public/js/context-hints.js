/** Responsabilità del modulo: Supporto applicativo: context hints.
 * API principali: describeHint, hintTarget, refreshHintMode, installHints.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiAttribute,setUiText,sourceAttribute,sourceText,translate} from './i18n.js';
import{PAGE_HINTS,ACTION_HINTS,ATTRIBUTE_HINTS,fieldHint,buttonHint,sectionHint}from'./hint-content.js';
const selector='[data-note-content],[data-hint],button,a,input:not([type=hidden]),select,textarea,[role=button],[role=combobox],label,summary,th,td,legend,h1,h2,h3,h4,.badge,.card,.component-control,.order-section,section,.page-head,.progress-row,.brand,.sidebar-bottom,svg[role=img]';
const text=el=>sourceText(el).replace(/\s+/g,' ').trim();
const columnKey=el=>{const td=el.closest('td'),heading=td?.closest('table')?.tHead?.rows?.[0]?.cells[td.cellIndex];return heading?.dataset.orderField||'';};
const meaningfulLabel=el=>sourceAttribute(el,'aria-label')||text(el.querySelector?.('.field-heading'))||text(el).slice(0,120);
function fieldName(el){return el.name||el.closest('.db-combobox')?.querySelector('input')?.getAttribute('aria-label')||el.closest('label')?.querySelector('[name]')?.name;}
export function describeHint(el){
 if(!el)return '';const d=el.dataset||{};if(d.noteContent)return d.noteContent;if(d.hint)return sourceAttribute(el,'data-hint');if(d.nativeHintTitle&&!el.matches('input,select,textarea'))return sourceAttribute(el,'title')||d.nativeHintTitle;
 const orderCell=el.closest?.('.orders-table td');if(orderCell&&!el.closest('button,input,select,textarea,a')){const box=orderCell.querySelector('.order-cell'),value=String(box?.innerText||box?.textContent||'').trim(),details=[...orderCell.querySelectorAll('[title]')].map(node=>node.getAttribute('title')).filter(label=>label&&!value.includes(label));if(value)return [value,...new Set(details)].join('\n\n');}

 if(el.disabled)return (el.getAttribute('title')||el.dataset?.nativeHintTitle)||'Questo controllo non è disponibile con i permessi o le condizioni attuali.';
 if(el.matches('[data-help-toggle]'))return 'I suggerimenti compaiono lasciando il mouse fermo o usando la tastiera. Attiva «?» per toccare gli elementi e leggerne l’aiuto senza azionarli; disattivalo per tornare a lavorare.';
 if(d.view)return PAGE_HINTS[d.view]||'Apri questa sezione del gestionale.';
 if(d.action&&ACTION_HINTS[d.action])return ACTION_HINTS[d.action];
 if(el.matches('.db-combobox-toggle'))return 'Apri o chiudi l’elenco dei valori normalizzati. Puoi anche scrivere nel campo e accettare il suggerimento con Invio.';
 if(el.matches('.order-section-toggle'))return 'Apri o chiudi la sezione; la preferenza viene ricordata. '+(sectionHint(text(el).replace(/[↑↓⌄▾]/g,'').trim())||'I campi conservano i dati anche quando la sezione è chiusa.');
 if(el.matches('.db-inline-choice'))return 'Accetta il valore normalizzato suggerito. La scelta modifica il campo soltanto dopo il clic o la conferma con Invio.';
 if(el.matches('[role=option]'))return 'Seleziona questo valore normalizzato per il campo. Le modifiche all’ordine vengono registrate con Salva ordine.';
 if(d.multiFilter)return 'Scegli più valori da includere o escludere. Nello stesso campo le inclusioni sono alternative; i diversi filtri si combinano tra loro.';
 if(el.hasAttribute('data-order-sort-key')||el.hasAttribute('data-table-sort')||el.hasAttribute('data-catalog-sort'))return 'Ordina per questa colonna. Clicca di nuovo per invertire l’ordine; i filtri rimangono attivi.';
 for(const [key,hint]of Object.entries(ATTRIBUTE_HINTS))if(Object.hasOwn(d,key))return hint;
 if(el.id==='order-search'||el.id==='material-search'||el.type==='search')return 'Usa le virgolette per una frase consecutiva: "FARE SCATOLA". Senza virgolette cerca tutte le parole, anche separate. Più numeri d’ordine sono alternative; la punteggiatura è ignorata.';
 if(el.id==='copy-components-number')return 'Numero completo dell’ordine oppure numero telaio sorgente. L’anteprima mostra denominazione e specifiche dei componenti da copiare, senza le mancanze.';
 if(el.id==='copy-components-apply')return 'Copia i componenti mostrati nell’anteprima nella bozza dell’ordine. Premi Salva ordine per registrarli.';
 if(el.matches('input,select,textarea,[role=combobox]')||el.matches('label')&&el.querySelector('[name]')){
  const name=fieldName(el);if(name)return fieldHint(name,meaningfulLabel(el));
  if(el.type==='checkbox')return 'Seleziona o deseleziona «'+text(el.closest('label')).slice(0,100)+'» per questa operazione.';
  return (el.getAttribute('title')||el.dataset?.nativeHintTitle)||'Compila «'+(el.getAttribute('aria-label')||el.getAttribute('placeholder')||text(el.closest('label')).slice(0,90)||'questo campo')+'» per questa operazione.';
 }
 if(d.filter){const filters={all:'Mostra tutti gli ordini, esclusi gli annullati.',cancelled:'Includi ordini annullati',frames:'Mostra bici complete, kit telaio, solo telaio e garanzie.',missing:'Mostra gli ordini con mancanze di materiale segnalate.', 'missing-frame':'Mostra gli ordini con MANCA nel numero telaio.','sold-zero':'Mostra le bici complete vendute con importo zero.',onsite:'Mostra i telai in sede o in scatola componenti.',montaggio:'Mostra gli ordini in montaggio.',imballaggio:'Mostra gli ordini in imballaggio.',montate:'Mostra le bici montate.'};return filters[d.filter]||'Applica questo filtro rapido insieme ai criteri selezionati.';}
 if(el.matches('.badge')){const t=text(el);if(/INFO NON COMPLETE/i.test(t))return 'Almeno un componente previsto non è indicato. Usa Elimina componente per rimuovere un componente non previsto.';if(/MODELLO DA SCEGLIERE/i.test(t))return ATTRIBUTE_HINTS.componentModelChoice;if(/GIÀ MONTATO/i.test(t))return ATTRIBUTE_HINTS.componentMounted;const key=columnKey(el);return key?fieldHint(key):(el.getAttribute('title')||el.dataset?.nativeHintTitle)||'Indicatore «'+t+'» relativo a questa voce. Apri il dettaglio per consultarne le informazioni.';}
 if(el.matches('td')){const table=el.closest('table'),heading=table?.tHead?.rows?.[0]?.cells[el.cellIndex],key=columnKey(el);return key?fieldHint(key):'Colonna «'+(text(heading).replace(/[↕↑↓]/g,'').trim()||'dati')+'»: '+(fieldHint(text(heading))||'consulta il valore relativo a questa riga.');}
 if(el.matches('th'))return 'Intestazione della colonna. Se contiene una freccia puoi cliccarla per ordinare le righe.';
 if(d.order||d.openOrder)return 'Apri l’ordine per consultare e modificare dati, componenti, comunicazioni e allegati.';
 if(el.matches('button,a,[role=button]'))return (el.getAttribute('title')||el.dataset?.nativeHintTitle)||buttonHint(meaningfulLabel(el));
 if(el.matches('summary'))return 'Apri o chiudi questo gruppo di informazioni senza perdere i dati compilati.';
 const heading=el.matches('h1,h2,h3,h4,legend')?text(el):text(el.querySelector(':scope>legend,:scope>h2,:scope>h3,:scope>h4,:scope>small'));
 const section=sectionHint(heading.replace(/[↑↓⌄▾]/g,'').trim());if(section)return section;
 if(el.matches('.card'))return text(el.querySelector('.hint'))||'Indicatore riepilogativo calcolato sui dati della selezione corrente.';
 if(el.matches('svg[role=img]'))return el.getAttribute('aria-label')||'Grafico calcolato sul campione selezionato. I valori cambiano con i filtri dell’analisi.';
 if(el.matches('.component-control'))return 'Scelta del componente, note e flag indipendenti. Le mancanze vengono gestite separatamente dal modello richiesto.';
 const activePage=document.querySelector('.nav .active[data-view]')?.dataset.view;
 return (el.getAttribute('title')||el.dataset?.nativeHintTitle)||PAGE_HINTS[activePage]||'Consulta e gestisci i dati di questa sezione. Le modifiche dell’ordine vengono registrate con Salva ordine.';
}
export function hintTarget(node){if(node?.closest?.('[data-no-context-hint]'))return null;const target=node?.closest?.('[data-order-communication-count][data-note-content],[data-order-todo-badge][data-note-content]')||node?.closest?.(selector);return target?.closest('[data-help-popup]')||target?.matches('[type=hidden]')?null:target;}
let installed=false,helpMode=false,popup,current,showTimer,hideTimer,keyboard=false,nativeTitles=[];
export function refreshHintMode(){document.querySelectorAll('[data-help-toggle]').forEach(b=>{b.setAttribute('aria-pressed',String(helpMode));b.classList.toggle('help-mode-active',helpMode);setUiAttribute(b,'aria-label',helpMode?'Disattiva aiuto sui comandi':'Aiuto sui comandi');});}
function removeDescription(){if(current){const ids=(current.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!=='om-context-hint');if(ids.length)current.setAttribute('aria-describedby',ids.join(' '));else current.removeAttribute('aria-describedby');}for(const[el,title]of nativeTitles)if(!el.hasAttribute('title'))el.setAttribute('title',title);nativeTitles=[];}
function hide(){clearTimeout(showTimer);clearTimeout(hideTimer);removeDescription();current=null;if(popup){popup.hidden=true;}}
function position(){if(!popup||popup.hidden||!current?.isConnected){hide();return;}const a=current.getBoundingClientRect(),v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight,leftOffset=v?.offsetLeft||0,topOffset=v?.offsetTop||0,r=popup.getBoundingClientRect(),left=Math.max(10+leftOffset,Math.min(a.left,leftOffset+w-r.width-10)),below=a.bottom+9,top=below+r.height<topOffset+h-10?below:Math.max(topOffset+10,a.top-r.height-9);popup.style.left=left+'px';popup.style.top=top+'px';}
function show(target){const active=document.activeElement;if(!helpMode&&active?.matches?.('input,textarea,[contenteditable=true]')&&active.closest('.todo-dock,.message-dock'))return;const message=describeHint(target);if(!message||!target.isConnected)return;hide();current=target;suppressTitles(target);
 if(!popup){popup=document.createElement('div');popup.id='om-context-hint';popup.className='context-hint';popup.dataset.helpPopup='';popup.setAttribute('role','tooltip');popup.addEventListener('pointerenter',()=>clearTimeout(hideTimer));popup.addEventListener('pointerleave',()=>{hideTimer=setTimeout(hide,100);});}
 // Passive tooltip: stay inside its existing top-layer host without opening a
 // second popover, which can restore focus away from an edited dock in Safari.
 (target.closest('[popover],.todo-dock,.message-dock,dialog[open]')||document.body).append(popup);if(target.hasAttribute('data-note-content')){popup.removeAttribute('data-l10n-text');popup.textContent=message;}else setUiText(popup,message);popup.hidden=false;popup.style.left='10px';popup.style.top='10px';popup.style.pointerEvents=helpMode||target.hasAttribute('data-note-content')?'auto':'none';
 for(let el=target;el&&el!==document.body;el=el.parentElement)if(el.hasAttribute('title')){nativeTitles.push([el,(el.getAttribute('title')||el.dataset?.nativeHintTitle)]);el.removeAttribute('title');}
 const ids=(target.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);target.setAttribute('aria-describedby',[...new Set([...ids,popup.id])].join(' '));position();
}
function suppressTitles(target){for(let el=target;el&&el!==document.body;el=el.parentElement)if(el.hasAttribute('title')){el.dataset.nativeHintTitle=(el.getAttribute('title')||el.dataset?.nativeHintTitle);nativeTitles.push([el,(el.getAttribute('title')||el.dataset?.nativeHintTitle)]);el.removeAttribute('title');}}
function schedule(target,delay=650){clearTimeout(hideTimer);if(current===target)return;hide();if(target){suppressTitles(target);showTimer=setTimeout(()=>show(target),delay);}}
export function installHints(){if(installed||typeof document==='undefined')return;installed=true;
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||e.target.closest?.('[data-help-popup]'))return;keyboard=false;const target=hintTarget(e.target);
  if(target?.matches('[data-order-communication-count][data-note-content],[data-order-todo-badge][data-note-content]')){
   if(!target.contains(e.relatedTarget))setTimeout(()=>{if(target.matches(':hover'))show(target);},650);
   return;
  }
  schedule(target);
 },true);
 document.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const next=hintTarget(e.relatedTarget);if(next===current||e.relatedTarget?.closest?.('[data-help-popup]'))return;clearTimeout(showTimer);hideTimer=setTimeout(hide,120);},true);
 document.addEventListener('focusin',e=>{if(keyboard)schedule(hintTarget(e.target),300);},true);
 document.addEventListener('focusout',()=>{if(keyboard)hide();},true);
 document.addEventListener('keydown',e=>{keyboard=true;if(helpMode&&['Enter',' '].includes(e.key)&&!e.target.matches?.('input,textarea,select,[contenteditable=true],[role=combobox]')&&!e.target.closest?.('[data-help-toggle],[data-close]')){e.preventDefault();e.stopImmediatePropagation();const target=hintTarget(e.target);if(target)show(target);return;}if(e.key==='Escape'&&popup&&!popup.hidden){e.preventDefault();e.stopImmediatePropagation();hide();}else if(!['Tab','Shift','Control','Alt','Meta'].includes(e.key))hide();},true);
 document.addEventListener('input',hide,true);
 document.addEventListener('click',e=>{const toggle=e.target.closest?.('[data-help-toggle]');if(toggle){e.preventDefault();e.stopImmediatePropagation();helpMode=!helpMode;hide();refreshHintMode();if(helpMode)show(toggle);return;}if(helpMode&&!e.target.closest?.('[data-close],[data-help-popup]')){e.preventDefault();e.stopImmediatePropagation();const target=hintTarget(e.target);if(target)show(target);}else hide();},true);
 document.addEventListener('pointerdown',e=>{if(helpMode&&!e.target.closest?.('[data-help-toggle],[data-close],[data-help-popup]'))e.preventDefault();},true);
 document.addEventListener('scroll',e=>{if(!e.target.closest?.('[data-help-popup]'))hide();},true);document.addEventListener('close',hide,true);window.addEventListener('resize',hide);window.addEventListener('blur',hide);
}
