/** Responsabilità del modulo: Identità e valore canonico della matricola telaio; MANCA equivale a vuoto. */
import {semanticFieldKey} from './catalog-identity.js';
const types=new Set(['BICI COMPLETA','KIT TELAIO','SOLO TELAIO','GARANZIA']);
export const normalizeFrameNumber=value=>/^MANCA$/i.test(String(value??'').trim())?'':String(value??'');
export const frameNumberRequired=fields=>types.has(semanticFieldKey('TIPO',fields?.TIPO));
export const missingFrameNumber=fields=>frameNumberRequired(fields)&&!normalizeFrameNumber(fields?.TELAIO).trim();
