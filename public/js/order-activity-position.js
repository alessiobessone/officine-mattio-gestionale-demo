/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-activity-position.
 * API principali: positionOrderActivity, positionOrderCopy.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Keep native order-form ownership while placing the two fixed sections before components.
export function positionOrderActivity(root){
 const review=root.querySelector('[data-order-work-review]');
 const first=root.querySelector('#order-section-nonconformities'),attention=root.querySelector('[data-summary-attention]'),instructions=root.querySelector('[data-client-instructions-slot]');
 if((attention||instructions)&&typeof first?.before==='function'){
  let group=root.querySelector('.order-attention-section');
  if(!group){group=first.ownerDocument.createElement('section');group.className='order-attention-section';first.before(group);}
  if(review)group.prepend(review);if(instructions)group.append(instructions);if(attention)group.append(attention);
  for(const selector of ['[data-order-missing-slot]','#order-completeness','.order-priority-banner']){const card=root.querySelector(selector);if(card)group.append(card);}
 }

 const identity=root.querySelector('.compact-order-bike');if(identity&&typeof first?.before==='function')(root.querySelector('.order-attention-section')||review||first).before(identity);
 // In the simplified view the work section leads, including read-only orders.
 // Move the entire form so its controls and delegated listeners retain their owner.
 const compactWork=root.querySelector('[data-order-compact] #order-section-status,[data-order-compact-reader] #order-section-status');
 if(compactWork?.id==='order-section-status'&&typeof first?.before==='function'){const compactForm=root.querySelector('#order-form');first.before(compactForm?.contains(compactWork)?compactForm:compactWork);}
 const form=root.querySelector('#order-form'),overview=root.querySelector('#order-component-overview');if(!form||!overview||typeof form.prepend!=='function'||typeof overview.before!=='function')return;
 const notes=root.querySelector('#order-section-notes'),todos=root.querySelector('#order-section-todos');
 const value=notes?.querySelector('input[name="ANNOTAZIONI ORDINE"]');if(value)form.prepend(value);
 for(const section of [todos,notes])if(section){section.dataset.fixedOrderSection='true';overview.before(section);}
 const communications=root.querySelector('#order-section-agent-requests');if(communications&&todos)todos.before(communications);
}

// Keep the copy editor outside the replaceable component tiles so updates preserve its draft.
export function positionOrderCopy(root){
 const copy=root.querySelector('.copy-order-components'),body=root.querySelector('#order-section-order-component-overview > .order-section-content');
 if(copy&&typeof body?.append==='function'){const summary=body.querySelector?.('#order-assembly-summary');if(summary&&typeof summary.before==='function')summary.before(copy);else body.append(copy);}
}
