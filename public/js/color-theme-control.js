/** Responsabilità del modulo: Tema: preferenze di presentazione; modulo color-theme-control.
 * API principali: colorThemeControl.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
export function colorThemeControl(){
 const preference=globalThis.document?.documentElement?.dataset.themePreference||'system';
 return localizedHtml`<label class="color-theme-control"><span>Tema</span><select data-color-theme aria-label="Tema dell’interfaccia">${[['system','Sincronizzato'],['light','Sempre chiaro'],['dark','Sempre scuro']].map(([value,label])=>localizedHtml`<option value="${value}"${preference===value?' selected':''}>${labelHtml(label)}</option>`).join('')}</select></label>`;
}
