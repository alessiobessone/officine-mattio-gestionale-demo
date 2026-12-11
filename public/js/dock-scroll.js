/** Responsabilità del modulo: Pannelli: posizione, focus e bozze; modulo dock-scroll.
 * API principali: captureDockScroll.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const versions=new WeakMap(),installed=new WeakSet(),saved=new WeakMap();
const selector='.todo-dock-content,.message-dock-inbox,[data-dock-list],.agent-thread-list,.agent-thread-detail,.conversation-table-wrap';
const anchorSelector='[data-todo-row],[data-thread-open],.agent-message[id]';
function scrollNodes(root){const nodes=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];if(root.closest('#todo-dock,#message-dock'))return [...new Set(nodes)];for(let el=root.parentElement;el;el=el.parentElement)if(el.scrollHeight>el.clientHeight&&typeof getComputedStyle==='function'&&/auto|scroll/.test(getComputedStyle(el).overflowY))nodes.push(el);const page=root.ownerDocument?.scrollingElement;if(page&&!root.closest('dialog'))nodes.push(page);return [...new Set(nodes)];}
function visibleAnchor(el,node,bounds){const r=el.getBoundingClientRect();let top=Math.max(0,bounds.top),bottom=Math.min(innerHeight,bounds.bottom);if(!r.height||r.bottom<=top||r.top>=bottom)return false;for(let parent=el.parentElement;parent&&parent!==node;parent=parent.parentElement){if(typeof getComputedStyle==='function'&&/auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowY)){const b=parent.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);if(r.bottom<=top||r.top>=bottom)return false;}}return bottom>top;}
function anchorKey(el){if(el.dataset.todoRow)return '[data-todo-row="'+CSS.escape(el.dataset.todoRow)+'"]';if(el.dataset.threadOpen)return '[data-thread-open="'+CSS.escape(el.dataset.threadOpen)+'"]';return el.id?'#'+CSS.escape(el.id):'';}
export function captureDockScroll(root){
 if(!root?.querySelectorAll||typeof root.getClientRects!=='function')return()=>{};
 if(!installed.has(root)){installed.add(root);for(const name of ['wheel','touchstart','touchmove','pointerdown','keydown'])root.addEventListener(name,()=>versions.set(root,(versions.get(root)||0)+1),{passive:true});}
 const page=root.ownerDocument?.scrollingElement,nodes=scrollNodes(root),visible=!!root.getClientRects().length;
 const snapshots=visible?nodes.map((node,index)=>{const viewport=node===page,bounds=viewport?{top:0,bottom:innerHeight}:node.getBoundingClientRect(),scope=node.contains(root)?root:node;const anchors=[...scope.querySelectorAll(anchorSelector)].filter(el=>{return visibleAnchor(el,node,bounds);}).slice(0,8).map(el=>({key:anchorKey(el),offset:el.getBoundingClientRect().top-bounds.top}));return{node,index,top:node.scrollTop,left:node.scrollLeft,anchors};}):(saved.get(root)||[]);
 if(visible)saved.set(root,snapshots);
 return()=>{const revision=(versions.get(root)||0)+1;versions.set(root,revision);const restore=()=>{if(!root.getClientRects().length)return;const current=scrollNodes(root);for(const item of snapshots){const node=item.node.isConnected?item.node:current[item.index];if(!node?.isConnected)continue;node.scrollTop=item.top;node.scrollLeft=item.left;const scope=node.contains(root)?root:node,bounds=node===page?{top:0}:node.getBoundingClientRect();for(const anchor of item.anchors){const el=scope.querySelector(anchor.key);if(el?.getClientRects().length){node.scrollTop+=el.getBoundingClientRect().top-bounds.top-anchor.offset;break;}}}};restore();globalThis.requestAnimationFrame?.(()=>{if(root.isConnected&&versions.get(root)===revision)restore();});};
}
