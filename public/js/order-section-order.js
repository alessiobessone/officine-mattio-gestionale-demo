/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-section-order.
 * API principali: sectionOrderPreferences, moveSectionOrder, renumberOrderSections, refreshSectionMoves, bindSectionMoves.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText} from './i18n.js';
import {refreshOrderSectionNavigation} from './order-section-navigation.js';
// Personal layout only; order data, form controls and their listeners stay intact.
const refreshers=new WeakMap();
export function sectionOrderPreferences(account,storage){
 const suffix=String(account||'anonymous'),key='om-order-section-order-v2:'+suffix;
 let saved=[],migrate=true;try{const current=storage?.getItem(key),value=JSON.parse(current??storage?.getItem('om-order-section-order-v1:'+suffix)??'[]');if(Array.isArray(value)){saved=value.filter(id=>typeof id==='string');migrate=current==null;}}catch{}
 const save=ids=>{saved=[...ids];migrate=false;try{storage?.setItem(key,JSON.stringify(saved));}catch{}};
 return {
  arrange(ids){const allowed=new Set(ids),result=[...new Set([...saved.filter(id=>allowed.has(id)),...ids])];if(migrate){const status=result.indexOf('order-section-status'),bike=result.indexOf('order-section-bike');if(status>=0&&bike>=0){if(status<bike)[result[status],result[bike]]=[result[bike],result[status]];save(result);}}return result;},
  save
 };
}

export function moveSectionOrder(ids,id,direction,visible=ids){
 const result=[...ids],shown=visible.filter(key=>result.includes(key)),index=shown.indexOf(id),target=shown[index+direction];
 if(![-1,1].includes(direction)||index<0||!target)return result;
 result.splice(result.indexOf(id),1);
 result.splice(result.indexOf(target)+(direction===1?1:0),0,id);
 return result;
}
export function renumberOrderSections(root){
 root.querySelectorAll('[data-order-divider]').forEach(node=>node.remove());
 const visible=[];let index=0;
 for(const section of root.querySelectorAll('.order-section')){
  const toggle=section.querySelector('.order-section-toggle');if(!toggle)continue;
  section.classList.remove('order-section-divider');
  if(section.hidden){delete toggle.dataset.sectionNumber;continue;}
  visible.push(section);toggle.dataset.sectionNumber=String(++index).padStart(2,'0');
  const divided=[1,6,9,14].includes(index)||section.id==='order-section-attachments';section.classList.toggle('order-section-divider',divided);
  if(divided&&typeof section.before==='function'){const line=section.ownerDocument.createElement('hr');line.className='order-section-separator';line.dataset.orderDivider='';section.before(line);}
 }
 const picker=root.querySelector('[data-order-section-picker]'),next=visible[8];
 if(picker&&next)next.before(picker);
 else if(picker&&visible.length){const last=visible.at(-1),line=last.ownerDocument.createElement('hr');line.className='order-section-separator';line.dataset.orderDivider='';last.after(line,picker);}
}
export function refreshSectionMoves(root){refreshers.get(root)?.();}
export function bindSectionMoves(root,account){
 const sections=[...root.querySelectorAll('fieldset.order-section:not([data-fixed-order-section])')];if(!sections.length)return;
 const form=sections[0].parentElement,byId=new Map(sections.map(section=>[section.id,section]));
 let storage;try{storage=globalThis.localStorage;}catch{}
 const preferences=sectionOrderPreferences(account,storage);
 const order=()=>[...form.children].filter(el=>byId.has(el.id));
 const apply=ids=>ids.forEach((id,index)=>{const node=byId.get(id);if(form.children[index]!==node)form.insertBefore(node,form.children[index]||null);});
 apply(preferences.arrange(sections.map(section=>section.id)));
 const update=()=>{
  renumberOrderSections(root);
  refreshOrderSectionNavigation(root);
  const visible=order().filter(section=>!section.hidden);
  for(const section of sections){const index=visible.indexOf(section);
   section.querySelector('[data-section-move="-1"]').disabled=index<=0;
   section.querySelector('[data-section-move="1"]').disabled=index<0||index===visible.length-1;
  }
 };
 for(const section of sections){
  const legend=section.querySelector('legend'),label=section.dataset.sectionLabel||'sezione';
  const controls=section.ownerDocument.createElement('span');controls.className='order-section-moves';
  for(const [direction,symbol,name] of [[-1,'↑','Sposta su'],[1,'↓','Sposta giù']]){
   const button=section.ownerDocument.createElement('button');button.type='button';setInterfaceText(button,symbol);
   button.dataset.sectionMove=String(direction);button.title=name;button.setAttribute('aria-label',name+' '+label);
   button.addEventListener('click',()=>{
    const current=order(),ids=moveSectionOrder(current.map(el=>el.id),section.id,direction,current.filter(el=>!el.hidden).map(el=>el.id));
    apply(ids);preferences.save(ids);update();(button.disabled?controls.querySelector('button:not(:disabled)'):button)?.focus({preventScroll:true});section.scrollIntoView({behavior:'smooth',block:'nearest'});
   });controls.append(button);
  }legend.append(controls);
 }
 refreshers.set(root,update);update();
}
