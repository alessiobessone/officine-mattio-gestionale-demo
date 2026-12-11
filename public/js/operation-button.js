/** Responsabilità del modulo: Supporto applicativo: operation button.
 * API principali: locksConfirmedButton.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const recoveryActions=new Set(['refresh','refresh-catalogs','verify-operations']);
// A recovery/read button must remain usable after another failed refresh.
export const locksConfirmedButton=(error,button)=>error?.confirmed===true&&!error.notStarted&&button?.dataset?.allowResume!=='true'&&!recoveryActions.has(button?.dataset?.action);
