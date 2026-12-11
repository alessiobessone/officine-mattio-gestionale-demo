/** Build statica senza dipendenze, variabili di ambiente o servizi operativi. */
import fs from 'node:fs/promises';
await fs.rm('dist',{recursive:true,force:true});await fs.cp('public','dist',{recursive:true});console.log('Build DEMO pronta in dist/.');
