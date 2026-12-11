/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-types.
 * API principali: orderTypeTone, orderTypeBadge, validTypeColor, orderTypeColor, orderTypeStyle.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {esc,normField} from './domain.js';
const norm=value=>normField('TIPO',value);
const tones={'BICI COMPLETA':0,'KIT TELAIO':1,'SOLO TELAIO':2,TELAIO:2,GARANZIA:3,COMPONENTI:4,ABBIGLIAMENTO:5,ABB:5,NOLEGGIO:6,RIVERNICIATURA:7,OFFICINA:8,FORCELLA:9,PAGAMENTO:10,PAGAMENTI:10,ALTRO:11};
export function orderTypeTone(type){const key=norm(type);if(!key)return 12;if(Object.hasOwn(tones,key))return tones[key];let hash=0;for(const char of key)hash=(hash*31+char.charCodeAt(0))>>>0;return hash%12;}
export const orderTypeBadge=(type,colors={})=>localizedHtml`<span style="${orderTypeStyle(type,colors)}" class="order-type-badge order-type-${orderTypeTone(type)}">${type?esc(String(type).toLocaleUpperCase('it')):labelHtml('Tipo non indicato')}</span>`;
const defaultColors=['#6d9d7b','#6e8fca','#9c7bbc','#cb8b68','#6e9ea3','#bd7898','#70a0c2','#93ad70','#a78670','#baa052','#929bc3','#9aa3ad','#bbbbbb'];
export const validTypeColor=color=>/^#[0-9a-f]{6}$/i.test(String(color||''));
export const orderTypeColor=(type,colors={})=>validTypeColor(colors?.[norm(type)])?colors[norm(type)].toLowerCase():defaultColors[orderTypeTone(type)];
function blend(color,toward,weight){const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));return '#'+rgb.map(c=>Math.round(c*(1-weight)+toward*weight).toString(16).padStart(2,'0')).join('');}
export function orderTypeStyle(type,colors={}){const c=colors?.[norm(type)];if(!validTypeColor(c))return '';return `--type-row:${blend(c,255,.92)};--type-tag:${blend(c,255,.76)};--type-ink:${blend(c,0,.68)};--type-edge:${blend(c,0,.12)}`;}
