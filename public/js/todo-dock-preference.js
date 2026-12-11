/** Preferenza locale di apertura ToDo, separata per account e senza dati delle attività. */
const key=account=>account?'om.todo-dock-open.v1:'+String(account).trim().toLowerCase():'';
export function readTodoDockOpen(account,storage){try{return !!key(account)&&(storage??globalThis.localStorage)?.getItem(key(account))==='true';}catch{return false;}}
export function saveTodoDockOpen(account,open,storage){try{if(!key(account))return false;(storage??globalThis.localStorage).setItem(key(account),String(open===true));return true;}catch{return false;}}
