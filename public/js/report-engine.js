/** Responsabilità del modulo: Report commerciali e proiezioni; modulo report-engine.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
function raMese_(m,delta){const [y,n]=m.split('-').map(Number),d=new Date(Date.UTC(y,n-1+delta,1));return d.toISOString().slice(0,7);}
function raEuro_(c){return c==null?'N/D':(c/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2})+' EUR';}
function raPercent_(n,d){return d?(100*n/d).toFixed(1).replace('.',',')+'%':'N/D';}
function raNomeMese_(m){const nomi=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];return nomi[Number(m.slice(5))-1]+' '+m.slice(0,4);}
function raSomma_(rows){return rows.reduce((s,r)=>s+(r.importo==null?0:r.importo),0);}
function raReport_(src,agente,mese){
  src=Object.assign({},src,{rows:src.rows.map(r=>r.importo===0?Object.assign({},r,{importo:null}):r)});
  const tutte=src.rows.filter(r=>r.agente===agente),ordini=tutte.filter(r=>r.mese===mese);
  if(!ordini.length)throw new Error('Nessun ordine per agente e mese selezionati.');
  const validi=ordini.filter(r=>!r.annullato),noti=validi.filter(r=>r.importo!=null),totale=raSomma_(validi);
  const precedenti=tutte.filter(r=>r.mese===raMese_(mese,-1)&&!r.annullato),prev=raSomma_(precedenti);
  const oggi=new Date().toLocaleDateString('sv-SE',{timeZone:src.tz});
  const diff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
  const lavorazione=validi.filter(r=>['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'].indexOf(r.tipo)>=0);
  const conclusi=lavorazione.filter(r=>r.telaio==='VL) CONCLUSO'),aperti=lavorazione.filter(r=>r.telaio!=='VL) CONCLUSO');
  const tempi=lavorazione.filter(r=>r.telaio==='VL) CONCLUSO'&&r.ultima&&r.ultima>=r.data&&r.ultima<=oggi).map(r=>diff(r.ultima,r.data)).sort((a,b)=>a-b);
  const media=a=>a.length?(a.reduce((s,v)=>s+v,0)/a.length).toFixed(1).replace('.',',')+' giorni':'N/D';
  const sezioni=[];const add=(titolo,headers,rows)=>sezioni.push({titolo,headers,rows});
  add('Riepilogo commerciale',['Indicatore','Valore'],[
    ['Ordini del mese (compresi annullati)',String(ordini.length)],['Ordini non annullati',String(validi.length)],
    ['Importo ordini non annullati',raEuro_(totale)],['Importi mancanti / non leggibili',String(validi.length-noti.length)],
    ['Valore medio (solo importi disponibili)',noti.length?raEuro_(Math.round(totale/noti.length)):'N/D'],
    ['Ordini annullati / importo noto',String(ordini.length-validi.length)+' / '+raEuro_(raSomma_(ordini.filter(r=>r.annullato)))],
    ['Ordini conclusi bici / kit / solo telaio - importo noto',conclusi.length+' / '+raEuro_(raSomma_(conclusi))],
    ['Ordini aperti bici / kit / solo telaio - importo noto',aperti.length+' / '+raEuro_(raSomma_(aperti))],
    ['Quota conclusi su bici / kit / solo telaio',raPercent_(conclusi.length,lavorazione.length)],
    ['Telaio valido o previsto (include MANCA)',String(validi.filter(r=>raTelaioValido_(r.numeroTelaio)).length)],
    ['Telaio da assegnare (MANCA)',String(validi.filter(r=>raTelaioDaAssegnare_(r.numeroTelaio)).length)],
    ['Clienti distinti (nomi normalizzati)',String(new Set(validi.map(r=>r.cliente.trim().toUpperCase()).filter(Boolean)).size)],
    ['Ordine di importo maggiore',noti.length?raEuro_(Math.max(...noti.map(r=>r.importo))):'N/D'],
    ['Ordine di importo minore',noti.length?raEuro_(Math.min(...noti.map(r=>r.importo))):'N/D']]);
  add('Confronto con il mese precedente',['Indicatore',raNomeMese_(raMese_(mese,-1)),raNomeMese_(mese)],[
    ['Ordini non annullati',String(precedenti.length),String(validi.length)],['Importo noto',raEuro_(prev),raEuro_(totale)],
    ['Importi non disponibili',String(precedenti.filter(r=>r.importo==null).length),String(validi.length-noti.length)],
    ['Variazione importo', '-', precedenti.length&&prev!==0?((totale-prev)/Math.abs(prev)*100).toFixed(1).replace('.',',')+'%':'N/D (base assente o zero)']]);
  add('Andamento degli ultimi 12 mesi',['Mese','Ordini non annullati','Importo noto','Importi assenti'],Array.from({length:12},(_,i)=>{
    const m=raMese_(mese,i-11),rr=tutte.filter(r=>r.mese===m&&!r.annullato);
    return [raNomeMese_(m),String(rr.length),raEuro_(raSomma_(rr)),String(rr.filter(r=>r.importo==null).length)];
  }));
  const raggruppa=(campo,titolo)=>{
    const gruppi=new Map();validi.forEach(r=>{const key=(r[campo]||'(non indicato)').trim().toUpperCase();if(!gruppi.has(key))gruppi.set(key,[]);gruppi.get(key).push(r);});
    add(titolo,['Voce','Ordini','Importo noto','Quota importo','Importi assenti'],Array.from(gruppi,([key,rr])=>[key,String(rr.length),raEuro_(raSomma_(rr)),totale>0?raPercent_(raSomma_(rr),totale):'N/D',String(rr.filter(r=>r.importo==null).length)]).sort((a,b)=>Number(b[1])-Number(a[1])||a[0].localeCompare(b[0])));
  };
  raggruppa('cliente','Clienti del mese');raggruppa('tipo','Tipi di ordine');raggruppa('modello','Modelli');raggruppa('gruppo','Gruppi');raggruppa('telaio','Stati telaio attuali');
  add('Tempi e ordini da seguire',['Indicatore','Valore'],[
    ['Tempo medio stimato dei telai conclusi',media(tempi)],['Campione tempi validi',String(tempi.length)],
    ['Tempo mediano stimato',tempi.length?media(tempi.length%2?[tempi[(tempi.length-1)/2]]:[tempi[tempi.length/2-1],tempi[tempi.length/2]]):'N/D'],
    ['Anzianità media degli ordini aperti',media(aperti.filter(r=>r.data<=oggi).map(r=>diff(oggi,r.data)))],
    ['Ordini aperti da oltre 30 giorni',String(aperti.filter(r=>r.data<=oggi&&diff(oggi,r.data)>30).length)]]);
  add('Elenco ordini non annullati del mese',['Ordine / data','Cliente','Prodotto','Importo','Stato telaio'],validi.slice().sort((a,b)=>a.data.localeCompare(b.data)||a.ordine.localeCompare(b.ordine)).map(r=>[r.ordine+'\n'+r.data.split('-').reverse().join('/')+raAvvisiOrdine_(r).map(a=>'\n['+a+']').join(''),r.cliente||'-',[r.tipo,r.modello,r.gruppo,r.numeroTelaio?'Telaio: '+r.numeroTelaio:''].filter(Boolean).join('\n'),r.importo==null?'IMPORTO MANCANTE':raEuro_(r.importo),r.telaio||'(non indicato)']));
  const duplicati=ordini.length-new Set(ordini.map(r=>r.ordine)).size;
  const note=[
    'TELAIO: un numero contenente cifre oppure la dicitura MANCA è considerato valido. MANCA indica un telaio previsto, da assegnare successivamente; non prova la presenza fisica del telaio.',
    'Righe evidenziate: IMPORTO MANCANTE (anche zero), CLIENTE MANCANTE (MANCA CLIENTE nel cliente) e TELAIO DA ASSEGNARE (MANCA nel numero telaio). Gli avvisi sono indicati anche accanto al numero ordine.',
    'Un ordine è annullato se in colonna H è presente la dicitura ANN oppure se la colonna STATO contiene esattamente ANNULLATO (ignorando maiuscole e spazi esterni).',
    'Periodo selezionato dalla DATA ordine. Gli annullati sono conteggiati nel riepilogo separato, ma esclusi dalle statistiche commerciali e dall’elenco ordini. Le righe con importo assente o non leggibile sono evidenziate e riportano IMPORTO MANCANTE; anche zero è considerato importo mancante ed escluso dal valore medio.',
    'Importi dalla colonna IMPORTO TOTALE ORDINE, espressi in EUR. La presenza o meno di IVA non è verificabile. Non sono fatturato, incassi o margini. Gli importi mancanti non vengono stimati.',
    'Conclusi e aperti: solo BICI COMPLETA, KIT TELAIO e SOLO TELAIO non annullati. Concluso = STATO TELAIO uguale a VL) CONCLUSO; ogni altro stato, incluso vuoto, è aperto. La quota conclusi usa solo questi tre tipi di ordine.',
    'Stati, clienti e attribuzione agente sono quelli presenti nel foglio al momento della generazione; non ricostruiscono lo storico a fine mese. Clienti omonimi possono risultare uniti.',
    'Il confronto mensile usa gli importi disponibili; mesi senza righe potrebbero indicare assenza di dati. Un mese in corso è parziale.',
    'Tempo telaio stimato da DATA a DATA ULTIMA AZIONE (o colonna di riserva) per STATO TELAIO = VL) CONCLUSO. Ultima azione può essere successiva alla conclusione reale.',
    'Righe dell’agente escluse da tutti i periodi perché prive di data valida: '+tutte.filter(r=>!r.data).length+'.',
    duplicati?'ATTENZIONE: '+duplicati+' righe con numero ordine ripetuto nel mese. Sono conteggiate tutte: verificare eventuali duplicati.':'Numeri ordine ripetuti nel mese: nessuno.'
  ];
  const grafici = raDatiGrafici_(tutte, validi, mese);
  return {grafici, titolo:'Il mese dell’agente '+agente,agente,mese,periodo:raNomeMese_(mese),generato:new Date().toLocaleString('it-IT',{timeZone:src.tz}),sezioni,note};
}
function raDatiGrafici_(tutte, validi, mese){
  const mensili=Array.from({length:12},(_,i)=>{
    const m=raMese_(mese,i-11),rr=tutte.filter(r=>r.mese===m&&!r.annullato);
    return {label:m.slice(5)+'/'+m.slice(2,4),numero:rr.length,valore:raSomma_(rr)/100};
  });
  const notaImporti='Importi noti degli ordini non annullati, in EUR. Importi assenti esclusi; mesi senza righe possono indicare assenza di dati. Mese corrente parziale.';
  const out=[
    {titolo:'Importi degli ultimi 12 mesi',tipo:'colonne',unita:'EUR',dati:mensili.map(r=>[r.label,r.valore]),nota:notaImporti},
    {titolo:'Ordini degli ultimi 12 mesi',tipo:'colonne',unita:'Ordini',dati:mensili.map(r=>[r.label,r.numero]),nota:'Numero di ordini non annullati per DATA ordine. Il mese corrente è parziale.'}
  ];
  const gruppi=(campo,importi)=>{
    const map=new Map();validi.forEach(r=>{const key=(r[campo]||'(non indicato)').trim().toUpperCase();map.set(key,(map.get(key)||0)+(importi?(r.importo==null?0:r.importo/100):1));});
    return Array.from(map).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  };
  const aggiungi=(campo,titolo,importi)=>{
    const dati=gruppi(campo,importi);if(!dati.length)return;
    const limitati=dati.slice(0,8);
    const extra=dati.length>8?' Mostrate le prime 8 voci; elenco completo nelle tabelle.':'';
    out.push({titolo,tipo:'barre',unita:importi?'EUR':'Ordini',dati:limitati,nota:(importi?'Importi noti degli ordini non annullati.':'Numero di ordini non annullati.')+extra});
  };
  aggiungi('tipo','Importi per tipo di ordine',true);
  aggiungi('cliente','Principali clienti per importo',true);
  aggiungi('modello','Modelli per numero di ordini',false);
  return out;
}
function raTelaioDaAssegnare_(v){return /MANCA/i.test(String(v==null?'':v));}
function raTelaioValido_(v){
  const s=String(v==null?'':v).trim();
  return !!s && s.toUpperCase()!=='NAN' && (/\d/.test(s)||raTelaioDaAssegnare_(s));
}
function raPrimaSezione_(tipo){
  return ['BICI COMPLETA','KIT TELAIO','TELAIO','SOLO TELAIO','GARANZIA'].indexOf(String(tipo||'').trim().replace(/\s+/g,' ').toUpperCase())>=0;
}
function raReportDiviso_(src,agente,mese){
  if(!src.rows.some(r=>r.agente===agente&&r.mese===mese))throw new Error('Nessun ordine per agente e mese selezionati.');
  // The adapter always supplies venduta; older standalone datasets keep their historical default.
  const nonVenduta=r=>['BICI COMPLETA','SOLO TELAIO','KIT TELAIO','GARANZIA'].includes(r.tipo)&&r.venduta===false;
  const nonVendute=src.rows.filter(r=>r.agente===agente&&r.mese===mese&&!r.annullato&&nonVenduta(r)).sort((a,b)=>a.data.localeCompare(b.data)||a.ordine.localeCompare(b.ordine));
  const statistiche=src.rows.filter(r=>!nonVenduta(r));
  const elencoNonVendute={titolo:'Bici non vendute - elenco del mese',headers:['Ordine / data','Cliente','Stato vendita','Modello / telaio','Gruppo','Stato telaio'],rows:nonVendute.map(r=>[r.ordine+'\n'+r.data.split('-').reverse().join('/'),r.cliente||'-',r.statoVendita||'Non indicato',[r.modello,r.taglia?'Taglia '+r.taglia:'',r.numeroTelaio?'Telaio: '+r.numeroTelaio:''].filter(Boolean).join('\n'),r.gruppo||'-',r.telaio||'(non indicato)'])};
  const parti=[true,false].map(prima=>{
    const rows=statistiche.filter(r=>raPrimaSezione_(r.tipo)===prima);
    const titoloSezione=prima?'Bici vendute, telai e garanzie':'Altri ordini';
    const descrizione=prima?'BICI COMPLETA, KIT TELAIO, SOLO TELAIO e GARANZIA solo con BICI VENDUTA = SI; altri telai storici.':'Tutti gli altri tipi di ordine, compresi quelli senza tipo indicato.';
    if(!rows.some(r=>r.agente===agente&&r.mese===mese))return {titoloSezione,descrizione,vuota:true};
    const report=raReport_(Object.assign({},src,{rows}),agente,mese);
    if(!prima){
      report.sezioni=report.sezioni.filter(s=>['Tempi e ordini da seguire','Modelli','Gruppi','Stati telaio attuali'].indexOf(s.titolo)<0);
      report.grafici=report.grafici.filter(g=>g.titolo!=='Modelli per numero di ordini');
      report.sezioni[0].rows=report.sezioni[0].rows.filter(r=>!/^Ordini (conclusi|aperti) bici|^Quota conclusi|^Telaio /.test(r[0]));
      const elenco=report.sezioni.find(s=>s.titolo==='Elenco ordini non annullati del mese');
      elenco.headers=['Ordine / data','Cliente','Tipo di ordine','Importo'];
      elenco.rows=elenco.rows.map(r=>[r[0],r[1],r[2].split('\n')[0],r[3]]);
      report.note=report.note.filter(n=>!/^TELAIO:|^Conclusi e aperti:|^Tempo telaio/.test(n));
    }
    return Object.assign(report,{titoloSezione,descrizione,vuota:false});
  });
  return {agente,mese,titolo:'Il mese dell’agente '+agente,periodo:raNomeMese_(mese),generato:new Date().toLocaleString('it-IT',{timeZone:src.tz}),parti,elencoNonVendute};
}

// Colonna H = posizione 8 del foglio, indipendentemente dal nome dell'intestazione.
function ordineAnnullatoDaHStato_(valoreH,valoreStato){
  const h=String(valoreH==null?'':valoreH).trim().toUpperCase();
  const stato=String(valoreStato==null?'':valoreStato).trim().toUpperCase();
  return /\bANN\b/.test(h) || stato==='ANNULLATO';
}

function raAvvisiOrdine_(r){
  const avvisi=[];
  if(r.importo==null||r.importo===0)avvisi.push('IMPORTO MANCANTE');
  if(/MANCA\s+CLIENTE/i.test(String(r.cliente||'')))avvisi.push('CLIENTE MANCANTE');
  if(raTelaioDaAssegnare_(r.numeroTelaio))avvisi.push('TELAIO DA ASSEGNARE');
  return avvisi;
}

function raLarghezzeTabella_(n){
  if(n===2)return [335,188];
  if(n===4)return [95,150,190,88];
  if(n===5)return [100,135,140,75,73];
  return Array.from({length:n},()=>523/n);
}

const RA_PDF_METRICS = [[761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 600, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 600, 611, 600, 600, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 600, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500], [761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 761, 278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 761, 556, 600, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 600, 611, 600, 600, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 600, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556]];
// Generatore PDF vettoriale A4: nessun documento Google intermedio.
function raPdfDiretto_(report){
  const pdf=raPdfMotore_();
  pdf.paragrafo('OFFICINE MATTIO | REPORT MENSILE',10,true,4);
  pdf.paragrafo(report.titolo,20,true,5);
  pdf.paragrafo(report.periodo.toUpperCase(),13,true,4);
  pdf.paragrafo('Generato il '+report.generato+' | Fonte: gestionale Officine Mattio',9,false,5);
  pdf.paragrafo('Ordini acquisiti nel mese e situazione attuale. Statistiche delle bici complete vendute; bici non vendute solo nell’elenco finale. Gli altri tipi di ordine mantengono le proprie statistiche.',9,false,8);
  const note=new Set();
  report.parti.forEach((parte,i)=>{
    pdf.riserva(160);
    pdf.paragrafo('SEZIONE '+(i+1)+' - '+parte.titoloSezione,14,true,4);
    pdf.paragrafo(parte.descrizione,9,false,5);
    if(parte.vuota){pdf.paragrafo('Nessun ordine nel mese selezionato per questa sezione.',9,false,8);return;}
    pdf.tabella(parte.sezioni[0]);
    parte.grafici.forEach(g=>pdf.grafico(g));
    parte.sezioni.slice(1).forEach(s=>pdf.tabella(s));
    parte.note.forEach(n=>note.add(/^Righe dell’agente|^ATTENZIONE:|^Numeri ordine/.test(n)?parte.titoloSezione+': '+n:n));
  });
  if(note.size){pdf.riserva(50);pdf.paragrafo('Criteri di lettura e qualità dei dati',11,true,4);
  note.forEach(n=>pdf.paragrafo(n,7.5,false,1));}
  pdf.riserva(100);pdf.paragrafo('BICI NON VENDUTE',14,true,5);
  pdf.paragrafo('Solo elenco: escluse da importi, conteggi, grafici e confronti di tutti i periodi. Gli ordini annullati non compaiono nell’elenco.',9,false,5);
  if(report.elencoNonVendute?.rows.length)pdf.tabella(report.elencoNonVendute);else pdf.paragrafo('Nessuna bici non venduta nel mese selezionato.',9,false,5);
  return pdf.finisci('Officine Mattio | '+report.agente+' | '+report.periodo);
}
function raPdfCodiceCarattere_(ch){
  const code=ch.charCodeAt(0);
  if(code<256)return code;
  const map={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
  return map[code]===undefined?63:map[code];
}
function raPdfTesto_(s){
  let out='';
  for(const ch of String(s).normalize('NFC')){
    const c=raPdfCodiceCarattere_(ch);
    if(c<32)out+=' ';
    else if(c===40||c===41||c===92)out+='\\'+String.fromCharCode(c);
    else if(c>=127)out+='\\'+c.toString(8).padStart(3,'0');
    else out+=String.fromCharCode(c);
  }
  return '('+out+')';
}
function raPdfMotore_(){
  const metrics=RA_PDF_METRICS;
  const pages=[];let commands=[],y=806;
  const width=(s,font,bold)=>Array.from(String(s).normalize('NFC')).reduce((sum,c)=>sum+metrics[bold?1:0][raPdfCodiceCarattere_(c)],0)*font/1000;
  const wrap=(s,w,font,bold)=>{
    const lines=[];
    String(s==null?'':s).split('\n').forEach(part=>{
      let line='';
      for(let word of part.trim().split(/\s+/).filter(Boolean)){
        if(line && width(line+' '+word,font,bold)>w){lines.push(line);line='';}
        while(width(word,font,bold)>w){
          let cut=1;while(cut<word.length && width(word.slice(0,cut+1),font,bold)<=w)cut++;
          if(line){lines.push(line);line='';}lines.push(word.slice(0,cut));word=word.slice(cut);
        }
        if(word)line+=(line?' ':'')+word;
      }
      lines.push(line);
    });return lines;
  };
  const n=v=>Number(v.toFixed(3));
  const text=(s,x,baseline,font,bold,color=[0,0,0])=>commands.push('BT '+color.join(' ')+' rg /'+(bold?'F2':'F1')+' '+font+' Tf 1 0 0 1 '+n(x)+' '+n(baseline)+' Tm '+raPdfTesto_(s)+' Tj ET');
  const rect=(x,bottom,w,h,color)=>commands.push(color.join(' ')+' rg '+[x,bottom,w,h].map(n).join(' ')+' re f');
  const line=(x1,y1,x2,y2,color=[.73,.73,.73])=>commands.push(color.join(' ')+' RG 0.4 w '+[x1,y1].map(n).join(' ')+' m '+[x2,y2].map(n).join(' ')+' l S');
  const page=()=>{if(commands.length)pages.push(commands);commands=[];y=806;};
  const reserve=h=>{if(h>766)throw new Error('Contenuto troppo alto per una pagina A4.');if(y-h<40)page();};
  const paragraph=(s,font,bold,after)=>{
    const lines=wrap(s,523,font,bold),leading=font*1.25;
    const h=lines.length*leading+after;
    if(h<=766){reserve(h);for(const l of lines){text(l,36,y-font,font,bold);y-=leading;}y-=after;}
    else {for(const l of lines){reserve(leading);text(l,36,y-font,font,bold);y-=leading;}y-=after;}
  };
  const warning=r=>/\[(IMPORTO MANCANTE|CLIENTE MANCANTE|TELAIO DA ASSEGNARE)\]/.test(r[0]);
  const table=s=>{
    if(!s||!s.rows.length)return;
    const widths=raLarghezzeTabella_(s.headers.length);
    const header={font:8,bold:true,lines:s.headers.map((v,i)=>wrap(v,widths[i]-8,8,true)),bg:[.93,.93,.93]};
    const records=s.rows.map(r=>{
      const bold=warning(r),font=bold?9:s.headers.length>3?8:9;
      return {font,bold,lines:r.map((v,i)=>wrap(v,widths[i]-8,font,bold)),bg:bold?[1,.9,.6]:[1,1,1]};
    });
    const height=r=>Math.max(...r.lines.map(l=>l.length))*r.font*1.25+8;
    const headH=height(header);
    records.forEach(r=>{if(height(r)+headH+35>766)throw new Error('Una riga contiene troppo testo per una pagina A4.');});
    const titleHeight=title=>wrap(title,523,11,true).length*13.75+5;
    const total=records.reduce((sum,r)=>sum+height(r),headH)+titleHeight(s.titolo)+7;
    if(total<=766)reserve(total);
    let index=0,block=0;
    while(index<records.length){
      const title=s.titolo+(block?' (continua)':'');
      reserve(titleHeight(title)+headH+height(records[index])+7);
      paragraph(title,11,true,5);
      const drawRow=r=>{
        const h=height(r),bottom=y-h;let x=36;
        rect(36,bottom,523,h,r.bg);
        for(let i=0;i<r.lines.length;i++){
          r.lines[i].forEach((t,li)=>text(t,x+4,y-4-r.font-li*r.font*1.25,r.font,r.bold));
          line(x,y,x,bottom);x+=widths[i];
        }
        line(x,y,x,bottom);line(36,y,559,y);line(36,bottom,559,bottom);y=bottom;
      };
      drawRow(header);
      while(index<records.length && y-height(records[index])>=40){drawRow(records[index++]);}
      y-=7;block++;
      if(index<records.length)page();
    }
  };
  const chart=g=>{
    const noteLines=wrap(g.nota,523,8,false);
    const h=244+noteLines.length*10;
    reserve(h);paragraph(g.titolo,11,true,5);
    const top=y-10,bar=g.tipo==='barre',count=g.dati.length;
    const min=Math.min(0,...g.dati.map(r=>r[1])),max=Math.max(0,...g.dati.map(r=>r[1]));
    const range=max-min||1;
    const compact=v=>g.unita==='EUR'?Number(v.toFixed(2)).toLocaleString('it-IT'):String(Math.round(v));
    if(bar){
      const left=242,right=523,bottom=top-172,plotWidth=right-left;
      const valueX=v=>left+(v-min)/range*plotWidth;
      for(let tick=0;tick<=4;tick++){
        const v=min+range*tick/4,x=valueX(v);line(x,top,x,bottom,[.9,.9,.9]);text(compact(v),x-10,bottom-13,7,false,[.35,.35,.35]);
      }
      const step=172/Math.max(count,1);
      g.dati.forEach((r,i)=>{
        const mid=top-step*(i+.5),labels=wrap(r[0],197,7.5,false);
        labels.slice(0,2).forEach((l,li)=>text(l,36,mid+((labels.length>1)?4:0)-li*8,7.5,false));
        if(labels.length>2)text('...',222,mid-4,7.5,false);
        const x=valueX(Math.min(0,r[1])),w=Math.abs(r[1])/range*plotWidth;
        rect(x,mid-step*.27,Math.max(w,.2),step*.54,[.25,.32,.4]);
      });
      text(g.unita,270,bottom-25,8,false,[.35,.35,.35]);
    }else{
      const left=86,right=545,bottom=top-168,heightPlot=162;
      const valY=v=>bottom+(v-min)/range*heightPlot;
      for(let tick=0;tick<=4;tick++){
        const v=min+range*tick/4,yy=valY(v);line(left,yy,right,yy,[.9,.9,.9]);text(compact(v),36,yy-3,7,false,[.35,.35,.35]);
      }
      const step=(right-left)/Math.max(count,1);
      g.dati.forEach((r,i)=>{
        const x=left+i*step+step*.15,by=valY(Math.min(0,r[1])),bh=Math.abs(r[1])/range*heightPlot;
        rect(x,by,step*.7,Math.max(bh,.2),[.25,.32,.4]);text(r[0],x-1,bottom-13,7,false);
      });
      text(g.unita,36,top+1,8,false,[.35,.35,.35]);
    }
    y=top-207;paragraph(g.nota,8,false,8);
  };
  return {riserva:reserve,paragrafo:paragraph,tabella:table,grafico:chart,
    finisci(label){
      if(commands.length)pages.push(commands);
      pages.forEach((p,i)=>{
        commands=p;text(label,36,20,8,false,[.35,.35,.35]);text(String(i+1),543,20,8,false,[.35,.35,.35]);
      });
      const objects=[];const add=s=>{objects.push(s);return objects.length;};
      const catalog=add(''),tree=add('');
      const f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      const f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const kids=[];
      pages.forEach(p=>{
        const stream=p.join('\n');const data=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
        kids.push(add('<< /Type /Page /Parent '+tree+' 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 '+f1+' 0 R /F2 '+f2+' 0 R >> >> /Contents '+data+' 0 R >>'));
      });
      objects[catalog-1]='<< /Type /Catalog /Pages '+tree+' 0 R >>';
      objects[tree-1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.map(i=>i+' 0 R').join(' ')+'] >>';
      let result='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offsets=[0];
      objects.forEach((o,i)=>{offsets.push(result.length);result+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
      const xref=result.length;result+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n';
      offsets.slice(1).forEach(o=>result+=String(o).padStart(10,'0')+' 00000 n \n');
      result+='trailer\n<< /Size '+offsets.length+' /Root '+catalog+' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
      return result;
    }
  };
}


export {raReportDiviso_,raPdfDiretto_};
