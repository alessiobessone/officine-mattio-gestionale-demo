/** Responsabilità del modulo: Attività: stato, azioni e comunicazioni; modulo todo-mail-content.
 * API principali: todoMailContent.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Customer email model stays Italian, independently of the interface language.
import {esc} from './domain.js';
export function todoMailContent(communication,message,greeting='Buongiorno,'){
 const body=String(message||'').trim().replace(/^Buongiorno(?:\s+[^,\n]+)?,\s*/i,'');
 const context=communication.order_number?'Ordine #'+communication.order_number:'';
 const text=[greeting,'',body,'',context,'Officine Mattio'].filter((s,i,a)=>s||a[i-1]!=='').join('\n');
 return {text,html:'<div style="font-family:Arial,sans-serif;line-height:1.6"><p>'+esc(greeting)+'</p><p>'+esc(body).replace(/\n/g,'<br>')+'</p>'+(context?'<p>'+esc(context)+'</p>':'')+'<p>Officine Mattio</p></div>'};
}
