/** Responsabilità del modulo: Anagrafica clienti e collegamenti; modulo client-agent.
 * API principali: referenceAgent, bindClientAgent.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {catalogNameKey}from './catalog-identity.js';
export function referenceAgent(client,assignments=[],values=[]){
 const value=values.find(v=>v.field==='CLIENTE'&&catalogNameKey(v.label)===catalogNameKey(client));
 const id=value?.canonical_id||value?.id;
 return assignments.find(a=>id?a.client_id===id:catalogNameKey(a.name)===catalogNameKey(client))?.agent||'';
}
export function bindClientAgent(form,assignments,values,onChange=()=>{}){
 const client=form.elements.namedItem('CLIENTE'),agent=form.elements.namedItem('AGENTE');
 if(!client||!agent||agent.disabled)return;let automatic=false;
 agent.addEventListener('change',()=>{delete form.dataset.referenceAgentUpdate;if(automatic||!client.value.trim()||!agent.value.trim())return;const current=referenceAgent(client.value,assignments,values);if(catalogNameKey(current)===catalogNameKey(agent.value))return;if(window.confirm(current?'Vuoi sostituire l’agente di riferimento di '+client.value+' ('+current+') con '+agent.value+'?':'Vuoi impostare '+agent.value+' come agente di riferimento di '+client.value+'?'))form.dataset.referenceAgentUpdate=JSON.stringify({client:client.value,agent:agent.value,expected_agent:current});});
 client.addEventListener('change',()=>{delete form.dataset.referenceAgentUpdate;const name=referenceAgent(client.value,assignments,values);if(!name)return;
  if(agent.tagName==='SELECT'&&![...agent.options].some(o=>o.value===name))agent.add(new Option(name,name));
  automatic=true;delete form.dataset.referenceAgentUpdate;agent.value=name;agent.dispatchEvent(new Event('change',{bubbles:true}));automatic=false;onChange(name);
 });
}
