/** Presentation only: place the existing remove action beside its component title.
 * Keep the original controls, names and delegated handlers; preserve explicit label association. */
let headingSequence=0;
export function arrangeComponentHeaders(root){
 const boxes=[...(root.matches?.('.component-control')?[root]:[]),...root.querySelectorAll('.component-control')];
 for(const box of boxes){
  const remove=box.querySelector(':scope>[data-remove-order-component]');
  if(!remove||box.querySelector(':scope>.component-heading-bar'))continue;
  const heading=box.querySelector('.field-heading'),label=heading?.closest('label');
  const control=label?.querySelector('.db-combobox>input')||label?.querySelector('select,input:not([type=hidden]),textarea');
  if(!heading||!control)continue;
  const doc=box.ownerDocument,bar=doc.createElement('div'),title=doc.createElement('label');
  bar.className='component-heading-bar';title.className='component-heading-label';
  if(!control.id)control.id='om-component-heading-'+(++headingSequence);
  title.htmlFor=control.id;
  remove.before(bar);title.append(heading);bar.append(title,remove);
 }
}
