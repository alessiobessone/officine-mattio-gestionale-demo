/** Confronto canonico fra letture Virtual Lab e soli ordini già autorizzati. */
import {labOrderMatches} from './virtual-lab-order-match.js';
import {semanticFieldKey,catalogLabel} from './catalog-identity.js';
import {frameKey,frameUsable,labOrderKey} from './virtual-lab-sync-model.js';
export const DEFAULT_LAB_MAPPING=Object.freeze(Object.fromEntries([
 ...['In attesa','Creazione ordine telai','Ordini telai grezzi','Telai grezzi in arrivo'].map(k=>[k,'VL) PRODUZIONE']),
 ...['Controllo qualità telaio','Telai da ricondizionare','Telai grezzi presenti in verniciatura','Scaletta verniciatura','Primo Fondo','Secondo Fondo','Grafiche','Verniciati','Riverniciare','Controllo qualità verniciatura'].map(k=>[k,'VL) VERNICIATURA']),
 ['Telai verniciati pronti in sede','VL) TELAI IN SEDE'],['Scatola componenti','VL) SCATOLA COMPONENTI'],['Montaggio','VL) MONTAGGIO'],['Bici montate','VL) BICI MONTATE'],['Bici OM montate','VL) BICI OM MONTATE'],['Bici OM temp. fuori',''],['Bici OM stab. fuori',''],['Imballaggio','VL) IMBALLAGGIO'],['Spedizione','VL) CONCLUSO'],['Spedito - Concluso','VL) CONCLUSO']
]));
export const LAB_READ_LABELS={never:'Mai verificato',order_changed:'Ordine cambiato dopo la lettura',stale:'Telaio cambiato dopo la lettura',error:'Lettura non riuscita',missing:'Telaio non trovato',ambiguous:'Telaio duplicato in Virtual Lab',order_mismatch:'Ordine non corrispondente',missing_order:'Ordine assente in Virtual Lab',unmapped:'Corrispondenza da impostare',same:'Stati coincidenti',different:'Stati differenti',no_frame:'Numero telaio assente'};
export function labComparison(order,mapping=DEFAULT_LAB_MAPPING){
 const fields=order.fields||{},reading=order.virtual_lab,frame=frameKey(fields.TELAIO);let status='never',target='';
 if(!frameUsable(frame))status='no_frame';else if(reading){
  if(frameKey(reading.frame)!==frame)status='stale';else if(reading.status!=='ok')status=reading.status||'error';
  else if(!reading.remote_order)status='missing_order';else if(!labOrderMatches(reading.remote_order,fields.ORDINE,fields.TELAIO,reading.frame))status='order_mismatch';
  else{target=mapping[reading.stage]||'';status=!target?'unmapped':semanticFieldKey('STATO TELAIO',target)===semanticFieldKey('STATO TELAIO',fields['STATO TELAIO'])?'same':'different';}
 }
 if(status==='different'&&Number(reading?.order_version)!==Number(order.version))status='order_changed';
 return {order,reading,frame,status,target,targetLabel:target?catalogLabel('STATO TELAIO',target):'',canApply:status==='different'};
}
export const labSearchUrl=frame=>'https://example.invalid/virtual-lab'+encodeURIComponent(String(frame||'').trim());
