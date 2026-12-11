/** Responsabilità del modulo: Supporto applicativo: section contrast.
 * API principali: contrastingText, applySectionContrast.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export function contrastingText(color){const rgb=/^#([0-9a-f]{6})$/i.exec(String(color).trim());if(!rgb)return '#ffffff';const channels=[0,2,4].map(i=>parseInt(rgb[1].slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const luminance=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;return (luminance+.05)/.05>=1.05/(luminance+.05)?'#000000':'#ffffff';}
export function applySectionContrast(root){if(typeof getComputedStyle!=='function')return;root.querySelectorAll('.order-section').forEach(section=>section.style.setProperty('--section-text',contrastingText(getComputedStyle(section).getPropertyValue('--section-ink'))));}
