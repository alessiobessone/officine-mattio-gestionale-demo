/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-i18n.
 * API principali: analyticsCategoryLabel, localizeAnalyticsOption.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {displayText}from './i18n.js';
const semanticCategories=new Set(['cTipo','cTelaio','cBiciKit','cTempoConcl','cTempoAperti','cImporto','cMedioImporto','rvType','rvFrame','rvPrice','rvAge','cDisc']);
const timeCharts=new Set(['cMese','cModTempo','cAgTempo','rvTrend','rvCumulative','rvAverage','rvVolume','rvSeason']);
const months={Gen:['Jan','janv.'],Feb:['Feb','févr.'],Mar:['Mar','mars'],Apr:['Apr','avr.'],Mag:['May','mai'],Giu:['Jun','juin'],Lug:['Jul','juil.'],Ago:['Aug','août'],Set:['Sep','sept.'],Ott:['Oct','oct.'],Nov:['Nov','nov.'],Dic:['Dec','déc.']};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function analyticsCategoryLabel(name,id){const shifting=id==='cCambio'&&['Meccanico','Elettronico'].includes(name);return shifting||(['cNazionalita','rvNationality'].includes(id)&&name==='Non indicata')||semanticCategories.has(id)||timeCharts.has(id)&&months[name]?{interfaceMessage:true,source:shifting?'Cambio '+name.toLowerCase():String(name),values:[]}:String(name??'');}
/** Keep series/category names canonical: selection and filtering operate on those names. */
export function localizeAnalyticsOption(option,id,locale){
 const t=s=>displayText(s,locale),category=name=>id==='cCambio'&&['Meccanico','Elettronico'].includes(name)?t('Cambio '+name.toLowerCase()):(['cNazionalita','rvNationality'].includes(id)&&name==='Non indicata')?t(name):semanticCategories.has(id)?t(name):timeCharts.has(id)&&months[name]&&locale!=='it'?months[name][locale==='fr'?1:0]:name==='(vuoto)'?t(name):name;
 const seriesName=name=>['cModTempo','cAgTempo'].includes(id)?name:t(name);
 const format=(f,p)=>typeof f==='function'?f(p):typeof f==='string'?f.replace(/\{([abcd])\}/g,(_,k)=>({a:p.seriesName,b:p.name,c:p.value,d:p.percent}[k]??'')):null;
 const tip=p=>{const values=(Array.isArray(p)?p:[p]).map(x=>({...x,name:category(x.name),axisValueLabel:category(x.axisValueLabel),seriesName:seriesName(x.seriesName)}));const original=option.tooltip?.formatter;
 if(original)return format(original,Array.isArray(p)?values:values[0]);
 return values.map((x,i)=>(i?'':esc(x.axisValueLabel||x.name||'')+'<br>')+(x.marker||'')+esc(x.seriesName||category(x.name)||'')+': <b>'+esc(Array.isArray(x.value)?x.value.join(' · '):x.value)+'</b>').join('<br>');};
 const axis=a=>{if(!a)return a;if(Array.isArray(a))return a.map(axis);const old=a.axisLabel?.formatter;return {...a,...(a.name?{name:t(a.name)}:{}),axisLabel:{...a.axisLabel,formatter:(value,index)=>category(typeof old==='function'?old(value,index):typeof old==='string'?old.replace('{value}',value):value)}};};
 const legend=l=>{if(!l)return l;if(Array.isArray(l))return l.map(legend);return {...l,formatter:name=>{const label=typeof l.formatter==='function'?l.formatter(name):name;return option.series?.some(s=>s.type==='pie')?category(label):seriesName(label);}};};
 return {...option,xAxis:axis(option.xAxis),yAxis:axis(option.yAxis),legend:legend(option.legend),tooltip:{...option.tooltip,formatter:tip},series:option.series?.map(s=>({...s,...(s.label?{label:{...s.label,formatter:p=>{const result=format(s.label.formatter,{...p,name:category(p.name),seriesName:seriesName(p.seriesName)});return result??String(s.type==='pie'?category(p.name):p.value??'');}}}:{}),...(s.endLabel?{endLabel:{...s.endLabel}}:{})}))};
}
