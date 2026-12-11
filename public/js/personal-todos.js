/** Ownership is explicit even for GOD; missing metadata never grants access. */
export function ownsTodo(todo,profile){
 if(todo.owner_id&&profile?.id)return todo.owner_id===profile.id;
 return !!todo.owner_email&&!!profile?.email&&todo.owner_email.toLowerCase()===profile.email.toLowerCase();
}
