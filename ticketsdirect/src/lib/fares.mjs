// Persist only explicit choices per trip. Imported package and stock IDs remain stable.
const defaults=[
 ['adult','Adulto','Adult','Erwachsener','per-person',261],
 ['child','Niño','Child','Kind','per-person',262],
 ['vehicle','Vehículo','Vehicle','Fahrzeug','per-vehicle',339],
 ['boat','Barco','Boat','Boot','per-ship',558],
 ['transfer','Transporte','Transfer','Transfer','extra']
].map(([key,es,en,de,unit,id])=>({key,es,en,de,unit,id,price:null}));
const pairs=new Map([[13668,13689],[13676,13693],[13672,13691],[13664,13687],[12036,13697],
 [13643,13695],[13529,13530],[13531,13532],[13533,13534],[13536,13537],[13538,13539],[13540,13541],
 [10232,13567],[12124,4473],[10250,10256],[4584,10257],[12028,12029],[4750,4751]]);
const transferIds=new Set(pairs.values());
export const templates=panel=>panel.standards?.main?.templates||defaults;
const valid=(ok,message)=>{if(!ok)throw Object.assign(Error(message),{safe:true})};
const amount=v=>v===null||Number.isFinite(v)&&v>=0&&v<=100000&&Number(v.toFixed(2))===v;
const units=['per-person','per-vehicle','per-ship','per-group'];
const names=r=>({es:r.es,en:r.en||r.es,de:r.de||r.en||r.es});
function label(r){
 const out={};
 for(const k of ['es','en','de']){
   valid(typeof r[k]==='string'&&r[k].length<=65&&!/[<>\x00-\x1f]/.test(r[k]),'Revisa los nombres de las tarifas y los extras.');
   out[k]=r[k].trim();
 }
 valid(out.es,'Indica el nombre en español.');
 return out;
}
function unique(rows){
 const seen=new Set(),keys=new Set();
 valid(Array.isArray(rows)&&rows.length<=50,'Se admiten hasta 50 opciones por grupo.');
 for(const r of rows){
   valid(r&&typeof r.key==='string'&&!keys.has(r.key)&&typeof r.es==='string','Hay opciones repetidas.');
   const name=r.es.trim().toLowerCase();
   valid(!seen.has(name),'No repitas el mismo nombre en el grupo.');
   keys.add(r.key);seen.add(name);
 }
}
export function checkTemplates(input,current){
 unique(input);
 valid(current.every(c=>input.some(r=>r.key===c.key)),'No puedes eliminar las plantillas existentes.');
 return input.map(r=>{
   const prev=current.find(c=>c.key===r.key);
   valid(prev?r.unit===prev.unit:/^s[a-f0-9]{16}$/.test(r.key)&&[...units,'extra'].includes(r.unit),'Tipo de plantilla inválido.');
   valid(amount(r.price),'Revisa el importe de referencia.');
   return {key:r.key,...label(r),unit:r.unit,id:prev?.id,price:r.price};
 });
}
export function checkPlan(input,current){
 valid(Array.isArray(input)&&input.length===current.length,'Revisa las modalidades de la excursión.');
 return current.map((group,i)=>{
   const data=input[i];
   valid(data?.id===group.id,'Modalidad no válida.');
   const clean=(rows,existing,extra)=>{
     unique(rows);
     valid(existing.every(c=>rows.some(r=>r.key===c.key)),'Desactiva la opción que no necesites.');
     return rows.map(r=>{
       const prev=existing.find(c=>c.key===r.key);
       const custom=prev?.custom||!prev;
       valid(prev||/^c[a-f0-9]{16}$/.test(r.key),'Opción desconocida.');
       valid(typeof r.active==='boolean'&&amount(r.price),'Indica un precio válido con un máximo de dos decimales.');
       valid(!prev?.grouped||prev.price===r.price,'Se conserva la tarifa por tramos.');
       const perRate=prev?.prices;
       valid(!r.active||perRate||r.price!==null,'Indica un precio en cada opción activa. Usa 0 si es gratuita.');
       const out={...prev,key:r.key,price:r.price,active:r.active};
       if(custom){
         valid(extra||units.includes(r.unit),'Unidad no válida.');
         Object.assign(out,label(r),{custom:true,unit:extra?'extra':r.unit});
       }
       if(perRate){
         out.prices={};
         for(const rate of data.rates){
           const price=r.prices?.[rate.key]??null;
           valid(amount(price)&&(!r.active||!rate.active||price!==null),'Indica el transporte para cada tarifa activa. Usa 0 si es gratuito.');
           out.prices[rate.key]=price;
         }
       }
       return out;
     });
   };
   const rates=clean(data.rates,group.rates,false);
   valid(rates.some(r=>r.active&&r.price>0),'Activa al menos una tarifa de pago en cada modalidad.');
   const extras=clean(data.extras,group.extras,true);
   return {id:group.id,rates,extras};
 });
}
function setRows(rows,saved){
 for(const old of saved||[]){
   const r=rows.find(x=>x.key===old.key);
   if(r){
     r.active=old.active;r.price=old.price;
     if(r.prices)r.prices=old.prices;
   }else if(old.custom)rows.push({...old});
 }
}
function planFor(pkg,partner,defs,saved,links,es){
 const rates=[],extras=[];
 const idFor=id=>es?links.categories[id]||id:id;
 for(const c of pkg.categories){
   const def=defaults.find(r=>r.id&&idFor(r.id)===c.id);
   const name=({Pensioner:'Jubilado',Baby:'Bebé',Group:'Grupo',Double:'Doble',Triple:'Triple','Child 3-8':'Niño de 3 a 8 años','3 hours':'3 horas','2 hours':'2 horas','30 Min Child':'Niño · 30 min','2 Person':'2 personas'})[c.label]||c.label;
   const original=defs.find(r=>def&&r.key===def.key);
   const rate=original||{key:'import'+c.id,es:name,en:c.label,de:'',unit:c.unit};
   // Correct the reversed Papagayo adult amounts before computing the uplift.
   const price=pkg.id===4584&&def?.key==='adult'&&c.price===74?71:c.price;
   rates.push({...rate,id:c.id,price,active:true,grouped:!!c.groups?.length});
 }
 for(const def of defs){
   if(def.unit==='extra'){
     const x={...def,active:false};
     if(partner&&def.key==='transfer'){
       x.active=true;x.price=null;x.prices={};
       for(const rate of rates.filter(r=>r.active)){
         const other=partner.categories.find(c=>c.id===rate.id);
         if(!other)throw Error('Missing matching transfer '+partner.id);
         const gross=partner.id===10257&&rate.key==='adult'&&other.price===71?74:other.price;
         x.prices[rate.key]=Math.round((gross-rate.price)*100)/100;
         if(x.prices[rate.key]<0)throw Error('Revisar el transporte de '+pkg.id);
       }
     }
     extras.push(x);
   }else if(!rates.some(r=>r.key===def.key))rates.push({...def,id:def.id?idFor(def.id):undefined,active:false});
 }
 setRows(rates,saved?.rates);setRows(extras,saved?.extras);
 return {id:pkg.id,rates,extras};
}
export function initialPlan(panel){
 return [planFor({id:0,categories:[]},null,templates(panel),null,{},false)];
}
export function prepareFares(t,panel,links){
 const saved=panel.trip?.[t.slug]?.pricing||panel.newTrips?.[t.slug]?.pricing;
 const defs=templates(panel);
 const plans=t.farePlans=[];
 if(!t.price.packages.length){
   plans.push(...initialPlan(panel));
   if(!saved)return;
   const pkg={id:8000000+t.id,name:'Standard',description:'',primary:true,minTravellers:1,categories:[]};
   t.price.packages.push(pkg);
   t.bookingEs=null;
   t.createCalendar=true;
   plans.length=0;
 }
 const spanish=t.bookingEs?.price.packages||[];
 const independent=spanish.filter(p=>!links.packages[p.id]);
 const primary=[...t.price.packages,...independent];
 const newTrip=!!panel.newTrips?.[t.slug];
 for(const p of primary){
   if(transferIds.has(p.id))continue;
   const es=independent.includes(p);
   const partner=primary.find(x=>x.id===pairs.get(p.id));
   const stored=saved?.find(g=>g.id===p.id||g.id===0&&(newTrip||t.createCalendar));
   const plan=planFor(newTrip&&stored?{...p,categories:[]}:p,partner,defs,stored,links,es);
   const translated=spanish.find(q=>links.packages[q.id]===p.id);
   const title=translated?.name||p.name;
   plan.title=(es?'ES · ':t.bookingEs&&!translated?'EN/DE · ':'')+(partner?cleanTitle(title,'es'):title);
   plans.push(plan);
   function apply(pkg,withTransfer,linked){
     if(!pkg)return;
     const map=id=>linked?links.categories[id]||id:id;
     const transfer=plan.extras.find(x=>x.prices);
     if(partner){
       pkg.name=cleanTitle(pkg.name,linked||es?'es':'en');pkg.description='';
       if(withTransfer){
         pkg.transferOnly=true;
         pkg.blocked=!transfer.active;
       }else if(transfer.active){
         pkg.transferId=linked?spanish.find(x=>links.packages[x.id]===partner.id)?.id:partner.id;
       }
     }
     // Use the existing IDs for imported fares; generated IDs are stable across languages.
     const rows=plan.rates.filter(r=>r.active).map(r=>{
       const id=r.id?map(r.id):r.key;
       const old=pkg.categories.find(c=>c.id===id);
       const c=old?{...old}:{id,min:0,max:30,required:false,groups:[],ages:'',unit:r.unit};
       if(!old||old.price!==r.price||partner||newTrip){
         c.price=c.regular=r.price;c.sale=null;c.fixedPrice=true;
       }
       c.names=names(r);c.label=c.names.en;
       if(newTrip||!old)c.unit=r.unit;
       return c;
     });
     if(stored&&rows[0].price===0)rows.unshift(...rows.splice(rows.findIndex(c=>c.price>0),1));
     pkg.categories=rows;
     pkg.extras=plan.extras.filter(x=>x.active).map(x=>{
       const extra={key:x.key,names:names(x),price:x.price};
       if(x.prices){
         extra.byRate=Object.fromEntries(plan.rates.filter(r=>r.active).map(r=>[r.id?map(r.id):r.key,x.prices[r.key]??0]));
       }
       return extra;
     });
     if((stored||partner)&&!withTransfer&&(pkg.primary||pkg===(linked||es?spanish:t.price.packages)[0])){
       const offer=linked||es?t.bookingEs.price:t.price;
       const main=rows.find(c=>c.price>0),child=rows.find(c=>c.names.en==='Child'||[262,419].includes(c.id));
       offer.from=main.price;offer.unit=main.unit;
       offer.child=child?{price:child.price,ages:child.ages||''}:null;
     }
   }
   apply(p,false,false);
   apply(partner,true,false);
   apply(translated,false,true);
   if(partner)apply(spanish.find(q=>links.packages[q.id]===partner.id),true,true);
 }
}
function cleanTitle(name,lang){
 const short=name.replace(/\s*(?:–|-)\s*(?:no pick-up|hotel pick-up|sin recogida|con recogida)$/i,'').replace(/ with transfer$/i,'');
 return /seater|plazas|minute/i.test(short)?short:lang==='es'?'Estándar':'Standard';
}
