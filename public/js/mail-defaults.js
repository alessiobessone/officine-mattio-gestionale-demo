/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-defaults.
 * API principali: MAIL_DEFAULTS, effectiveMailConfig.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
function mailConfigurazioniDefault_() {
  const manuale={attiva:true,nomeMittente:'Officine Mattio',rispondiA:'ufficio@example.invalid',ccn:'ufficio@example.invalid',cc:'',testo:''};
  const stato={attiva:true,nomeMittente:'',rispondiA:'',ccn:'',cc:'',testo:'',a:'ufficio@example.invalid, ufficio@example.invalid',oggetto:'{telaio} - #{ordine} {statoEmail} - CLIENTE: {cliente}'};
  return {
    riepilogo:Object.assign({},manuale,{titolo:'Riepilogo comunicazioni ordine',a:'ufficio@example.invalid',oggetto:'{telaioPrefisso}#{ordine} - Riepilogo comunicazioni - CLIENTE: {cliente}'}),
    annullato:Object.assign({},manuale,{titolo:'Ordine annullato',a:'ufficio@example.invalid, ufficio@example.invalid',oggetto:'ORDINE ANNULLATO - {telaioPrefisso}#{ordine} - CLIENTE: {cliente}',testo:'Si comunica che l’ordine #{ordine} è stato annullato.\nDi conseguenza sono annullate anche tutte le eventuali richieste di materiale relative a questo ordine. Si prega di non procedere con ulteriori approvvigionamenti per questo ordine.'}),
    agente:Object.assign({},manuale,{titolo:'Richiesta informazioni agente',a:'ufficio@example.invalid',oggetto:'{telaioPrefisso}#{ordine} - Richiesta informazioni - CLIENTE: {cliente}'}),
    materiale:Object.assign({},manuale,{titolo:'Materiale mancante',a:'ufficio@example.invalid',oggetto:'{telaioPrefisso}#{ordine} - Comunicazione materiale mancante - CLIENTE: {cliente}',testo:'Per questo ordine manca:\n{materialeMancante}'}),
    evaso:Object.assign({},manuale,{titolo:'Ordine evaso',a:'ufficio@example.invalid',cc:'',oggetto:'ORDINE EVASO - {telaioPrefisso}#{ordine} - CLIENTE: {cliente}',testo:'Si comunica che questo ordine è evaso.'}),
    montaggio:Object.assign({},stato,{titolo:'Stato: in montaggio'}),
    imballaggio:Object.assign({},stato,{titolo:'Stato: in imballaggio'}),
    imballato:Object.assign({},stato,{titolo:'Stato: imballato'})
  };
}

export const MAIL_DEFAULTS=mailConfigurazioniDefault_();

export function effectiveMailConfig(saved={}){return Object.fromEntries(Object.entries({...MAIL_DEFAULTS,...saved}).map(([kind,value])=>{const cfg={...MAIL_DEFAULTS[kind],...value};for(const key of ['a','cc','ccn'])cfg[key]=String(cfg[key]||'').split(/[;,]/).map(v=>v.trim()).filter(v=>v&&v.toLowerCase()!=='ufficio@example.invalid'&&v!=='{emailAgente}').join(', ');if(kind==='agente'&&!cfg.a)cfg.a='ufficio@example.invalid';return [kind,cfg];}));}

export const INCOMPLETE_ORDER_MAIL={...MAIL_DEFAULTS.agente,titolo:'Richiesta dati mancanti all’agente',oggetto:'{telaioPrefisso}#{ordine} - Dati ordine da completare - CLIENTE: {cliente}',testo:'Ti chiediamo di indicarci le informazioni non ancora specificate nell’ordine #{ordine}, necessarie per completare la configurazione della bici. Grazie.'};
