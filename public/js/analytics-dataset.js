/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-dataset.
 * API principali: analyticsAmount, analyticsDataset.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {saleStatusApplicable,saleStatusValue,orderSold} from './sale-status.js';
import {componentNotPresent} from './component-presence.js';
import {norm,normField,isoDate,cancelled,completed,frameValid,ORDER_COMPONENTS} from './domain.js';
import {classifica_} from './analytics-classification.js';
import {STANDARD_COMPONENTS,componentValue} from './assembly-components.js';
import {projectMaterials,legacyMissingText,legacyAlertHidden} from './material-management.js';
export function analyticsAmount(value){
 if(typeof value==='number'){const cents=Number.isFinite(value)?Math.round(value*100):null;return cents===0?null:cents;}
 let s=String(value??'').replace(/EUR|€/gi,'').replace(/\s/g,'');if(!s)return null;
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 if(!/^-?\d+(\.\d+)?$/.test(s))return null;const cents=Math.round(Number(s)*100);return !Number.isFinite(cents)||cents===0?null:cents;
}
const day=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'';
const epoch=iso=>Date.parse(iso+'T00:00:00Z');
const difference=(later,earlier)=>Math.round((epoch(later)-epoch(earlier))/86400000);
export function analyticsDataset(orders,materials=[],{canMoney=true,now=new Date(),nationalities={}}={}){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now);
 const comp=ORDER_COMPONENTS.map(key=>({key,label:key,vals:[]})),counts=comp.map(()=>new Map());
 const byOrder=new Map();for(const m of materials)if(!m.archived&&!m.cancelled){if(!byOrder.has(m.order_id))byOrder.set(m.order_id,[]);byOrder.get(m.order_id).push(m);}
 const rows=[];const fix={ABB:'ABBIGLIAMENTO',PAGAMENTO:'ALTRO',PAGAMENTI:'ALTRO',FORCELLA:'COMPONENTI'};
 for(const record of orders){
  const f=record.fields;if(cancelled(f))continue;
  const od=isoDate(f.DATA),last=isoDate(f['DATA ULTIMA AZIONE']),concluded=completed(f);
  if(!od&&!(concluded&&last))continue;
  const date=od||last,t=fix[normField('TIPO',f.TIPO)]||normField('TIPO',f.TIPO),gr=componentNotPresent(f,'GRUPPO')?'':norm(f.GRUPPO),st=normField('STATO TELAIO',f['STATO TELAIO']),tel=frameValid(f);
  const cmp=comp.map((c,i)=>{const value=componentNotPresent(f,c.key)?'':STANDARD_COMPONENTS.includes(c.key)&&!gr&&!f['GRUPPO '+c.key]&&!record.component_substitutions?.[c.key]?'':norm(componentValue(f,c.key));if(value)counts[i].set(value,(counts[i].get(value)||0)+1);return value;});
  const missing=projectMaterials(f,byOrder.get(record.id)||[],record.group_present).MANCA||(!legacyAlertHidden(record)?legacyMissingText(record):'');
  const gi=od?difference(today,od):null,ct=concluded&&od&&last?difference(last,od):null;
  const nationality=String(nationalities[record.id]||'').trim().toLocaleUpperCase('it');
  const active=['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'].includes(t)&&tel&&st&&st!=='VL) CONCLUSO';
  rows.push({id:record.id,dataOrdineValida:!!od,dc:day(last),o:String(f.ORDINE||''),y:Number(date.slice(0,4)),m:Number(date.slice(5,7)),ym:date.slice(0,7),t:t||'(vuoto)',ag:norm(f.AGENTE)||'(vuoto)',st:st||'(vuoto)',gr:gr||'(vuoto)',mo:norm(f.MODELLO)||'(vuoto)',as:norm(f['ASSEGNATO A'])||'(vuoto)',gi,vendita:saleStatusApplicable(f)?saleStatusValue(f)||'Non indicato':'Non applicabile',venduta:saleStatusApplicable(f)?orderSold(f):null,im:(!saleStatusApplicable(f)||orderSold(f))&&canMoney&&analyticsAmount(f['IMPORTO TOTALE ORDINE'])!==null&&analyticsAmount(f['IMPORTO TOTALE ORDINE'])!==0?analyticsAmount(f['IMPORTO TOTALE ORDINE'])/100:null,man:missing?1:0,tel:tel?1:0,concl:concluded?1:0,bici:t==='BICI COMPLETA'?1:0,ct:ct!==null&&ct>=0?ct:null,nt:active&&gi!==null&&gi>=0?gi:null,...(gr?classifica_(gr):{br:'N/D (telaio/altro)',sp:'N/D',sh:'N/D',di:'N/D',brk:'N/D',cond:'N/D'}),d:day(date),tg:norm(f.TG),tl:String(f.TELAIO||''),cl:String(f.CLIENTE||''),na:!nationality||nationality==='NON INDICATA'?'Non indicata':nationality,mn:missing,cmp});
 }
 comp.forEach((c,i)=>{c.vals=[...counts[i]].sort((a,b)=>b[1]-a[1]).map(([value])=>value);});
 const unique=key=>[...new Set(rows.filter(r=>r[key]&&r[key]!=='(vuoto)').map(r=>r[key]))].sort();
 const dates=orders.filter(r=>!cancelled(r.fields)).map(r=>isoDate(r.fields.DATA)).filter(Boolean).sort();
 return {rows,meta:{canMoney,source:'supabase',generato:now.toLocaleString('it-IT',{timeZone:'Europe/Rome'}),range:dates.length?day(dates[0])+' – '+day(dates.at(-1)):'Nessuna data ordine',anni:[...new Set(rows.filter(r=>r.dataOrdineValida).map(r=>r.y))].sort((a,b)=>a-b),tipi:unique('t'),agenti:unique('ag'),mesi_ordinati:[...new Set(rows.filter(r=>r.dataOrdineValida).map(r=>r.ym))].sort(),comp}};
}
