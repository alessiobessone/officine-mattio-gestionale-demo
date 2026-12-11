/** Responsabilità del modulo: Supporto applicativo: text search.
 * API principali: searchGroups, numericSearchRanges, compileSearch, searchMatches, SEARCH_HELP, normalizePastedSearch, decorateSearchInputs.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Words are combined with AND; semicolons separate alternatives. Quoted phrases stay intact.
const fold=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleUpperCase('it').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
export function searchGroups(query){const numeric=String(query??'').trim().split(/\s+/);if(numeric.length>1&&numeric.every(v=>/^\d{3,}$/.test(v)))return numeric.map(v=>[v]);const groups=[[]];let word='',quote=false;const flush=()=>{const v=fold(word);if(v)groups.at(-1).push(v);word='';};for(const c of String(query??'')){if(c==='"'){if(quote){flush();quote=false;}else{flush();quote=true;}}else if(!quote&&/[;\r\n]/.test(c)){flush();if(groups.at(-1).length)groups.push([]);}else if(!quote&&/\s/.test(c))flush();else word+=c;}flush();return groups.filter(g=>g.length);}
// Only join punctuation inside one numeric token: 50/34 matches 5034,
// but a row counter followed by " - #6039" cannot fabricate order 7603.
export function numericSearchRanges(term,value){
 const digits=String(term).replace(/\s/g,'');if(!/^\d+$/.test(digits))return [];
 const text=String(value??''),ranges=[];
 for(const match of text.matchAll(/\d+(?:[.,/:_-]\d+)*/g)){
  const map=[...match[0].matchAll(/\d/g)].map(m=>match.index+m.index),number=match[0].replace(/\D/g,'');let pos=0;
  while((pos=number.indexOf(digits,pos))>=0){ranges.push([map[pos],map[pos+digits.length-1]+1]);pos+=digits.length;}
 }
 return ranges;
}
// Cache only compiled queries, never order data: edits are visible immediately.
const compiledQueries=new Map();
export function compileSearch(query){
 const key=String(query??'');if(compiledQueries.has(key))return compiledQueries.get(key);
 const groups=searchGroups(key).map(terms=>terms.map(term=>({text:term,compact:term.replace(/\s/g,''),numeric:/^\d[\d\s]*$/.test(term)})));
 const match=values=>{
  if(!groups.length)return true;
  const originals=(Array.isArray(values)?values:[values]).map(value=>String(value??'')),folded=[],compact=[],numbers=[];
  return groups.some(terms=>terms.every(term=>originals.some((value,i)=>{
   if(term.numeric){const tokens=numbers[i]??=(value.match(/\d+(?:[.,/:_-]\d+)*/g)||[]).map(v=>v.replace(/\D/g,''));return tokens.some(v=>v.includes(term.compact));}
   const text=folded[i]??=fold(value);return text.includes(term.text)||(compact[i]??=text.replace(/\s/g,'')).includes(term.compact);
  })));
 };
 if(compiledQueries.size>=64)compiledQueries.delete(compiledQueries.keys().next().value);
 compiledQueries.set(key,match);return match;
}
export const searchMatches=(query,values)=>compileSearch(query)(values);
export const SEARCH_HELP='Nell’elenco ordini, #7618 trova solo quel numero d’ordine. Più parole: cerca tutte, anche in ordine diverso. Frasi esatte tra virgolette. Più numeri separati da spazi o uno per riga trovano tutti gli ordini corrispondenti. La punteggiatura nei testi è ignorata.';
export function normalizePastedSearch(value){const raw=String(value??'');if(!/[\r\n\t]/.test(raw))return raw;const lines=raw.split(/\r?\n|\r|\t/).map(line=>line.trim().replace(/^\|\s*|\s*\|$/g,'').trim()).filter(line=>line&&!/^:?-{3,}:?$/.test(line));return lines.join(lines.every(line=>/^\d{3,}$/.test(line))?' ':'; ');}
export function decorateSearchInputs(root=document){root.querySelectorAll('input[type="search"],input[id*="search"],input[id*="query"]').forEach(el=>{el.title=SEARCH_HELP;el.setAttribute('aria-description',SEARCH_HELP);if(!el.dataset.multiSearchPaste){el.dataset.multiSearchPaste='1';el.addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text');if(!raw||!/[\r\n\t]/.test(raw))return;event.preventDefault();const next=normalizePastedSearch(raw),a=el.selectionStart??el.value.length,b=el.selectionEnd??a;el.value=el.value.slice(0,a)+next+el.value.slice(b);el.setSelectionRange(a+next.length,a+next.length);el.dispatchEvent(new Event('input',{bubbles:true}));});}});}
