/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-export.
 * API principali: buildAnalyticsExport.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const moduleUrl=source=>{const bytes=new TextEncoder().encode(source);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return 'data:text/javascript;base64,'+btoa(binary);};
const replaceImport=(source,path,url)=>source.replaceAll("'"+path+"'",JSON.stringify(url));
/** Self-contained authorized dashboard snapshot, including its interface language. */
export function buildAnalyticsExport({html,css,engine,search,i18n,catalog,charts,echarts,pdf='',pdfLib='',dataset,language,hash=''}){
 const catalogUrl=moduleUrl(catalog),i18nUrl=moduleUrl(replaceImport(i18n,'./i18n-catalog.js',catalogUrl));
 const chartUrl=moduleUrl(replaceImport(charts,'./i18n.js',i18nUrl));
 engine=engine.replace(/^import .*?from ['"]\.\/analytics-export\.js['"];?\s*$/m,'');
 engine=replaceImport(replaceImport(replaceImport(engine,'./i18n.js',i18nUrl),'./text-search.js',moduleUrl(search)),'./analytics-i18n.js',chartUrl);
 engine=replaceImport(engine,'./analytics-chart-pdf.js',moduleUrl(pdf));
 const data=JSON.stringify(dataset).replace(/</g,'\\u003c');
 engine=engine.replace('const DB = null;',()=> 'const DB = '+data+';\ntry{if(!location.hash)history.replaceState(null,"",'+JSON.stringify(hash)+');}catch{}');
 engine=engine.replace('installLanguages({syncStorage:false});','installLanguages({syncStorage:false});setLanguage('+JSON.stringify(language)+',{persist:false});');
 const safe=source=>source.replace(/<\/script/gi,'<\\/script');
 return html.replace('<link rel="stylesheet" href="/analytics.css">',()=> '<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>')
 .replace('<script src="/vendor/echarts-5.5.0.min.js"></script>',()=> '<script>'+safe(echarts)+'</script><script>'+safe(pdfLib)+'</script>')
 .replace('<script type="module" src="/js/analytics-engine.js"></script>',()=> '<script type="module" src="'+moduleUrl(engine)+'"></script>');
}
