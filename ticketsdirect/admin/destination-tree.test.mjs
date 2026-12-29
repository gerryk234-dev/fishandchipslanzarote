import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/lib/catalog.mjs';
import {destinationTree} from '../src/lib/destination-tree.mjs';
test('Cada destino tiene zona y ciudad. Los cambios de jerarquía respetan recogidas y rutas.',()=>{
 const C=loadCatalog('src/data');
 C.panel={};
 const before=JSON.stringify(C.raw.trips.map(t=>[t.pickups,t.destinations]));
 const original=destinationTree(C);
 assert.equal(original.places.length,C.raw.terms.destination.length);
 for(const p of original.places){
   assert(original.resorts.some(z=>z.id===p.zone&&z.city===p.city));
   assert(original.cities.some(c=>c.id===p.city));
   assert.equal(p.city,({290:'fuerteventura',321:'isla-de-lobos',296:'la-graciosa'})[C.destTerm[p.wp].parent||p.wp]||'lanzarote');
 }
 const park=original.places.find(p=>p.wp===298);
 assert.equal(park.zone,'playa-blanca');
 C.panel={cities:{test:{name:'Prueba'}},resorts:{'playa-blanca':{city:'test'}}};
 const moved=destinationTree(C);
 assert(moved.places.filter(p=>p.zone==='playa-blanca').every(p=>p.city==='test'));
 C.panel.places={[park.id]:{zone:'costa-teguise'}};
 assert.equal(destinationTree(C).places.find(p=>p.id===park.id).city,'lanzarote');
 assert.equal(JSON.stringify(C.raw.trips.map(t=>[t.pickups,t.destinations])),before);
 C.panel.places[park.id].zone='general-fuerteventura';
 assert.equal(destinationTree(C).places.find(p=>p.id===park.id).city,'fuerteventura');
 C.panel.places[park.id].zone='unknown';
 assert.throws(()=>destinationTree(C),/sin zona/);
});
