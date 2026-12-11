/** Responsabilità del modulo: Tema: preferenze di presentazione; modulo color-theme.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
/* Loaded before styles to apply the saved theme without a light flash. */
(()=>{
 const key='om-color-theme',allowed=['system','light','dark'];
 let preference='system';
 try{const saved=localStorage.getItem(key);if(allowed.includes(saved))preference=saved;}catch{}
 const media=globalThis.matchMedia?.('(prefers-color-scheme: dark)');
 const apply=()=>{
  const theme=preference==='system'?(media?.matches?'dark':'light'):preference;
  document.documentElement.dataset.theme=theme;
  document.documentElement.dataset.themePreference=preference;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#101722':'#f0f2f5');
  document.querySelectorAll('[data-color-theme]').forEach(select=>{select.value=preference;});
 };
 media?.addEventListener?.('change',apply);
 document.addEventListener('change',event=>{
  if(!event.target.matches?.('[data-color-theme]')||!allowed.includes(event.target.value))return;
  preference=event.target.value;
  try{localStorage.setItem(key,preference);}catch{}
  apply();
 });
 globalThis.addEventListener?.('storage',event=>{
  if(event.key!==key&&event.key!==null)return;
  preference=allowed.includes(event.newValue)?event.newValue:'system';apply();
 });
 document.addEventListener('DOMContentLoaded',apply,{once:true});
 apply();
})();
