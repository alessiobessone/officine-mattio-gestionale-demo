/** Responsabilità del modulo: Supporto applicativo: icons.
 * API principali: icon, componentIcon, fieldIcon, sectionIcon.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,uiMarkup} from './i18n.js';
// Local, code-native SVG pictograms. Decorative icons always accompany visible text.
const shapes={
 automations:uiMarkup('<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>'),
 camera:uiMarkup('<path d="M8 5l2-3h4l2 3h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>'),
 preview:uiMarkup('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
 edit:uiMarkup('<path d="m15 3 6 6-12 12H3v-6Z M12 6l6 6"/>'),
 overview:uiMarkup('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
 todos:uiMarkup('<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2h6v2M8 10l2 2 4-4M8 17h8"/>'),
 orders:uiMarkup('<path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7"/>'),
 work:uiMarkup('<path d="m14 6 4-4a6 6 0 0 1-7 8L4 20l-2-2 9-8a6 6 0 0 1 7-8M15 15l5 5"/>'),
 materials:uiMarkup('<path d="m3 7 9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4M12 11v11M7 5l10 4v4"/>'),
 groups:uiMarkup('<circle cx="9" cy="10" r="6"/><circle cx="9" cy="10" r="2"/><path d="m9 10 7 9h5M9 2v2M9 16v2M1 10h2M15 10h2M3 4l2 2M13 14l2 2M3 16l2-2M13 6l2-2"/>'),
 reports:uiMarkup('<path d="M4 3v17h17M8 15v-4M13 15V8M18 15V5"/>'),
 mail:uiMarkup('<rect x="2" y="5" width="20" height="15" rx="3"/><path d="m3 7 9 7 9-7"/>'),
 contacts:uiMarkup('<circle cx="10" cy="8" r="4"/><path d="M2 21v-2a8 8 0 0 1 16 0v2M19 5h3M20 10h2M21 15h1"/>'),
 'virtual-lab-sync':uiMarkup('<path d="M20 8a8 8 0 0 0-14-3L3 8M3 3v5h5M4 16a8 8 0 0 0 14 3l3-3M21 21v-5h-5"/>'),
 sync:uiMarkup('<path d="M20 8a8 8 0 0 0-14-3L3 8M3 3v5h5M4 16a8 8 0 0 0 14 3l3-3M21 21v-5h-5"/>'),
 normalization:uiMarkup('<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="8" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="19" r="2"/>'),
 settings:uiMarkup('<path d="m9 3 1-2h4l1 2 3 2 2 1v4l-2 1v3l2 1v4l-3 1-2 2h-5l-2-2-3-1v-4l2-1v-3l-2-1V6l2-1z"/><circle cx="12" cy="12" r="3"/>'),
 bike:uiMarkup('<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-9 4 9H5l6-6h6l2 6M8 8h4M16 5h2l1 3"/>'),
 frame:uiMarkup('<path d="m3 18 6-12 6 12H3l9-9h6l3 9M7 6h5M17 3h2l2 15"/>'),
 crank:uiMarkup('<circle cx="9" cy="9" r="5"/><circle cx="9" cy="9" r="1"/><path d="m9 9 9 11h4M9 1v3M1 9h3M14 9h3M9 14v3"/>'),
 chainring:uiMarkup('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3"/>'),
 cassette:uiMarkup('<ellipse cx="12" cy="7" rx="9" ry="4"/><path d="M3 7v3c0 5 18 5 18 0V7M5 13v3c0 4 14 4 14 0v-3M8 18v3h8v-3"/><ellipse cx="12" cy="7" rx="3" ry="1.5"/>'),
 chain:uiMarkup('<path d="m8 4 2-1a5 5 0 0 1 6 7l-3 3a5 5 0 0 1-7 0M16 20l-2 1a5 5 0 0 1-6-7l3-3a5 5 0 0 1 7 0M9 15l6-6"/>'),
 derailleurFront:uiMarkup('<circle cx="6" cy="6" r="3"/><path d="m8 8 5 2 5 11h-7L7 11M11 11h6l4 8h-4M6 3V1"/>'),
 derailleurRear:uiMarkup('<circle cx="8" cy="6" r="3"/><circle cx="16" cy="17" r="4"/><path d="m10 8 8 1-2 4M5 8l3 10 4 2M8 3V1M14 17h4M16 15v4"/>'),
 battery:uiMarkup('<rect x="3" y="6" width="17" height="12" rx="2"/><path d="M22 10v4M12 8l-3 5h5l-3 4"/>'),
 cable:uiMarkup('<path d="M4 2v5h4V2M6 7v5a4 4 0 0 0 8 0v-1a4 4 0 0 1 8 0v8M20 19v3M24 19v3M20 19h4"/>'),
 bottomBracket:uiMarkup('<ellipse cx="6" cy="12" rx="4" ry="7"/><ellipse cx="6" cy="12" rx="1.5" ry="3"/><path d="M6 5h12c5 0 5 14 0 14H6M16 5v14M19 7v10"/>'),
 leverRight:uiMarkup('<path d="m6 3 7 2 3 5-4 10-3 1 2-10-5-3zM12 6l4-2 4 2M6 8l-2 7"/>'),
 leverLeft:uiMarkup('<path d="m18 3-7 2-3 5 4 10 3 1-2-10 5-3zM12 6 8 4 4 6M18 8l2 7"/>'),
 caliper:uiMarkup('<path d="M4 7h16v10h-5l-1-6h-4l-1 6H4zM7 7V4h10v3M3 10H1M23 10h-2M6 20v-3M18 20v-3"/><circle cx="7" cy="10" r="1"/><circle cx="17" cy="10" r="1"/>'),
 disc:uiMarkup('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/>'),
 wheel:uiMarkup('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 4.5v6M12 13.5v6M4.5 12h6M13.5 12h6M7 7l4 4M13 13l4 4M7 17l4-4M13 11l4-4"/>'),
 freehub:uiMarkup('<ellipse cx="6" cy="12" rx="3" ry="6"/><path d="m6 6 12-2 3 3v10l-3 3-12-2M11 6v12M15 5v14M18 6v12M3 12H1M23 12h-2"/>'),
 tyre:uiMarkup('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><path d="m9 3 1 3M16 4l-2 3M21 10l-3 1M20 16l-3-1M14 21l-1-3M7 20l1-3M3 14l3-1M4 7l3 1"/>'),
 tube:uiMarkup('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M12 3V0M10 1h4"/>'),
 handlebar:uiMarkup('<path d="M4 17a4 4 0 1 1 4-4V7h8v6a4 4 0 1 1 4 4M8 7l-4-2M16 7l4-2M10 7V4h4v3"/>'),
 stem:uiMarkup('<path d="M4 19 10 7l10 3-2 5-7-2-3 8zM17 9l2-4 3 1-2 4M4 19l4 2"/>'),
 tape:uiMarkup('<path d="M4 19a4 4 0 0 1 0-8h4V5h8v6h4a4 4 0 0 1 0 8M5 11l2 3M2 14l2 3M17 14l2-3M20 17l2-3M8 8h8"/>'),
 saddle:uiMarkup('<path d="M2 9c2-3 7-4 11-2l9 3c1 2-5 3-9 2l-4-1-5 2c-2 0-3-2-2-4zM7 13l3 3h7M12 16v6"/>'),
 seatpost:uiMarkup('<path d="M10 22V9h5v13M9 9l-2-4h10l-2 4M5 3h15M10 5V3M15 5V3"/>'),
 bottle:uiMarkup('<path d="M9 2h6v4l3 4v11H6V10l3-4zM9 6h6M9 11v7h6M4 9v14h16V9"/>'),
 package:uiMarkup('<path d="m3 7 9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4M12 11v11M7 5l10 4"/>'),
 status:uiMarkup('<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>'),
 note:uiMarkup('<path d="M4 3h11l5 5v13H4zM15 3v5h5M8 12h8M8 16h6"/>'),
 calendar:uiMarkup('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18M7 15h2M14 15h2"/>'),
 tag:uiMarkup('<path d="m2 12 10-10h9v9L11 21z"/><circle cx="17" cy="6" r="1"/>'),
 ruler:uiMarkup('<path d="m3 17 14-14 5 5L8 22zM13 7l2 2M9 11l2 2M5 15l2 2"/>'),
 money:uiMarkup('<path d="M18 5a8 8 0 1 0 0 14M2 10h12M2 14h10"/>'),
 clip:uiMarkup('<path d="m8 16 9-9a3 3 0 0 0-4-4L3 13a5 5 0 0 0 7 7L20 10a7 7 0 0 0-10-10M6 14l8-8"/>'),
 history:uiMarkup('<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l4 2"/>'),
 warning:uiMarkup('<path d="m12 2 11 19H1zM12 8v6M12 17v1"/>'),
 document:uiMarkup('<path d="M6 2h9l5 5v15H6zM15 2v6h5M9 12h8M9 16h8"/>'),
 check:uiMarkup('<path d="m4 12 5 5L20 6"/>'),
 missing:uiMarkup('<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>'),
 swap:uiMarkup('<path d="M3 7h17l-4-4M21 17H4l4 4M20 7l-4 4M4 17l4-4"/>'),
 user:uiMarkup('<circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/>')
};
const componentMap={GRUPPO:'groups',PEDIVELLA:'crank',CORONE:'chainring',CASSETTA:'cassette',CATENA:'chain','DERAGLIATORE ANTERIORE':'derailleurFront','DERAGLIATORE POSTERIORE':'derailleurRear',BATTERIE:'battery',CAVI:'cable','MOVIMENTO CENTRALE':'bottomBracket','COMANDO DX':'leverRight','COMANDO SX':'leverLeft','PINZA ANTERIORE':'caliper','PINZA POSTERIORE':'caliper','DISCO ANTERIORE':'disc','DISCO POSTERIORE':'disc',DISCHI:'disc',RUOTE:'wheel',CORPETTO:'freehub',COPERTONI:'tyre',CAMERE:'tube',MANUBRIO:'handlebar',STEM:'stem',NASTRO:'tape',SELLA:'saddle',REGGISELLA:'seatpost',CAGE:'bottle',ALTRO1:'package',ALTRO2:'package',ALTRO3:'package'};
const tones={GRUPPO:'violet',PEDIVELLA:'violet',CORONE:'violet',CASSETTA:'violet',CATENA:'violet','DERAGLIATORE ANTERIORE':'violet','DERAGLIATORE POSTERIORE':'violet',BATTERIE:'violet',CAVI:'violet','MOVIMENTO CENTRALE':'violet','COMANDO DX':'blue','COMANDO SX':'blue','PINZA ANTERIORE':'blue','PINZA POSTERIORE':'blue','DISCO ANTERIORE':'blue','DISCO POSTERIORE':'blue',RUOTE:'sky',CORPETTO:'sky',COPERTONI:'sky',CAMERE:'sky',MANUBRIO:'green',STEM:'green',NASTRO:'green',SELLA:'rose',REGGISELLA:'rose',CAGE:'amber',ALTRO1:'amber',ALTRO2:'amber',ALTRO3:'amber'};
const fields={S:'work',STATO:'status','STATO SCATOLA':'package','STATO TELAIO':'frame','STATO KRETA':'status',ORDINE:'orders',DATA:'calendar','DATA ULTIMA AZIONE':'history',CLIENTE:'user',AGENTE:'contacts',TIPO:'tag',MODELLO:'bike',TG:'ruler',TELAIO:'frame','ASSEGNATO A':'user','IMPORTO TOTALE ORDINE':'money',OC:'document',NOTE:'note','ATTENZIONE - NOTA SINTETICA':'warning',SCHEDA:'document','MONT/IMBAL':'work',MAIL:'mail','ORDINE A':'document'};
const sections={nonconformities:'warning','agent-requests':'mail','order-component-overview':'overview','order-assembly-summary':'work','compact-components':'materials',attachments:'clip','Stato e priorità':'status','Dati ordine':'orders','Bici e telaio':'frame',GRUPPO:'groups','Ruote e pneumatici':'wheel',Cockpit:'handlebar','Sella e reggisella':'saddle',Accessori:'bottle','Materiale mancante':'materials','Da fare':'todos','Da fare per questo ordine':'todos','Note ordine':'note','Allegati ordine':'clip','Documenti allegati':'clip','Documenti e riferimenti':'document',details:'orders',status:'status',bike:'frame',components:'groups',materials:'materials',todos:'todos',notes:'note'};
export function icon(name,className=''){const cls=String(className).replace(/[^a-zA-Z0-9 _-]/g,'');return localizedHtml`<svg class="om-icon ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${Object.hasOwn(shapes,name)?shapes[name]:shapes.package}</svg>`;}
export const componentIcon=key=>icon(componentMap[key]||'package','component-icon icon-tone-'+(tones[key]||'green'));
export const fieldIcon=key=>componentMap[key]?componentIcon(key):fields[key]?icon(fields[key],'field-icon'):'';
export const sectionIcon=key=>icon(sections[key]||key,'section-icon');
