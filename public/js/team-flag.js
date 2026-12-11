/** Responsabilità del modulo: Supporto applicativo: team flag.
 * API principali: teamFlag, teamFlagControl, bindTeamFlag, syncTeamFlag.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
// TEAM is an independent order flag; MEXAL remains the document reference.
export const teamFlag=fields=>String(fields?.TEAM||'').trim().toUpperCase()==='SI';
export function teamFlagControl(fields,editable){return localizedHtml`<span class="order-team-flag"><input type="hidden" name="TEAM" value="${teamFlag(fields)?'SI':'NO'}" ${editable?'':'disabled'}><label class="check"><input type="checkbox" data-team-flag aria-label="TEAM" ${teamFlag(fields)?'checked':''} ${editable?'':'disabled'}>TEAM</label></span>`;}
export function bindTeamFlag(form){form.addEventListener('input',event=>{if(!event.target.matches?.('[data-team-flag]')||event.target.disabled)return;const value=form.elements.namedItem('TEAM');if(value&&!value.disabled)value.value=event.target.checked?'SI':'NO';});}

export function syncTeamFlag(form){const checkbox=form.querySelector('[data-team-flag]');if(checkbox)checkbox.checked=teamFlag({TEAM:form.elements.namedItem('TEAM')?.value});}
