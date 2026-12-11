/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-overview-layout.
 * API principali: COMPONENT_OVERVIEW_STYLES, COMPONENT_OVERVIEW_LEGEND, componentSituationGroups.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {technicalOrderSections} from './order-sections.js';
// Fixed operational colours of the light order overview, also used by vector PDFs.
export const COMPONENT_OVERVIEW_STYLES={
 available:{background:'#effcf6',accent:'#159c71',text:'#182b24'},
 missing:{background:'#fff0f0',accent:'#f00000',text:'#9a2b11'},
 incomplete:{background:'#eee5ff',accent:'#7850d6',text:'#552b99'},
 'model-pending':{background:'#ffe6a6',accent:'#bd7900',text:'#704400'},
 mounted:{background:'#d1efff',accent:'#0784b7',text:'#125879'},
 procured:{background:'#d4f8e3',accent:'#008544',text:'#09623c'},
 arrived:{background:'#d4f8e3',accent:'#008544',text:'#09623c'},
 present:{background:'#d4f8e3',accent:'#008544',text:'#09623c'},
 'not-planned':{background:'#3c4651',accent:'#141e29',text:'#ffffff'}
};
export const COMPONENT_OVERVIEW_LEGEND=[['missing','Mancante'],['incomplete','Da indicare'],['model-pending','Modello da scegliere'],['mounted','Già montato'],['procured','Già reperito'],['arrived','Arrivato / presente'],['not-planned','Non presente']];
const families={GRUPPO:['transmission','#3a53c3'],'Ruote e pneumatici':['wheels','#007caa'],Cockpit:['cockpit','#9b5c00'],'Sella e reggisella':['saddle','#ad307b'],Accessori:['accessories','#398122']};
export function componentSituationGroups(parts){
 const byKey=new Map(parts.map(c=>[c.key,c]));
 return Object.entries(technicalOrderSections).map(([title,keys])=>({title,cssClass:families[title]?.[0]||'',color:families[title]?.[1]||'#3a53c3',components:keys.map(k=>byKey.get(k)).filter(Boolean)})).filter(g=>g.components.length);
}
