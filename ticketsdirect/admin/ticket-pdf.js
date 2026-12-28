// The browser download and the server attachment share the same template.
let assets;
function loadScript(name){
 return new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.src='/admin/'+name+'?v=0.2.23';el.onload=resolve;
  el.onerror=()=>reject(Error('No se pudo cargar el generador de PDF. Vuelve a intentarlo.'));
  document.head.append(el);
 });
}
async function loadAssets(){
 await loadScript('pdfmake.min.js');
 await loadScript('vfs_fonts.js');
 const image=await fetch('/assets/brand/logo-header.png');
 if(!image.ok)throw Error('No se pudo cargar el logotipo.');
 const bytes=new Uint8Array(await image.arrayBuffer());
 return 'data:image/png;base64,'+btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
}
export function ready(){
 return assets??=loadAssets().catch(error=>{assets=null;throw error});
}
const navy='#302585',blue='#1168a6',muted='#505d76',pale='#f1f5fb';
const euro=n=>(n/100).toFixed(2).replace('.',',')+' €';
// A4 width less the two 34 pt margins. Keep the ticket ID as selectable text.
const coastline=`<svg xmlns="http://www.w3.org/2000/svg" width="527" height="80" viewBox="0 0 527 80">
 <defs>
  <linearGradient id="sky">
   <stop stop-color="#241960"/><stop offset=".46" stop-color="#35288d"/>
   <stop offset=".81" stop-color="#4851b7"/><stop offset="1" stop-color="#354195"/>
  </linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0.2" y2="1">
   <stop stop-color="#26c8db"/><stop offset="1" stop-color="#1664b5"/>
  </linearGradient>
  <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#fff660"/><stop offset="1" stop-color="#ffad41"/>
  </linearGradient>
 </defs>
 <path fill="url(#sky)" d="M12 0H342V80H12Q0 80 0 68V12Q0 0 12 0"/>
 <path fill="#261d6d" d="M342 0H515Q527 0 527 12V68Q527 80 515 80H342Z"/>
 <circle cx="266" cy="43" r="36" fill="#ffffff" opacity=".045"/>
 <circle cx="266" cy="43" r="28" fill="#ffffff" opacity=".08"/>
 <circle cx="266" cy="43" r="21" fill="url(#sun)"/>
 <path fill="#8675cb" d="M168 66L200 53L216 50L230 40L238 38L242 40L252 41L258 46L277 52L289 60V68Z"/>
 <path fill="#dc8393" d="M237 38L243 39L252 40L259 45L277 52L260 49L249 44L245 44Z"/>
 <path fill="#5548a5" d="M342 38L327 42L312 50L303 51L293 55L277 58L342 61Z"/>
 <path fill="#32277c" d="M342 47L328 48L314 55L300 58H342Z"/>
 <path fill="url(#water)" d="M181 58H342V80H122Z"/>
 <path fill="#95f0e2" d="M195 58H342L315 59L285 58.6L239 61Z"/>
 <path fill="#ffef9f" d="M245 59H281L257 60L274 61L248 62L268 63L258 64L276 65L250 66L264 67L256 69L261 70L240 71Z"/>
 <path fill="#42358f" d="M91 80Q178 70 204 48L218 42L230 43L238 49L251 55L264 59L241 60L231 71L179 80Z"/>
 <path fill="#7563be" d="M218 42L230 43L238 49L251 55L264 59L244 57L230 50Z"/>
 <path fill="#251d6c" d="M12 80Q0 80 0 68V61C63 76 120 79 174 60L192 51L202 50L212 54L222 57L228 63L245 68L254 69L217 72L203 76L178 80Z"/>
 <path fill="#1256a2" d="M153 80Q242 76 268 71Q300 65 342 69V80Z"/>
 <path fill="#56d8e0" d="M178 80Q225 75 269 70Q313 65 342 68Q305 67 268 72L219 79Z"/>
 <path fill="#2a2585" d="M201 80Q245 78 290 73Q326 68 342 72V80Z"/>
 <path fill="#fff" d="M295 37L295 57L282 58Q289 52 295 37 M297 42L306 57H297Z"/>
 <path fill="#211860" d="M280 60L307 59L303 63H285Z"/>
 <path fill="none" stroke="#fff" stroke-width="1.25" stroke-linecap="round" d="M213 25Q217 24 220 28Q221 24 226 23 M229 18Q232 18 234 20Q235 17 238 17 M295 23Q299 22 302 26Q303 22 308 21"/>
 <path stroke="#bbb7f2" stroke-width=".85" stroke-dasharray="2.5 3" d="M342 9V71"/>
 <circle cx="342" r="5" fill="#fff"/><circle cx="342" cy="80" r="5" fill="#fff"/>
</svg>`;
function ticketHeader(logo,number,revision,demo){
 return [
  {svg:coastline,width:527,margin:[0,0,0,-80]},
  {columns:[
   {width:342,stack:[{image:logo,width:163,margin:[17,18,0,0]}]},
   {width:185,alignment:'center',stack:[
    {text:'E-TICKET',bold:true,fontSize:17,characterSpacing:2,color:'#fff342',margin:[0,17,0,4]},
    {text:number+'  ·  v'+revision,fontSize:9.5,bold:true,color:'#ffffff'}
   ]}
  ],margin:[0,0,0,demo?19:24]},
  ...(demo?[{text:'DEMO   ·   NOT VALID FOR TRAVEL   /   PRUEBA SIN VALIDEZ',bold:true,fontSize:9,color:'#aa351b',alignment:'center',margin:[0,7,0,4]}]:[])
 ];
}
export function definition({document:d,revision,token},logo,origin=location.origin){
 const m=d.manual,url=origin+'/admin/?ticket='+token;
 const cell=(label,value)=>({stack:[{text:label,fontSize:8,color:muted,margin:[0,0,0,2]},{text:String(value||'—'),bold:true}]});
 const band=(body,widths=['*','*'],fillColor=pale)=>({
  table:{widths,body,dontBreakRows:true},margin:[0,0,0,2],
  layout:{vLineWidth:()=>0,hLineWidth:()=>0.8,hLineColor:()=>'#ffffff',fillColor:()=>fillColor,
   paddingLeft:()=>8,paddingRight:()=>8,paddingTop:()=>5,paddingBottom:()=>5}
 });
 const heading=text=>({text,bold:true,fontSize:12,color:blue,margin:[0,10,0,5]});
 const price=(text,i)=>({text:String(text),alignment:i?'right':'left'});
 const pending=d.total-d.paid;
 const date=d.departure.replace(/^(\d{4})-(\d{2})-(\d{2})/,'$3/$2/$1');
 return {
  pageSize:'A4',pageMargins:[34,28,34,40],info:{title:d.number,author:'Tickets Direct'},
  defaultStyle:{font:'Roboto',fontSize:10,lineHeight:1.13,color:'#1b2342'},
  footer:(p,n)=>({text:(d.demo?'DEMO   •   ':'')+d.number+'   /   v'+revision+'     ·     Tickets Direct Lanzarote     ·     '+p+' / '+n,alignment:'center',fontSize:8,color:muted}),
  content:[
   ...ticketHeader(logo,d.number,revision,d.demo),
   {columns:[{width:'*',stack:[
     {text:d.tour,bold:true,color:navy,fontSize:17,margin:[0,6,0,4]},
     {text:d.package,color:muted,margin:[0,0,0,9]},
     {columns:[cell('Departure / Salida',date),cell('Language / Idioma',m.language)]},
     {columns:[cell('Locator / Localizador',m.locator),cell('Booking / Reserva',d.reference)],margin:[0,8,0,5]}
    ]},{width:116,stack:[{qr:url,fit:102,eccLevel:'M',alignment:'center',margin:[0,7,0,5]},
     {text:'Verify / Verificar',link:url,decoration:'underline',color:blue,fontSize:9,alignment:'center'}]}],columnGap:10},
   heading('Passenger details / Datos del viajero'),
   band([
    [cell('Customer / Cliente',d.customer),cell('Country / País',m.country)],
    [cell('Email / Correo',d.email),cell('Phone / Teléfono',d.phone)],
    [cell('Hotel & room / Hotel y habitación',m.hotel),cell('Issue date / Emisión',d.date+'  ·  '+(d.office?(d.seller?'OFICINA · '+d.seller:'VENTA EN OFICINA'):'VENTA ONLINE'))]
   ]),
   band([[cell('Pickup point / Punto de recogida',m.point),cell('Pickup time / Hora de recogida',m.time)]],['*',145],'#fff6cf'),
   heading('Price / Precio'),
   band([['Rate / Tarifa','Units / Uds.','Price / Precio','Subtotal'].map((v,i)=>({...price(v,i),color:'white',bold:true,fillColor:blue})),
    ...d.rates.map(p=>[p.label,p.qty,euro(Math.round(p.price*100)),euro(Math.round(p.qty*p.price*100))].map(price))],['*',67,83,85]),
   ...(d.discount?[band([[cell('Discount / Descuento','−'+euro(d.discount))]],['*'])]:[]),
   band([[cell('Total',euro(d.total)),cell('Paid / Pagado',euro(d.paid)),cell('Balance / Pendiente',euro(pending))]],['*','*','*'],'#e2eefb'),
   ...(pending?[{text:'Pay the balance to the excursion staff on departure. / Abona el saldo al personal de la excursión a la salida.',color:muted,fontSize:8,margin:[0,3,0,0]}]:[]),
   ...(m.notes?[heading('Notes / Notas'),{text:m.notes}]:[]),
   {unbreakable:true,stack:[heading('Terms & conditions / Términos y condiciones'),
    {text:'We reserve the right to cancel excursions and change itineraries should circumstances require. In case of cancellation without prior notice, all expenses required by the excursion providers will be deducted from the amount paid. Children under the age of 3 go free.',fontSize:8,color:muted},
    {text:'Se reserva el derecho de anular las excursiones y modificar itinerarios si las circunstancias lo requieren. En caso de cancelación sin aviso previo, se descontarán del importe pagado los gastos que exijan los proveedores de excursiones. Niños hasta 3 años gratis.',margin:[0,4,0,0],fontSize:8,color:muted}]}
  ]
 };
}
export async function download(ticket){
 const logo=await ready();
 const pdf=window.pdfMake.createPdf(definition(ticket,logo));
 const blob=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Vuelve a abrir la reserva para descargar el PDF.')),20000);
  pdf.getBlob(data=>{clearTimeout(timer);resolve(data)});
 });
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=ticket.document.number+'-v'+ticket.revision+'.pdf';
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
