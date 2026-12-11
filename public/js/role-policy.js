/** Responsabilità del modulo: Ruoli, permessi e campi autorizzati; modulo role-policy.
 * API principali: ROLE_NAMES, ROLE_SECTIONS, WORKSHOP_PERMISSIONS, SECTION_PERMISSION_KEYS, MONEY_PERMISSION, LEGACY_MONEY_ROLES, roleAllows (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export const ROLE_NAMES=['god','amministrazione','consultazione','responsabile_agenti','agenti','officina','imballaggio','spedizione','magazzino','telaista'];
// Single section registry: navigation and role configuration always use the same keys.
export const ROLE_SECTIONS=[['orders','▤','Ordini'],['workshop','⚒','Officina'],['virtual-lab','▦','Visione Virtual Lab'],['virtual-lab-sync','⇄','LEGGI DA VIRTUAL LAB'],['todos','☐','Da fare'],['materials','◈','Materiali'],['groups','▦','Necessità gruppi'],['material-needs','▦','Statistiche componenti'],['reports','↗','Analisi e report'],['mail','✉','Email'],['agent-requests','✉','Comunicazioni'],['clients','◎','Clienti'],['contacts','◎','Agenti e rubrica'],['sync','⇄','Sincronizzazione'],['normalization','≡','Tabelle e normalizzazione'],['automations','⚡','Automazioni'],['settings','⚙','Impostazioni']];
export const WORKSHOP_PERMISSIONS=[['view:workshop-edit','Officina: modificare bici e schede'],['view:workshop-amounts','Officina: vedere importi'],['view:workshop-billing','Officina: gestire prezzi, documenti e incassi']];
export const SECTION_PERMISSION_KEYS=[...ROLE_SECTIONS.map(([key])=>'view:'+key),...WORKSHOP_PERMISSIONS.map(([key])=>key)];
export const MONEY_PERMISSION='view:amounts';
export const LEGACY_MONEY_ROLES=['agenti','consultazione','responsabile_agenti'];
export const usesCompactOrders=profile=>profile?.role!=='god'&&profile?.permissions?.['order-ui:compact']===true;
export const roleAllows=(profile,key)=>!(profile?.role==='agenti'&&key.startsWith('view:workshop'))&&(profile?.role==='god'||(profile?.permissions?profile.permissions[key]===true:key==='view:orders'));
export const canSeeOrderAmounts=profile=>profile?.role==='god'||(Object.hasOwn(profile?.permissions||{},MONEY_PERMISSION)?profile.permissions[MONEY_PERMISSION]===true:LEGACY_MONEY_ROLES.includes(profile?.role));
export function rolePermissionDefaults(role,existing={}){return {...Object.fromEntries(SECTION_PERMISSION_KEYS.map(k=>[k,k==='view:orders'])),[MONEY_PERMISSION]:LEGACY_MONEY_ROLES.includes(role),...existing};}
export const rolePermissionKeys=fields=>[...SECTION_PERMISSION_KEYS,MONEY_PERMISSION,...fields.map(k=>'field:'+k)];
