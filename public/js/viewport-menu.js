/** Menu aperti nel viewport visibile: limiti, apertura sopra/sotto e scroll interno.
 * Nessuna modifica alle dimensioni del controllo chiuso o ai valori del form.
 */
export function viewportMenuRect(anchor,viewport,naturalHeight,desiredWidth,maxHeight=280){
 const gap=4,pad=Math.min(8,viewport.width/4,viewport.height/4),left=viewport.left+pad,top=viewport.top+pad,right=viewport.left+viewport.width-pad,bottom=viewport.top+viewport.height-pad;
 const width=Math.max(1,Math.min(desiredWidth,right-left)),below=Math.max(0,bottom-anchor.bottom-gap),above=Math.max(0,anchor.top-top-gap),up=below<Math.min(naturalHeight,maxHeight)&&above>below;
 const height=Math.max(1,Math.min(naturalHeight,maxHeight,Math.max(up?above:below,Math.min(48,bottom-top))));
 return {left:Math.max(left,Math.min(anchor.left,right-width)),top:Math.max(top,Math.min(up?anchor.top-gap-height:anchor.bottom+gap,bottom-height)),width,maxHeight:height,placement:up?'above':'below'};
}
export function bindViewportMenu(anchor,panel,{maxHeight=280,matchWidth=true,boundary=anchor,onDismiss=()=>{}}={}){
 const doc=anchor.ownerDocument,win=doc.defaultView;let opened=false,frame=0,listeners=null;
 if(typeof panel.showPopover==='function')panel.setAttribute('popover','manual');
 const close=()=>{if(!opened)return;opened=false;listeners?.abort();listeners=null;if(frame)win.cancelAnimationFrame(frame);frame=0;try{panel.hidePopover();}catch{}panel.hidden=true;};
 const dismiss=()=>{close();onDismiss();};
 const position=()=>{frame=0;if(!opened)return;if(!anchor.isConnected||!panel.isConnected){dismiss();return;}
  const a=anchor.getBoundingClientRect(),v=win.visualViewport,viewport={left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||win.innerWidth,height:v?.height||win.innerHeight};
  if(a.bottom<viewport.top||a.top>viewport.top+viewport.height||a.right<viewport.left||a.left>viewport.left+viewport.width){dismiss();return;}
  const desired=matchWidth?a.width:Math.max(a.width,220),width=Math.max(1,Math.min(desired,viewport.width-16));
  Object.assign(panel.style,{position:'fixed',inset:'auto',margin:'0',boxSizing:'border-box',minWidth:'0',minHeight:'0',width:width+'px',maxWidth:Math.max(1,viewport.width-16)+'px',height:'auto',overflow:'auto',overscrollBehavior:'contain',overflowWrap:'anywhere',zIndex:'2147483000'});
  const r=viewportMenuRect(a,viewport,panel.scrollHeight+Math.max(0,panel.offsetHeight-panel.clientHeight),desired,maxHeight);
  Object.assign(panel.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',maxHeight:r.maxHeight+'px'});panel.dataset.placement=r.placement;
 };
 const schedule=()=>{if(opened&&!frame)frame=win.requestAnimationFrame(position);};
 const open=()=>{panel.hidden=false;if(!opened){opened=true;listeners=new win.AbortController();const signal=listeners.signal;
  doc.addEventListener('pointerdown',e=>{if(!boundary.contains(e.target)&&!panel.contains(e.target))dismiss();},{capture:true,signal});
  doc.addEventListener('scroll',e=>{if(!panel.contains(e.target))schedule();},{capture:true,passive:true,signal});win.addEventListener('resize',schedule,{signal});win.visualViewport?.addEventListener('resize',schedule,{signal});win.visualViewport?.addEventListener('scroll',schedule,{signal});
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();anchor.focus?.({preventScroll:true});}},{signal});
  anchor.closest('dialog')?.addEventListener('close',dismiss,{once:true,signal});doc.addEventListener('om-before-dialog-render',dismiss,{once:true,signal});doc.addEventListener('om-access-context',dismiss,{once:true,signal});
  try{panel.showPopover();}catch{}
 }position();};
 return {open,close,position,dispose:close};
}
export function installViewportMenus(){
 if(typeof document==='undefined'||installViewportMenus.installed)return;installViewportMenus.installed=true;const menus=new WeakMap();
 document.addEventListener('toggle',event=>{const details=event.target;if(!details.matches?.('details.user-menu'))return;let menu=menus.get(details);if(!menu){const anchor=details.querySelector('summary'),panel=details.querySelector('.user-menu-panel');if(!anchor||!panel)return;menu=bindViewportMenu(anchor,panel,{matchWidth:false,maxHeight:480,onDismiss:()=>{details.open=false;}});menus.set(details,menu);}details.open?menu.open():menu.close();},true);
}
