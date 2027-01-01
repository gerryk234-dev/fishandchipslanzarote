import fs from 'node:fs';
import path from 'node:path';
import {openDays} from './aquapark-season.mjs';
import {aquaparkId} from './aquapark.mjs';

// Never overwrite an import. Only the fields explicitly changed in the panel win.
export function readPanel(dir) {
  const file=path.join(dir, 'management.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {};
}
const paragraphs = text => text.split(/\n+/).filter(Boolean).map(s=>'<p>'+s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>').join('');
const lines = text => text.split('\n').map(s=>s.trim()).filter(Boolean);
const languages=['es','en','de'];
function translate(obj, edits, fields) {
  for (const field of fields) for(const lang of languages) {
    const value=edits?.[field+'.'+lang];
    if(value!=null) (obj[field]??={})[lang]=value;
  }
}
function simple(obj, edits, fields) {
  for(const key of fields) if(edits?.[key]!=null) obj[key]=edits[key];
}
function newTrip(n,images){
  const pair=value=>({en:value,es:value});
  const pkg={id:n.id,name:'Standard',description:'',primary:true,minTravellers:1,categories:[
    {id:261,label:'Adult',price:n.price,regular:n.price,unit:'per-person',min:1,max:100,required:true,groups:[]}
  ]};
  const image=images.find(i=>i.src===n.image);
  if(!image)throw Error('Falta la imagen de '+n.slug);
  return {id:n.id,slug:n.slug,path:{en:'/trip/'+n.slug+'/',es:'/es/trip/'+n.slug+'/'},
    name:{en:n.en,es:n.es},seo:pair({}),overview:{en:paragraphs(n.introEn),es:paragraphs(n.introEs)},
    includes:pair([]),excludes:pair([]),itinerary:pair([]),info:pair([]),faqs:pair([]),details:pair({}),
    hours:n.hours,duration:{period:n.hours,unit:'hours'},minAge:null,payment:{type:'percent',value:n.deposit},
    depositPercent:n.deposit,price:{from:n.price,unit:'per-person',child:null,packages:[pkg]},
    bookingRules:{code:'TD-'+n.id,cutoff:{period:0,unit:'days'}},taxonomies:{difficulty:[],duration:[],tags:[]},
    types:[n.category],destinations:[],activities:[],languages:[],pickups:[],images:[{...image,alt:n.en}],modified:n.created};
}

// The gallery has its own order. Keep the card cover and curated photo indices intact.
export function galleryPhotos(t,panel) {
  const order=panel.trip?.[t.slug]?.photoOrder;
  const photos=new Map(t.images.map(image=>[image.src,image]));
  if(!order)return [...photos.values()];
  const media=new Map((panel.media||[]).map(image=>[image.src,image]));
  const sorted=[];
  for(const src of order){
    const image=photos.get(src)||media.get(src);
    if(image)sorted.push(image);
    photos.delete(src);
  }
  return [...sorted,...photos.values()];
}

export function applyCatalogue({panel:p,raw,site,categories,resorts,places,profiles,pk}){
  const images=raw.trips.flatMap(t=>t.images).concat(p.media||[]);
  for(const n of Object.values(p.newTrips||{})) raw.trips.push(newTrip(n,images));
  for(const t of raw.trips){
    const e=p.trip?.[t.slug];
    if(!e)continue;
    translate(t,e,['name']);
    if(e.cover){
      const cover=images.find(i=>i.src===e.cover);
      if(cover)t.images=[cover,...t.images.filter(i=>i.src!==cover.src)];
    }
    for(const l of languages){
      for(const field of ['title','description']) if(e[field+'.'+l]!=null)
        t.seo[l]={...(t.seo[l]||{}),[field]:e[field+'.'+l]};
      if(e['overview.'+l]!=null)t.overview[l]=paragraphs(e['overview.'+l]);
      for(const key of ['includes','excludes'])if(e[key+'.'+l]!=null)t[key][l]=lines(e[key+'.'+l]);
      for(const key of ['faqs','itinerary'])if(e[key+'.'+l]!=null)t[key][l]=lines(e[key+'.'+l]).map(row=>{
        const i=row.indexOf('|'),a=row.slice(0,i).trim(),b=row.slice(i+1).trim();
        return key==='faqs'?[a,b]:{title:a,text:b};
      });
    }
    if(e.hours!=null){ t.hours=e.hours;t.duration={period:Math.round(e.hours*60),unit:'minutes'};
      if(Number.isInteger(e.hours)) t.duration={period:e.hours,unit:'hours'}; }
    if(e.age!=null)t.minAge=e.age||null;
    if(e.cutoff!=null)t.bookingRules.cutoff={period:e.cutoff,unit:'days'};
    if(e.deposit!=null){
      t.payment={type:e.rule||t.payment?.type||'percent',value:e.deposit,fullPayment:false};
      t.depositPercent=t.payment.type==='percent'?e.deposit:null;
    }
    if(e.category)t.types=[e.category,...t.types.filter(x=>x!==e.category)];
    for(const offer of [t.price,t.bookingEs?.price].filter(Boolean)){
      const main=offer.packages.find(s=>s.primary)||offer.packages[0];
      const reference=main?.categories.find(c=>c.price===offer.from&&!/child|infant|senior/i.test(c.label));
      for(const pkg of offer.packages){
        for(const c of pkg.categories){
        const price=e['fare.'+pkg.id+'.'+c.id];
        if(price==null)continue;
        if(c===reference)offer.from=price;
        if(offer.child && /child|kid/i.test(c.label) && offer.child.price===c.price)offer.child.price=price;
        Object.assign(c,{price,regular:price,sale:null,fixedPrice:true});
        }
      }
    }
  }
  for(const [kind,list] of Object.entries({categories,resorts,places}))
    for(const obj of list)translate(obj,p[kind]?.[obj.slug],['name','h1','meta','intro']);
  for(const o of profiles){
    const e=p.offices?.[o.id];
    simple(o,e,['name','phone','streetAddress','postalCode','locality','mapsUrl']);
    if(e) simple(o.hours??={days:'daily'},e,['opens','closes']);
  }
  const cfg=p.site?.main;
  simple(site,cfg,['name','shortName','phone','email','whatsapp']);
  if(cfg?.phone) site.phoneHref=cfg.phone.replace(/\s/g,'');
  for(const k of Object.keys(site.social))if(cfg?.['social.'+k])site.social[k]=cfg['social.'+k];
  for(const [id,e] of Object.entries(p.pickup||{})){
    if(e.disabled)continue;
    pk.points.push({id,kind:e.kind,resort:e.resort||null,name:{es:e.es,en:e.en,de:e.en},address:e.address,
      notes:{es:e.address,en:e.address,de:e.address},geo:e.lat!=null&&e.lng!=null?[e.lat,e.lng]:null});
    pk.assignments.push({tours:[e.tour],points:[{point:id,time:e.time||null}]});
  }
}

// Expose plain paragraphs and headings only. Never accept HTML from an editor.
export function copyBlocks(obj,kind,edits={}){
  const blocks=[];
  const apply=(html,prefix)=>{
    let n=0;
    return html.replace(/<(p|h[2-5]|li)(\s[^>]*)?>([^<>]+)<\/\1>/gi,(original,tag,attrs,text)=>{
      const key=prefix+'.'+(n++);
      if(!text.trim()||text.includes('[['))return original;
      const next=edits[key];
      blocks.push({key,label:tag==='p'?'Párrafo':tag==='li'?'Lista':'Encabezado',text:text.trim().replaceAll('&amp;','&').replaceAll('&nbsp;',' ')});
      if(next==null)return original;
      return '<'+tag+(attrs||'')+'>'+next.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</'+tag+'>';
    });
  };
  for(const l of ['es','en']){
    if(kind==='posts')obj.blocks[l]?.forEach((b,i)=>{if(b.t==='html')b.html=apply(b.html,'part.'+l+'.'+i)});
    if(kind==='guides'&&obj[l]?.body)obj[l].body=apply(obj[l].body,'part.'+l);
    if(kind==='legal'&&obj.html[l])obj.html[l]=apply(obj.html[l],'part.'+l);
  }
  return blocks;
}

export function applyPages(p,{experiences,reviews,promo,posts,reels,legalPages,guides}){
  for(const [kind,items] of Object.entries({posts,guides,legal:legalPages}))for(const obj of items){
    const changes=p[kind]?.[obj.slug.en||obj.slug];
    if(changes)copyBlocks(obj,kind,changes);
  }
  for(const x of experiences)for(const l of languages)x[l]=x[l].map((s,i)=>p.hero?.[x.slug]?.[l+'.'+i]??s);
  for(const x of posts)translate(x,p.posts?.[x.slug],['title','seoTitle','description']);
  for(const x of reels)translate(x,p.reels?.[x.id],['title']);
  for(const x of legalPages)translate(x,p.legal?.[x.slug.en],['title']);
  for(const g of guides)for(const l of languages){
    const e=p.guides?.[g.slug];
    if(e) g[l]={...(g[l]||g.en),...Object.fromEntries(['title','h1','meta','lead'].filter(k=>e[k+'.'+l]!=null).map(k=>[k,e[k+'.'+l]]))};
  }
  simple(promo,p.promo?.main,['active','code','percent','expires']);
  translate(promo,p.promo?.main,['text']);
  for(const r of Object.values(p.review||{}))if(!r.disabled)reviews.items.push(r);
}

// Prices and closures follow the master package into its mapped translations.
export function applySchedule(C,departures,links){
  const p=C.panel;
  for(const t of C.raw.trips){
    const edit=p.trip?.[t.slug]||{};
    const changes=p.days?.[t.slug]||{};
    if(t.createCalendar)departures.trips[t.id]=[{id:t.price.packages[0].id,dates:[]}];
    if(p.newTrips?.[t.slug])departures.trips[t.id]=[{id:t.id,dates:[]}];
    for(const id of [t.id,t.bookingEs?.id]) for(const pkg of departures.trips[id]||[]){
      // Ignore the rolling WordPress calendar, including its legacy promotion.
      if (t.id === aquaparkId) pkg.dates = pkg.dates.filter(day => day.date >= "2028-01-01");
      if(pkg.schedulePackage)continue;
      const master=links.packages[pkg.id]||pkg.id;
      const source=t.price.packages.find(s=>s.id===master)||t.bookingEs?.price.packages.find(s=>s.id===master);
      if(!source)continue;
      const closed=source.blocked || edit.paused || links.packagesOnRequest.includes(master);
      if(closed){pkg.dates=[];continue;}
      const byDay=changes[master]||{};
      if(t.id===aquaparkId && pkg.id===4757){
        for(const date of openDays(p.aquapark2027)){
          if(!byDay[date]?.added)pkg.dates.push({date,seatsLeft:null,capacity:null,times:[],prices:[]});
        }
      }
      for(const [date,v] of Object.entries(byDay)){
        if(!v.added||pkg.dates.some(d=>d.date===date))continue;
        pkg.dates.push({date,seatsLeft:v.seats,capacity:v.seats,times:v.time?[{start:v.time,end:null,seatsLeft:v.seats}]:[],prices:[]});
      }
      pkg.dates=pkg.dates.filter(d=>!byDay[d.date]?.closed).sort((a,b)=>a.date.localeCompare(b.date));
      for(const d of pkg.dates){
        const update=byDay[d.date];
        if(update?.seats!=null){
          d.seatsLeft=update.seats;
          d.localAllocation=true;
          for(const slot of d.times)slot.seatsLeft=update.seats;
        }
        const current=(id===t.id?t:t.bookingEs).price.packages.find(s=>s.id===pkg.id);
        if(current&&t.farePlans){
          d.prices=d.prices.filter(row=>current.categories.some(c=>c.id===row.id));
          for(const c of current.categories){
            const row=d.prices.find(r=>r.id===c.id);
            if(!row)d.prices.push({id:c.id,price:c.price,groups:c.groups});
            else if(c.fixedPrice||source.categories.some(x=>x.fixedPrice&&(links.categories[x.id]||x.id)===c.id)){
              Object.assign(row,{price:c.price,groups:c.groups});
            }
          }
          continue;
        }
        for(const row of d.prices){
          const c=source.categories.find(c=>(id===t.id||!links.packages[pkg.id]?c.id:links.categories[c.id]||c.id)===row.id);
          const price=c&&edit['fare.'+master+'.'+c.id];
          if(price!=null)row.price=price;
        }
      }
    }
  }
}
