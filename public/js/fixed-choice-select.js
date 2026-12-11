/** Scelte fisse accessibili nel top layer, senza spostare il form all'apertura. */
import {bindViewportMenu} from './viewport-menu.js';
import {setInterfaceText,uiText} from './i18n.js';
let sequence=0;
export function bindFixedChoiceSelect(control){
 if(!control?.before||!control.ownerDocument?.defaultView||control.dataset.fixedChoice)return;control.dataset.fixedChoice='yes';
 const doc=control.ownerDocument,win=doc.defaultView,box=doc.createElement('div'),button=doc.createElement('button'),list=doc.createElement('div');
 box.className='fixed-choice-control';button.type='button';button.className='fixed-choice-button';button.setAttribute('role','combobox');button.setAttribute('aria-label',control.name);button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
 list.className='fixed-choice-list';list.id='fixed-choices-'+(++sequence);list.setAttribute('role','listbox');list.setAttribute('popover','manual');list.hidden=true;button.setAttribute('aria-controls',list.id);control.before(box);box.append(button,list);control.hidden=true;
 let opened=false,active=-1,rows=[];const lifecycle=new AbortController(),signal=lifecycle.signal;
 const sync=()=>{const text=control.selectedOptions[0]?.textContent||uiText(['Non indicato']);if(button.textContent!==String(text))setInterfaceText(button,text);if(button.disabled!==control.disabled)button.disabled=control.disabled;};
 for(const key of ['value','selectedIndex']){const descriptor=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control),key);if(descriptor?.set)Object.defineProperty(control,key,{configurable:true,get(){return descriptor.get.call(this);},set(value){descriptor.set.call(this,value);sync();}});}
 const floating=bindViewportMenu(button,list,{onDismiss:()=>close()});
 const close=()=>{if(!opened)return;opened=false;floating.close();button.setAttribute('aria-expanded','false');button.removeAttribute('aria-activedescendant');};
 const highlight=i=>{active=i;[...list.children].forEach((el,n)=>el.setAttribute('aria-selected',String(n===i)));const el=list.children[i];if(!el)return;button.setAttribute('aria-activedescendant',el.id);if(el.offsetTop<list.scrollTop)list.scrollTop=el.offsetTop;else if(el.offsetTop+el.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=el.offsetTop+el.offsetHeight-list.clientHeight;};
 const choose=i=>{const row=rows[i];if(!row)return;control.value=row.value;close();sync();control.dispatchEvent(new Event('input',{bubbles:true}));control.dispatchEvent(new Event('change',{bubbles:true}));button.focus({preventScroll:true});};
 const open=()=>{if(button.disabled)return;rows=[...control.options].filter(o=>!o.disabled&&!o.hidden);list.replaceChildren();rows.forEach((row,i)=>{const el=doc.createElement('button');el.type='button';el.tabIndex=-1;el.id=list.id+'-'+i;el.setAttribute('role','option');setInterfaceText(el,row.textContent);el.onmousedown=e=>e.preventDefault();el.onclick=()=>choose(i);list.append(el);});opened=true;floating.open();button.setAttribute('aria-expanded','true');highlight(Math.max(0,rows.findIndex(o=>o.value===control.value)));};
 button.onclick=()=>opened?close():open();button.onkeydown=e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(!opened)open();if(rows.length)highlight(e.key==='Home'?0:e.key==='End'?rows.length-1:(active+(e.key==='ArrowUp'?rows.length-1:1))%rows.length);}else if(e.key==='Enter'||e.key===' '){e.preventDefault();opened?choose(active):open();}else if(e.key==='Escape'&&opened){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab')close();};
 control.addEventListener('change',sync,{signal});const observer=new MutationObserver(sync);observer.observe(control,{attributes:true,attributeFilter:['disabled','selected','label'],childList:true,subtree:true});
 const dispose=()=>{close();floating.dispose();observer.disconnect();lifecycle.abort();};control.closest('dialog')?.addEventListener('close',dispose,{once:true,signal});doc.addEventListener('om-before-dialog-render',dispose,{once:true,signal});sync();return {button,list,close};
}
