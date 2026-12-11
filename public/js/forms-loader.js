/** Responsabilità del modulo: Carica le finestre operative al primo utilizzo, conservando callback e contesto di accesso. */
import {state} from './data.js';
import {loadModule} from './network-request.js';
import {run} from './ui.js';

let callbacks=[],forms,pending,request=0;
export function configureForms(...values){callbacks=values;forms?.configureForms(...callbacks);}
function loadForms(){
  if(!pending)pending=loadModule(()=>import('./forms.js')).then(module=>{
    forms=module;
    forms.configureForms(...callbacks);
    return forms;
  }).catch(error=>{pending=null;throw error;});
  return pending;
}
const accessContext=()=>JSON.stringify(state.data?.profile||null);
const deferred=name=>(...args)=>{
  // Once loaded, keep synchronous dialog opening and browser gesture semantics.
  if(forms)return forms[name](...args);
  const ticket=++request,context=accessContext(),page=state.page;
  const modal=document.querySelector('#modal'),content=modal?.firstElementChild;
  return run(async()=>{
    const module=await loadForms();
    if(ticket!==request||context!==accessContext()||page!==state.page||modal?.firstElementChild!==content)return;
    return module[name](...args);
  });
};
export const orderDialog=deferred('orderDialog');
export const contactDialog=deferred('contactDialog');
export const receiveDialog=deferred('receiveDialog');
export const accessDialog=deferred('accessDialog');
export const mailSettings=deferred('mailSettings');
export const conflictDialog=deferred('conflictDialog');
export const importDialog=deferred('importDialog');
export const pdfReport=deferred('pdfReport');
export const mailCheck=deferred('mailCheck');
export const connectionDialog=deferred('connectionDialog');
export const mailDialog=deferred('mailDialog');
export const materialUpdateMailDialog=deferred('materialUpdateMailDialog');
export const summaryDialog=deferred('summaryDialog');
export const prepareInternalMessageEmail=deferred('prepareInternalMessageEmail');
