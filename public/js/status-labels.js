/** Responsabilità del modulo: Supporto applicativo: status labels.
 * API principali: statusKey, statusColor, statusLabelStyle, statusBadge.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {esc,norm,normField} from './domain.js';
import {operationalCode,operationalLabel} from './operational-status.js';
import {orderTypeStyle,validTypeColor} from './order-types.js';
const operationColors={ANN:'#4c5260',ATT:'#be932b',IMB:'#297a89',MAT:'#c1792c','IN M':'#ac7a2c','IN IM':'#6264b1',MON:'#448d68',RIT:'#487f75',SPE:'#437ab0'};
const frameColors={'VL) PRODUZIONE':'#8262ad','VL) VERNICIATURA':'#b56b93','VL) TELAI IN SEDE':'#438c73','VL) SCATOLA COMPONENTI':'#3b82a6','VL) MONTAGGIO':'#b67d2b','VL) IMBALLAGGIO':'#6264b1','VL) BICI OM MONTATE':'#448c65','VL) CONCLUSO':'#45865b',ANNULLATO:'#4c5260'};
export const statusKey=(field,value)=>field==='S'?operationalCode(value):normField(field,value);
export function statusColor(field,value,config={}){const key=statusKey(field,value),c=config[field]?.[key]||config[field]?.[norm(operationalLabel(value))];return validTypeColor(c)?c.toLowerCase():(field==='S'?operationColors:frameColors)[key]||'#5c839d';}
export function statusLabelStyle(field,value,config){
 const key=statusKey(field,value),color=statusColor(field,value,config);
 return `${orderTypeStyle(key,{[key]:color})};--state-hue:${color}`;
}
export function statusBadge(field,value,config={},compact=false){if(!String(value??'').trim()||field==='S'&&operationalCode(value)==='SCA')return '';const label=field==='S'?operationalLabel(value):compact?String(value).replace(/^VL\)\s*/,''):value;return localizedHtml`<span class="badge status-label ${field==='S'?'operational-status-label':'frame-status'}" style="${statusLabelStyle(field,value,config)}" title="${esc(label)}">${esc(String(label).toLocaleUpperCase('it'))}</span>`;}
