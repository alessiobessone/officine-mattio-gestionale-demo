/** Avvio esclusivamente dimostrativo. Nessuna sessione o configurazione operativa. */
import {installVisualTabOrder} from './visual-tab-order.js';
installVisualTabOrder();
const nativeFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=(input,init)=>{
 const url=new URL(typeof input==='string'?input:input.url,location.href);
 if(url.origin!==location.origin||url.pathname.startsWith('/api/'))return Promise.reject(Error('Edizione DEMO: collegamento esterno disabilitato.'));
 return nativeFetch(input,init);
};
document.addEventListener('click',event=>{const link=event.target.closest?.('a[href]');if(!link)return;const url=new URL(link.href,location.href);if(!['http:','https:','blob:'].includes(url.protocol)||url.protocol!=='blob:'&&url.origin!==location.origin){event.preventDefault();event.stopImmediatePropagation();}},true);
await import('./app.js');
