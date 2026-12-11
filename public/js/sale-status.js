/** Responsabilità del modulo: Supporto applicativo: sale status.
 * API principali: SALE_STATUSES, saleStatusValue, saleStatusLabel, isCompleteBike, saleStatusApplicable, orderSold, bikeSold (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {normField,amount} from './domain.js';
import {catalogNameKey} from './catalog-identity.js';
export const SALE_STATUSES=['SI','NO','BICI TEST','BICI EXPO','GARANZIA'];
export function saleStatusValue(fields){
 // These fixed choices must be independent of aliases in other catalog fields.
 const value=catalogNameKey(fields?.['BICI VENDUTA']);
 return value==='SÌ'?'SI':SALE_STATUSES.includes(value)?value:'';
}
export const saleStatusLabel=fields=>({SI:'VENDUTA',NO:'NON VENDUTA','BICI TEST':'BICI TEST','BICI EXPO':'BICI EXPO',GARANZIA:'GARANZIA'}[saleStatusValue(fields)]||'VENDITA NON INDICATA');
export const isCompleteBike=fields=>normField('TIPO',fields?.TIPO)==='BICI COMPLETA';
export const saleStatusApplicable=fields=>['BICI COMPLETA','SOLO TELAIO','KIT TELAIO','GARANZIA'].includes(normField('TIPO',fields?.TIPO));
export const orderSold=fields=>saleStatusApplicable(fields)&&saleStatusValue(fields)==='SI';
export const bikeSold=fields=>isCompleteBike(fields)&&saleStatusValue(fields)==='SI';
export const soldBikeWithZeroAmount=fields=>bikeSold(fields)&&amount(fields?.['IMPORTO TOTALE ORDINE'])===0;
