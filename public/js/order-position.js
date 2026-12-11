/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-position.
 * API principali: captureOrderPosition, restoreOrderPosition.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Position belongs to this editing session, never to another order or account.
const body=root=>root?.querySelector?.('.sheet-body')||root;
const scopeKey=el=>el?.dataset?.componentKey?['component',el.dataset.componentKey]:el?.id?['section',el.id]:null;
function scope(root,key){return key?.[0]==='component'?[...root.querySelectorAll('[data-component-key]')].find(el=>el.dataset.componentKey===key[1]):[...root.querySelectorAll('fieldset.order-section')].find(el=>el.id===key?.[1]);}
export function captureOrderPosition(root){
 if(!root)return null;const scroll=body(root),rect=scroll.getBoundingClientRect?.(),top=rect?.top;
 const candidates=[...root.querySelectorAll('[data-component-key],fieldset.order-section')].filter(el=>!el.hidden&&el.getBoundingClientRect);
 const visible=rect?candidates.filter(el=>{const r=el.getBoundingClientRect();return r.height>0&&r.bottom>top&&r.top<rect.bottom;}):[];
 const anchor=visible.find(el=>el.dataset.componentKey)||visible.at(-1),key=scopeKey(anchor);
 const details=[...root.querySelectorAll('details[open]')].map(el=>{const parent=el.closest('[data-component-key],fieldset.order-section'),key=scopeKey(parent);return key?{key,index:[...parent.querySelectorAll('details')].indexOf(el)}:null;}).filter(Boolean);
 const active=root.ownerDocument?.activeElement,field=active?.name&&root.contains?.(active)?{name:active.name,start:active.selectionStart,end:active.selectionEnd}:null;
 return {communicationsOpen:root.querySelector('#order-section-agent-requests')?.open,scrollTop:scroll.scrollTop||0,rootTop:root.scrollTop||0,anchor:key?{key,offset:anchor.getBoundingClientRect().top-top}:null,details,field};
}
export function restoreOrderPosition(root,position,{disclosures=true}={}){
 if(!root||!position)return;const scroll=body(root);
 const communications=root.querySelector('#order-section-agent-requests');
 if(disclosures&&communications&&position.communicationsOpen)communications.open=true;
 for(const item of disclosures?position.details||[]:[]){const parent=scope(root,item.key),detail=parent?.querySelectorAll('details')[item.index];if(detail)detail.open=true;}
 root.scrollTop=position.rootTop;scroll.scrollTop=position.scrollTop;
 const anchor=position.anchor&&scope(root,position.anchor.key),rect=scroll.getBoundingClientRect?.();
 if(anchor?.getBoundingClientRect&&rect){const r=anchor.getBoundingClientRect();if(r.height>0)scroll.scrollTop+=r.top-rect.top-position.anchor.offset;}
 const form=root.querySelector('#order-form'),field=position.field&&form?.elements?.namedItem(position.field.name);
 if(field&&!field.disabled){field.focus?.({preventScroll:true});if(typeof position.field.start==='number')try{field.setSelectionRange(position.field.start,position.field.end);}catch{}}
}
