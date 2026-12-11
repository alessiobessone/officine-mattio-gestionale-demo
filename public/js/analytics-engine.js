/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-engine.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {bindStaticInterface,getLanguage,installLanguages,labelHtml,localizedHtml,setInterfaceText,setLanguage,setUiAttribute,setUiText,sourceText,translate,uiMarkup,uiText} from './i18n.js';
import {buildAnalyticsExport}from './analytics-export.js';
import {analyticsCategoryLabel,localizeAnalyticsOption}from './analytics-i18n.js';
import {searchMatches,normalizePastedSearch} from './text-search.js';
import {createAnalyticsChartPdf,loadAnalyticsPdfLibrary} from './analytics-chart-pdf.js';
installLanguages({syncStorage:false});bindStaticInterface(document.body);setUiText(document.querySelector('title'),'Officine Mattio — Cruscotto ordini');
const DB = null;
let ROWS = [], META = {anni:[],tipi:[],agenti:[],mesi_ordinati:[],comp:[],range:'',generato:''};

// ---- Bootstrap: se i dati sono già incorporati nella pagina (file statico, o
// export offline) parte tutto subito. Se invece la pagina è stata servita "leggera"
// da Apps Script (senza dati embedded, per non far scadere la connessione su una
// risposta enorme) li richiede in un secondo momento via google.script.run, con
// un indicatore di caricamento nel frattempo. ----
// Lo stato montaggio è conoscibile soltanto per gli ordini con telaio.
// La classificazione usa soltanto tipo ordine, telaio e STATO TELAIO.
function statoOperativo(r){
  const stato=String(r.st||'').trim().toUpperCase();
  if(!['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'].includes(String(r.t||'').trim().toUpperCase()) || !r.tel || !stato || ['(VUOTO)','N/D'].includes(stato))return 'non classificabile';
  return stato==='VL) CONCLUSO'?'concluso':'attivo';
}
function ordineAttivo(r){return statoOperativo(r)==='attivo';}
function ordineConcluso(r){return statoOperativo(r)==='concluso';}

function avviaApp(dataset){
const SOURCE_ROWS = dataset.rows.map(r=>Object.assign({},r,{od:r.dataOrdineValida===false?'':r.d,cd:ordineConcluso(r)?(r.dc||''):''}));
const SOURCE_META = dataset.meta;
const ORDER_ROWS = SOURCE_ROWS.filter(r=>r.dataOrdineValida!==false);
const COMPLETION_ROWS = SOURCE_ROWS.filter(r=>
  ['SOLO TELAIO','KIT TELAIO','BICI COMPLETA'].includes(r.t) && ordineConcluso(r) && r.dc
).map(r=>{
  const p=r.dc.split('/').map(Number);
  return Object.assign({},r,{d:r.dc,y:p[2],m:p[1],ym:p[2]+'-'+String(p[1]).padStart(2,'0')});
});
ROWS = ORDER_ROWS; META = SOURCE_META;

// palette
const PAL = ['#7943CE','#007FA8','#D88A00','#00935C','#C5358C','#009E99','#D95D23','#5466B9','#2476D4','#D54570','#238F6D'];
const INK='#16181B', SOFT='#5B6167', LINE='#ECEAE3';
const FBASE={fontFamily:'Inter'}, FMONO='IBM Plex Mono';

// state
let F = { anno:'all', tipo:[], agente:[], vendita:[], da:0, a:0, telaio:true, conImporto:false, comp:{}, modelli:[], statoTelaio:[], gruppo:[],  cumMese:false, cumMod:false, cumAg:false,
  granMese:'mese', granMod:'mese', granAg:'mese', onlyCurYear:false, cmpYoY:false, perCompletamento:false };
const COMPIDX = {}; META.comp.forEach((c,i)=>COMPIDX[c.key]=i);
let CUR_YEAR = META.anni.length? Math.max.apply(null, META.anni) : null;
let PREV_YEAR = CUR_YEAR!=null ? CUR_YEAR-1 : null;
let HAS_PREV_YEAR = PREV_YEAR!=null && META.anni.indexOf(PREV_YEAR)!==-1;
const charts = {};

// ---------- meta / ruler ----------
setInterfaceText(document.getElementById('mRange'),META.range);
setInterfaceText(document.getElementById('mGen'),META.generato);
setInterfaceText(document.getElementById('mTot'),ROWS.length.toLocaleString('it-IT'));
(function(){ // ruler ticks
  const r=document.getElementById('ruler'); const N=60;
  for(let i=0;i<=N;i++){ const t=document.createElement('i'); const maj=(i%5===0);
    t.className=maj?'maj':''; t.style.left=(i/N*100)+'%'; t.style.height=maj?'10px':'6px'; r.appendChild(t);}
})();

// ---------- filters UI ----------
const segAnno=document.getElementById('segAnno');
if(META.anni.length<2){ segAnno.parentElement.style.display='none'; }
[['all','Tutti']].concat(META.anni.map(y=>[String(y),String(y)])).forEach(([v,l])=>{
  const b=document.createElement('button'); setUiText(b,l); b.dataset.v=v;
  if(v==='all')b.classList.add('on');
  b.onclick=()=>{F.anno=v;[...segAnno.children].forEach(x=>x.classList.toggle('on',x.dataset.v===v));update();};
  segAnno.appendChild(b);
});

// Anno in corso / Confronto A-P
const btnCurYear=document.getElementById('btnCurYear');
const btnYoY=document.getElementById('btnYoY');
function syncYearControlsState(){
  const disabled = F.cmpYoY;
  [segAnno, btnCurYear].forEach(el=>{ el.style.opacity = disabled? .4 : 1; el.style.pointerEvents = disabled? 'none' : 'auto'; });
  document.getElementById('dtDa').disabled = disabled;
  document.getElementById('dtA').disabled = disabled;
  setUiAttribute(btnYoY,"title",(HAS_PREV_YEAR?uiText([""]):uiText(["Nel filtro attuale non ci sono dati dell'anno precedente"])));
}
if(!HAS_PREV_YEAR){ btnYoY.disabled = true; btnYoY.style.opacity=.4; setUiAttribute(btnYoY,"title",uiText(["Nessun anno precedente disponibile nei dati"])); }
btnCurYear.onclick=()=>{
  F.onlyCurYear=!F.onlyCurYear; btnCurYear.classList.toggle('on',F.onlyCurYear); update();
};
btnYoY.onclick=()=>{
  if(btnYoY.disabled) return;
  F.cmpYoY=!F.cmpYoY; btnYoY.classList.toggle('on',F.cmpYoY); syncYearControlsState(); update();
};
syncYearControlsState();
const dtDa=document.getElementById('dtDa'), dtA=document.getElementById('dtA');
(function(){ const keys=ROWS.map(r=>dnum(r.d)).filter(x=>x>0);
  if(keys.length){ const k2i=k=>{k=String(k);return k.slice(0,4)+'-'+k.slice(4,6)+'-'+k.slice(6,8);};
    const mn=k2i(Math.min(...keys)), mx=k2i(Math.max(...keys));
    dtDa.min=dtA.min=mn; dtDa.max=dtA.max=mx; } })();
dtDa.onchange=()=>{F.da=dtDa.value?+dtDa.value.replace(/-/g,''):0; update();};
dtA.onchange=()=>{F.a=dtA.value?+dtA.value.replace(/-/g,''):0; update();};
let lastRows=[];
function makeMiniToggle(id, flagName){
  const wrap=document.getElementById(id); if(!wrap) return;
  wrap.querySelectorAll('button').forEach(b=>{
    b.onclick=()=>{ F[flagName]=(b.dataset.v==='cum');
      wrap.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      update();
    };
  });
}
makeMiniToggle('segCumMese','cumMese');
makeMiniToggle('segCumMod','cumMod');
makeMiniToggle('segCumAg','cumAg');
function makeGranToggle(id, flagName){
  const wrap=document.getElementById(id); if(!wrap) return;
  wrap.querySelectorAll('button').forEach(b=>{
    b.onclick=()=>{ F[flagName]=b.dataset.v;
      wrap.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      update();
    };
  });
}
makeGranToggle('segGranMese','granMese');
makeGranToggle('segGranMod','granMod');
makeGranToggle('segGranAg','granAg');

// toggle telaio
const btnTelaio=document.getElementById('btnTelaio');
btnTelaio.onclick=()=>{F.telaio=!F.telaio; btnTelaio.classList.toggle('on',F.telaio); update();};
const btnImporto=document.getElementById('btnImporto');
btnImporto.onclick=()=>{F.conImporto=!F.conImporto; btnImporto.classList.toggle('on',F.conImporto); update();};
// pannello componenti
const btnComp=document.getElementById('btnComp');
btnComp.onclick=()=>{document.getElementById('compwrap').classList.toggle('show');};

// conta valori distinti su un accessor
function tally(getter){const m={};ROWS.forEach(r=>{const v=getter(r);if(v&&v!=='(vuoto)')m[v]=(m[v]||0)+1;});
  return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0],'it',{numeric:true,sensitivity:'base'})).map(([v,n])=>({v,n}));}

// menu multi-selezione riutilizzabile
const MS_ALL=[];
function makeMS(label, options, onChange, full,semantic=false){
  const sel=new Set();
  const root=document.createElement('div'); root.className='ms'+(full?' full':'');
  const btn=document.createElement('button'); btn.type='button'; btn.className='ms-btn empty';
  const cap=document.createElement('span'); setUiText(cap,label);
  const cnt=document.createElement('span'); cnt.className='cnt'; cnt.style.display='none';
  const car=document.createElement('span'); car.className='car'; car.innerHTML='&#9662;';
  btn.appendChild(cap); btn.appendChild(cnt); btn.appendChild(car);
  const pop=document.createElement('div'); pop.className='ms-pop';
  const search=document.createElement('input'); search.className='ms-search'; setUiAttribute(search,"placeholder",uiText(["cerca…"]));
  const acts=document.createElement('div'); acts.className='ms-acts';
  const bAll=document.createElement('button'); bAll.type='button'; setInterfaceText(bAll,uiText(["tutti (filtrati)"]));
  const bNone=document.createElement('button'); bNone.type='button'; setInterfaceText(bNone,uiText(["nessuno"]));
  acts.appendChild(bAll); acts.appendChild(bNone);
  const list=document.createElement('div'); list.className='ms-list';
  pop.appendChild(search); pop.appendChild(acts); pop.appendChild(list);
  root.appendChild(btn); root.appendChild(pop);
  function refreshBtn(){ if(sel.size){btn.classList.remove('empty');cnt.style.display='';setInterfaceText(cnt,sel.size);}
    else{btn.classList.add('empty');cnt.style.display='none';} }
  function renderList(){
    const q=search.value.trim().toUpperCase(); list.innerHTML='';
    options.forEach(o=>{ if(!searchMatches(q,[o.v,semantic?translate(o.v):''])) return;
      const row=document.createElement('label'); row.className='ms-opt'+(o.n===0&&!sel.has(o.v)?' zero':'');
      const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=sel.has(o.v);
      cb.onchange=()=>{ if(cb.checked)sel.add(o.v); else sel.delete(o.v); refreshBtn(); onChange([...sel]); };
      const t=document.createElement('span'); if(semantic)setUiText(t,o.v);else setInterfaceText(t,o.v);
      const n=document.createElement('span'); n.className='n'; setInterfaceText(n,o.n);
      row.appendChild(cb); row.appendChild(t); row.appendChild(n); list.appendChild(row);
    });
  }
  function setCounts(countsMap){
    options=options.map(o=>({v:o.v, n:(countsMap[o.v]||0)}));
    if(pop.classList.contains('open')) renderList();
  }
  btn.onclick=(e)=>{ e.stopPropagation(); const open=pop.classList.contains('open');
    document.querySelectorAll('.ms-pop.open').forEach(p=>p.classList.remove('open'));
    if(!open){ pop.classList.add('open'); renderList(); search.value=''; search.focus(); } };
  pop.onclick=e=>e.stopPropagation();
  search.oninput=renderList;
  search.addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text');if(!raw||!/[\r\n\t]/.test(raw))return;event.preventDefault();const a=search.selectionStart??search.value.length,b=search.selectionEnd??a;search.value=search.value.slice(0,a)+normalizePastedSearch(raw)+search.value.slice(b);renderList();});
  bAll.onclick=()=>{ const q=search.value.trim().toUpperCase();
    options.forEach(o=>{ if(searchMatches(q,[o.v,semantic?translate(o.v):''])) sel.add(o.v); }); refreshBtn(); renderList(); onChange([...sel]); };
  bNone.onclick=()=>{ sel.clear(); refreshBtn(); renderList(); onChange([...sel]); };
  const api={el:root,setSelection:values=>{sel.clear();for(const value of values)if(options.some(o=>o.v===value))sel.add(value);refreshBtn();}, clear:()=>{sel.clear(); refreshBtn();}, setCounts:setCounts};
  MS_ALL.push(api); return api;
}
document.addEventListener('click',()=>{document.querySelectorAll('.ms-pop.open').forEach(p=>p.classList.remove('open'));});

// Modello (multi) nel filtro in alto
const msModello=makeMS('tutti', tally(r=>r.mo), vals=>{F.modelli=vals; update();});
document.getElementById('slotModello').appendChild(msModello.el);
const msTipo=makeMS('tutti', tally(r=>r.t), vals=>{F.tipo=vals; update();},false,true);
document.getElementById('slotTipo').appendChild(msTipo.el);
const msAgente=makeMS('tutti', tally(r=>r.ag), vals=>{F.agente=vals; update();});
document.getElementById('slotAgente').appendChild(msAgente.el);
const saleChoices=['SI','NO','BICI TEST','BICI EXPO','GARANZIA','Non indicato'];
const msVenduta=makeMS('tutti',saleChoices.map(v=>({v,n:ROWS.filter(r=>r.vendita===v).length})),vals=>{F.vendita=vals;update();},false,true);
document.getElementById('slotVenduta').appendChild(msVenduta.el);
const msStatoTelaio=makeMS('tutti', tally(r=>r.st), vals=>{F.statoTelaio=vals; update();},false,true);
document.getElementById('slotStatoTelaio').appendChild(msStatoTelaio.el);

