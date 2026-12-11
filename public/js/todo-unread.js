/** Responsabilità del modulo: Sincronizza gli avvisi ToDo e la prima apertura per account. */
import {state,rpc} from './data.js';

let session=null;
export function resetTodoUnread(){session=null;}
function currentSession(){
 const profile=state.data?.profile;
 const key=profile&&JSON.stringify([profile.email,profile.role,profile.agent]);
 if(!key){resetTodoUnread();return null;}
 if(session?.key!==key)session={key,ids:new Set(),opened:new Set(),pending:new Set(),generation:0,loaded:false,loading:false};
 return session;
}
export const unreadTodoIds=()=>currentSession()?.ids||new Set();
export const todoIsUnread=id=>unreadTodoIds().has(id);
const notify=(rows=[])=>document.dispatchEvent(new CustomEvent('om-todo-unread-changed',{detail:{rows}}));

export async function refreshUnreadTodos(initial=false){
 const active=currentSession();
 if(!active||active.loading||initial&&active.loaded)return;
 active.loading=true;
 const generation=active.generation;
 try{
  const rows=await rpc('todo_unread_list');
  if(active!==currentSession()||generation!==active.generation||!Array.isArray(rows))return;
  const ids=new Set(rows.filter(row=>!active.opened.has(row.id)).map(row=>row.id));
  const changed=ids.size!==active.ids.size||[...ids].some(id=>!active.ids.has(id));
  active.ids=ids;
  active.loaded=true;
  const records=new Map((state.data.todos||[]).map(row=>[row.id,row]));
  const updated=[];
  for(const row of rows){
   const existing=records.get(row.id);
   if(existing&&Number(existing.version)>=Number(row.version))continue;
   records.set(row.id,row);
   updated.push(row);
  }
  if(updated.length)state.data.todos=[...records.values()];
  if(changed||updated.length)notify(updated);
 }finally{active.loading=false;}
}

export async function markTodoOpened(id){
 const active=currentSession();
 if(!id||!active||active.pending.has(id)||active.opened.has(id))return;
 active.pending.add(id);
 try{
  const result=await rpc('todo_seen',{id});
  if(active!==currentSession()||result?.id!==id)return;
  active.generation++;
  active.opened.add(id);
  if(active.ids.delete(id))notify();
 }finally{active.pending.delete(id);}
}
