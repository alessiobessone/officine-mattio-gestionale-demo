/** Presentation controllers shared by order navigation and lazy section rendering. */
const controllers=new WeakMap();
export const hasSectionController=section=>controllers.has(section);
export function registerOrderSection(section,open){controllers.set(section,open);}
export function openOrderSection(section){
 const target=controllers.has(section)?section:section?.closest?.('.order-section');controllers.get(target)?.(true);
}

export function closeOrderSections(root){root?.querySelectorAll?.('.order-section').forEach(section=>controllers.get(section)?.(false));}

// Each entry into the simplified order starts at its work section.
export const orderSectionDefaultOpen=(section,compact=!!section?.closest?.('[data-order-compact],[data-order-compact-reader]'))=>compact&&section?.id==='order-section-status';
export function resetOrderSections(root){root?.querySelectorAll?.('.order-section').forEach(section=>controllers.get(section)?.(orderSectionDefaultOpen(section)));}
