/** Navigazione tastiera condivisa: ordine visivo dei gruppi e dei controlli, senza modificare DOM o bozze. */
const installed=new WeakSet();
const selector='input,select,textarea,button,a[href],area[href],summary,[tabindex],[contenteditable="true"]';

export function visualTabOrder(root){
 const win=root.ownerDocument.defaultView;
 const candidates=[...root.querySelectorAll(selector)].filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length&&win.getComputedStyle(el).visibility==='visible');
 const controls=new Set(candidates.filter(el=>{
  if(el.tagName!=='INPUT'||el.type!=='radio'||!el.name)return true;
  const group=candidates.filter(other=>other.tagName==='INPUT'&&other.type==='radio'&&other.name===el.name&&other.form===el.form);
  return el===(group.find(other=>other.checked)||group[0]);
 }));
 const branches=new Set();for(const control of controls){for(let node=control;node&&node!==root;node=node.parentElement)branches.add(node);}
 // Keep each card/section together; only reorder sibling groups. A flat sort
 // would interleave the fields of adjacent component cards or independent docks.
 const visit=node=>{
  const groups=[...node.children].filter(child=>branches.has(child)).map(child=>{
   const items=visit(child);if(!items.length)return null;
   let rect=child.getBoundingClientRect();
   if(!rect.width||!rect.height){const boxes=items.map(el=>el.getBoundingClientRect());rect={top:Math.min(...boxes.map(r=>r.top)),bottom:Math.max(...boxes.map(r=>r.bottom)),left:Math.min(...boxes.map(r=>r.left))};}
   return {items,rect};
  }).filter(Boolean).sort((a,b)=>a.rect.top-b.rect.top);
  const rows=[];
  for(const group of groups){const row=rows.at(-1);if(row&&group.rect.top<row.bottom-1){row.groups.push(group);row.bottom=Math.min(row.bottom,group.rect.bottom);}else rows.push({bottom:group.rect.bottom,groups:[group]});}
  const descendants=rows.flatMap(row=>row.groups.sort((a,b)=>a.rect.left-b.rect.left).flatMap(group=>group.items));
  return controls.has(node)?[node,...descendants]:descendants;
 };
 return visit(root);
}

export function installVisualTabOrder(doc=document){
 if(installed.has(doc))return;installed.add(doc);
 // Bubble after combobox handlers have dismissed their menus on Tab.
 doc.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.isComposing)return;
  const active=doc.activeElement,dialog=active?.closest?.('dialog[open]'),root=dialog||doc.body;
  if(!root)return;
  const controls=visualTabOrder(root),index=controls.indexOf(active);
  if(index<0)return;
  let next=index+(event.shiftKey?-1:1);
  if(next<0||next>=controls.length){if(!dialog?.matches(':modal'))return;next=(next+controls.length)%controls.length;}
  const target=controls[next];target?.focus();
  if(doc.activeElement===target)event.preventDefault();
 });
}
