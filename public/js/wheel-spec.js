/** Responsabilità del modulo: Supporto applicativo: wheel spec.
 * API principali: CORPETTO_FIELD, wheelText, wheelParts.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {componentNotPresent} from './component-presence.js';
export const CORPETTO_FIELD='CORPETTO';
export function wheelText(fields){let text=componentNotPresent(fields,'RUOTE')?'NON PRESENTE':String(fields.RUOTE??'');const note=componentNotPresent(fields,'RUOTE')?'':String(fields['NOTE RUOTE']??'');if(note)text+=' | Note: '+note;const body=componentNotPresent(fields,'CORPETTO')?'NON PRESENTE':String(fields.CORPETTO??''),bodyNote=componentNotPresent(fields,'CORPETTO')?'':String(fields['NOTE CORPETTO']??'');if(body||bodyNote)text+=' | Corpetto: '+body;if(bodyNote)text+=' | Note corpetto: '+bodyNote;return text;}
export function wheelParts(cell){let wheels=String(cell??''),body='',bodyNote='',wheelNote='';const marker=' | Corpetto: ',noteMarker=' | Note corpetto: ';const pos=wheels.indexOf(marker);if(pos>=0){body=wheels.slice(pos+marker.length);wheels=wheels.slice(0,pos);const notePos=body.indexOf(noteMarker);if(notePos>=0){bodyNote=body.slice(notePos+noteMarker.length);body=body.slice(0,notePos);}}const notePos=wheels.indexOf(' | Note: ');if(notePos>=0){wheelNote=wheels.slice(notePos+9);wheels=wheels.slice(0,notePos);}return {RUOTE:wheels,'NOTE RUOTE':wheelNote,CORPETTO:body,'NOTE CORPETTO':bodyNote};}
