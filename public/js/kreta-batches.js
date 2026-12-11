/** Ogni richiesta Kreta è una transazione autonoma con ricevuta standard. */
export function* kretaBatches(rows){for(let i=0;i<rows.length;i+=10)yield rows.slice(i,i+10);}