// componenti (multi)
const compgrid=document.getElementById('compgrid');
let msGruppo;
(function(){
  const wrap=document.createElement('div'); wrap.className='cf';
  const lab=document.createElement('label'); setInterfaceText(lab,uiText(["Gruppo"]));
  msGruppo=makeMS('tutti', tally(r=>r.gr), vals=>{ F.gruppo=vals; update(); }, true);
  wrap.appendChild(lab); wrap.appendChild(msGruppo.el); compgrid.appendChild(wrap);
})();
const compMSList=[];
META.comp.forEach((c,i)=>{
  const wrap=document.createElement('div'); wrap.className='cf';
  const lab=document.createElement('label'); setUiText(lab,c.label);
  const ms=makeMS('tutte', tally(r=>r.cmp[i]), vals=>{ if(vals.length)F.comp[c.key]=vals; else delete F.comp[c.key]; update(); }, true);
  wrap.appendChild(lab); wrap.appendChild(ms.el); compgrid.appendChild(wrap);
  compMSList.push({key:c.key, idx:i, ms:ms});
});
document.getElementById('btnReset').onclick=()=>{
  chartSelections=[];
  F={anno:'all',tipo:[],agente:[],vendita:[],da:0,a:0,telaio:true,conImporto:false,comp:{},modelli:[],statoTelaio:[],gruppo:[], cumMese:false,cumMod:false,cumAg:false,granMese:'mese',granMod:'mese',granAg:'mese',onlyCurYear:false,cmpYoY:false, perCompletamento:false};
  [...segAnno.children].forEach(x=>x.classList.toggle('on',x.dataset.v==='all'));
  btnCurYear.classList.remove('on'); btnYoY.classList.remove('on'); syncYearControlsState();
  dtDa.value=''; dtA.value='';
  ['segCumMese','segCumMod','segCumAg'].forEach(id=>{
    document.querySelectorAll('#'+id+' button').forEach(x=>x.classList.toggle('on',x.dataset.v==='per'));
  });
  ['segGranMese','segGranMod','segGranAg'].forEach(id=>{
    document.querySelectorAll('#'+id+' button').forEach(x=>x.classList.toggle('on',x.dataset.v==='mese'));
  });
  document.getElementById('btnTelaio').classList.add('on');
  document.getElementById('btnImporto').classList.remove('on');
  MS_ALL.forEach(m=>m.clear());
  update();
};

// Cambia soltanto la base temporale; conserva i filtri scelti dall'utente.
let appliedCompletionMode = null;
function syncDateMode(){
  if(appliedCompletionMode===F.perCompletamento) return;
  appliedCompletionMode=F.perCompletamento;
  ROWS=F.perCompletamento?COMPLETION_ROWS:ORDER_ROWS;
  const anni=[...new Set(ROWS.map(r=>r.y))].sort((a,b)=>a-b);
  const mesi=[...new Set(ROWS.map(r=>r.ym))].sort();
  const dates=ROWS.map(r=>dnum(r.d)).filter(Boolean).sort((a,b)=>a-b);
  const asISO=k=>String(k).slice(0,4)+'-'+String(k).slice(4,6)+'-'+String(k).slice(6,8);
  const asDisplay=k=>String(k).slice(6,8)+'/'+String(k).slice(4,6)+'/'+String(k).slice(0,4);
  META=Object.assign({},SOURCE_META,{anni:anni,mesi_ordinati:mesi,
    range:dates.length?asDisplay(dates[0])+' – '+asDisplay(dates[dates.length-1]):'—'});
  CUR_YEAR=anni.length?anni[anni.length-1]:null;
  PREV_YEAR=CUR_YEAR!=null?CUR_YEAR-1:null;
  HAS_PREV_YEAR=anni.includes(PREV_YEAR);
  btnYoY.disabled=!HAS_PREV_YEAR; btnYoY.style.opacity=HAS_PREV_YEAR?'':'.4';
  if(!HAS_PREV_YEAR) F.cmpYoY=false;
  btnYoY.classList.toggle('on',F.cmpYoY);
  segAnno.innerHTML='';
  segAnno.parentElement.style.display=anni.length<2?'none':'';
  if(F.anno!=='all' && !anni.includes(+F.anno)) F.anno='all';
  [['all','Tutti']].concat(anni.map(y=>[String(y),String(y)])).forEach(([v,l])=>{
    const b=document.createElement('button');setUiText(b,l);b.dataset.v=v;
    b.classList.toggle('on',F.anno===v);
    b.onclick=()=>{F.anno=v;[...segAnno.children].forEach(x=>x.classList.toggle('on',x.dataset.v===v));update();};
    segAnno.appendChild(b);
  });
  dtDa.min=dtA.min=dates.length?asISO(dates[0]):'';
  dtDa.max=dtA.max=dates.length?asISO(dates[dates.length-1]):'';
  setInterfaceText(document.getElementById('mRange'),META.range);
  setInterfaceText(document.getElementById('mTot'),fmt(ROWS.length));
  document.getElementById('chkCompletamento').checked=F.perCompletamento;
  document.getElementById('completionLabel').classList.toggle('on',F.perCompletamento);
  setInterfaceText(document.getElementById('dateModeNote'),(F.perCompletamento?uiText(["Data di completamento = ULTIMA AZIONE · SOLO TELAIO, KIT TELAIO e BICI COMPLETA · STATO TELAIO: VL) CONCLUSO. Esclusi i record senza data valida. Restano applicati gli altri filtri."]):uiText(["Periodo, grafici e tabella per data ordine."])));
  // Data ordine e data completamento restano distinte in entrambe le modalità.
  syncYearControlsState();
}
document.getElementById('chkCompletamento').onchange=e=>{F.perCompletamento=e.target.checked;update();};

// ---------- helpers ----------
function filteredCore(skipField, ignoreDateRange, ignoreYear){
  const compKeys=Object.keys(F.comp);
  return ROWS.filter(r=>{
    if(F.telaio && !r.tel) return false;
    if(F.conImporto && !(r.im>0)) return false;
    if(!ignoreYear && skipField!=='anno' && F.anno!=='all' && String(r.y)!==F.anno) return false;
    if(skipField!=='anno' && !F.cmpYoY && F.onlyCurYear && CUR_YEAR!=null && r.y!==CUR_YEAR) return false;
    if(!ignoreDateRange && (F.da || F.a)){ const dk=dnum(r.d); if(F.da && dk<F.da) return false; if(F.a && dk>F.a) return false; }
    if(skipField!=='tipo' && F.tipo.length && F.tipo.indexOf(r.t)===-1) return false;
    if(skipField!=='vendita' && F.vendita.length && !F.vendita.includes(r.vendita)) return false;
    if(skipField!=='agente' && F.agente.length && F.agente.indexOf(r.ag)===-1) return false;
    if(skipField!=='modelli' && F.modelli.length && F.modelli.indexOf(r.mo)===-1) return false;
    if(skipField!=='statoTelaio' && F.statoTelaio.length && F.statoTelaio.indexOf(r.st)===-1) return false;
    if(skipField!=='gruppo' && F.gruppo.length && F.gruppo.indexOf(r.gr)===-1) return false;
    for(const k of compKeys){ if(skipField==='comp:'+k) continue;
      const arr=F.comp[k]; if(arr.length && arr.indexOf(r.cmp[COMPIDX[k]])===-1) return false; }
    return true;
  });
}
function filtered(){ return filteredCore(null); }
function yoyBase(){
  if(!F.cmpYoY || !HAS_PREV_YEAR) return null;
  const base = filteredCore('anno', true);
  return { cur: base.filter(r=>r.y===CUR_YEAR), prev: base.filter(r=>r.y===PREV_YEAR) };
}
function yoy(){
  const base=yoyBase();
  if(!base || captureChartViews)return base;
  return {cur:applyChartSelection(base.cur),prev:applyChartSelection(base.prev)};
}
function countsOf(rows, getter){ const m={}; rows.forEach(r=>{const v=getter(r); if(v&&v!=='(vuoto)') m[v]=(m[v]||0)+1;}); return m; }
function countBy(rows,key){
  const m={}; rows.forEach(r=>{const k=r[key]||'(vuoto)'; m[k]=(m[k]||0)+1;});
  return Object.entries(m).sort((a,b)=>b[1]-a[1]);
}
function fmt(n){return n.toLocaleString('it-IT');}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function accBy(flag,arr){ if(!flag) return arr; let s=0; return arr.map(v=>s+=v); }

// ---------- KPI ----------
function renderKPI(rows){
  const tot=rows.length;
  const biciKit=rows.filter(r=>r.t==='BICI COMPLETA'||r.t==='KIT TELAIO'||r.t==='SOLO TELAIO').length;
  const attivi=rows.filter(ordineAttivo).length;
  const concl=rows.filter(ordineConcluso).length;
  const pctConcl= tot? Math.round(concl/tot*100):0;
  const manca=rows.filter(r=>r.man).length;
  const etaArr=rows.filter(r=>ordineAttivo(r) && r.gi!=null).map(r=>r.gi);
  const etaMed= etaArr.length? Math.round(etaArr.reduce((a,b)=>a+b,0)/etaArr.length):0;
  // obiettivo: 4 bici/kit per giorno lavorativo nel periodo effettivo dei dati filtrati
  const Bk=timeBuckets(rows);
  const target=targetSeries(Bk).reduce((a,b)=>a+b,0);
  const pctT = target? Math.round(biciKit/target*100) : 0;
  const cards=[
    {lab:uiText(["Ordini in vista"]),num:fmt(tot),sub:uiText(["totale filtrato"])},
    {lab:uiText(["Bici + kit + telaio"]),num:fmt(biciKit),sub: (tot?uiText(["","% del totale"],(Math.round(biciKit/tot*100))):uiText([""]))},
    {lab:uiText(["Vs obiettivo 4/gg"]),num:(target?pctT+'%':'\u2014'),sub: (target?uiText([""," su "," attesi"],(fmt(biciKit)),fmt(target)):uiText([""])),accent:pctT>0&&pctT<100},
    {lab:uiText(["Attivi con telaio"]),num:fmt(attivi),sub:uiText(["stato telaio non concluso · "," non classificabili"],fmt(rows.filter(r=>statoOperativo(r)==='non classificabile').length))},
    {lab:uiText(["Con mat. mancante"]),num:fmt(manca),sub: (tot?uiText(["","% del totale"],(Math.round(manca/tot*100))):uiText([""]))},
    {lab:uiText(["Età media attivi"]),num:uiText([""," gg"],(etaMed)),sub:uiText(["dall'apertura"])}
  ];
  document.getElementById('kpis').innerHTML=cards.map(c=>
    localizedHtml`<div class="kpi${c.accent?' accent':''}"><div class="lab">${labelHtml(c.lab)}</div>
     <div class="num">${labelHtml(c.num)}</div><div class="sub">${labelHtml(c.sub||'')}</div></div>`).join('');
}

// ---------- chart base ----------
function baseGrid(l){return {left:l||8,right:14,top:12,bottom:8,containLabel:true};}
function tip(){return {trigger:'item',backgroundColor:'#16181B',borderWidth:0,
  textStyle:{color:'#fff',fontFamily:'Inter',fontSize:12},confine:true};}
function axisTip(){return Object.assign(tip(),{trigger:'axis',axisPointer:{type:'shadow'}});}

function hbar(el,pairs,color,max){
  pairs=pairs.slice(0,max||12).reverse();
  charts[el].setOption({
    grid:baseGrid(), tooltip:axisTip(),
    xAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},
      splitLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
    yAxis:{type:'category',data:pairs.map(p=>p[0]),axisLine:{show:false},axisTick:{show:false},
      axisLabel:{color:INK,fontFamily:'Inter',fontSize:12,width:150,overflow:'truncate'}},
    series:[{type:'bar',data:pairs.map(p=>p[1]),barWidth:'62%',
      itemStyle:{color:color||PAL[1],borderRadius:[0,4,4,0]},
      label:{show:true,position:'right',color:SOFT,fontFamily:FMONO,fontSize:11}}]
  },true);
}
function donut(el,pairs,max){
  let top=pairs.slice(0,max||8);
  const rest=pairs.slice(max||8).reduce((a,p)=>a+p[1],0);
  if(rest>0) top=top.concat([['Altri',rest]]);
  charts[el].setOption({
    tooltip:Object.assign(tip(),{formatter:p=>localizedHtml`${p.name}<br><b>${fmt(p.value)}</b> · ${p.percent}%`}),
    legend:{type:'scroll',orient:'vertical',right:0,top:'center',itemWidth:9,itemHeight:9,
      textStyle:{color:INK,fontFamily:'Inter',fontSize:11},pageIconColor:SOFT},
    series:[{type:'pie',radius:['50%','76%'],center:['33%','50%'],avoidLabelOverlap:true,
      itemStyle:{borderColor:'#fff',borderWidth:2},label:{show:false},
      data:top.map((p,i)=>({name:p[0],value:p[1],filterMembers:(rest>0 && i===top.length-1)?pairs.slice(max||8).map(x=>x[0]):[p[0]],itemStyle:{color:PAL[i%PAL.length]}}))}]
  },true);
}
// Variante comparativa (Anno in corso vs Anno precedente): barre orizzontali affiancate.
// Sostituisce sia hbar sia donut quando il confronto A/P è attivo.
function hbarCompare(el, curPairs, prevPairs, max){
  const m=max||12;
  const curMap={}; curPairs.forEach(p=>curMap[p[0]]=p[1]);
  const prevMap={}; prevPairs.forEach(p=>prevMap[p[0]]=p[1]);
  const keys=[...new Set([...curPairs.map(p=>p[0]), ...prevPairs.map(p=>p[0])])]
    .sort((a,b)=>(curMap[b]||0)-(curMap[a]||0)).slice(0,m).reverse();
  charts[el].setOption({
    grid:baseGrid(), tooltip:axisTip(),
    legend:{top:0,right:0,data:['Anno in corso ('+CUR_YEAR+')','Anno precedente ('+PREV_YEAR+')'],
      itemWidth:12,itemHeight:8,textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
    xAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},
      splitLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
    yAxis:{type:'category',data:keys,axisLine:{show:false},axisTick:{show:false},
      axisLabel:{color:INK,fontFamily:'Inter',fontSize:12,width:150,overflow:'truncate'}},
    series:[
      {name:'Anno in corso ('+CUR_YEAR+')',type:'bar',data:keys.map(k=>curMap[k]||0),barWidth:'34%',
        itemStyle:{color:PAL[0],borderRadius:[0,4,4,0]}},
      {name:'Anno precedente ('+PREV_YEAR+')',type:'bar',data:keys.map(k=>prevMap[k]||0),barWidth:'34%',
        itemStyle:{color:'#C7C3B8',borderRadius:[0,4,4,0]}}
    ]
  },true);
}

