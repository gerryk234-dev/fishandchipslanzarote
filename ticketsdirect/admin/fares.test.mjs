import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {templates,checkPlan,checkTemplates,initialPlan,prepareFares} from '../src/lib/fares.mjs';
import {loadCatalog} from '../src/lib/catalog.mjs';
const read=file=>JSON.parse(fs.readFileSync('src/data/'+file+'.json'));
const raw=read('catalog'),links=read('wordpress-schedule-links');
const C=loadCatalog('src/data');
const original=id=>structuredClone(raw.trips.find(t=>t.id===id));
test('Cada modalidad acepta sus tarifas de partida y las plantillas no activan servicios por defecto',()=>{
 for(const t of C.raw.trips){
   assert(t.farePlans.length);
   for(const g of t.farePlans){
     for(const key of ['adult','child','vehicle','boat'])assert(g.rates.some(r=>r.key===key));
   }
   if(t.price.from)assert.doesNotThrow(()=>checkPlan(t.farePlans,t.farePlans));
 }
 const option={key:'s1234567890abcdef',unit:'extra',es:'Fotos',en:'Photos',de:'',price:15};
 const list=checkTemplates([...templates({}),option],templates({}));
 const [group]=initialPlan({standards:{main:{templates:list}}});
 assert.equal(group.extras[1].price,15);
 assert.equal(group.extras[1].active,false);
});
test('Buggy por vehículo y Papagayo por tarifa. El extra tiene un calendario independiente',()=>{
 for(const [id,price,delta] of [[13667,270,30],[4583,71,3],[4749,40,0]]){
   const t=original(id);
   prepareFares(t,{},links);
   for(const version of [t,t.bookingEs]){
     const [base,transfer]=version.price.packages;
     assert.equal(base.transferId,transfer.id);
     assert.equal(transfer.transferOnly,true);
     assert.equal(version.price.from,price);
     assert.equal(transfer.categories[0].price,price);
     assert.equal(base.extras[0].byRate[base.categories[0].id],delta);
   }
 }
});
test('Precios vacíos y tarifas desactivadas, gratuitas o personalizadas',()=>{
 const t=original(13667),groups=C.raw.trips.find(x=>x.id===t.id).farePlans;
 const mod=structuredClone(groups),g=mod[0];
 g.rates[0].active=false;
 assert.throws(()=>checkPlan(mod,groups));
 const child=g.rates.find(r=>r.key==='child');
 child.active=true;
 assert.throws(()=>checkPlan(mod,groups));
 child.price=0;
 g.rates.push({key:'c1234567890abcdef',unit:'per-group',active:true,price:150,es:'Privado',en:'Private',de:''});
 g.extras[0].active=false;
 const pricing=checkPlan(mod,groups);
 prepareFares(t,{trip:{[t.slug]:{pricing}}},links);
 for(const version of [t,t.bookingEs]){
   const [base,transfer]=version.price.packages;
   assert(transfer.blocked);assert.equal(base.extras.length,0);
   assert.equal(version.price.from,150);
   assert.deepEqual(base.categories.map(c=>c.price).sort((a,b)=>a-b),[0,150]);
   assert(!base.categories.some(c=>c.label==='Vehicle'));
 }
});
