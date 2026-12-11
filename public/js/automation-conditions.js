/** Responsabilità del modulo: Automazioni: condizioni e azioni autorizzate; modulo automation-conditions.
 * API principali: AUTOMATION_STATE_FIELDS, AUTOMATION_UPDATE_FIELDS, automationConditionMatches, automationTransitionMatches, automationStatusChanged, builtinAutomationAllowed, normalizeAutomationCondition.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {operationalCode} from './operational-status.js';
import {semanticFieldKey} from './catalog-identity.js';
export const AUTOMATION_STATE_FIELDS=['S','STATO','STATO KRETA','STATO TELAIO','STATO SCATOLA'];
export const AUTOMATION_UPDATE_FIELDS=[...AUTOMATION_STATE_FIELDS,'ASSEGNATO A','MONT/IMBAL','ATTENZIONE - NOTA SINTETICA','NOTE','VL','BICI VENDUTA','BICI GIA MONTATA','DELIVERY','GIORNI DELIVERY'];
const valueKey=(field,value)=>semanticFieldKey(field,field==='S'?operationalCode(value):value);
export function automationConditionMatches(fields,c){const value=String(fields?.[c.field]??''),expected=String(c.value??'');if(c.op==='empty')return !value.trim();if(c.op==='filled')return !!value.trim();if(c.op==='contains')return value.toLocaleUpperCase('it').includes(expected.toLocaleUpperCase('it'));const hit=(['in','not_in'].includes(c.op)?c.values||[]:[expected]).some(v=>valueKey(c.field,v)===valueKey(c.field,value));return ['ne','not_in'].includes(c.op)?!hit:hit;}
export const automationTransitionMatches=(before={},after={},conditions=[],{checkBefore=true}={})=>conditions.every(c=>!checkBefore&&c.phase==='before'||automationConditionMatches(c.phase==='before'?before:after,c));
export const automationStatusChanged=(before={},after={},config={})=>(config.trigger_fields||AUTOMATION_STATE_FIELDS).some(k=>valueKey(k,before[k])!==valueKey(k,after[k]));
export function builtinAutomationAllowed(settings,key,before={},after={}){const rule=settings?.[key];if(rule?.enabled===false)return false;if(!rule?.conditions)return true;return automationTransitionMatches(before,after,rule.conditions)&&(rule.event!=='status_changed'||key==='cancel'||automationStatusChanged(before,after,rule.config));}
export const normalizeAutomationCondition=c=>({...c,phase:c.phase||'after',op:c.op==='eq'?'in':c.op==='ne'?'not_in':c.op,values:c.values||(['eq','ne'].includes(c.op)?[c.value||'']:[])});
