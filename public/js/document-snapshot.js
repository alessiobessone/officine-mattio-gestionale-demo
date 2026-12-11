/** Responsabilità del modulo: fotografia immutabile dei soli ordini selezionati e dei rispettivi registri per i documenti.
 * Le righe non collegate alla selezione non partecipano al PDF; evita di copiarle in ogni stampa.
 * API principale: selectedDocumentSnapshot. Dipendenze e contratti: README.md.
 */
export function selectedDocumentSnapshot(records=[],materials=[],todos=[]){
 const ids=new Set(records.map(record=>record.id));
 return structuredClone({records,materials:materials.filter(row=>ids.has(row.order_id)),todos:todos.filter(row=>ids.has(row.order_id))});
}
