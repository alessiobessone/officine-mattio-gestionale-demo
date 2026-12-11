/** Profilo vettoriale Vento RT, basato sulle immagini del catalogo Officine Mattio.
 * Riferimento: https://www.officinemattio.com/bikes/vento-rt
  */
export function drawCustomerBike(page,P,{x,y,scale,frameKit=false}){
 const color=hex=>P.rgb(...[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255));
 const ink=color('071222'),metal=color('58748c'),silver=color('a4bed2'),pearl=color('e7ecf0'),highlight=color('fbfcff'),carbon=color('202a35');
 const point=(a,b)=>({x:x+a*scale,y:y-b*scale});
 const line=(a,b,c,d,stroke=metal,width=1)=>page.drawLine({start:point(a,b),end:point(c,d),color:stroke,thickness:width*scale,lineCap:P.LineCapStyle.Round});
 const circle=(a,b,r,stroke,width=1,fill)=>page.drawCircle({...point(a,b),size:r*scale,borderColor:stroke,borderWidth:width*scale,color:fill});
 const path=(d,fill,stroke,width=1)=>page.drawSvgPath(d,{x,y,scale,color:fill,borderColor:stroke,borderWidth:stroke?width:undefined,borderLineCap:P.LineCapStyle.Round});
 for(const hub of frameKit?[]:[92,312]){
  circle(hub,161,77,metal,1.1,ink);
  circle(hub,161,74,silver,1.4);
  circle(hub,161,67,color('374857'),10);
  circle(hub,161,61,color('758fa7'),.7);
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,offset=(i%2?.34:-.34);
   line(hub+Math.cos(angle+offset)*10,161+Math.sin(angle+offset)*10,hub+Math.cos(angle)*61,161+Math.sin(angle)*61,metal,.66);
   line(hub+Math.cos(angle)*75,161+Math.sin(angle)*75,hub+Math.cos(angle)*77,161+Math.sin(angle)*77,silver,.55);
  }
  circle(hub,161,17,silver,1.4,ink);
  circle(hub,161,13,metal,1);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;circle(hub+Math.cos(a)*14.8,161+Math.sin(a)*14.8,1.05,metal,.5);
  }
  circle(hub,161,6,silver,1.2,ink);
 }
 // Low seat stays, squared aero down tube and the deep crown of the Vento RT.
 path('M260 76 C272 77 275 88 280 100 L316 160 Q317 166 308 166 L271 102 L259 86 Z',pearl,metal);
 path('M270 93 L274 94 L311 159 L308 159 Z',highlight);
 path('M88 157 L148 99 L154 103 L98 159 L181 172 L179 180 L90 166 Z',pearl,metal,.8);
 path('M102 160 L174 173 L174 175 L100 163 Z',highlight);
 path('M144 75 C182 71 228 63 260 57 Q269 56 273 64 L275 83 Q273 92 258 100 L187 177 L173 177 L173 165 C196 142 215 121 230 102 L256 77 L258 66 L150 82 Z',pearl,metal,1);
 path('M147 73 L156 74 C161 103 170 144 186 172 L177 182 Q171 180 169 165 L144 83 Z',pearl,metal,1);
 path('M151 78 L257 61 L260 64 L153 80 Z M184 171 C216 134 242 108 266 83 L269 83 C251 106 220 140 186 174 Z',highlight);
 path('M216 119 L237 95 L240 97 L222 119 Z M235 97 L248 83 L252 82 L246 91 Z',carbon);
 line(150,72,135,22,carbon,9);
 line(147,70,134,24,metal,1);
 if(!frameKit){
 path('M111 13 Q127 9 152 13 L164 16 L164 19 Q149 19 138 21 L117 19 Z',carbon,silver,.85);
 path('M119 19 Q132 30 153 19',undefined,silver,1.15);
 }
 path('M254 56 L252 51 Q270 43 285 43 L304 41 Q313 37 318 32 Q324 32 327 40 L320 47 L306 48 C309 61 298 76 274 79 L272 73 C286 70 299 65 299 54 L293 48 Q274 48 256 59 Z',carbon,silver,.85);
 if(!frameKit)path('M320 44 L327 43 L329 59 L325 70 L321 67 L323 57 Z',carbon,metal,1);
 line(255,52,282,46,metal,.8);
 if(frameKit)return;
 path('M202 133 L199 115 Q197 110 201 111 L215 115',undefined,silver,1.2);
 circle(92,161,11,silver,1,ink);
 for(const r of [8,6,4])circle(92,161,r,metal,.75);
 const ringX=177,ringY=177;
 line(91,154,177,154,silver,1.3);
 line(82,199,177,199,silver,1.3);
 circle(ringX,ringY,22,silver,1.15,ink);
 circle(ringX,ringY,18,metal,1);
 for(let i=0;i<34;i++){
  const a=i*Math.PI/17;
  line(ringX+21*Math.cos(a),ringY+21*Math.sin(a),ringX+24*Math.cos(a),ringY+24*Math.sin(a),silver,.7);
 }
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7;
  line(ringX,ringY,ringX+17*Math.cos(a),ringY+17*Math.sin(a),metal,2.6);
 }
 circle(ringX,ringY,5,silver,1,ink);
 line(ringX,ringY,212,183,silver,4.7);
 line(206,183,221,183,silver,2.8);
 line(90,167,81,192,metal,5);
 circle(81,192,5,silver,1,ink);
 circle(90,181,3,silver,1,ink);
}
