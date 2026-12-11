/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-section-navigation.
 * API principali: refreshOrderSectionNavigation, bindOrderSectionNavigation.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiText,uiText} from './i18n.js';
import {openOrderSection} from './order-section-controller.js';
const bindings=new WeakMap();
const targets='.order-section';
export function refreshOrderSectionNavigation(root){bindings.get(root)?.refresh();}
export function bindOrderSectionNavigation(root){
 bindings.get(root)?.dispose();
 const nav=root.querySelector('.order-section-nav'),body=root.querySelector('.sheet-body'),head=root.querySelector('.sheet-head');
 if(!nav?.replaceChildren||!body?.getBoundingClientRect||!head?.after)return;
 head.after(nav);
 let sections=[],frame=0,signature='';
 const update=()=>{
  frame=0;const viewport=body.getBoundingClientRect(),top=viewport.top;
  const shown=sections.filter(s=>!s.hidden&&s.getBoundingClientRect().height>0);
  const bottom=body.scrollTop>0&&body.scrollHeight-body.clientHeight-body.scrollTop<2;
  const active=bottom?shown.at(-1):shown.find(s=>s.getBoundingClientRect().bottom>top+24&&s.getBoundingClientRect().top<viewport.bottom);
  for(const button of nav.querySelectorAll('[data-order-section-target]')){
   const selected=button.dataset.orderSectionTarget===active?.id;
   button.classList.toggle('is-current-section',selected);
   if(selected)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current');
  }
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 const refresh=()=>{
  sections=[...body.querySelectorAll(targets)].filter(s=>!s.hidden);
  resize?.disconnect();resize?.observe(body);for(const section of sections)resize?.observe(section);
  const next=sections.map(s=>s.id+':'+s.querySelector('.order-section-toggle')?.dataset.sectionNumber+':'+s.dataset.sectionLabel).join('|');
  if(next!==signature){
   signature=next;const previous=nav.ownerDocument.activeElement?.dataset?.orderSectionTarget;
   nav.replaceChildren(...sections.map(section=>{
    const button=nav.ownerDocument.createElement('button');button.type='button';button.dataset.orderSectionTarget=section.id;
    const title=section.dataset.sectionLabel||section.id,number=section.querySelector('.order-section-toggle')?.dataset.sectionNumber||'';
    setUiText(button,uiText(['',' · ',''],number,uiText([title])));
    button.setAttribute('aria-controls',section.id);
    button.onclick=()=>{openOrderSection(section);if(section.tagName==='DETAILS')section.open=true;section.scrollIntoView({behavior:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});const heading=section.querySelector('legend,summary,h3,h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}schedule();};
    return button;
   }));
   if(previous)nav.querySelector(`[data-order-section-target="${previous}"]`)?.focus({preventScroll:true});
  }
  schedule();
 };
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;resize?.observe(body);
 const dispose=()=>{body.removeEventListener('scroll',schedule);root.removeEventListener('close',dispose);resize?.disconnect();if(frame)cancelAnimationFrame(frame);bindings.delete(root);};
 body.addEventListener('scroll',schedule,{passive:true});root.addEventListener('close',dispose);
 bindings.set(root,{refresh,dispose});refresh();
}
