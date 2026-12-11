/** Responsabilità del modulo: Supporto applicativo: db suggestions.
 * API principali: suggestionValues, normalizedSelectChoices, bindSearchableSelect, bindDbSuggestions.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {bindViewportMenu} from './viewport-menu.js';
import {setInterfaceText,setUiAttribute,setUiText,sourceText,uiText} from './i18n.js';
import {sortCatalogLabels} from './catalog-order-model.js';
import {operationalCode,catalogValueLabel} from './operational-status.js';
import {searchMatches} from './text-search.js';
export function suggestionValues(field,query,{catalogs={}}={}){
 const values=(catalogs.values||[]).filter(v=>v.field===field&&v.status==='approved').map(v=>v.label);
 return sortCatalogLabels(catalogs,field,[...new Set(values.map(v=>String(v??'').trim()).filter(Boolean))].filter(v=>searchMatches(query,v))).slice(0,8);
}
export function normalizedSelectChoices(field,options,{catalogs={}}={}){
 const approved=new Set((catalogs.values||[]).filter(v=>v.field===field&&v.status==='approved').flatMap(v=>field==='S'?[v.label,operationalCode(v.label)]:[v.label]));
 const result=[...options].filter(o=>!o.disabled&&(!o.value||approved.has(o.value)||approved.has(o.textContent))).map(o=>({value:o.value,label:o.value?catalogValueLabel(field,o.textContent):sourceText(o)}));const labels=sortCatalogLabels(catalogs,field,result.map(o=>o.label)),rank=new Map(labels.map((label,i)=>[label,i]));return result.sort((a,b)=>!a.value?-1:!b.value?1:rank.get(a.label)-rank.get(b.label));
}
let suggestionId=0;
// Keep the original select authoritative for forms, normalization and automations.
export function bindSearchableSelect(control,field,getData){
 const doc=control.ownerDocument,box=doc.createElement('div'),input=doc.createElement('input'),toggle=doc.createElement('button'),list=doc.createElement('div'),hint=doc.createElement('button');
 box.className='db-suggestion-control db-combobox';input.type='text';setUiAttribute(input,"placeholder",uiText(["Cerca o scegli…"]));input.autocomplete='off';input.setAttribute('role','combobox');input.setAttribute('aria-label',field);input.setAttribute('aria-autocomplete','both');input.setAttribute('aria-expanded','false');
 list.className='db-suggestions';list.id='db-choices-'+(++suggestionId);list.hidden=true;list.setAttribute('role','listbox');input.setAttribute('aria-controls',list.id);
 toggle.type='button';toggle.className='db-combobox-toggle';setInterfaceText(toggle,'⌄');setUiAttribute(toggle,'aria-label',uiText(["Mostra valori ",""],field));toggle.tabIndex=-1;
 hint.type='button';hint.className='db-inline-choice';hint.hidden=true;setUiAttribute(hint,'aria-label',uiText(["Accetta suggerimento"]));hint.onmousedown=e=>e.preventDefault();
 control.before(box);box.append(input,toggle,list,hint);control.hidden=true;
 let editing=false,active=-1,rows=[],suggested=null;
 const label=()=>control.selectedOptions[0]?.textContent||'';
 const sync=()=>{if(!editing)input.value=control.value?label():'';input.disabled=control.disabled;};
 const floating=bindViewportMenu(input,list,{boundary:box,onDismiss:()=>close()}),hintMenu=bindViewportMenu(input,hint,{boundary:box,maxHeight:100,onDismiss:()=>{hint.hidden=true;}});
 const close=()=>{editing=false;active=-1;floating.close();hintMenu.close();list.hidden=true;hint.hidden=true;suggested=null;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');sync();};
 // Existing callers also set values directly, without dispatching change.
 for(const key of ['value','selectedIndex']){const descriptor=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control),key);if(descriptor?.set)Object.defineProperty(control,key,{configurable:true,get(){return descriptor.get.call(this);},set(value){descriptor.set.call(this,value);editing=false;sync();}});}
 const choose=row=>{if(![...control.options].some(o=>o.value===row.value))control.add(new Option(row.label,row.value));control.value=row.value;close();control.dispatchEvent(new Event('input',{bubbles:true}));control.dispatchEvent(new Event('change',{bubbles:true}));sync();};
 const highlight=index=>{active=index;[...list.children].forEach((b,i)=>{b.setAttribute('aria-selected',String(i===active));b.classList.toggle('is-active',i===active);});const item=list.children[active];if(item){input.setAttribute('aria-activedescendant',item.id);if(item.offsetTop<list.scrollTop)list.scrollTop=item.offsetTop;else if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight;}};
 const choices=()=>normalizedSelectChoices(field,control.options,getData());
 hint.onclick=()=>{if(suggested)choose(suggested);};
 const show=(query='')=>{editing=true;hintMenu.close();hint.hidden=true;suggested=null;const available=choices();
 rows=available.filter(o=>!query||searchMatches(query,o.label)).slice(0,60);list.replaceChildren();active=-1;
 rows.forEach((row,i)=>{const b=doc.createElement('button');b.type='button';b.id=list.id+'-'+i;b.tabIndex=-1;b.setAttribute('role','option');b.setAttribute('aria-selected','false');row.value?setInterfaceText(b,row.label):setUiText(b,row.label||'Nessuna selezione');b.onmousedown=e=>e.preventDefault();b.onclick=()=>{choose(row);input.focus({preventScroll:true});};list.append(b);});
 if(!rows.length){const empty=doc.createElement('div');empty.className='db-no-results';setInterfaceText(empty,uiText(["Nessun valore trovato"]));list.append(empty);}floating.open();input.setAttribute('aria-expanded','true');};
 const suggest=()=>{editing=true;floating.close();hintMenu.close();list.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');const query=input.value.trim();suggested=query?choices().find(o=>o.value&&searchMatches(query,o.label)):null;hint.hidden=!suggested;if(suggested){setInterfaceText(hint,uiText(["Suggerito: "," · Invio per scegliere"],suggested.label));setUiAttribute(hint,'aria-label',uiText(["Accetta suggerimento: ",""],suggested.label));hintMenu.open();}};
 input.addEventListener('focus',()=>input.select());input.addEventListener('input',event=>{event.stopPropagation();suggest();});input.addEventListener('blur',close);
 toggle.onmousedown=e=>e.preventDefault();toggle.onclick=()=>{if(!list.hidden)close();else{const query=editing?input.value.trim():'';input.focus();show(query);}};
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(list.hidden)show(editing?input.value.trim():'');if(rows.length)highlight(active<0?(e.key==='ArrowDown'?0:rows.length-1):(active+(e.key==='ArrowDown'?1:rows.length-1))%rows.length);}else if(e.key==='Enter'){e.preventDefault();if(!list.hidden&&rows.length)choose(rows[active<0?0:active]);else if(suggested)choose(suggested);else if(editing&&!input.value.trim()){const empty=choices().find(o=>o.value==='');if(empty)choose(empty);}}else if(e.key==='Tab')close();});
 control.addEventListener('change',()=>{editing=false;sync();});control.addEventListener('input',sync);new MutationObserver(sync).observe(control,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','label']});sync();
 return {input,list,sync,close};
}
export function bindDbSuggestions(root,getData){
 for(const control of root.querySelectorAll('select,input[name],textarea[name],input[data-catalog-label],input[data-substitution-new-label]')){
  if(control.disabled||control.hasAttribute('data-native-select')||control.dataset.dbSuggestions||control.type==='hidden'||control.readOnly)continue;
  let field=control.dataset.catalogField||control.dataset.componentGroup&&'GRUPPO'||control.dataset.substitutionValue||control.dataset.catalogLabel||control.dataset.substitutionNewLabel||control.name;
  if(control.dataset.substitutionValue&&/^(CATENA|DERAGLIATORE ANTERIORE|DERAGLIATORE POSTERIORE|BATTERIE|CAVI|MOVIMENTO CENTRALE|COMANDO DX|COMANDO SX|PINZA ANTERIORE|PINZA POSTERIORE)$/.test(field))field='GRUPPO';
  const data=getData();if(!field||['ORDINE','DATA','DATA ULTIMA AZIONE','IMPORTO TOTALE ORDINE'].includes(field)||control.tagName==='SELECT'&&!(data.catalogs.fields||[]).some(f=>f.key===field))continue;
  if(control.tagName==='INPUT'&&!['text','search','email','tel'].includes(control.type))continue;
  control.dataset.dbSuggestions='yes';if(control.tagName==='SELECT'){bindSearchableSelect(control,field,getData);continue;}
  const doc=control.ownerDocument,box=doc.createElement('div');box.className='db-suggestion-control';control.after(box);
  const hint=doc.createElement('button');hint.type='button';hint.className='db-inline-choice';hint.hidden=true;box.append(hint);control.autocomplete='off';
  const floating=bindViewportMenu(control,hint,{maxHeight:100,onDismiss:()=>close()});
  let suggested='';const close=()=>{floating.close();hint.hidden=true;suggested='';};
  const show=()=>{suggested=control.value.trim().length>=2?suggestionValues(field,control.value.trim(),getData())[0]||'':'';hint.hidden=!suggested;if(suggested){setInterfaceText(hint,uiText(["Suggerito: ",""],suggested));floating.open();}else floating.close();};
  hint.onmousedown=e=>e.preventDefault();hint.onclick=()=>{if(!suggested)return;control.value=suggested;control.dispatchEvent(new Event('input',{bubbles:true}));control.dispatchEvent(new Event('change',{bubbles:true}));close();control.focus({preventScroll:true});};
  control.addEventListener('input',show);control.addEventListener('blur',close);control.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close();}});
 }
}
