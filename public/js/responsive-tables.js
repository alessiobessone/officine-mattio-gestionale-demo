/** Responsabilità del modulo: Supporto applicativo: responsive tables.
 * API principali: decorateResponsiveTables, installResponsiveTables.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export function decorateResponsiveTables(root){
 const tables=[...(root?.matches?.('table')?[root]:[]),...(root?.querySelectorAll?.('table')||[])];
 for(const table of tables){if(table.closest('.orders-table'))continue;const headers=[...table.querySelectorAll('thead tr:first-child th')].map(th=>th.textContent.trim());if(!headers.length)continue;table.parentElement?.classList.add('responsive-table');for(const row of table.querySelectorAll('tbody tr'))[...row.children].forEach((cell,i)=>{if(cell.tagName==='TD'&&!cell.hasAttribute('data-label'))cell.dataset.label=headers[i]||'';});}
}
export function installResponsiveTables(){if(typeof MutationObserver==='undefined')return;decorateResponsiveTables(document);const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)decorateResponsiveTables(node.matches('table,tbody,tr')?node.closest('table'):node);});observer.observe(document.body,{childList:true,subtree:true});}
