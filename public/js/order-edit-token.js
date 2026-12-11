/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-edit-token.
 * API principali: orderEditToken, setOrderEditToken.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const tokens=new Map();
export const orderEditToken=id=>tokens.get(id)||'';
export const setOrderEditToken=(id,token)=>token?tokens.set(id,token):tokens.delete(id);
