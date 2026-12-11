/** Identità ordine Virtual Lab: solo il suffisso numerico-lettera può usare il numero base, sempre sul telaio esatto. */
export const labOrderNumber=value=>String(value??'').trim().toUpperCase().replace(/^#\s*/,'').replace(/\s*-\s*/g,'-');
export const labOrderSearchNumber=value=>{const number=labOrderNumber(value);return number.match(/^(\d+)-[A-Z]$/)?.[1]||number;};
export function labOrderMatches(remote,local,frame,remoteFrame){const a=labOrderNumber(remote),b=labOrderNumber(local),vin=String(frame??'').trim().toUpperCase();return !!a&&!!b&&!!vin&&vin===String(remoteFrame??'').trim().toUpperCase()&&(a===b||/^\d+-[A-Z]$/.test(b)&&a===labOrderSearchNumber(b));}
