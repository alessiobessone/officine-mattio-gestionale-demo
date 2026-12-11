/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-classification.
 * API principali: classifica_.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export function classifica_(g) {
  const G = ' ' + String(g).toUpperCase() + ' ';
  const has = function () { for (let i = 0; i < arguments.length; i++) if (G.indexOf(arguments[i]) !== -1) return true; return false; };
  const NONGRUPPO = ['KIT TELAIO','SOLO TELAIO','SENZA GRUPPO','TBD','MANCA','GARANZIA','MATERIALE CLIENTE','COMPONENTI CLIENTE','SUO MATERIALE','SUO GRUPPO','STESSI COMPONENTI','SUOI COMPONENTI','COMPONENTI PRESI','SUA','MISTO','MIX'];

  let marca;
  if (has(' 105', ' ULTEGRA', ' DURA-ACE', ' DURACE', ' DURA ACE', ' GRX', ' SHIMANO')) marca = 'Shimano';
  else if (has(' FORCE', ' RED', ' RIVAL', ' SRAM', ' WRL', ' APEX')) marca = 'SRAM';
  else if (has(' SUPER RECORD', ' SR EPS', ' SR WRL', ' EKAR', ' CHORUS', ' CENTAUR', ' CAMPAGNOLO', ' RECORD')) marca = 'Campagnolo';
  else marca = 'N/D';
  if (marca === 'SRAM' && has(' WRL') && !has(' FORCE', ' RED', ' RIVAL', ' SRAM', ' APEX')) marca = 'Campagnolo';

  const gU = String(g).toUpperCase();
  let isNon = false;
  for (let i = 0; i < NONGRUPPO.length; i++) if (gU.indexOf(NONGRUPPO[i]) !== -1) { isNon = true; break; }
  if (isNon && marca === 'N/D') return { br: 'N/D (telaio/altro)', sp: 'N/D', sh: 'N/D', di: 'N/D', brk: 'N/D', cond: 'N/D' };

  let sp;
  if (has(' 13S', ' 13V', ' EKAR')) sp = '13v';
  else if (has(' 11V')) sp = '11v';
  else if (has(' 12V', ' 2X12', ' 12')) sp = '12v';
  else if (has(' FORCE', ' RED', ' RIVAL', ' SUPER RECORD', ' EPS')) sp = '12v';
  else if (has(' GRX820', ' GRX 825', ' GRX825', ' GRX610')) sp = '12v';
  else if (has(' GRX600', ' GRX810', ' GRX815')) sp = '11v';
  else sp = 'N/D';

  let sh;
  if (has(' MECCANICO', ' MEC-', ' MEC ', ' MECC')) sh = 'Meccanico';
  else if (has(' DI2', ' EPS', ' AXS', ' WRL')) sh = 'Elettronico';
  else if (marca === 'SRAM' && has(' FORCE', ' RED', ' RIVAL') && !has(' 11V')) sh = 'Elettronico';
  else if (marca === 'Shimano' && has(' 12V') && has(' 105', ' ULTEGRA', ' DURA-ACE', ' DURACE') && !has(' GRX')) sh = 'Elettronico';
  else if (marca === 'Campagnolo' && has(' EPS', ' WRL')) sh = 'Elettronico';
  else if (marca === 'Shimano' && has(' GRX') && !has(' DI2')) sh = 'Meccanico';
  else if (has(' 11V') || has(' EKAR', ' GRX600', ' GRX810')) sh = 'Meccanico';
  else sh = 'N/D';

  let di;
  if (has(' GRX', ' EKAR', ' XPLR')) di = 'Gravel';
  else if (marca !== 'N/D') di = 'Strada';
  else di = 'N/D';

  const brk = has(' RIM') ? 'Cerchio' : has(' DISC') ? 'Disco' : 'Disco / n.d.';
  const cond = has(' USATO', ' USATA', ' OLD', ' EX ', ' EX-') ? 'Usato' : 'Nuovo / n.d.';

  return { br: marca, sp: sp, sh: sh, di: di, brk: brk, cond: cond };
}
