/** Responsabilità del modulo: Sessione, RPC e stato autorizzato; ricevute e versione distinguono scrittura confermata da refresh fallito.
 * API principali: client, operationHealth, verifyPendingOperations, refreshCatalogs, storageRequest, authRequest, state (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {retryRead} from './read-retry.js';
import {applySavedOrder}from './order-save-state.js';
import {defaultOrderLoadFrom,validateOrderLoadFrom,mergeOrderLoad,mergeUnchangedCatalogs,orderLoadProfileKey}from './order-load-model.js';
import {networkFetch,networkTimeoutFor,withNetworkDeadline} from './network-request.js';
import {createRpcReadFlight} from './rpc-read-flight.js';
import {createRefreshFlight} from './refresh-flight.js';
import {canSeeOrderAmounts} from './role-policy.js';
import {orderEditToken} from './order-edit-token.js';
import {beginUpdateWork} from './update-safety.js';
import {createOperationRecovery,isReadOperation,isReadApiOperation,operationError} from './operation-recovery.js';
import {applyOperationReceipt} from './operation-receipts.js';
import {orderRpcName} from './order-rpc.js';
import {demoActive,demoRpc,demoApi,demoStorage} from './demo.js';
import {configureExtraTypes,registerOrderExtras}from './extra-components.js';
import {readableOperationalData} from './operational-status.js';
import {readApiResponse} from './api-response.js';
import config from '../config.js';
import {realClient} from './session-client.js';
export const client=realClient?new Proxy(realClient,{get(target,key){if(key==='storage'&&demoActive())return demoStorage;const value=target[key];return typeof value==='function'?value.bind(target):value;}}):{storage:demoStorage,auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>{}}};
let confirmed=null,refreshBlocked=false,readEpoch=0;
const accountKey=()=>String(state.data?.profile?.email||'');
const notifyHealth=()=>{if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('om-operation-status'));};
async function sendRpc(){throw Error('Edizione DEMO: servizi remoti assenti.');}
let receiptStorage;try{receiptStorage=globalThis.sessionStorage;}catch{}
const recovery=createOperationRecovery({send:sendRpc,getAccount:accountKey,storage:receiptStorage,onConfirmed:(action,result)=>{confirmed={action,account:accountKey(),at:Date.now(),authoritative:false};try{confirmed.authoritative=applyOperationReceipt(state.data,action,result)===true;if(confirmed.authoritative)refreshBlocked=false;}catch{refreshBlocked=true;}notifyHealth();},onChange:notifyHealth});
export const operationHealth=()=>({pending:recovery.pending().length,refreshBlocked:refreshBlocked&&confirmed?.account===accountKey(),catalogsStale:state.data?.catalogs?.stale===true});
export async function verifyPendingOperations(){const results=await recovery.verify();notifyHealth();return results;}
function writeGuard(){if(refreshBlocked&&confirmed?.account===accountKey())throw Object.assign(Error('La modifica precedente è già salvata. Aggiorna i dati prima di eseguire altre modifiche.'),{code:'CONFIRMED_REFRESH_FAILED',confirmed:true,notStarted:true});}
const catalogFlight=createRefreshFlight(),rpcReadFlight=createRpcReadFlight();
export function refreshCatalogs(){const actor=accountKey(),epoch=readEpoch;return catalogFlight(actor+'|'+epoch,async()=>{try{const data=await rpc('catalog_data');if(accountKey()===actor&&readEpoch===epoch&&state.data)state.data.catalogs=readableOperationalData({catalogs:data}).catalogs;notifyHealth();}catch(error){if(accountKey()===actor&&state.data?.catalogs)state.data.catalogs.stale=true;notifyHealth();throw error;}});}
export const storageRequest=(bucket,method,...args)=>withNetworkDeadline(()=>client.storage.from(bucket)[method](...args),{ms:networkTimeoutFor('/storage/v1/')});
export const authRequest=(method,...args)=>withNetworkDeadline(()=>client.auth[method](...args));
async function performRpc(action,payload={}){
 if(!demoActive())throw Error('DEMO non attiva.');
 if(action==='bootstrap')payload={orders_from:state.ordersFrom,...payload};
 const result=await demoRpc(action,payload,state.data?.profile);
 if(['bootstrap','catalog_data'].includes(action))configureExtraTypes((action==='bootstrap'?result.catalogs:result)?.fields||[]);
 if(!isReadOperation(action)){confirmed={action,account:accountKey(),at:Date.now()};applyOperationReceipt(state.data,action,result);}
 return result;
}
async function performApi(action,payload={}){if(!demoActive())throw Error('DEMO non attiva.');return demoApi(action,payload);}
export const state={ordersFrom:defaultOrderLoadFrom(),allOrdersLoaded:false,searchAllOrders:false,data:null,page:'orders',onlyInformationRequests:false,hasDelivery:false,onlyUrgentOrders:false,olderThanDays:'',orderDateFrom:'',orderDateTo:'',query:'',includeCancelled:false,filter:'all',agent:[],kind:[],frame:[],model:[],group:[],orderStatus:[],boxCreated:[],operationalStatus:[],saleStatus:[],assembler:[],packer:[],otherFiltersOpen:false,orderExclusions:{},pageNumber:0,sortKey:'ORDINE',sortDirection:'desc',workFilter:'all',workSortKey:'ORDINE',workSortDirection:'desc',month:new Date().toISOString().slice(0,7),reportAgent:'',period:'',busy:false};
const refreshFlight=createRefreshFlight();
/** Share concurrent reads within one account/load window; merge only after checking the actor and period again. */
export function refresh(options={}){const actor=accountKey(),epoch=readEpoch,initial=!state.data,period=state.ordersFrom,from=options.allOrders||state.allOrdersLoaded?null:period,ids=options.orderIds;const key=actor+'|'+epoch+'|'+String(from)+'|'+(Array.isArray(ids)?ids.join(','):'full');return refreshFlight(key,async()=>{try{const data=await rpc('bootstrap',{orders_from:from,...(initial&&options.useDefault!==false?{use_order_load_default:true}:{}),...(Array.isArray(ids)?{order_ids:ids}:{})});if(accountKey()!==actor)throw Error('Account cambiato durante l’aggiornamento.');if(readEpoch!==epoch||state.ordersFrom!==period||from!==null&&state.allOrdersLoaded)throw Object.assign(Error('Periodo cambiato durante il caricamento.'),{staleLoad:true});if(Array.isArray(ids)&&orderLoadProfileKey(state.data?.profile)!==orderLoadProfileKey(data.profile))return refresh();state.data=mergeOrderLoad(state.data,data,ids);if(initial&&data.order_loading&&Object.hasOwn(data.order_loading,'from'))state.ordersFrom=data.order_loading.from===null?null:validateOrderLoadFrom(data.order_loading.from);if(!Array.isArray(ids))state.allOrdersLoaded=initial?state.ordersFrom===null:from===null;confirmed=null;refreshBlocked=false;notifyHealth();return state.data;}catch(error){if(!error.staleLoad&&confirmed?.account===actor&&!confirmed.authoritative){refreshBlocked=true;notifyHealth();throw operationError('bootstrap',error,{read:true,confirmed:true});}throw error;}});}
export async function refreshOrders(ids){if(!Array.isArray(ids)||ids.length>5000)return refresh();const loaded=new Set(state.data?.orders.map(o=>o.id)||[]);return refresh({orderIds:[...new Set(ids)].filter(id=>loaded.has(id))});}
export const refreshMetadata=()=>refreshOrders([]);
export async function refreshOrderVisibility(){
 const current=state.data;
 if(!current||demoActive())return false;
 const from=state.allOrdersLoaded?null:state.ordersFrom;
 const scope=await rpc('order_visibility_get',{orders_from:from});
 if(current!==state.data||from!==(state.allOrdersLoaded?null:state.ordersFrom))return false;
 const wasLimited=current.profile.permissions?.['order-status:limited']===true;
 if(!Array.isArray(scope.orders)&&!scope.limited&&!wasLimited)return false;
 if(Array.isArray(scope.orders)&&scope.limited===wasLimited&&scope.orders.length===current.orders.length){
  const versions=new Map(scope.orders);
  if(current.orders.every(row=>versions.has(row.id))){const changed=current.orders.filter(row=>Number(row.version)<Number(versions.get(row.id))).map(row=>row.id);if(!changed.length)return false;await refreshOrders(changed);return true;}
 }
 await refresh();
 return true;
}
export async function setOrderLoadFrom(value){const next=validateOrderLoadFrom(value),previous=state.ordersFrom,actor=accountKey();state.ordersFrom=next;state.searchAllOrders=false;try{const result=await refresh({useDefault:false});state.pageNumber=0;return result;}catch(error){if(accountKey()===actor&&state.ordersFrom===next)state.ordersFrom=previous;throw error;}}
// A complete authorized dataset stays current through ordinary refreshes; only the orders screen applies the period.
export function ensureAllOrders(){return state.allOrdersLoaded?Promise.resolve(state.data):refresh({allOrders:true});}
export function resetOrderLoadFrom(){state.ordersFrom=defaultOrderLoadFrom();state.allOrdersLoaded=false;state.searchAllOrders=false;}
export const isReadOnly=()=>state.data?.profile?.read_only===true;
export const isAdmin=()=>!isReadOnly()&&state.data?.profile.role==='god';
export const canMoney=()=>canSeeOrderAmounts(state.data?.profile);

export const isTestEnvironment=()=>config.environment==='test';

export async function rpc(action,payload={}){const end=beginUpdateWork();const mutation=!isReadOperation(action);if(mutation){rpcReadFlight.invalidate();readEpoch++;}const scope=JSON.stringify([config.environment,orderLoadProfileKey(state.data?.profile),state.ordersFrom,state.allOrdersLoaded,state.data?.catalogs?.revision]);try{return await rpcReadFlight.run(scope,action,payload,()=>performRpc(action,payload));}finally{if(mutation){rpcReadFlight.invalidate();readEpoch++;}end();}}
export async function api(action,payload={}){const end=beginUpdateWork(),mutation=!isReadApiOperation(action);if(mutation){rpcReadFlight.invalidate();readEpoch++;}try{return await performApi(action,payload);}finally{if(mutation){rpcReadFlight.invalidate();readEpoch++;}end();}}

export async function loadOrder(id){const current=state.data?.orders.find(o=>o.id===id);if(current)return current;const saved=await rpc('order_snapshot',{id});if(!applySavedOrder(state.data,saved))throw Error('Ordine non disponibile.');return state.data.orders.find(o=>o.id===id);}
