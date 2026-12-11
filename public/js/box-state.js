/** Responsabilità del modulo: Supporto applicativo: box state.
 * API principali: boxCreated, boxSheetStatus, boxFromSheet.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {operationalCode} from './operational-status.js';
export const boxCreated=f=>String(f?.['STATO SCATOLA']||'').trim().toUpperCase()==='SCATOLA CREATA'||f?.['SCATOLA CREATA']==='SI'||operationalCode(f?.S)==='SCA';
export const boxSheetStatus=f=>operationalCode(f?.S)||(boxCreated(f)?'SCA':'');
export function boxFromSheet(raw,context={}){const s=String(raw?.S||'').trim();return {...raw,S:s.toUpperCase()==='SCA'?'':s,'STATO SCATOLA':s.toUpperCase()==='SCA'?'SCATOLA CREATA':s&&boxCreated(context)?'SCATOLA CREATA':''};}
