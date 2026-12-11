/** Responsabilità del modulo: Supporto applicativo: hint content.
 * API principali: PAGE_HINTS, SECTION_HINTS, FIELD_HINTS, ACTION_HINTS, ATTRIBUTE_HINTS, fieldHint, sectionHint (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Operational help only: no order values or personal data are copied into hints.
export const PAGE_HINTS={
 'agent-requests':'Richieste di agenti, telaista e magazzino: apri per segnare come letta, premi RISPONDI per scrivere un messaggio interno e scegli se preparare anche una email. Aggiorna lo stato fino a Gestita.',
 orders:'Cerca, filtra e seleziona gli ordini. Le intestazioni ordinano la tabella; apri un ordine per lavorare sui suoi dati.',
 todos:'Annota attività veloci, collegale a un ordine e spuntale quando hai finito. Le attività si possono modificare ed eliminare.',
 materials:'Consulta le richieste di materiale e registra gli arrivi. Puoi precisare il componente effettivamente ricevuto e conservarne lo storico.',
 groups:'Riepilogo dei gruppi necessari per le bici complete con telaio in produzione o verniciatura, aggregato per gruppo e caratteristiche.',
 reports:'Analisi calcolate sugli ordini del gestionale. I filtri cambiano il campione; puoi generare il PDF mensile per agente.',
 mail:'Consulta le comunicazioni, prepara i riepiloghi e verifica gli invii con esito incerto prima di riprovare.',
 clients:'Gestisci contatti e agente di riferimento dei clienti. Aprendo una scheda trovi anche i suoi ordini.',
 contacts:'Rubrica di agenti e destinatari: email e telefono vengono riutilizzati nelle comunicazioni successive.',
 normalization:'Riconduci le descrizioni ai valori standard. Controlla l’anteprima prima di applicare rinomine, sostituzioni o accorpamenti.',
 'virtual-lab-sync':'Carica più ZIP per stato telaio e confronta solo i telai degli ordini numerati. Apri la scheda ordine per correggere lo stato; l’importazione non modifica gli ordini.',
 sync:'Esporta dal gestionale a Google Sheets. L’anteprima consente di scegliere cosa aggiornare; ultima azione e normalizzazioni sono escluse.',
 automations:'Configura condizioni, azioni, scadenze e promemoria. Le email preparate dalle automazioni richiedono la conferma dell’invio.',
 settings:'Configura tipi ordine, colori, destinatari email, accessi e collegamenti del gestionale.'
};
export const SECTION_HINTS={
 'DATI ORDINE':'Identificativi, data, cliente, agente, importo e dati amministrativi dell’ordine.',
 'STATO E PRIORITA':'Gestisci avanzamento operativo, scatola creata, assegnazione e priorità. Alcuni cambi di stato attivano le automazioni configurate.',
 'BICI E TELAIO':'Modello, numero telaio, taglia e stato del telaio. MANCA indica che il numero verrà assegnato successivamente.',
 'GRUPPO':'Gruppo, trasmissione, freni e comandi in un’unica sezione. Ogni componente ha specifiche, note e richieste indipendenti; GIÀ MONTATO sul gruppo si applica a tutte le sue parti.',
 'RUOTE E PNEUMATICI':'Ruote, corpetto, copertoni e camere. Nelle richieste di corpetto viene indicato anche il modello di ruota.',
 'COCKPIT':'Scegli manubrio, attacco e nastro. Puoi aggiungere specifiche nelle note e segnalare le singole mancanze.',
 'SELLA E REGGISELLA':'Scelte e specifiche di sella e reggisella, con note, condizioni e disponibilità indipendenti.',
 'ACCESSORI':'Accessori e componenti aggiuntivi con denominazione personalizzabile, note, condizioni e gestione delle mancanze.',
 'MATERIALE MANCANTE':'Controlla le mancanze attuali e l’archivio precedente. La nuova gestione segue i singoli componenti e gli arrivi.',
 'SITUAZIONE COMPONENTI':'Riepilogo compatto delle scelte e dei flag. Clicca su un componente per raggiungere la sua sezione di modifica.',
 'COMUNICAZIONI':'Comunicazioni associate all’ordine: consulta il contenuto e verifica gli invii con esito incerto prima di reinviare.',
 'ALLEGATI':'Carica più documenti con titolo, consultali in anteprima, rinominali o eliminali. Su smartphone puoi creare una scansione PDF.',
 'STORICO':'Registro delle modifiche con data, utente e dettagli disponibili prima/dopo la modifica.',
 'ANALISI FATTURATO':'Confronta gli importi registrati nel periodo e nel campione selezionato. Gli ordini senza importo non contribuiscono al valore.'
};
export const FIELD_HINTS={
 'BICI GIA MONTATA':'Classifica una bici già assemblata: NO, BICI TEST, BICI EXPO o BICI PERSONALE. Non modifica i flag dei singoli componenti. Nella mail ordine evaso propone TEST o EXPO in base a questa scelta.',
 ORDINE:'Numero identificativo dell’ordine, usato anche per riconoscerlo nella sincronizzazione con Sheets.',
 DATA:'Data dell’ordine: scegli dal calendario o digita una data valida.',
 CLIENTE:'Scegli un cliente normalizzato. Se ha un agente di riferimento, il gestionale lo propone nell’ordine.',
 AGENTE:'Agente associato all’ordine. Email e telefono vengono letti dalla rubrica quando prepari una comunicazione.',
 TIPO:'Tipo di ordine: determina le sezioni tecniche iniziali. Puoi aggiungere o rimuovere le sezioni necessarie.',
 S:'Stato montaggio. IN MONTAGGIO porta il telaio in VL) MONTAGGIO e prepara la relativa comunicazione; ANNULLATO richiede attenzione perché svuota i dati tecnici.',
 STATO:'Stato scatola: descrive se la scatola è pronta e se mancano telaio o materiale. Viene aggiornato dalle regole di avanzamento.',
 'STATO SCATOLA':'SCATOLA CREATA: indica che hai terminato di preparare la scatola e aggiorna lo stato scatola secondo disponibilità di telaio e materiale.',
 'STATO TELAIO':'Avanzamento fisico del telaio, distinto dallo stato montaggio e dallo stato scatola.',
 'STATO KRETA':'Stato amministrativo proveniente da Kreta: è consultabile dentro l’ordine e gestito nella sincronizzazione.',
 TELAIO:'Numero del telaio. Puoi usare MANCA se deve ancora essere assegnato.',TG:'Taglia della bici o del telaio. Usa un valore normalizzato o normalizza la descrizione prima di salvarla come standard.',
 MODELLO:'Modello della bici o del telaio richiesto nell’ordine.',
 GRUPPO:'Gruppo richiesto. Le caratteristiche specifiche sono nei campi sottostanti; una mancanza del gruppo tiene conto delle parti già presenti.',
 OC:'Riferimento MEXAL dell’ordine.',MEXAL:'Riferimento MEXAL dell’ordine.',
 'ATTENZIONE - NOTA SINTETICA':'Nota breve visibile anche nella tabella ordini: usala per le informazioni da vedere al volo.',
 NOTE:'Note generali dell’ordine. Le specifiche tecniche dei componenti hanno note separate.',
 'IMPORTO TOTALE ORDINE':'Importo dell’ordine. Una bici completa venduta con importo zero viene segnalata nell’elenco.',
 'BICI VENDUTA':'Scegli SI, NO, BICI TEST o BICI EXPO. Solo SI è considerata venduta e contribuisce agli importi delle vendite; solo le bici complete vendute con importo zero hanno il relativo avviso.',
 MANCA:'Testo riepilogativo per Sheets: include le mancanze attuali e quelle precedenti previste dalla compatibilità. Segnala gli arrivi nella gestione dei materiali.',
 VL:'Indica se l’ordine appartiene alla lavorazione Virtual Lab.',
 'MONT/IMBAL':'Indica se l’ordine deve essere montato oppure preparato per l’imballaggio.',
 'ASSEGNATO A':'Persona o reparto responsabile della lavorazione dell’ordine.',
 'DATA ULTIMA AZIONE':'Data dell’ultima modifica all’ordine. Non viene aggiornata su Google Sheets dalla sincronizzazione.',
 email:'Indirizzo email per l’accesso o per il contatto indicato.',password:'Password del tuo account. Non viene mostrata agli altri utenti.',
 to:'Destinatari principali della comunicazione. Controllali nell’anteprima prima dell’invio.',
 cc:'Destinatari in copia visibile a tutti i destinatari.',bcc:'Destinatari in copia nascosta agli altri destinatari.',
 replyTo:'Indirizzo a cui verranno indirizzate le risposte.',subject:'Oggetto della mail: puoi modificarlo prima dell’invio.',body:'Testo della comunicazione. Controlla l’anteprima completa prima di inviare.'
};
export const ACTION_HINTS={
 menu:'Mostra o nasconde la barra laterale. Su computer la preferenza viene ricordata.',refresh:'Ricarica i dati del gestionale dal database.',logout:'Termina la sessione e torna alla schermata di accesso.',
 'new-order':'Crea un nuovo ordine: scegli il tipo e compila i dati e i componenti necessari.',
 'todo-new':'Crea una nuova attività. Puoi collegarla a un ordine e indicare scadenza e priorità.',
 'expand-all-orders':'Espande tutte le righe della pagina visualizzata per leggere i dettagli.',
 'collapse-all-orders':'Compatta tutte le righe della pagina visualizzata, mostrando le informazioni essenziali.',
 'clear-filters':'Azzera ricerca, inclusioni, esclusioni, selezione ordini e filtri rapidi della vista corrente.',
 sync:PAGE_HINTS.sync,'export-orders':'Scarica in CSV gli ordini selezionati o, se la selezione è vuota, tutti i risultati filtrati, anche su più pagine.',
 'export-groups':'Scarica il riepilogo dei gruppi necessari e le configurazioni aggregate.',print:'Apre la finestra di stampa del browser.',
 'agent-pdf':'Scegli agente e mese e genera il PDF del riepilogo delle sue vendite.',
 'import-csv':'Carica un CSV e controlla l’anteprima delle modifiche prima di confermare.',
 'gmail-settings':'Configura e autorizza Gmail API diretto per inviare dalla casella aziendale senza passare dal ponte Apps Script. Sheets e backup mantengono il loro collegamento.',
 'mail-settings':'Configura oggetti, testo, destinatari, copie e rispondi a delle varie comunicazioni.',
 'frame-status-colors':'Scegli i colori delle etichette di stato telaio.',
 'operational-status-colors':'Scegli i colori delle etichette di stato montaggio.',
 'order-types':'Gestisci i tipi di ordine e il loro colore nell’interfaccia.',connection:'Controlla e configura il collegamento con il connettore Google.'
};
export const ATTRIBUTE_HINTS={
 componentMounted:'Il componente è già sulla bici: il modello può restare vuoto. Sul GRUPPO seleziona tutte le sue parti; una nuova scelta toglie il flag al componente cambiato.',
 componentNotPresent:'Il componente non è previsto in questo ordine: viene escluso dalle informazioni incomplete e dalla gestione della sua mancanza.',
 componentModelChoice:'Il tipo di componente è noto, ma devi ancora scegliere il modello o le caratteristiche. Il riepilogo lo evidenzia con un colore dedicato.',
 componentUsed:'Segna il componente come usato. La condizione compare anche nella scheda di montaggio.',
 componentGroup:'Scegli il gruppo di questo singolo componente STANDARD se è diverso dal gruppo principale dell’ordine.',
 groupPresent:'Questa parte è già presente anche se manca il gruppo completo: viene esclusa dai pezzi richiesti per il gruppo.',
 componentTarget:'Vai al campo di questo componente nell’ordine per consultarlo o modificarlo.',
 componentQuestionToggle:'Scrivi una domanda all’agente su questo componente. Dopo il salvataggio puoi preparare la richiesta informazioni con le domande ancora da inviare.',
 normalizeComponent:'Normalizza questo campo dal contesto dell’ordine, conservando la bozza. Puoi scegliere il valore standard e le note da mantenere.',
 normalizeSubstitution:'Normalizza il componente sostitutivo prima di registrarne il montaggio.',
 materialToggle:'Segnala il componente come mancante oppure arrivato. La modifica viene registrata quando salvi l’ordine.',
 materialReset:'Annulla la segnalazione di materiale per questo componente; controlla il riepilogo prima di salvare.',
 materialQuantity:'Quantità richiesta di questo componente: viene inclusa nella descrizione del materiale e nella comunicazione.',
 receive:'Registra l’arrivo del materiale. Puoi scegliere un componente specifico diverso da quello generico richiesto, conservando il cambio nello storico.',
 substitutionStage:'Imposta il componente sostitutivo effettivamente montato. Il cambio viene registrato nello storico al salvataggio dell’ordine.',
 substitutionCancel:'Annulla la sostituzione in bozza e ripristina i flag precedenti del componente.',
 substitutionValue:'Scegli il componente effettivamente montato in sostituzione di quello richiesto.',
 substitutionNote:'Specifiche e note del componente sostitutivo effettivamente montato.',
 substitutionReason:'Motivo della sostituzione, conservato nello storico del cambio.',
 substitutionDate:'Data in cui è stato montato il componente sostitutivo.',
 sectionMove:'Sposta questa sezione su o giù nell’ordine. La disposizione viene ricordata.',
 addOrderSection:'Aggiungi una sezione tecnica a questo ordine. La scelta del tipo ordine non impedisce di aggiungere altri componenti.',
 orderSelect:'Seleziona questo ordine per le operazioni massive o per salvare una vista con una selezione fissa.',
 orderSelectPage:'Seleziona o deseleziona gli ordini della pagina visualizzata.',ordersSelectResults:'Seleziona tutti gli ordini che corrispondono ai filtri attuali, anche nelle altre pagine.',
 ordersClearSelection:'Deseleziona tutti gli ordini.',ordersOnlySelected:'Mostra soltanto gli ordini selezionati.',
 ordersBulkEdit:'Scegli le modifiche da applicare agli ordini selezionati e controlla l’anteprima prima di confermare.',
 orderExpand:'Espande o comprime questa riga senza aprire l’ordine.',
 orderViewNew:'Salva i filtri attuali o una selezione fissa di ordini come visualizzazione richiamabile.',
 orderViewUpdate:'Aggiorna la visualizzazione salvata con i criteri attuali.',orderViewManage:'Gestisci le visualizzazioni salvate: rinomina, modifica, duplica o elimina.',
 viewUse:'Applica questa visualizzazione salvata all’elenco ordini.',viewRename:'Rinomina questa visualizzazione senza cambiarne i criteri.',viewDelete:'Elimina la visualizzazione salvata; gli ordini rimangono nel database.',viewDefault:'Imposta questa visualizzazione come iniziale per il tuo account.',
 reviewSelectAll:'Seleziona tutte le modifiche disponibili nell’anteprima. Nessun dato viene scritto finché non confermi l’applicazione.',
 reviewClear:'Deseleziona tutte le modifiche nell’anteprima.',reviewItemClear:'Deseleziona tutte le modifiche di questo ordine.',reviewItem:'Apri le differenze di questo ordine e scegli i singoli campi da aggiornare.',
 reviewChoice:'Scegli se applicare questa specifica modifica su Google Sheets. I campi non selezionati restano invariati.',
 reviewRegenerate:'Rigenera l’anteprima leggendo di nuovo i dati necessari. Le scritture richiedono sempre la conferma.',reviewResume:'Riprendi la preparazione dell’anteprima dalle parti ancora da completare.',
 mailCheck:'Verifica l’esito della comunicazione prima di tentare un nuovo invio.',orderMailCheck:'Verifica l’esito di questa comunicazione direttamente dall’ordine prima di tentare un nuovo invio.',
 refreshOrderCommunications:'Ricarica le comunicazioni associate a questo ordine.',
 prepareSummary:'Prepara una mail riepilogativa delle comunicazioni non ancora incluse in un riepilogo inviato.',prepareOrderSummary:'Prepara il riepilogo essenziale delle comunicazioni di questo ordine non ancora riepilogate.',
 documentPreview:'Apri l’anteprima dell’allegato senza scaricarlo, se il formato lo consente.',documentRename:'Modifica il titolo e il nome dell’allegato conservandone il tipo di file.',documentDownload:'Scarica una copia dell’allegato.',documentRemove:'Elimina questo allegato dopo la conferma.',
 todoToggle:'Segna l’attività come completata oppure riaprila.',todoEdit:'Modifica testo, ordine collegato, priorità e scadenza dell’attività.',todoDelete:'Elimina l’attività dopo la conferma.',todoOpen:'Apri i dettagli dell’attività e il suo ordine collegato.',todoNew:'Aggiungi un’attività collegata a questo ordine.',
 catalogNormalize:'Scegli il valore standard e le eventuali note per normalizzare le occorrenze selezionate.',catalogApprove:'Approva il valore per renderlo disponibile nelle selezioni normalizzate.',catalogDisable:'Disabilita il valore nel catalogo; controlla le occorrenze collegate prima di confermare.',
 clientOpen:'Apri la scheda cliente con contatti, agente di riferimento e ordini collegati.',clientNew:'Crea una nuova scheda cliente.',
 automationNew:'Crea una regola con evento, condizioni e azioni. Le email vengono preparate per una successiva conferma.',automationScan:'Verifica le scadenze e i promemoria previsti dalle regole attive.',automationEdit:'Modifica evento, condizioni e azioni di questa automazione.',automationDelete:'Elimina questa regola dopo la conferma.',
 copyAssembly:'Copia negli appunti il riepilogo essenziale del montaggio, pronto da incollare in un altro gestionale.',
 close:'Chiude la finestra. Se ci sono modifiche non salvate nell’ordine, viene chiesto se scartarle.',
 wa:'Apri WhatsApp con il testo preparato. Sei tu a confermare l’invio nell’app.',page:'Passa alla pagina precedente o successiva dell’elenco mantenendo i filtri.'
};
const clean=value=>String(value||'').replace(/\s+/g,' ').trim();
export function fieldHint(name,label=''){
 const key=clean(name);if(FIELD_HINTS[key])return FIELD_HINTS[key];
 for(const [prefix,text]of [['GIA REPERITO ','Componente già reperito, anche prima della scatola.'],['DEL CLIENTE ','Il componente è stato fornito dal cliente. Non cambia disponibilità, mancanza o montaggio.'],['NOTE ','Note del componente: specifiche e dettagli aggiuntivi. Su Sheets vengono accorpate alla descrizione del componente.'],['NON PRESENTE ',ATTRIBUTE_HINTS.componentNotPresent],['MODELLO DA SCEGLIERE ',ATTRIBUTE_HINTS.componentModelChoice],['GIA MONTATO ',ATTRIBUTE_HINTS.componentMounted],['USATO ',ATTRIBUTE_HINTS.componentUsed],['GRUPPO ',ATTRIBUTE_HINTS.componentGroup],['DOMANDA AGENTE ',ATTRIBUTE_HINTS.componentQuestionToggle]])if(key.startsWith(prefix))return text;
 if(/^COMPONENTE [1-5]$/.test(key))return 'Campo della vecchia gestione del materiale, conservato per consultare i dati precedenti.';
 if(/^ALTRO\d+$/.test(key))return 'Componente aggiuntivo dell’ordine: puoi personalizzare la denominazione, indicare il modello, le note e la disponibilità.';
 return 'Scegli o compila '+clean(label||key).replace(/[:*]$/,'')+'. Le modifiche dell’ordine vengono registrate con Salva ordine.';
}
export const sectionHint=title=>SECTION_HINTS[clean(title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()];
export function buttonHint(label){
 const t=clean(label);if(/salva ordine/i.test(t))return 'Salva le modifiche e rimani nella sezione dell’ordine. Le nuove mancanze e le domande non inviate possono proporre una comunicazione da confermare.';
 if(/copia componenti da ordine/i.test(t))return 'Scegli l’ordine sorgente e controlla i componenti da copiare. Le mancanze non vengono copiate.';
 if(/invia|manda.*mail/i.test(t))return 'Invia la comunicazione ai destinatari dell’anteprima. Se l’esito è incerto, verificalo prima di riprovare.';
 if(/elimina.*sezione|rimuovi.*sezione/i.test(t))return 'Rimuove questa sezione e i relativi componenti. Se contiene dati viene chiesta conferma e i dati precedenti restano nello storico.';
 if(/stampa/i.test(t))return 'Apre la stampa del documento visualizzato, senza doverlo scaricare.';
 if(/anteprima/i.test(t))return 'Prepara una vista di controllo del risultato prima di applicare o inviare.';
 if(/salva/i.test(t))return 'Registra i dati compilati. Eventuali errori vengono segnalati nella finestra.';
 if(/annulla/i.test(t))return 'Annulla questa operazione senza applicare la modifica proposta.';
 if(/elimina|rimuovi/i.test(t))return 'Rimuove la voce indicata: controlla l’eventuale richiesta di conferma prima di procedere.';
 if(/aggiungi componente/i.test(t))return 'Aggiunge un componente personalizzato nella sezione Accessori, con denominazione, note, flag e gestione del materiale.';
 return t?'Esegue l’azione «'+t.slice(0,90)+'» nel contesto di questa sezione.':'';
}
