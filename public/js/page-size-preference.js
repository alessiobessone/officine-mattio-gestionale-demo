/** Preferenza di paginazione per account e dispositivo, indipendente dai dati ordine. */
export const PAGE_SIZES=[20,30,40,50,100];
const sessions=new Map();
let currentAccount=()=> 'anonymous';
export const configurePageSizeAccount=reader=>{currentAccount=reader;};
const account=()=>currentAccount()||'anonymous';
const key=()=> 'om-page-size:'+account();
export function defaultPageSize(){try{const value=Number(globalThis.localStorage?.getItem(key()));return PAGE_SIZES.includes(value)?value:20;}catch{return 20;}}
export const orderPageSize=()=>sessions.get(account())||defaultPageSize();
export function setOrderPageSize(size){if(PAGE_SIZES.includes(Number(size)))sessions.set(account(),Number(size));}
export function saveDefaultPageSize(size){if(!PAGE_SIZES.includes(Number(size)))return false;try{globalThis.localStorage.setItem(key(),String(size));return true;}catch{return false;}}
