/** Responsabilità del modulo: Supporto applicativo: search highlight.
 * API principali: searchMatchRanges, searchExcerpt, highlightOrderSearch.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText,uiText} from './i18n.js';
import {searchGroups,numericSearchRanges} from './text-search.js';
import {orderHighlightQueries,orderSearchFields} from './order-search.js';
import {orderFieldLabel} from './domain.js';
const compact=value=>String(value).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleUpperCase('it').replace(/[^\p{L}\p{N}]/gu,'');
export function searchMatchRanges(query,value){
 const raw=String(value??''),terms=[...new Set(searchGroups(query).flat().map(compact).filter(Boolean))],ranges=[];
 let text='',map=[];
 // Numeric-only searches need token boundaries, not a character-by-character accent map.
 if(terms.some(term=>!/^\d+$/.test(term))){const letters=[];let offset=0;for(const char of raw){const folded=compact(char);for(let i=0;i<folded.length;i++){letters.push(folded[i]);map.push([offset,offset+char.length]);}offset+=char.length;}text=letters.join('');}
 for(const term of terms){if(/^\d+$/.test(term)){ranges.push(...numericSearchRanges(term,raw));continue;}let pos=0;while((pos=text.indexOf(term,pos))>=0){ranges.push([map[pos][0],map[pos+term.length-1][1]]);pos+=term.length;}}
 ranges.sort((a,b)=>a[0]-b[0]);return ranges.reduce((out,r)=>{const last=out.at(-1);if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else out.push([...r]);return out;},[]);
}
export function searchExcerpt(query,value){const text=String(value??''),range=searchMatchRanges(query,text)[0];if(!range)return '';const start=Math.max(0,range[0]-35),end=Math.min(text.length,Math.max(range[1]+45,start+100));return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'');}
const displayed=new Set(['ORDINE','S','STATO','TIPO','CLIENTE','AGENTE','MODELLO','TG','TELAIO','GRUPPO','IMPORTO TOTALE ORDINE','DATA','STATO TELAIO','ASSEGNATO A','ATTENZIONE - NOTA SINTETICA','NOTE STATO','MANCA']);
export function highlightOrderSearch(row,query,record){if(!String(query||'').trim())return;
 const queries=orderHighlightQueries(query,record?.fields?.ORDINE);
 const extra=queries.fields?Object.entries(orderSearchFields(record?.fields)).filter(([key,value])=>value&&(!displayed.has(key)||String(value).length>90)&&searchMatchRanges(queries.fields,value).length):[];
 if(extra.length){const box=row.querySelector('.order-cell,.order-card-body'),matches=document.createElement('div');matches.className='order-search-match';for(const[key,value]of extra){const line=document.createElement('small');setInterfaceText(line,uiText(["",": ",""],(key==='SCHEDA'?'Scheda di montaggio':orderFieldLabel(key)),searchExcerpt(queries.fields,value)));matches.append(line);}const anchor=box?.querySelector('strong');const split=anchor?.closest('.split');if(split)split.after(matches);else if(anchor)anchor.parentNode.insertBefore(matches,anchor.nextSibling);else box?.prepend(matches);}
 const nodes=[];for(const box of row.querySelectorAll('.order-cell,.order-card-body')){const walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode()))if(node.textContent.trim()&&!node.parentElement.closest('button,mark,script,style'))nodes.push(node);}
 for(const node of nodes){const text=node.textContent,ranges=searchMatchRanges(/^#\s*\d/.test(text)&&node.parentElement.matches('.order-number-cell strong,.order-card-body .split>strong')?queries.number:queries.fields,text);if(!ranges.length)continue;const fragment=document.createDocumentFragment();let start=0;for(const[a,b]of ranges){fragment.append(document.createTextNode(text.slice(start,a)));const mark=document.createElement('mark');mark.className='search-hit';setInterfaceText(mark,text.slice(a,b));fragment.append(mark);start=b;}fragment.append(document.createTextNode(text.slice(start)));node.replaceWith(fragment);}
}