// ---------- charts ----------
function mesiRange(rows){
  const pres=[...new Set(rows.map(r=>r.ym))].filter(Boolean).sort();
  if(!pres.length) return F.perCompletamento ? [] : META.mesi_ordinati.slice();
  const a=pres[0].split('-').map(Number), b=pres[pres.length-1].split('-').map(Number);
  const out=[]; let y=a[0], m=a[1];
  while(y<b[0] || (y===b[0] && m<=b[1])){ out.push(y+'-'+String(m).padStart(2,'0')); m++; if(m>12){m=1;y++;} }
  return out;
}
function toDateNum_(k){ k=String(k); return new Date(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6,8)); }
function padN_(n){ return String(n).padStart(2,'0'); }
function weekKeyOf_(dateStr){
  const p=(dateStr||'').split('/'); if(p.length!==3) return '';
  const dt=new Date(+p[2],+p[1]-1,+p[0]);
  const dow=(dt.getDay()+6)%7; dt.setDate(dt.getDate()-dow); // lunedì della settimana
  return padN_(dt.getDate())+'/'+padN_(dt.getMonth()+1)+'/'+dt.getFullYear();
}
function weekBuckets_(rows){
  let lo=Infinity,hi=-Infinity;
  rows.forEach(r=>{ const k=dnum(r.d); if(k>0){ if(k<lo)lo=k; if(k>hi)hi=k; } });
  if(lo===Infinity) return {mode:'week', labels:[], keyOf:r=>weekKeyOf_(r.d), fmt:v=>v.slice(0,5)};
  let d=toDateNum_(lo); const dow=(d.getDay()+6)%7; d.setDate(d.getDate()-dow);
  const end=toDateNum_(hi);
  const labels=[];
  while(d<=end){ labels.push(padN_(d.getDate())+'/'+padN_(d.getMonth()+1)+'/'+d.getFullYear()); d.setDate(d.getDate()+7); }
  return {mode:'week', labels:labels, keyOf:r=>weekKeyOf_(r.d), fmt:v=>v.slice(0,5)};
}
function timeBuckets(rows, gran){
  if(gran==='settimana') return weekBuckets_(rows);
  const mesi=mesiRange(rows);
  if(mesi.length<=1){
    let lo=Infinity,hi=-Infinity;
    rows.forEach(r=>{const k=dnum(r.d); if(k>0){ if(k<lo)lo=k; if(k>hi)hi=k; }});
    if(lo!==Infinity){
      const labels=[]; let d=toDateNum_(lo), end=toDateNum_(hi);
      while(d<=end){ labels.push(padN_(d.getDate())+'/'+padN_(d.getMonth()+1)+'/'+d.getFullYear()); d.setDate(d.getDate()+1); }
      return {mode:'day', labels:labels, keyOf:r=>r.d, fmt:v=>v.slice(0,5)};
    }
  }
  return {mode:'month', labels:mesi, keyOf:r=>r.ym, fmt:v=>v.slice(2)};
}
function targetSeries(B){
  if(B.mode==='day'){
    return B.labels.map(lab=>{ const [dd,mm,yy]=lab.split('/').map(Number);
      const dow=new Date(yy,mm-1,dd).getDay(); return (dow>=1&&dow<=5)?4:0; });
  }
  if(B.mode==='week'){
    return B.labels.map(()=> 5*4); // 5 giorni lavorativi per settimana intera
  }
  return B.labels.map(ym=>{ const [y,m]=ym.split('-').map(Number);
    let wd=0; const last=new Date(y,m,0).getDate();
    for(let d=1;d<=last;d++){ const dow=new Date(y,m-1,d).getDay(); if(dow>=1&&dow<=5) wd++; }
    return wd*4; });
}
function renderCharts(rows){
  const YOY = yoy();
  const MESI_IT = ['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];
  const disabledGran = !!YOY;
  ['segGranMese','segGranMod','segGranAg'].forEach(id=>{
    const el=document.getElementById(id); if(el){ el.style.opacity=disabledGran?.4:1; el.style.pointerEvents=disabledGran?'none':'auto'; }
  });

  // ==================== Andamento mensile ====================
  if(YOY){
    const curM={}, prevM={}, curBK={}, prevBK={};
    for(let mm=1; mm<=12; mm++){ curM[mm]=0; prevM[mm]=0; curBK[mm]=0; prevBK[mm]=0; }
    YOY.cur.forEach(r=>{ curM[r.m]++; if(r.t==='BICI COMPLETA'||r.t==='KIT TELAIO'||r.t==='SOLO TELAIO') curBK[r.m]++; });
    YOY.prev.forEach(r=>{ prevM[r.m]++; if(r.t==='BICI COMPLETA'||r.t==='KIT TELAIO'||r.t==='SOLO TELAIO') prevBK[r.m]++; });
    const targetM = MESI_IT.map((_,i)=>{ const m=i+1; let wd=0; const last=new Date(CUR_YEAR,m,0).getDate();
      for(let d=1; d<=last; d++){ const dow=new Date(CUR_YEAR,m-1,d).getDay(); if(dow>=1&&dow<=5) wd++; } return wd*4; });
    charts.cMese.setOption({
      grid:baseGrid(), tooltip:axisTip(), toolbox:{show:true,right:0,top:-6,feature:{saveAsImage:{title:'PNG',name:'grafico',backgroundColor:'#fff'}},iconStyle:{borderColor:'#5B6167'}},
      xAxis:{type:'category',data:MESI_IT,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      legend:{top:0,right:0,data:['Ordini '+CUR_YEAR,'Bici+kit+telaio '+CUR_YEAR,'Obiettivo','Ordini '+PREV_YEAR,'Bici+kit+telaio '+PREV_YEAR],
        itemWidth:14,itemHeight:8,textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
      series:[
        {name:'Ordini '+CUR_YEAR,type:'line',smooth:true,symbol:'circle',symbolSize:6,
          data:accBy(F.cumMese, MESI_IT.map((_,i)=>curM[i+1])),
          lineStyle:{color:PAL[0],width:2.5},itemStyle:{color:PAL[0]},
          areaStyle:{color:new echarts.graphic.LinearGradient(0,0,0,1,
            [{offset:0,color:'rgba(200,30,30,.20)'},{offset:1,color:'rgba(200,30,30,0)'}])}},
        {name:'Bici+kit+telaio '+CUR_YEAR,type:'line',smooth:true,symbol:'circle',symbolSize:5,
          data:accBy(F.cumMese, MESI_IT.map((_,i)=>curBK[i+1])),
          lineStyle:{color:PAL[1],width:2},itemStyle:{color:PAL[1]}},
        {name:'Obiettivo',type:'line',showSymbol:false,data:accBy(F.cumMese, targetM),
          lineStyle:{color:PAL[2],width:1.6,type:'dashed'},itemStyle:{color:PAL[2]}},
        {name:'Ordini '+PREV_YEAR,type:'line',smooth:true,showSymbol:false,
          data:accBy(F.cumMese, MESI_IT.map((_,i)=>prevM[i+1])),
          lineStyle:{color:'#9AA0A6',width:1.6,type:'dashed'},itemStyle:{color:'#9AA0A6'}},
        {name:'Bici+kit+telaio '+PREV_YEAR,type:'line',smooth:true,showSymbol:false,
          data:accBy(F.cumMese, MESI_IT.map((_,i)=>prevBK[i+1])),
          lineStyle:{color:'#C0B7A0',width:1.4,type:'dotted'},itemStyle:{color:'#C0B7A0'}}
      ]
    },true);
  } else {
    const Bmese=timeBuckets(rows, F.granMese); const mesiA=Bmese.labels;
    const perMese={}; const perBiciKit={}; mesiA.forEach(m=>{perMese[m]=0; perBiciKit[m]=0;});
    rows.forEach(r=>{ const k=Bmese.keyOf(r); if(perMese[k]===undefined) return; perMese[k]++;
      if(r.t==='BICI COMPLETA' || r.t==='KIT TELAIO' || r.t==='SOLO TELAIO') perBiciKit[k]++; });
    charts.cMese.setOption({
      grid:baseGrid(), tooltip:axisTip(), toolbox:{show:true,right:0,top:-6,feature:{saveAsImage:{title:'PNG',name:'grafico',backgroundColor:'#fff'}},iconStyle:{borderColor:'#5B6167'}},
      xAxis:{type:'category',data:mesiA,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10,rotate:0,
          formatter:Bmese.fmt}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      legend:{top:0,right:0,data:['Ordini totali','Bici + kit + solo telaio','Obiettivo (4/gg lavorativo)'],
        itemWidth:14,itemHeight:8,textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
      series:[
        {name:'Ordini totali',type:'line',smooth:true,symbol:'circle',symbolSize:6,data:accBy(F.cumMese, mesiA.map(m=>perMese[m])),
          lineStyle:{color:PAL[0],width:2.5},itemStyle:{color:PAL[0]},
          areaStyle:{color:new echarts.graphic.LinearGradient(0,0,0,1,
            [{offset:0,color:'rgba(200,30,30,.20)'},{offset:1,color:'rgba(200,30,30,0)'}])}},
        {name:'Bici + kit + solo telaio',type:'line',smooth:true,symbol:'circle',symbolSize:5,
          data:accBy(F.cumMese, mesiA.map(m=>perBiciKit[m])),
          lineStyle:{color:PAL[1],width:2},itemStyle:{color:PAL[1]}},
        {name:'Obiettivo (4/gg lavorativo)',type:'line',showSymbol:false,
          data:accBy(F.cumMese, targetSeries(Bmese)),
          lineStyle:{color:PAL[2],width:1.6,type:'dashed'},itemStyle:{color:PAL[2]}}
      ]
    },true);
  }

  // ==================== Modelli nel tempo ====================
  const subMod = document.querySelector('#cModTempo').parentElement.querySelector('.p-sub');
  if(YOY){
    setInterfaceText(subMod,uiText(["confronto attivo · totale ordini (non ripartito per modello)"]));
    const curM={}, prevM={}; for(let mm=1; mm<=12; mm++){ curM[mm]=0; prevM[mm]=0; }
    YOY.cur.forEach(r=>curM[r.m]++); YOY.prev.forEach(r=>prevM[r.m]++);
    charts.cModTempo.setOption({
      grid:{left:8,right:14,top:36,bottom:8,containLabel:true}, tooltip:axisTip(),
      legend:{top:0,data:['Ordini '+CUR_YEAR,'Ordini '+PREV_YEAR],itemWidth:14,itemHeight:8,
        textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
      xAxis:{type:'category',data:MESI_IT,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:[
        {name:'Ordini '+CUR_YEAR,type:'line',smooth:true,symbol:'circle',symbolSize:6,
          data:accBy(F.cumMod, MESI_IT.map((_,i)=>curM[i+1])),lineStyle:{color:PAL[0],width:2.5},itemStyle:{color:PAL[0]}},
        {name:'Ordini '+PREV_YEAR,type:'line',smooth:true,showSymbol:false,
          data:accBy(F.cumMod, MESI_IT.map((_,i)=>prevM[i+1])),lineStyle:{color:'#9AA0A6',width:1.6,type:'dashed'},itemStyle:{color:'#9AA0A6'}}
      ]
    },true);
  } else {
    setInterfaceText(subMod,uiText(["ordini/mese per modello (top 10 del filtro)"]));
    const Bmod=timeBuckets(rows, F.granMod); const mesiB=Bmod.labels;
    const topMod = countBy(rows.filter(r=>r.mo!=='(vuoto)'),'mo').slice(0,10).map(p=>p[0]);
    const serieMod = topMod.map((mod,idx)=>{
      const pm={}; mesiB.forEach(m=>pm[m]=0);
      rows.forEach(r=>{ if(r.mo===mod){ const k=Bmod.keyOf(r); if(pm[k]!==undefined) pm[k]++; } });
      return {name:mod, type:'line', smooth:true, symbol:'circle', symbolSize:5,
        data:accBy(F.cumMod, mesiB.map(m=>pm[m])), itemStyle:{color:PAL[idx%PAL.length]}, lineStyle:{width:2}};
    });
    charts.cModTempo.setOption({
      grid:{left:8,right:14,top:36,bottom:8,containLabel:true},
      tooltip:axisTip(),
      legend:{type:'scroll',top:0,data:topMod,itemWidth:14,itemHeight:8,
        textStyle:{color:INK,fontFamily:'Inter',fontSize:11},pageIconColor:SOFT},
      xAxis:{type:'category',data:mesiB,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10,formatter:Bmod.fmt}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:serieMod
    },true);
  }

  // ==================== Agenti nel tempo ====================
  const subAg = document.querySelector('#cAgTempo').parentElement.querySelector('.p-sub');
  if(YOY){
    setInterfaceText(subAg,uiText(["confronto attivo · totale ordini (non ripartito per agente)"]));
    const curM={}, prevM={}; for(let mm=1; mm<=12; mm++){ curM[mm]=0; prevM[mm]=0; }
    YOY.cur.forEach(r=>curM[r.m]++); YOY.prev.forEach(r=>prevM[r.m]++);
    charts.cAgTempo.setOption({
      grid:{left:8,right:14,top:36,bottom:8,containLabel:true}, tooltip:axisTip(),
      legend:{top:0,data:['Ordini '+CUR_YEAR,'Ordini '+PREV_YEAR],itemWidth:14,itemHeight:8,
        textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
      xAxis:{type:'category',data:MESI_IT,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:[
        {name:'Ordini '+CUR_YEAR,type:'line',smooth:true,symbol:'circle',symbolSize:6,
          data:accBy(F.cumAg, MESI_IT.map((_,i)=>curM[i+1])),lineStyle:{color:PAL[0],width:2.5},itemStyle:{color:PAL[0]}},
        {name:'Ordini '+PREV_YEAR,type:'line',smooth:true,showSymbol:false,
          data:accBy(F.cumAg, MESI_IT.map((_,i)=>prevM[i+1])),lineStyle:{color:'#9AA0A6',width:1.6,type:'dashed'},itemStyle:{color:'#9AA0A6'}}
      ]
    },true);
  } else {
    setInterfaceText(subAg,uiText(["ordini/periodo per agente"]));
    const Bag=timeBuckets(rows, F.granAg); const mesiC=Bag.labels;
    const topAg = countBy(rows.filter(r=>r.ag!=='(vuoto)'),'ag').slice(0,10).map(p=>p[0]);
    const serieAg = topAg.map((ag,idx)=>{
      const pa={}; mesiC.forEach(m=>pa[m]=0);
      rows.forEach(r=>{ if(r.ag===ag){ const k=Bag.keyOf(r); if(pa[k]!==undefined) pa[k]++; } });
      return {name:ag, type:'line', smooth:true, symbol:'circle', symbolSize:5,
        data:accBy(F.cumAg, mesiC.map(m=>pa[m])), itemStyle:{color:PAL[idx%PAL.length]}, lineStyle:{width:2}};
    });
    charts.cAgTempo.setOption({
      grid:{left:8,right:14,top:36,bottom:8,containLabel:true},
      tooltip:axisTip(),
      legend:{type:'scroll',top:0,data:topAg,itemWidth:14,itemHeight:8,
        textStyle:{color:INK,fontFamily:'Inter',fontSize:11},pageIconColor:SOFT},
      xAxis:{type:'category',data:mesiC,boundaryGap:false,axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10,formatter:Bag.fmt}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:serieAg
    },true);
  }

  // ==================== Mix per tipo ====================
  if(YOY) hbarCompare('cTipo', countBy(YOY.cur,'t'), countBy(YOY.prev,'t'), 8);
  else donut('cTipo', countBy(rows,'t'));

  revenuePoints.cNazionalita=[];
  revenuePlot('cNazionalita',revGroups(rows,'na',12,()=>1),rows,{mode:'count',horizontal:true});

  // ==================== Importo ordini ====================
  const binsI=[[0,2000,'< 2.000'],[2000,4000,'2\u20134k'],[4000,6000,'4\u20136k'],[6000,8000,'6\u20138k'],[8000,1e12,'8k+']];
  if(YOY){
    const impsC=YOY.cur.filter(r=>r.im!=null && r.im>0).map(r=>r.im);
    const impsP=YOY.prev.filter(r=>r.im!=null && r.im>0).map(r=>r.im);
    vbarCompare('cImporto', binsI.map(b=>b[2]),
      binsI.map(b=>impsC.filter(v=>v>=b[0]&&v<b[1]).length),
      binsI.map(b=>impsP.filter(v=>v>=b[0]&&v<b[1]).length));
    const mC=impsC.length?Math.round(impsC.reduce((a,b)=>a+b,0)/impsC.length):0;
    const mP=impsP.length?Math.round(impsP.reduce((a,b)=>a+b,0)/impsP.length):0;
    setInterfaceText(document.getElementById('subImporto'),uiText(["media "," € "," · media "," € ",""],CUR_YEAR,mC.toLocaleString('it-IT'),PREV_YEAR,mP.toLocaleString('it-IT')));
  } else {
    const imps=rows.filter(r=>r.im!=null && r.im>0).map(r=>r.im);
    vbar('cImporto', binsI.map(b=>[b[2], imps.filter(v=>v>=b[0]&&v<b[1]).length]), PAL[2]);
    const media = imps.length ? Math.round(imps.reduce((a,b)=>a+b,0)/imps.length) : 0;
    setInterfaceText(document.getElementById('subImporto'),(imps.length?uiText(["media € "," · "," ordini con importo"],media.toLocaleString('it-IT'),imps.length):uiText(["nessun importo nel filtro"])));
  }

  // ==================== Carico per agente ====================
  if(YOY) hbarCompare('cAgente', countBy(YOY.cur,'ag'), countBy(YOY.prev,'ag'), 10);
  else hbar('cAgente', countBy(rows,'ag'), PAL[3], 10);

  // ==================== Stato telaio ====================
  if(YOY) hbarCompare('cTelaio', countBy(YOY.cur,'st'), countBy(YOY.prev,'st'), 8);
  else donut('cTelaio', countBy(rows,'st'));

  // ==================== Top modelli ====================
  if(YOY) hbarCompare('cModelli', countBy(YOY.cur.filter(r=>r.mo!=='(vuoto)'),'mo'), countBy(YOY.prev.filter(r=>r.mo!=='(vuoto)'),'mo'), 12);
  else hbar('cModelli', countBy(rows.filter(r=>r.mo!=='(vuoto)'),'mo'), PAL[4], 12);

  // ==================== Top gruppi ====================
  if(YOY) hbarCompare('cGruppi', countBy(YOY.cur.filter(r=>r.gr!=='(vuoto)'),'gr'), countBy(YOY.prev.filter(r=>r.gr!=='(vuoto)'),'gr'), 12);
  else hbar('cGruppi', countBy(rows.filter(r=>r.gr!=='(vuoto)'),'gr'), PAL[5], 12);

  // ==================== Bici · Kit · Telaio ====================
  if(YOY){
    const cats=['Bici complete','Kit telaio','Solo telaio'];
    const curV=[YOY.cur.filter(r=>r.t==='BICI COMPLETA').length, YOY.cur.filter(r=>r.t==='KIT TELAIO').length, YOY.cur.filter(r=>r.t==='SOLO TELAIO').length];
    const prevV=[YOY.prev.filter(r=>r.t==='BICI COMPLETA').length, YOY.prev.filter(r=>r.t==='KIT TELAIO').length, YOY.prev.filter(r=>r.t==='SOLO TELAIO').length];
    vbarCompare('cBiciKit', cats, curV, prevV);
  } else {
    const nBici = rows.filter(r=>r.t==='BICI COMPLETA').length;
    const nKit  = rows.filter(r=>r.t==='KIT TELAIO').length;
    const nTel  = rows.filter(r=>r.t==='SOLO TELAIO').length;
    charts.cBiciKit.setOption({
      grid:baseGrid(), tooltip:axisTip(),
      xAxis:{type:'category',data:['Bici complete','Kit telaio','Solo telaio'],axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:INK,fontFamily:'Inter',fontSize:12}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:[{type:'bar',data:[
          {value:nBici,itemStyle:{color:PAL[0],borderRadius:[4,4,0,0]}},
          {value:nKit, itemStyle:{color:PAL[2],borderRadius:[4,4,0,0]}},
          {value:nTel, itemStyle:{color:PAL[6]||'#0E7C86',borderRadius:[4,4,0,0]}}
        ],barWidth:'46%',
        label:{show:true,position:'top',color:SOFT,fontFamily:FMONO,fontSize:12,fontWeight:600}}]
    },true);
  }

  // ==================== Tempo di completamento / Tempo trascorso ====================
  const binsT=[[0,15,'0\u201315'],[16,30,'16\u201330'],[31,45,'31\u201345'],[46,60,'46\u201360'],[61,90,'61\u201390'],[91,99999,'90+']];
  const subCt = document.querySelector('#cTempoConcl').parentElement.querySelector('.p-sub');
  const subNt = document.querySelector('#cTempoAperti').parentElement.querySelector('.p-sub');
  if(YOY){
    const ctC=YOY.cur.filter(r=>ordineConcluso(r) && r.ct!=null).map(r=>r.ct);
    const ctP=YOY.prev.filter(r=>ordineConcluso(r) && r.ct!=null).map(r=>r.ct);
    vbarCompare('cTempoConcl', binsT.map(b=>b[2]),
      binsT.map(b=>ctC.filter(v=>v>=b[0]&&v<=b[1]).length), binsT.map(b=>ctP.filter(v=>v>=b[0]&&v<=b[1]).length));
    const mC=ctC.length?Math.round(ctC.reduce((a,b)=>a+b,0)/ctC.length):0;
    const mP=ctP.length?Math.round(ctP.reduce((a,b)=>a+b,0)/ctP.length):0;
    setInterfaceText(subCt,uiText(["",": "," ordini, media "," gg · ",": "," ordini, media "," gg"],(CUR_YEAR),ctC.length,mC,PREV_YEAR,ctP.length,mP));

    const ntC=YOY.cur.filter(r=>ordineAttivo(r) && r.nt!=null).map(r=>r.nt);
    const ntP=YOY.prev.filter(r=>ordineAttivo(r) && r.nt!=null).map(r=>r.nt);
    vbarCompare('cTempoAperti', binsT.map(b=>b[2]),
      binsT.map(b=>ntC.filter(v=>v>=b[0]&&v<=b[1]).length), binsT.map(b=>ntP.filter(v=>v>=b[0]&&v<=b[1]).length));
    const nmC=ntC.length?Math.round(ntC.reduce((a,b)=>a+b,0)/ntC.length):0;
    const nmP=ntP.length?Math.round(ntP.reduce((a,b)=>a+b,0)/ntP.length):0;
    setInterfaceText(subNt,uiText(["",": "," ordini, media "," gg · ",": "," ordini, media "," gg"],(CUR_YEAR),ntC.length,nmC,PREV_YEAR,ntP.length,nmP));
  } else {
    const ctArr=rows.filter(r=>ordineConcluso(r) && r.ct!=null).map(r=>r.ct);
    const ctCounts=binsT.map(b=>ctArr.filter(v=>v>=b[0]&&v<=b[1]).length);
    const ctMed = ctArr.length? Math.round(ctArr.reduce((a,b)=>a+b,0)/ctArr.length) : 0;
    charts.cTempoConcl.setOption({
      grid:baseGrid(), tooltip:axisTip(),
      xAxis:{type:'category',data:binsT.map(b=>b[2]),axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:[{type:'bar',data:ctCounts,barWidth:'60%',itemStyle:{color:PAL[0],borderRadius:[3,3,0,0]},
        label:{show:false}}]
    },true);
    setInterfaceText(subCt,(ctArr.length?uiText([""," ordini · media "," gg"],(ctArr.length),ctMed):uiText(["ordini VL) CONCLUSO · dall'ordine alla conclusione"])));

    const ntArr=rows.filter(r=>ordineAttivo(r) && r.nt!=null).map(r=>r.nt);
    const ntCounts=binsT.map(b=>ntArr.filter(v=>v>=b[0]&&v<=b[1]).length);
    const ntMed = ntArr.length? Math.round(ntArr.reduce((a,b)=>a+b,0)/ntArr.length) : 0;
    charts.cTempoAperti.setOption({
      grid:baseGrid(), tooltip:axisTip(),
      xAxis:{type:'category',data:binsT.map(b=>b[2]),axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:10}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
      series:[{type:'bar',data:ntCounts,barWidth:'60%',itemStyle:{color:PAL[3],borderRadius:[3,3,0,0]}}]
    },true);
    setInterfaceText(subNt,(ntArr.length?uiText([""," ordini · media "," gg"],(ntArr.length),ntMed):uiText(["attivi con telaio · giorni dall'ordine ad oggi"])));
  }

  renderMedioImporto(rows, YOY);
}

// ---------- Importo medio: selezione agente + modello (locale, ricalcolata a ogni render) ----------
const avgSel = { ag:'all', mo:'all' };
function popolaSelettoriMedio(){
  const selAg=document.getElementById('selMedAg'), selMo=document.getElementById('selMedMo');
  if(!selAg || selAg.dataset.ready) return;
  META.agenti.slice().sort().forEach(a=>{ const o=document.createElement('option'); o.value=a; setInterfaceText(o,a); selAg.appendChild(o); });
  const modelli=[...new Set(ROWS.map(r=>r.mo))].filter(v=>v!=='(vuoto)').sort();
  modelli.forEach(m=>{ const o=document.createElement('option'); o.value=m; setInterfaceText(o,m); selMo.appendChild(o); });
  selAg.onchange=()=>{ avgSel.ag=selAg.value; update(); };
  selMo.onchange=()=>{ avgSel.mo=selMo.value; update(); };
  selAg.dataset.ready='1';
}
function renderMedioImporto(rows, YOY){
  popolaSelettoriMedio();
  const avgOf = arr => arr.length? Math.round(arr.reduce((a,r)=>a+r.im,0)/arr.length) : 0;
  const matchSel = r => (avgSel.ag==='all'||r.ag===avgSel.ag) && (avgSel.mo==='all'||r.mo===avgSel.mo);

  if(YOY){
    const selC = YOY.cur.filter(r=>r.im!=null && r.im>0 && matchSel(r));
    const selP = YOY.prev.filter(r=>r.im!=null && r.im>0 && matchSel(r));
    const mC=avgOf(selC), mP=avgOf(selP);
    charts.cMedioImporto.setOption({
      grid:baseGrid(), tooltip:Object.assign(axisTip(),{formatter:p=>localizedHtml(["","<br><b>€ ","</b>"],p[0].name,fmt(p[0].value))}),
      xAxis:{type:'category',data:['Anno in corso ('+CUR_YEAR+')','Anno precedente ('+PREV_YEAR+')'],axisTick:{show:false},
        axisLine:{lineStyle:{color:LINE}},axisLabel:{color:INK,fontFamily:'Inter',fontSize:12}},
      yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
        axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11,formatter:v=>'\u20AC '+(v/1000)+'k'}},
      series:[{type:'bar',data:[
          {value:mC,itemStyle:{color:PAL[0],borderRadius:[4,4,0,0]}},
          {value:mP,itemStyle:{color:'#C7C3B8',borderRadius:[4,4,0,0]}}
        ],barWidth:'42%',label:{show:true,position:'top',color:SOFT,fontFamily:FMONO,fontSize:12,fontWeight:600,
          formatter:p=>'\u20AC '+fmt(p.value)}}]
    },true);
    setInterfaceText(document.getElementById('subMedio'),uiText(["",": "," ordini · ",": "," ordini"],(CUR_YEAR),selC.length,PREV_YEAR,selP.length));
    return;
  }

  const base = rows.filter(r=>r.im!=null && r.im>0);
  const sel = base.filter(matchSel);
  const mediaBase = avgOf(base), mediaSel = avgOf(sel);
  const soloTutti = (avgSel.ag==='all' && avgSel.mo==='all');
  const cats = soloTutti ? ['Media generale'] : ['Selezione', 'Media generale'];
  const vals = soloTutti ? [mediaBase] : [mediaSel, mediaBase];
  const cols = soloTutti ? [PAL[0]] : [PAL[0], '#C7C3B8'];
  charts.cMedioImporto.setOption({
    grid:baseGrid(), tooltip:Object.assign(axisTip(),{formatter:p=>localizedHtml(["","<br><b>€ ","</b>"],p[0].name,fmt(p[0].value))}),
    xAxis:{type:'category',data:cats,axisTick:{show:false},
      axisLine:{lineStyle:{color:LINE}},axisLabel:{color:INK,fontFamily:'Inter',fontSize:12}},
    yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
      axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11,formatter:v=>'\u20AC '+(v/1000)+'k'}},
    series:[{type:'bar',data:vals.map((v,i)=>({value:v,itemStyle:{color:cols[i],borderRadius:[4,4,0,0]}})),
      barWidth:'42%',label:{show:true,position:'top',color:SOFT,fontFamily:FMONO,fontSize:12,fontWeight:600,
        formatter:p=>'\u20AC '+fmt(p.value)}}]
  },true);
  setInterfaceText(document.getElementById('subMedio'),uiText([""," ordini con importo nella selezione"],(sel.length)));
}


// ---------- caratteristiche gruppi ----------
function vbar(el,pairs,color){
  charts[el].setOption({
    grid:baseGrid(), tooltip:axisTip(),
    xAxis:{type:'category',data:pairs.map(p=>p[0]),axisTick:{show:false},
      axisLine:{lineStyle:{color:LINE}},axisLabel:{color:INK,fontFamily:'Inter',fontSize:12}},
    yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
      axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
    series:[{type:'bar',data:pairs.map(p=>p[1]),barWidth:'52%',
      itemStyle:{color:color||PAL[1],borderRadius:[4,4,0,0]},
      label:{show:true,position:'top',color:SOFT,fontFamily:FMONO,fontSize:11}}]
  },true);
}
// Variante comparativa per grafici a categorie fisse (bin/fasce): stesse categorie su entrambi gli anni.
function vbarCompare(el, cats, curVals, prevVals){
  charts[el].setOption({
    grid:baseGrid(), tooltip:axisTip(),
    legend:{top:0,right:0,data:['Anno in corso ('+CUR_YEAR+')','Anno precedente ('+PREV_YEAR+')'],
      itemWidth:12,itemHeight:8,textStyle:{color:INK,fontFamily:'Inter',fontSize:11}},
    xAxis:{type:'category',data:cats,axisTick:{show:false},
      axisLine:{lineStyle:{color:LINE}},axisLabel:{color:INK,fontFamily:'Inter',fontSize:11}},
    yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:LINE}},
      axisLabel:{color:SOFT,fontFamily:FMONO,fontSize:11}},
    series:[
      {name:'Anno in corso ('+CUR_YEAR+')',type:'bar',data:curVals,barWidth:'32%',
        itemStyle:{color:PAL[0],borderRadius:[4,4,0,0]}},
      {name:'Anno precedente ('+PREV_YEAR+')',type:'bar',data:prevVals,barWidth:'32%',
        itemStyle:{color:'#C7C3B8',borderRadius:[4,4,0,0]}}
    ]
  },true);
}
function ordina(pairs,ordine){
  const m={}; pairs.forEach(p=>m[p[0]]=p[1]);
  return ordine.filter(k=>m[k]!==undefined).map(k=>[k,m[k]]);
}
function renderGruppi(rows, YOY){
  const G = rows.filter(r=>r.br && r.br.indexOf('N/D')!==0);   // solo con groupset
  if(YOY){
    const Gc = YOY.cur.filter(r=>r.br && r.br.indexOf('N/D')!==0);
    const Gp = YOY.prev.filter(r=>r.br && r.br.indexOf('N/D')!==0);
    hbarCompare('cMarca', countBy(Gc,'br'), countBy(Gp,'br'), 6);
    const ordine=['11v','12v','13v','N/D'];
    vbarCompare('cVel', ordine,
      ordine.map(k=>Gc.filter(r=>r.sp===k).length), ordine.map(k=>Gp.filter(r=>r.sp===k).length));
    hbarCompare('cCambio', countBy(Gc.filter(r=>r.sh!=='N/D'),'sh'), countBy(Gp.filter(r=>r.sh!=='N/D'),'sh'), 6);
    hbarCompare('cDisc', countBy(Gc.filter(r=>r.di!=='N/D'),'di'), countBy(Gp.filter(r=>r.di!=='N/D'),'di'), 6);
    return;
  }
  donut('cMarca', countBy(G,'br'), 6);
  vbar('cVel', ordina(countBy(G,'sp'), ['11v','12v','13v','N/D']), PAL[6]);
  donut('cCambio', countBy(G.filter(r=>r.sh!=='N/D'),'sh'));
  donut('cDisc', countBy(G.filter(r=>r.di!=='N/D'),'di'));
}

// ---------- elenco dettagliato ordini filtrati ----------
const OCOLS=[
  {k:'o',l:'Ordine',t:'txt'},{k:'od',l:'Data ordine',t:'date'},
  {k:'cd',l:'Data completamento',t:'date'},{k:'t',l:'Tipo',t:'txt'},
  {k:'mo',l:'Modello',t:'txt'},{k:'tg',l:'TG',t:'txt'},{k:'tl',l:'Telaio',t:'txt'},
  {k:'gr',l:'Gruppo',t:'txt'},{k:'cl',l:'Cliente',t:'txt'},{k:'na',l:'Nazionalità',t:'txt'},{k:'ag',l:'Agente',t:'txt'},
  {k:'as',l:'Assegnato',t:'txt'},{k:'st',l:'St. telaio',t:'txt'},
  {k:'im',l:'Importo',t:'num',a:'right'},{k:'gi',l:'gg',t:'num',a:'right'}
];
let lastTableRows=[], lastShown=[], sortCol='od', sortDir=-1;
function dnum(d){const p=(d||'').split('/');return p.length===3?(+p[2]*10000+ +p[1]*100+ +p[0]):0;}
function cmpRows(a,b){
  const col=OCOLS.find(c=>c.k===sortCol)||OCOLS[1];
  if(col.t==='num'){ const x=a[col.k]==null?-Infinity:a[col.k], y=b[col.k]==null?-Infinity:b[col.k]; return (x-y)*sortDir; }
  if(col.t==='date'){ return (dnum(a[col.k])-dnum(b[col.k]))*sortDir; }
  return ((a[col.k]||'')+'').localeCompare(((b[col.k]||'')+''),'it',{numeric:true,sensitivity:'base'})*sortDir;
}
function cellHTML(r,c){
  if(c.k==='o'){ const w=r.man?localizedHtml([" <span title=\"","\" style=\"color:var(--rosso)\">⚠</span>"],esc(r.mn||'materiale mancante')):''; return localizedHtml(["<td class=\"g\">","","</td>"],esc(r.o),w); }
  if(c.k==='im'){ return localizedHtml(["<td class=\"n\">","</td>"],r.im!=null?('\u20AC '+Math.round(r.im).toLocaleString('it-IT')):'\u2014'); }
  if(c.k==='gi'){ return localizedHtml(["<td class=\"n\">","</td>"],r.gi!=null?r.gi:''); }
  return localizedHtml(["<td",">","</td>"],c.a==='right'?' class="n"':'',['t','st'].includes(c.k)?labelHtml(r[c.k]):esc(r[c.k]));
}
function renderTableSorted(){
  const arr=lastTableRows.slice().sort(cmpRows);
  const CAP=400, shown=arr.slice(0,CAP);
  setInterfaceText(document.getElementById('subOrdini'),uiText([""," ordini",""],(fmt(arr.length)),(arr.length>CAP?uiText([" · mostrati i primi ",", affina i filtri"],CAP):uiText([""]))));
  const th=localizedHtml(["<tr>","</tr>"],OCOLS.map(c=>{
    const ar = sortCol===c.k ? (uiMarkup('<span class="ar">')+(sortDir===1?'\u25B2':'\u25BC')+uiMarkup('</span>')) : '';
    return '<th data-k="'+c.k+'"'+(c.a==='right'?' style="text-align:right"':'')+'>'+c.l+ar+uiMarkup('</th>');
  }).join(''));
  const body=shown.map((r,i)=>localizedHtml(["<tr class=\"exp-src\" data-i=\"","\">","</tr>"],i,OCOLS.map(c=>cellHTML(r,c)).join(''))).join('');
  document.getElementById('oTable').innerHTML=th+body;
  lastShown=shown;
}
// ---------- riepilogo per tipo (basato sul filtro attivo) ----------
function renderRiepilogoTipo(rows){
  const byT = {};
  rows.forEach(r=>{
    const k = r.t || '(vuoto)';
    if(!byT[k]) byT[k] = { n:0, conImp:0, sommaImp:0, attivi:0, mancante:0, biciKit:0 };
    const g = byT[k];
    g.n++;
    if(r.im!=null && r.im>0){ g.conImp++; g.sommaImp += r.im; }
    if(ordineAttivo(r)) g.attivi++;
    if(r.man) g.mancante++;
  });

  const totRighe = rows.length;
  const righe = Object.keys(byT).sort((a,b)=>byT[b].n-byT[a].n);

  const tot = { n:0, conImp:0, sommaImp:0, attivi:0, mancante:0 };
  righe.forEach(k=>{ const g=byT[k];
    tot.n+=g.n; tot.conImp+=g.conImp; tot.sommaImp+=g.sommaImp; tot.attivi+=g.attivi; tot.mancante+=g.mancante; });

  const eur = v => '\u20AC ' + Math.round(v).toLocaleString('it-IT');
  const pct = v => totRighe ? Math.round(v/totRighe*100)+'%' : '0%';

  const th = localizedHtml(["<tr><th>Tipo</th><th style=\"text-align:right\">N. ordini</th><th style=\"text-align:right\">% sul totale</th><th style=\"text-align:right\">Attivi con telaio</th><th style=\"text-align:right\">Con mancante</th><th style=\"text-align:right\">Con importo</th><th style=\"text-align:right\">Importo totale</th><th style=\"text-align:right\">Importo medio</th></tr>"]);

  const body = righe.map(k=>{ const g=byT[k];
    const media = g.conImp ? eur(g.sommaImp/g.conImp) : '\u2014';
    return localizedHtml(["<tr><td class=\"g\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td></tr>"],esc(k),fmt(g.n),pct(g.n),fmt(g.attivi),g.mancante?fmt(g.mancante):'\u2014',fmt(g.conImp),g.sommaImp?eur(g.sommaImp):'\u2014',media);
  }).join('');

  const mediaTot = tot.conImp ? eur(tot.sommaImp/tot.conImp) : '\u2014';
  const foot = localizedHtml(["<tr style=\"font-weight:600;border-top:2px solid var(--ink)\"><td class=\"g\">TOTALE</td><td class=\"n\">","</td><td class=\"n\">100%</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td><td class=\"n\">","</td></tr>"],fmt(tot.n),fmt(tot.attivi),tot.mancante?fmt(tot.mancante):'\u2014',fmt(tot.conImp),tot.sommaImp?eur(tot.sommaImp):'\u2014',mediaTot);

  document.getElementById('rTipoTable').innerHTML = th + body + foot;
  setInterfaceText(document.getElementById('subRiepilogo'),uiText([""," tipologie · "," ordini · ",""],(righe.length),fmt(tot.n),(tot.sommaImp?uiText([""," totale"],(eur(tot.sommaImp))):uiText(["nessun importo nel filtro"]))));
}

function renderTable(rows){ lastTableRows=rows; renderTableSorted(); }

// ordinamento al click sull'intestazione
document.getElementById('oTable').addEventListener('click',e=>{
  const open=e.target.closest('[data-open-order]');if(open){parent.postMessage({type:'om-analytics-order',id:open.dataset.openOrder},location.origin);return;}
  const th=e.target.closest('th');
  if(th&&th.dataset.k){
    const k=th.dataset.k;
    if(sortCol===k){ sortDir=-sortDir; }
    else { sortCol=k; const col=OCOLS.find(c=>c.k===k); sortDir=(col&&(col.t==='num'||col.t==='date'))?-1:1; }
    renderTableSorted(); return;
  }
  const tr=e.target.closest('tr.exp-src'); if(!tr) return;
  const next=tr.nextElementSibling;
  if(next && next.classList.contains('exp')){ next.remove(); return; }
  document.querySelectorAll('#oTable tr.exp').forEach(x=>x.remove());
  const r=lastShown[+tr.dataset.i]; if(!r) return;
  const comps=r.cmp.map((v,i)=>v?localizedHtml(["<span class=\"pillc\"><b>","</b>","</span>"],labelHtml(META.comp[i].label),esc(v)):'').join('');
  const note=(r.mn?localizedHtml(["<div class=\"note-line\"><b>Manca:</b> ","</div>"],esc(r.mn)):'');
  const row=document.createElement('tr'); row.className='exp';
  row.innerHTML=localizedHtml(["<td colspan=\"","\">","","","</td>"],OCOLS.length,r.id?'<button type="button" class="btn-exp" data-open-order="'+esc(r.id)+uiMarkup('">Apri scheda ordine</button> '):'',comps||uiMarkup('<span class="pillc">nessun componente compilato</span>'),note);
  tr.after(row);
});
// export CSV: tutti gli ordini filtrati, nell'ordine corrente
document.getElementById('btnCsv').addEventListener('click',()=>{
  const arr=lastTableRows.slice().sort(cmpRows);
  const heads=OCOLS.map(c=>c.l).concat(META.comp.map(c=>c.label)).concat(['Manca']);
  const q=v=>{ v=(v==null?'':String(v)).replace(/^[=+@-]/,"'$&"); return /[";\n]/.test(v)?('"'+v.replace(/"/g,'""')+'"'):v; };
  const lines=[heads.join(';')];
  arr.forEach(r=>{
    const cells=OCOLS.map(c=>{
      if(c.k==='im') return r.im!=null?String(r.im).replace('.',','):'';
      if(c.k==='gi') return r.gi!=null?String(r.gi):'';
      return r[c.k]==null?'':r[c.k];
    }).concat(r.cmp).concat([r.mn||'']);
    lines.push(cells.map(q).join(';'));
  });
  const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
  const a=document.createElement('a'); const dt=new Date(); const pad=n=>String(n).padStart(2,'0');
  a.href=URL.createObjectURL(blob);
  a.download='ordini_filtrati_'+dt.getFullYear()+pad(dt.getMonth()+1)+pad(dt.getDate())+'.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(a.href);
});

// Ciclo per grafico: includi il dato → escludi il dato → nessun filtro.
// Un nuovo dato sostituisce la selezione dello stesso grafico; fra grafici vale AND.
// I domini restano quelli dei filtri generali per mantenere stabili le selezioni.
let chartSelections = [];
const chartViews = {};
let captureChartViews = false;
let dashboardRows = [];
const categoryFields = {cTipo:'t',cAgente:'ag',cTelaio:'st',cModelli:'mo',
  cNazionalita:'na',cGruppi:'gr',cMarca:'br',cVel:'sp',cCambio:'sh',cDisc:'di'};
const importRanges = [[0,2000],[2000,4000],[4000,6000],[6000,8000],[8000,1e12]];
const durationRanges = [[0,15],[16,30],[31,45],[46,60],[61,90],[91,99999]];
const isBikeKit = r=>['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'].includes(r.t);

function pointDefinition(id, option, si, di){
  if(id.startsWith('rv')||id==='cNazionalita')return revenuePoints[id][si][di];
  const series=option.series[si], raw=series.data[di];
  const item=raw!=null && typeof raw==='object' ? raw : {};
  const axis=option.yAxis && option.yAxis.type==='category' ? option.yAxis : option.xAxis;
  const name=item.name!=null?item.name:(axis && axis.data ? axis.data[di] : '');
  const compare=F.cmpYoY && HAS_PREV_YEAR;
  let year=null, predicate=()=>true, extra='', target=false;
  if(categoryFields[id]){
    const field=categoryFields[id];
    const members=item.filterMembers || [name];
    predicate=r=>members.includes(r[field]||'(vuoto)');
    if(['cMarca','cVel','cCambio','cDisc'].includes(id)){
      const match=predicate;
      predicate=r=>r.br && !r.br.startsWith('N/D') && match(r);
    }
    if(compare)year=si===0?CUR_YEAR:PREV_YEAR;
  }else if(id==='cImporto'){
    const b=importRanges[di];
    predicate=r=>r.im!=null && r.im>0 && r.im>=b[0] && r.im<b[1];
    if(compare)year=si===0?CUR_YEAR:PREV_YEAR;
  }else if(id==='cTempoConcl'||id==='cTempoAperti'){
    const b=durationRanges[di], completed=id==='cTempoConcl', key=completed?'ct':'nt';
    predicate=r=>(completed?ordineConcluso(r):ordineAttivo(r)) &&
      r[key]!=null && r[key]>=b[0] && r[key]<=b[1];
    if(compare)year=si===0?CUR_YEAR:PREV_YEAR;
  }else if(id==='cBiciKit'){
    predicate=r=>r.t===['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'][di];
    if(compare)year=si===0?CUR_YEAR:PREV_YEAR;
  }else if(id==='cMedioImporto'){
    const local=compare || name==='Selezione';
    const ag=avgSel.ag, mo=avgSel.mo;
    predicate=r=>r.im!=null && r.im>0 && (!local ||
      (ag==='all'||r.ag===ag) && (mo==='all'||r.mo===mo));
    if(compare)year=di===0?CUR_YEAR:PREV_YEAR;
    extra=local?JSON.stringify([ag,mo]):'';
  }else if(['cMese','cModTempo','cAgTempo'].includes(id)){
    const cum=id==='cMese'?F.cumMese:id==='cModTempo'?F.cumMod:F.cumAg;
    const gran=id==='cMese'?F.granMese:id==='cModTempo'?F.granMod:F.granAg;
    target=id==='cMese' && si===2;
    const bike=id==='cMese' && (si===1 || si===4 || target);
    let inPeriod;
    if(compare){
      year=id==='cMese'?(si>=3?PREV_YEAR:CUR_YEAR):(si===0?CUR_YEAR:PREV_YEAR);
      inPeriod=r=>cum?r.m<=di+1:r.m===di+1;
    }else{
      const buckets=timeBuckets(lastRows,gran);
      const keys=new Set(cum?buckets.labels.slice(0,di+1):[buckets.labels[di]]);
      inPeriod=r=>keys.has(buckets.keyOf(r));
    }
    const field=!compare && id==='cModTempo'?'mo':!compare && id==='cAgTempo'?'ag':null;
    predicate=r=>inPeriod(r) && (!bike||isBikeKit(r)) && (!field||r[field]===series.name);
    extra=JSON.stringify([cum,compare?'month':gran]);
  }else return null;
  const match=predicate;
  predicate=r=>(year==null||r.y===year) && match(r);
  const title=document.getElementById(id).parentElement.querySelector('.p-title')&&sourceText(document.getElementById(id).parentElement.querySelector('.p-title'));
  const seriesLabel=series.name?series.name+' · ':'';
  const label=uiText(['',' · ','','', ''],uiText([title]),seriesLabel?(['cModTempo','cAgTempo'].includes(id)?seriesLabel:uiText([seriesLabel])):'',analyticsCategoryLabel(name,id),target?uiText([' · ordini effettivi relativi all’obiettivo']):'');
  const key=JSON.stringify([id,series.name||si,name,item.filterMembers||null,year,extra,F.perCompletamento,!!compare]);
  return {key,label,predicate,si,di,id,compare,target};
}

function registerChartView(id,option){
  const points=option.series.map((s,si)=>s.data.map((_,di)=>pointDefinition(id,option,si,di)));
  chartViews[id]={option,points};
  // In questa fase prepariamo i domini senza disegnare.
  return option;
}

function decorateChart(id){
  const view=chartViews[id];
  const selectedKeys=new Set(chartSelections.filter(p=>p.id===id).map(p=>p.key));
  const active=selectedKeys.size>0;
  const exclude=chartSelections.some(p=>p.id===id && p.mode==='exclude');
  return Object.assign({},view.option,{
    ...(view.option.xAxis?{xAxis:Object.assign({},view.option.xAxis,{triggerEvent:true})}:{}),
    ...(view.option.yAxis?{yAxis:Object.assign({},view.option.yAxis,{triggerEvent:true})}:{}),
    series:view.option.series.map((s,si)=>{
    return Object.assign({},s,{
      // Simboli sempre visibili: anche le serie tratteggiate sono cliccabili.
      ...(s.type==='line'?{showSymbol:true,showAllSymbol:true}:{}),
      data:s.data.map((raw,di)=>{
        const item=raw!=null && typeof raw==='object'?raw:{value:raw};
        const point=view.points[si][di];
        const selected=point && selectedKeys.has(point.key);
        // Ogni punto usa gli stessi ordini di KPI, tabella e CSV.
        // Le serie Obiettivo sono riferimenti pianificati, non conteggi di ordini.
        let value=item.value;
        if(chartSelections.length && point && !point.target){
          const matches=dashboardRows.filter(point.predicate);
          value=point.aggregate?point.aggregate(matches,dashboardRows):id==='cMedioImporto'
            ? (matches.length?Math.round(matches.reduce((sum,r)=>sum+r.im,0)/matches.length):0)
            : matches.length;
        }
        const style=Object.assign({},s.itemStyle,item.itemStyle);
        if(active)style.opacity=exclude ? (selected ? 0.25 : 1) : (selected ? 1 : 0.35);
        if(selected)Object.assign(style,{borderColor:exclude?'#C81E1E':'#16181B',borderWidth:3,
          shadowBlur:8,shadowColor:'rgba(200,30,30,.45)'});
        return Object.assign({},item,{value:value,itemStyle:style},selected && s.type==='line'?{symbolSize:13}:{});
      })
    });
  })});
}

function removeChartSelection(key){
  chartSelections=chartSelections.filter(point=>point.key!==key);
  update();
}
function refreshSelectionNote(){
  const count=chartSelections.length;
  const text=count
    ? uiText(['',' selezioni · ',' ordini',''],fmt(count),fmt(dashboardRows.length),dashboardRows.length?'':uiText([' · nessun ordine corrisponde alla combinazione']))
    : uiText(['1° clic: solo il dato cliccato. 2° clic sullo stesso dato: tutto tranne quel dato. 3° clic: annulla il filtro del grafico. Un dato diverso sostituisce la scelta nello stesso grafico; gli altri filtri restano attivi. Puoi cliccare anche assi e legende delle torte.']);
  ['chartSelectionNote','dashboardSelectionNote'].forEach(id=>{
    const note=document.getElementById(id);note.replaceChildren();const caption=document.createElement('span');setInterfaceText(caption,text);note.appendChild(caption);
    chartSelections.forEach(point=>{
      const button=document.createElement('button');
      button.type='button';button.className='selection-chip';
      setInterfaceText(button,uiText(['','',' ×'],point.mode==='exclude'?uiText(['ESCLUSO: ']):uiText(['SOLO: ']),point.label));setUiAttribute(button,"title",uiText(["Rimuovi: ",""],point.label));
      setUiAttribute(button,'aria-label',uiText(["Rimuovi selezione: ",""],point.label));
      button.onclick=()=>removeChartSelection(point.key);
      note.appendChild(button);
    });
  });
  ['clearChartSelection','clearDashboardSelection'].forEach(id=>document.getElementById(id).hidden=!count);
  Object.keys(chartViews).forEach(id=>{
    document.getElementById(id).parentElement.classList.toggle('chart-selected',chartSelections.some(point=>point.id===id));
  });
}
function applyChartSelection(rows){
  if(!chartSelections.length)return rows;
  const groups=new Map();
  chartSelections.forEach(point=>{
    if(!groups.has(point.id))groups.set(point.id,[]);
    groups.get(point.id).push(point);
  });
  const predicates=[...groups.values()];
  return rows.filter(row=>predicates.every(points=>{
    const included=points.filter(p=>p.mode!=='exclude'),excluded=points.filter(p=>p.mode==='exclude');
    return (!included.length || included.some(p=>p.predicate(row))) && !excluded.some(p=>p.predicate(row));
  }));
}

// Legende delle torte e assi delle categorie restano cliccabili anche
// quando un filtro porta a zero una barra o nasconde una fetta.
function selectChartCategory(id,name){
  const view=chartViews[id];if(!view)return;
  const axis=view.option.yAxis && view.option.yAxis.type==='category'?view.option.yAxis:view.option.xAxis;
  const matches=[];
  view.option.series.forEach((series,si)=>series.data.forEach((raw,di)=>{
    const label=raw && typeof raw==='object' && raw.name!=null?raw.name:axis && axis.data && axis.data[di];
    const point=view.points[si][di];
    if(String(label)===String(name) && point && !point.target)matches.push(point);
  }));
  if(!matches.length)return;
  cycleChartSelection(id,matches);
}
function cycleChartSelection(id,points){
  const keys=new Set(points.map(p=>p.key));
  const previous=chartSelections.filter(p=>p.id===id);
  const same=previous.length===keys.size && previous.every(p=>keys.has(p.key));
  const mode=same ? (previous.every(p=>p.mode==='exclude') ? null : 'exclude') : 'include';
  chartSelections=chartSelections.filter(p=>p.id!==id);
  if(mode)points.forEach(p=>chartSelections.push(Object.assign({},p,{mode})));
  update();
}

function selectChartPoint(id,params){
  if(params.componentType==='xAxis'||params.componentType==='yAxis'){selectChartCategory(id,params.value);return;}
  if(params.componentType!=='series')return;
  const view=chartViews[id], series=view && view.points[params.seriesIndex];
  const point=series && series[params.dataIndex];
  if(!point)return;
  cycleChartSelection(id,[point]);
}
['clearChartSelection','clearDashboardSelection'].forEach(id=>{
  document.getElementById(id).onclick=()=>{chartSelections=[];update();};
});

// ---------- Analisi economica degli ordini ----------
// Importi positivi dal campo IMPORTO TOTALE ORDINE. Non sono dati di fatturazione.
const REV_CHARTS = ['rvTrend','rvCumulative','rvAverage','rvVolume','rvYear','rvSeason',
  'rvAgent','rvModel','rvClient','rvNationality','rvType','rvFrame','rvPrice','rvAge','rvPareto','rvScatter'];
const revenuePoints = {};
let revenueGran = 'mese';
let revenueOpen = false;
const revValid = r=>typeof r.im==='number' && Number.isFinite(r.im) && r.im>0;
const revRows = rows=>rows.filter(revValid);
const revSum = rows=>Math.round(rows.reduce((n,r)=>n+Math.round(r.im*100),0))/100;
const revAvg = rows=>rows.length?revSum(rows)/rows.length:0;
const revMoney = n=>n.toLocaleString('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const revCompact = n=>n.toLocaleString('it-IT',{notation:'compact',maximumFractionDigits:1})+' €';
const revPct = n=>n.toLocaleString('it-IT',{maximumFractionDigits:1})+'%';
const revClient = r=>(r.cl||'').trim().toUpperCase();
const revCategory = (r,k)=>k==='cl'?(revClient(r)||'Cliente non indicato'):(r[k]||'(vuoto)');
const revAggregate = {
  sum:rows=>revSum(rows), average:rows=>revAvg(rows), count:rows=>rows.length,
  share:(rows,all)=>{const total=revSum(revRows(all).filter(r=>revClient(r)));return total?100*revSum(rows)/total:0;},
  scatter:rows=>[rows.length,revAvg(rows),revSum(rows)]
};

function revenueBuckets(rows){
  if(revenueGran==='settimana')return weekBuckets_(rows);
  if(revenueGran==='mese')return {labels:rows.length?mesiRange(rows):[],keyOf:r=>r.ym,fmt:v=>v};
  const keys=rows.map(r=>dnum(r.d)).filter(Boolean);
  if(!keys.length)return {labels:[],keyOf:r=>r.d,fmt:v=>v};
  const labels=[],end=toDateNum_(Math.max(...keys));
  for(let d=toDateNum_(Math.min(...keys));d<=end;d.setDate(d.getDate()+1)){
    labels.push(padN_(d.getDate())+'/'+padN_(d.getMonth()+1)+'/'+d.getFullYear());
  }
  return {labels,keyOf:r=>r.d,fmt:v=>v};
}

function revGroups(rows,field,limit,weight=r=>r.im){
  const totals=new Map();
  rows.forEach(r=>{const name=revCategory(r,field);totals.set(name,(totals.get(name)||0)+weight(r));});
  const keys=[...totals.keys()].sort((a,b)=>totals.get(b)-totals.get(a)||a.localeCompare(b,'it'));
  const shown=keys.slice(0,limit);
  const groups=shown.map(name=>({name,token:[name],match:r=>revCategory(r,field)===name}));
  if(keys.length>limit){
    const other=keys.slice(limit),members=new Set(other);
    groups.push({name:'Altri ('+other.length+')',token:other,match:r=>members.has(revCategory(r,field))});
  }
  return groups;
}

function revenuePlot(id,groups,rows,options={}){
  const mode=options.mode||'sum',aggregate=revAggregate[mode],kind=options.kind||'bar';
  const comparison=F.cmpYoY && HAS_PREV_YEAR;
  const split=comparison && !options.noCompare && kind!=='pie' && kind!=='scatter';
  const years=split?[CUR_YEAR,PREV_YEAR]:[null];
  const series=years.map((year,si)=>{
    revenuePoints[id][si]=[];
    const name=year==null?(mode==='count'?'Ordini valorizzati':mode==='average'?'Importo medio':'Valore ordini'):String(year);
    const data=groups.map((g,di)=>{
      const predicate=r=>(id==='cNazionalita'||revValid(r)) && (year==null||r.y===year) && g.match(r);
      const label=uiText(['',' · ','',''],uiText([sourceText(document.getElementById(id).parentElement.querySelector('.p-title'))]),analyticsCategoryLabel(g.name,id),year==null?'':' · '+year);
      revenuePoints[id][si][di]={id,si,di,label,predicate,aggregate,
        key:JSON.stringify([id,g.token||g.name,year,mode,F.perCompletamento,comparison,options.context||''])};
      return {name:g.name,value:aggregate(rows.filter(predicate),rows)};
    });
    return {name,type:kind,data,smooth:false,symbol:'circle',symbolSize:kind==='scatter'?18:6,
      barMaxWidth:32,itemStyle:{color:PAL[si?1:0],borderRadius:kind==='bar'?3:0},
      lineStyle:{width:2.5,type:si?'dashed':'solid'}};
  });
  const valueFormat=v=>mode==='share'?revPct(v):mode==='count'?fmt(v):revMoney(v);
  const option={animationDuration:200,grid:{left:8,right:24,top:split?38:14,bottom:28,containLabel:true},
    tooltip:Object.assign(tip(),{formatter:p=>{
      if(kind==='scatter')return localizedHtml(["","<br>"," ordini<br>Media: ","<br>Totale: ",""],esc(p.name),fmt(p.value[0]),revMoney(p.value[1]),revMoney(p.value[2]));
      return localizedHtml(["","","<br><b>","</b>"],esc(p.name),split?' · '+esc(p.seriesName):'',valueFormat(p.value));
    }}),
    legend:split?{top:0,data:years.map(String),textStyle:{color:INK,fontFamily:'Inter'}}:{show:false},
    series
  };
  if(kind==='pie'){
    series[0].radius=['42%','68%'];series[0].center=['35%','50%'];series[0].label={show:false};
    series[0].data.forEach((d,i)=>d.itemStyle={color:PAL[i%PAL.length],borderColor:'#fff',borderWidth:2});
    option.legend={type:'scroll',orient:'vertical',right:0,top:'center',textStyle:{fontSize:11,color:INK}};
    option.tooltip.formatter=p=>localizedHtml(["","<br><b>","</b> · ",""],esc(p.name),revMoney(p.value),revPct(p.percent||0));
  }else if(kind==='scatter'){
    option.xAxis={type:'value',name:'N. ordini',minInterval:1,splitLine:{lineStyle:{color:LINE}}};
    option.yAxis={type:'value',name:'Importo medio',axisLabel:{formatter:revCompact},splitLine:{lineStyle:{color:LINE}}};
  }else{
    const cat={type:'category',data:groups.map(g=>g.name),axisTick:{show:false},
      axisLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontSize:11,width:options.horizontal?150:90,overflow:'truncate'}};
    const value={type:'value',min:0,splitLine:{lineStyle:{color:LINE}},axisLabel:{color:SOFT,fontSize:11,
      formatter:mode==='share'?v=>Math.round(v)+'%':mode==='count'?v=>fmt(v):revCompact}};
    if(mode==='share')value.max=100;
    if(options.horizontal){cat.inverse=true;option.yAxis=cat;option.xAxis=value;}
    else {option.xAxis=cat;option.yAxis=value;}
    if(groups.length>18 && !options.horizontal)option.dataZoom=[{type:'inside'},{type:'slider',height:14,bottom:0}];
  }
  charts[id].setOption(option,true);
}

function buildRevenueCharts(rows){
  const valued=revRows(rows);
  REV_CHARTS.forEach(id=>revenuePoints[id]=[]);
  const comparison=F.cmpYoY && HAS_PREV_YEAR;
  const B=revenueBuckets(valued);
  const months=['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];
  const timeline=comparison?months.map((name,i)=>({name,token:i+1,match:r=>r.m===i+1}))
    :B.labels.map(name=>({name,match:r=>B.keyOf(r)===name}));
  const cumulative=comparison?months.map((name,i)=>({name,token:i+1,match:r=>r.m<=i+1}))
    :B.labels.map((name,i)=>{const keys=new Set(B.labels.slice(0,i+1));return {name,match:r=>keys.has(B.keyOf(r))};});
  const context=comparison?'mese':revenueGran;
  revenuePlot('rvTrend',timeline,valued,{kind:'line',context});
  revenuePlot('rvCumulative',cumulative,valued,{kind:'line',context});
  revenuePlot('rvAverage',timeline,valued,{kind:'line',mode:'average',context});
  revenuePlot('rvVolume',timeline,valued,{mode:'count',context});
  const years=[...new Set(rows.map(r=>r.y))].sort((a,b)=>a-b);
  revenuePlot('rvYear',years.map(y=>({name:String(y),match:r=>r.y===y})),valued,{noCompare:true});
  revenuePlot('rvSeason',months.map((name,i)=>({name,match:r=>r.m===i+1})),valued);
  [['rvAgent','ag'],['rvModel','mo'],['rvClient','cl'],['rvNationality','na'],['rvFrame','st']].forEach(([id,field])=>{
    revenuePlot(id,revGroups(valued,field,12),valued,{horizontal:true});
  });
  revenuePlot('rvType',revGroups(valued,'t',8),valued,{kind:comparison?'bar':'pie',horizontal:comparison});
  const ranges=[[0,2000,'< 2.000 €'],[2000,4000,'2–4 mila €'],[4000,6000,'4–6 mila €'],[6000,8000,'6–8 mila €'],[8000,Infinity,'8 mila € e oltre']];
  revenuePlot('rvPrice',ranges.map(([lo,hi,name])=>({name,match:r=>r.im>=lo && r.im<hi})),valued);
  const ageRanges=[[0,31,'0–30 gg'],[31,61,'31–60 gg'],[61,91,'61–90 gg'],[91,181,'91–180 gg'],[181,Infinity,'Oltre 180 gg']];
  const ageGroups=ageRanges.map(([lo,hi,name])=>({name,match:r=>ordineAttivo(r) && r.gi!=null && r.gi>=lo && r.gi<hi}));
  ageGroups.push({name:'Età non disponibile',match:r=>ordineAttivo(r) && (r.gi==null||!Number.isFinite(r.gi)||r.gi<0)});
  revenuePlot('rvAge',ageGroups,valued);
  const customers=revGroups(valued.filter(r=>revClient(r)),'cl',20);
  revenuePlot('rvPareto',customers.map((g,i)=>{
    const first=customers.slice(0,i+1);return {name:g.name,token:first.map(x=>x.token),match:r=>first.some(x=>x.match(r))};
  }),valued,{kind:'line',mode:'share',noCompare:true});
  revenuePlot('rvScatter',revGroups(valued,'ag',12),valued,{kind:'scatter',mode:'scatter',noCompare:true});
}

function renderRevenueMetrics(rows){
  const valued=revRows(rows),total=revSum(valued),amounts=valued.map(r=>r.im).sort((a,b)=>a-b);
  const median=amounts.length?(amounts[Math.floor((amounts.length-1)/2)]+amounts[Math.floor(amounts.length/2)])/2:0;
  const topCustomers=new Map();
  valued.forEach(r=>{const k=revClient(r);if(k)topCustomers.set(k,(topCustomers.get(k)||0)+r.im);});
  const top5=[...topCustomers.values()].sort((a,b)=>b-a).slice(0,5).reduce((a,b)=>a+b,0);
  const coverage=rows.length?valued.length/rows.length*100:0;
  const cards=[
    ['Valore totale ordini',revMoney(total),'somma degli importi positivi',true],
    ['Ordini valorizzati',fmt(valued.length),uiText(['',' senza importo positivo'],fmt(rows.length-valued.length))],
    ['Importo medio',valued.length?revMoney(revAvg(valued)):'—','per ordine valorizzato'],
    ['Importo mediano',valued.length?revMoney(median):'—','metà degli importi è inferiore o uguale'],
    ['90° percentile',valued.length?revMoney(amounts[Math.ceil(amounts.length*.9)-1]):'—','soglia del 90% degli ordini'],
    ['Ordine più alto',valued.length?revMoney(amounts[amounts.length-1]):'—','massimo nel filtro attivo'],
    ['Valore ordini attivi',revMoney(revSum(valued.filter(ordineAttivo))),'con telaio e stato telaio non concluso'],
    ['Valore ordini conclusi',revMoney(revSum(valued.filter(ordineConcluso))),'bici/kit/solo telaio con STATO TELAIO: VL) CONCLUSO'],
    ['Valore non classificabile',revMoney(revSum(valued.filter(r=>statoOperativo(r)==='non classificabile'))),'altro tipo di ordine, senza telaio o senza stato telaio'],
    ['Clienti valorizzati',fmt(topCustomers.size),'nomi distinti; esclusi quelli vuoti'],
    ['Quota primi 5 clienti',total?revPct(top5/total*100):'—','clienti nominati sul valore totale'],
    ['Copertura importi',revPct(coverage),'ordini con importo positivo sul filtro']
  ];
  document.getElementById('revenueKpis').innerHTML=cards.map(([lab,num,sub,accent])=>
    localizedHtml(["<div class=\"kpi","\"><div class=\"lab\">","</div><div class=\"num\">","</div><div class=\"sub\">","</div></div>"],accent?' accent':'',labelHtml(lab),esc(num),labelHtml(sub))).join('');
  const missing=rows.filter(r=>r.im==null||!Number.isFinite(r.im)).length;
  const zero=rows.filter(r=>r.im===0).length,negative=rows.filter(r=>r.im<0).length;
  setInterfaceText(document.getElementById('revenueScope'),uiText(["","","Per BICI VENDUTA sono inclusi solo gli ordini con SI. Valori calcolati su "," ordini. Esclusi dal calcolo: "," senza importo (inclusi gli importi zero), "," con importo zero e "," con importo negativo."],F.perCompletamento?uiText(['Periodo per data completamento. ']):uiText(['Periodo per data ordine. ']),F.telaio?uiText(['Filtro «Solo con telaio» attivo. ']):'',fmt(valued.length),fmt(missing),fmt(zero),fmt(negative)));
  document.getElementById('revenueEmpty').hidden=valued.length>0;
  const compare=F.cmpYoY && HAS_PREV_YEAR;
  const box=document.getElementById('revenueComparison');box.hidden=!compare;
  if(compare){
    const current=revSum(valued.filter(r=>r.y===CUR_YEAR)),previous=revSum(valued.filter(r=>r.y===PREV_YEAR));
    setInterfaceText(box,uiText(["",": "," · ",": "," · Differenza: "," · Variazione: ",". Confronto sui dati disponibili dei due anni, con i filtri e la selezione attivi; non è una proiezione annuale."],(CUR_YEAR),revMoney(current),PREV_YEAR,revMoney(previous),revMoney(current-previous),(previous?uiText(["",""],revPct((current-previous)/previous*100)):uiText(["non calcolabile (base zero)"]))));
  }
  document.getElementById('revenueGran').disabled=compare;
  setInterfaceText(document.getElementById('revenueGranNote'),(compare?uiText(["Confronto A/P: periodicità mensile."]):uiText(["La periodicità agisce sui primi quattro grafici."])));
}

function renderRevenue(rows){
  rows=rows.filter(r=>r.venduta!==false);
  if(!charts.rvTrend)return;
  if(captureChartViews){buildRevenueCharts(rows);return;}
  renderRevenueMetrics(rows);
  REV_CHARTS.forEach(id=>charts[id].applySelectionOption(localizeAnalyticsOption(decorateChart(id),id,getLanguage()),true));
}

function showRevenue(open){
  revenueOpen=open;
  document.getElementById('overviewSection').hidden=open;
  document.getElementById('revenueSection').hidden=!open;
  document.getElementById('btnRevenue').classList.toggle('on',open);
  document.getElementById('btnOverview').classList.toggle('on',!open);
  document.getElementById('btnRevenue').setAttribute('aria-pressed',String(open));
  document.getElementById('btnOverview').setAttribute('aria-pressed',String(!open));
  if(open && !charts.rvTrend){REV_CHARTS.forEach(setupChart);update();}
  Object.values(charts).forEach(chart=>chart.resize());
}
document.getElementById('btnRevenue').onclick=()=>showRevenue(true);
document.getElementById('btnOverview').onclick=()=>showRevenue(false);
document.getElementById('revenueGran').onchange=e=>{revenueGran=e.target.value;update();};

// ---------- init ----------
function setupChart(id){
  const element=document.getElementById(id);
  const chart=charts[id]=echarts.init(element,null,{renderer:'canvas',...(element.closest('section')?.hidden?{width:1100,height:370}:{})});
  chart.applySelectionOption=chart.setOption.bind(chart);
  chart.setOption=(option,replace)=>{
    if(captureChartViews){registerChartView(id,option);return;}
    chart.applySelectionOption(localizeAnalyticsOption(decorateChart(id),id,getLanguage()),replace);
  };
  chart.on('click',params=>selectChartPoint(id,params));
  chart.on('legendselectchanged',params=>{
    const view=chartViews[id];
    if(view && view.option.series.some(series=>series.type==='pie'))selectChartCategory(id,params.name);
  });
}
function initCharts(){
  ['cMese','cTipo','cNazionalita','cImporto','cAgente','cTelaio','cModelli','cGruppi','cMarca','cVel','cCambio','cDisc','cModTempo','cAgTempo','cBiciKit','cMedioImporto','cTempoConcl','cTempoAperti'].forEach(setupChart);
}
function stateToHash(){
  const s={};
  if(F.perCompletamento)s.dc=1;
  if(F.anno!=='all')s.y=F.anno;
  if(F.vendita.length)s.vs=F.vendita;
  if(F.tipo.length)s.t=F.tipo; if(F.agente.length)s.ag=F.agente;
  if(F.modelli.length)s.mo=F.modelli; if(F.statoTelaio.length)s.st=F.statoTelaio;
  if(F.gruppo.length)s.gr=F.gruppo; if(Object.keys(F.comp).length)s.c=F.comp;
  if(!F.telaio)s.tel=0; if(F.conImporto)s.im=1; if(F.cumMese)s.cM=1; if(F.cumMod)s.cD=1; if(F.cumAg)s.cA=1;
  if(F.onlyCurYear)s.cy=1; if(F.cmpYoY)s.yoy=1;
  if(F.granMese!=='mese')s.gM=F.granMese; if(F.granMod!=='mese')s.gD=F.granMod; if(F.granAg!=='mese')s.gA=F.granAg;
  if(F.da)s.da=F.da; if(F.a)s.a=F.a;
  try{
    // In Apps Script (HtmlService) la pagina gira in un iframe sandbox gestito da Google:
    // scrivere nell'URL con history.replaceState viene lì scambiato per una navigazione
    // e innesca un ricaricamento continuo. La disattiviamo solo in quel contesto; nel file
    // statico standalone (nessun google.script) resta attiva come prima.
    const inAppsScript = (typeof google !== 'undefined' && google.script);
    if(!inAppsScript){
      history.replaceState(null,'', Object.keys(s).length?('#f='+encodeURIComponent(JSON.stringify(s))):location.pathname+location.search);
      if(parent!==window)parent.postMessage({type:'om-analytics-state',hash:location.hash},location.origin);
    }
  }catch(e){}
}
function hashToState(){
  if(!location.hash.startsWith('#f='))return false;
  try{
    const s=JSON.parse(decodeURIComponent(location.hash.slice(3)));
    if(s.dc)F.perCompletamento=true;
    if(Array.isArray(s.vs))F.vendita=s.vs.filter(v=>saleChoices.includes(v));
    if(s.y)F.anno=s.y; if(s.t)F.tipo=s.t; if(s.ag)F.agente=s.ag;
    if(s.mo)F.modelli=s.mo; if(s.st)F.statoTelaio=s.st; if(s.gr)F.gruppo=s.gr;
    if(s.c)F.comp=s.c; if(s.tel===0)F.telaio=false; if(s.im)F.conImporto=true;
    if(s.cM)F.cumMese=true; if(s.cD)F.cumMod=true; if(s.cA)F.cumAg=true;
    if(s.cy)F.onlyCurYear=true; if(s.yoy)F.cmpYoY=true;
    if(s.gM)F.granMese=s.gM; if(s.gD)F.granMod=s.gD; if(s.gA)F.granAg=s.gA; if(s.da)F.da=s.da; if(s.a)F.a=s.a;
    return true;
  }catch(e){ return false; }
}
function update(){
  syncDateMode();
  stateToHash();
  const comparison=yoyBase();
  const baseRows=comparison?comparison.cur.concat(comparison.prev):filtered();
  // Costruiamo prima le categorie e i predicati dal contesto generale, non
  // dalle selezioni precedenti: un nuovo clic può aggiungere un altro dato.
  lastRows=baseRows;
  captureChartViews=true;
  try{renderCharts(baseRows);renderGruppi(baseRows,comparison);renderRevenue(baseRows);}
  finally{captureChartViews=false;}
  // Riconcilia ogni selezione separatamente, senza cancellare le altre.
  chartSelections=chartSelections.map(selected=>{
    const view=chartViews[selected.id];
    const point=view && view.points.flat().find(point=>point && point.key===selected.key);
    return point && Object.assign({},point,{mode:selected.mode || 'include'});
  }).filter(Boolean);
  dashboardRows=applyChartSelection(baseRows);
  lastRows=dashboardRows;
  setInterfaceText(document.getElementById('inN'),fmt(dashboardRows.length));
  renderKPI(dashboardRows);
  renderCharts(dashboardRows);
  renderGruppi(dashboardRows,yoy());
  renderRevenue(dashboardRows);
  renderRiepilogoTipo(dashboardRows);
  renderTable(dashboardRows);
  refreshSelectionNote();

  // Anche i conteggi nei menu rispettano la selezione del grafico.
  const menuRows=field=>applyChartSelection(filteredCore(field,!!comparison,!!comparison))
    .filter(r=>!comparison || r.y===CUR_YEAR || r.y===PREV_YEAR);
  msModello.setCounts(countsOf(menuRows('modelli'), r=>r.mo));
  msTipo.setCounts(countsOf(menuRows('tipo'), r=>r.t));
  msAgente.setCounts(countsOf(menuRows('agente'), r=>r.ag));
  msVenduta.setCounts(countsOf(menuRows('vendita'),r=>r.vendita));
  msStatoTelaio.setCounts(countsOf(menuRows('statoTelaio'), r=>r.st));
  msGruppo.setCounts(countsOf(menuRows('gruppo'), r=>r.gr));
  compMSList.forEach(c=>{c.ms.setCounts(countsOf(menuRows('comp:'+c.key), r=>r.cmp[c.idx]));});
}
window.addEventListener('resize',()=>Object.values(charts).forEach(c=>c.resize()));
const HAD_HASH=hashToState();
if(HAD_HASH){
  msVenduta.setSelection(F.vendita);
  if(F.anno!=='all')[...segAnno.children].forEach(x=>x.classList.toggle('on',x.dataset.v===F.anno));
  document.getElementById('btnTelaio').classList.toggle('on',F.telaio);
  if(F.cumMese)document.querySelectorAll('#segCumMese button').forEach(x=>x.classList.toggle('on',x.dataset.v==='cum'));
if(F.cumMod)document.querySelectorAll('#segCumMod button').forEach(x=>x.classList.toggle('on',x.dataset.v==='cum'));
if(F.cumAg)document.querySelectorAll('#segCumAg button').forEach(x=>x.classList.toggle('on',x.dataset.v==='cum'));
if(F.granMese!=='mese')document.querySelectorAll('#segGranMese button').forEach(x=>x.classList.toggle('on',x.dataset.v===F.granMese));
if(F.granMod!=='mese')document.querySelectorAll('#segGranMod button').forEach(x=>x.classList.toggle('on',x.dataset.v===F.granMod));
if(F.granAg!=='mese')document.querySelectorAll('#segGranAg button').forEach(x=>x.classList.toggle('on',x.dataset.v===F.granAg));
  if(F.da){const s=String(F.da);dtDa.value=s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8);}
  if(F.a){const s=String(F.a);dtA.value=s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8);}
  if(F.onlyCurYear) btnCurYear.classList.add('on');
  if(F.cmpYoY && !btnYoY.disabled) btnYoY.classList.add('on'); else F.cmpYoY=false;
  syncYearControlsState();
}
// Portable snapshot of the same dashboard and the currently visible dataset.
function openChartsPdf(){
 const button=document.getElementById('btnChartsPdf');
 if(document.getElementById('chartsPdfDialog'))return;
 if(SOURCE_META.canMoney!==false&&!charts.rvTrend){REV_CHARTS.forEach(setupChart);update();}
 // Capture the same decorated values as the visible charts, before opening the chooser.
 const available=Object.keys(chartViews).filter(id=>SOURCE_META.canMoney!==false||!id.startsWith('rv')&&!['cImporto','cMedioImporto'].includes(id)).map(id=>{
  const panel=document.getElementById(id).closest('.panel');
  return {id,title:panel.querySelector('.p-title').textContent.trim(),subtitle:panel.querySelector('.p-sub')?.textContent.trim()||'',section:document.getElementById(id.startsWith('rv')?'btnRevenue':'btnOverview').textContent.trim(),option:localizeAnalyticsOption(decorateChart(id),id,getLanguage())};
 });
 const dateMode=document.getElementById('dateModeNote').textContent.trim();
 const filters=[dateMode];
 const addFilter=(label,value)=>{if(value?.length)filters.push(label+': '+value.join(', '));};
 if(F.anno!=='all')filters.push(document.querySelector('#segAnno').parentElement.querySelector('.flabel').textContent+': '+F.anno);
 for(const id of ['dtDa','dtA']){const input=document.getElementById(id);if(input.value)filters.push(input.parentElement.querySelector('.flabel').textContent+': '+input.value);}
 for(const [id,values]of [['slotTipo',F.tipo],['slotModello',F.modelli],['slotStatoTelaio',F.statoTelaio],['slotAgente',F.agente],['slotVenduta',F.vendita]])addFilter(document.getElementById(id).parentElement.querySelector('.flabel').textContent,values);
 addFilter(translate('Gruppo'),F.gruppo);
 for(const c of META.comp)addFilter(c.label,F.comp[c.key]);
 for(const id of ['btnTelaio','btnImporto','btnCurYear','btnYoY']){const el=document.getElementById(id);if(el.classList.contains('on'))filters.push(el.textContent.trim());}
 filters.push(...[...document.querySelectorAll('#dashboardSelectionNote .selection-chip')].map(el=>el.textContent.replace(/ ×$/,'').trim()));
 const generatedAt=new Date().toISOString(),snapshot={generatedAt,stamp:new Date(generatedAt).toLocaleString(getLanguage(),{timeZone:'Europe/Rome'}),title:translate('Grafici dei dati filtrati'),scope:fmt(dashboardRows.length)+' '+translate('ordini filtrati'),filterHeading:translate('Filtri applicati'),chartHeading:translate('Grafici inclusi'),filters};
 const dialog=document.createElement('dialog');dialog.id='chartsPdfDialog';dialog.className='charts-pdf-dialog';dialog.setAttribute('aria-labelledby','chartsPdfTitle');
 dialog.innerHTML=localizedHtml`<form id="chartsPdfForm"><div class="charts-pdf-heading"><h2 id="chartsPdfTitle">Esporta grafici PDF</h2><button type="button" data-pdf-close aria-label="Chiudi">×</button></div><p>Seleziona i grafici da includere. Il PDF usa i filtri e le selezioni attuali.</p><p class="compnote">${esc(snapshot.scope)}</p><div class="charts-pdf-tools"><button type="button" data-pdf-all>Tutti i grafici</button><button type="button" data-pdf-none>Nessun grafico</button></div>${[...new Set(available.map(c=>c.section))].map(section=>localizedHtml`<fieldset><legend>${esc(section)}</legend><div class="charts-pdf-choices">${available.filter(c=>c.section===section).map(c=>localizedHtml`<label><input type="checkbox" name="chart" value="${esc(c.id)}" checked>${esc(c.title)}</label>`).join('')}</div></fieldset>`).join('')}<p data-pdf-status role="status" aria-live="polite"></p><div class="charts-pdf-actions"><button type="button" data-pdf-cancel>Annulla</button><button type="submit" class="btn-exp">Esporta PDF</button></div></form>`;
 document.body.append(dialog);const controller=new AbortController(),form=dialog.querySelector('form'),submit=form.querySelector('[type=submit]'),status=form.querySelector('[data-pdf-status]');
 const updateChoice=()=>{submit.disabled=!form.querySelector('[name=chart]:checked');};
 form.addEventListener('change',updateChoice);for(const [selector,checked]of [['[data-pdf-all]',true],['[data-pdf-none]',false]])form.querySelector(selector).onclick=()=>{form.querySelectorAll('[name=chart]').forEach(input=>input.checked=checked);updateChoice();};
 for(const selector of ['[data-pdf-close]','[data-pdf-cancel]'])form.querySelector(selector).onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{controller.abort();dialog.remove();button.focus();},{once:true});
 form.onsubmit=async event=>{
  event.preventDefault();const ids=new Set(new FormData(form).getAll('chart'));if(!ids.size)return;
  form.querySelectorAll('input,[data-pdf-all],[data-pdf-none]').forEach(el=>el.disabled=true);submit.disabled=true;setInterfaceText(status,uiText(['Preparazione del PDF…']));
  try{
   const pdfLib=await loadAnalyticsPdfLibrary();if(controller.signal.aborted)return;
   const bytes=await createAnalyticsChartPdf({...snapshot,charts:available.filter(c=>ids.has(c.id))},{pdfLib,engine:echarts,isCancelled:()=>controller.signal.aborted||!dialog.isConnected});
   if(controller.signal.aborted)return;const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download='Grafici-Officine-Mattio-'+generatedAt.slice(0,10)+'.pdf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);dialog.close();
  }catch(error){if(error.name!=='AbortError'&&dialog.isConnected){setInterfaceText(status,uiText(['Esportazione PDF non riuscita. Riprova.']));form.querySelectorAll('input,[data-pdf-all],[data-pdf-none]').forEach(el=>el.disabled=false);updateChoice();}}
 };dialog.showModal();
}
document.getElementById('btnChartsPdf').addEventListener('click',openChartsPdf);
const exportButton=document.getElementById('btnOffline');exportButton.style.display=DB?'none':'';setInterfaceText(exportButton,uiText(["Esporta cruscotto HTML"]));
exportButton.addEventListener('click',async()=>{
 exportButton.disabled=true;
 try{
  const paths=['/analytics.html','/analytics.css','/js/analytics-engine.js','/js/text-search.js','/js/i18n.js','/js/i18n-catalog.js','/js/analytics-i18n.js','/vendor/echarts-5.5.0.min.js','/js/analytics-chart-pdf.js','/vendor/pdf-lib-1.17.1.min.js'];
  const responses=await Promise.all(paths.map(path=>fetch(path,{signal:AbortSignal.timeout(20000)})));
  if(responses.some(r=>!r.ok))throw Error('Esportazione non disponibile. Riprova.');
  const [template,css,engine,search,i18n,catalog,charts,echarts,pdf,pdfLib]=await Promise.all(responses.map(r=>r.text()));
  const html=buildAnalyticsExport({html:template,css,engine,search,i18n,catalog,charts,echarts,pdf,pdfLib,dataset:{rows:SOURCE_ROWS,meta:SOURCE_META},language:getLanguage(),hash:location.hash});
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='Cruscotto-Officine-Mattio-'+new Date().toISOString().slice(0,10)+'.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch(error){alert(error.message);}finally{exportButton.disabled=false;}
});

initCharts(); showRevenue(false); update();
document.addEventListener('om-language-changed',()=>{for(const id of Object.keys(chartViews))charts[id]?.applySelectionOption(localizeAnalyticsOption(decorateChart(id),id,getLanguage()),true);refreshSelectionNote();});
} // fine avviaApp()

// Data is supplied only by the authenticated management application.
let started=false;
function startDataset(dataset){
 if(started)return;
 if(typeof echarts==='undefined'){setInterfaceText(document.getElementById('analyticsStatusMessage'),uiText(["Grafici non caricati. Controlla la connessione e premi Riprova."]));return;}
 started=true;document.getElementById('analyticsStatus').hidden=true;
 avviaApp(dataset);
 if(dataset.meta.canMoney===false){
  document.getElementById('btnRevenue').hidden=true;
  for(const id of ['cImporto','cMedioImporto'])document.getElementById(id).closest('.panel').hidden=true;
 }
 if(parent!==window)parent.postMessage({type:'om-analytics-loaded'},location.origin);
}
window.addEventListener('message',event=>{
 if(event.source!==parent||event.origin!==location.origin)return;
 if(event.data?.type==='om-analytics-error'){setInterfaceText(document.getElementById('analyticsStatusMessage'),uiText(["Impossibile caricare le nazionalità dei clienti. Premi Riprova."]));return;}
 if(event.data?.type==='om-analytics-language'){setLanguage(event.data.language,{persist:false});return;}
 if(event.data?.type!=='om-analytics-data')return;
 setLanguage(event.data.language||'it',{persist:false});startDataset(event.data.dataset);
});
if(DB)startDataset(DB);
else if(parent!==window)parent.postMessage({type:'om-analytics-ready'},location.origin);
else setInterfaceText(document.getElementById('analyticsStatusMessage'),uiText(["Apri Analisi e report dal gestionale ed effettua l’accesso."]));
document.getElementById('analyticsRetry').onclick=()=>location.reload();
