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
   band([[{image:logo,width:148,margin:[4,3,0,3]},{stack:[
    {text:'E-TICKET',bold:true,fontSize:15,color:'#fff23b',margin:[0,4,0,2]},
    {text:d.number+'  ·  v'+revision,bold:true,color:'white'}
   ],alignment:'right',margin:[0,0,6,0]}]],['*','*'],navy),
   ...(d.demo?[{text:'DEMO   ·   NOT VALID FOR TRAVEL   /   PRUEBA SIN VALIDEZ',bold:true,color:'#aa351b',alignment:'center',margin:[0,5,0,4]}]:[]),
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
