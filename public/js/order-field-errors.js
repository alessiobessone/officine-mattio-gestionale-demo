/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-field-errors.
 * API principali: errorField, clearFieldErrors, showFieldError, bindFieldErrors.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText,setUiText} from './i18n.js';
import {openOrderSection} from './order-section-controller.js';
export function errorField(error,names=[]){
 let detail;try{detail=JSON.parse(error?.details||'{}');}catch{}
 const explicit=error?.field||detail?.field||detail?.component;
 if(typeof explicit==='string')return explicit;
 const message=String(error?.message||error||'').toUpperCase();
 if(error?.requestId||error?.confirmed||error?.code==='57014'||/ORDINE (CAMBIATO|MODIFICATO)|VERSIONE|RICARICA|CONNESSIONE|TIMEOUT/.test(message))return null;
 // Prefer the complete field name, so NOTE STATO does not match STATO.
 return [...new Set(names)].filter(Boolean).sort((a,b)=>b.length-a.length).find(name=>{const i=message.indexOf(name.toUpperCase());return i>=0&&!/[A-ZÀ-Ü0-9]/.test(message[i-1]||'')&&!/[A-ZÀ-Ü0-9]/.test(message[i+name.length]||'');})||null;
}
export function clearFieldErrors(root){
 for(const node of root.querySelectorAll('[data-order-field-error]'))node.remove();
 for(const node of root.querySelectorAll('.order-field-error'))node.classList.remove('order-field-error');
 for(const node of root.querySelectorAll('[data-order-error-control]')){node.removeAttribute('aria-invalid');const id=node.dataset.orderErrorControl;const refs=(node.getAttribute('aria-describedby')||'').split(' ').filter(v=>v&&v!==id);if(refs.length)node.setAttribute('aria-describedby',refs.join(' '));else node.removeAttribute('aria-describedby');delete node.dataset.orderErrorControl;}
}
let sequence=0;
export function showFieldError(root,error,control){
 const form=root.querySelector('#order-form');if(typeof form?.elements?.[Symbol.iterator]!=='function')return false;
 const key=control?.name||errorField(error,[...form.elements].map(el=>el.name));
 let detail;try{detail=JSON.parse(error?.details||'{}');}catch{}
 if(!control&&detail?.control==='group_present')control=[...form.querySelectorAll('[data-group-present]')].find(el=>el.dataset.groupPresent===key);
 if(!control&&detail?.flag){const metadata=[...form.elements].find(el=>el.name===detail.flag);control=metadata?.closest('div')?.querySelector('input[type="checkbox"]');}
 control=control||[...form.elements].find(el=>el.name===key&&el.type!=='hidden')||[...form.querySelectorAll('[data-group-present]')].find(el=>el.dataset.groupPresent===key);
 const box=[...form.querySelectorAll('[data-component-key]')].find(el=>el.dataset.componentKey===key)||control?.closest('.order-field,label')||control;
 if(!box)return false;
 const section=box.closest('fieldset.order-section');openOrderSection(section);
 for(let el=box;el&&el!==root;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true;if(el.hidden)el.hidden=false;}
 const focus=control?.type!=='hidden'&&!control?.disabled?control:box;
 if(focus===box)box.setAttribute('tabindex','-1');box.scrollIntoView?.({block:'center',behavior:'smooth'});focus.focus?.({preventScroll:true});
 // Focus can commit the previous textarea and emit change: show feedback afterwards.
 box.classList.add('order-field-error');const text=box.ownerDocument.createElement('p');text.className='order-field-error-message';text.dataset.orderFieldError='';text.id='order-field-error-'+(++sequence);text.setAttribute('role','alert');setUiText(text,String(error?.message||error));box.append(text);
 if(control){control.setAttribute('aria-invalid','true');control.dataset.orderErrorControl=text.id;control.setAttribute('aria-describedby',[(control.getAttribute('aria-describedby')||''),text.id].filter(Boolean).join(' '));}
 return true;
}
const bound=new WeakSet();
export function bindFieldErrors(root){
 if(bound.has(root))return;bound.add(root);
 root.addEventListener('invalid',event=>{if(!event.target.closest('#order-form'))return;event.preventDefault();clearFieldErrors(root);showFieldError(root,Error(event.target.validationMessage),event.target);},true);
 const clear=event=>{if(event.target.closest('#order-form')&&event.target.closest('.order-field-error'))clearFieldErrors(root);};root.addEventListener('input',clear);root.addEventListener('change',clear);
}
