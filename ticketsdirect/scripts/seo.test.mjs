import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {changeSEO,seoRoutes} from '../src/lib/seo.mjs';
import {auditSEO} from '../admin/seo.mjs';
const a='/trip/first/',b='/trip/second/';
const inv={pages:['/',a,b,'/es/trip/first/'].map(id=>({id,path:id,lang:id.startsWith('/es/')?'es':'en',listed:true}))};
test('Rechaza colisiones, servicios, rutas externas y enlaces de otro idioma',()=>{
 for(const changes of [{slug:'second'},{aliases:['/api/bad/']},{slug:'../x'},{canonical:'/es/trip/first/'},{canonical:b,noindex:true},{aliases:['//web.com/']},{links:[{text:'X',path:'/es/trip/first/'}]},{title:'<script>'}]){
   assert.throws(()=>changeSEO({},{id:a,changes},inv));
 }
 assert.throws(()=>changeSEO({},{id:'/',changes:{slug:'home'}},inv));
 assert.throws(()=>changeSEO({},{id:a,changes:{slug:'new'}},inv,true));
});
test('Cambia varias veces de ruta con 301 directas y mantiene enlaces externos',()=>{
 const panel={},inventory=structuredClone(inv);
 changeSEO(panel,{id:a,changes:{slug:'next'}},inventory);
 inventory.pages[1].path='/trip/next/';
 changeSEO(panel,{id:a,changes:{slug:'final'}},inventory);
 const s=seoRoutes(panel.seo);
 assert.equal(s.resolve(a),'/trip/final/');
 assert.equal(s.resolve('/trip/next/'),'/trip/final/');
 assert.equal(s.rewrite('href="/trip/first/?x"'), 'href="/trip/final/?x"');
 assert.equal(s.rewrite('href="https://other.example/trip/first/"'),'href="https://other.example/trip/first/"');
 assert.equal(s.rewrite('<loc>https://excursionsticketsdirect.com/trip/first/</loc>'),'<loc>https://excursionsticketsdirect.com/trip/final/</loc>');
});
test('Excluye canonical alternativa y noindex de hreflang',()=>{
 for(const rule of [{noindex:true},{canonical:b}]){
   const s=seoRoutes({[a]:rule});
   assert.deepEqual(s.alternate({en:a,es:'/es/'}),{es:'/es/'});
 }
});
test('Auditoría del HTML servido, sin exposición de estadísticas privadas',()=>{
 const {pages}=auditSEO(fs.existsSync('src/data/management.json')?JSON.parse(fs.readFileSync('src/data/management.json')):{});
 assert.ok(pages.filter(p=>p.listed).length>450);
 assert.ok(pages.every(p=>p.lang!=='de'||!p.listed));
 assert.ok(!fs.existsSync('dist/data/seo-search.json'));
 assert.ok(pages.every(p=>!p.issues.includes('JSON-LD inválido')));
});
test('Solo una compra real pagada con consentimiento y sin datos del comprador',()=>{
 const events={},window={},document={referrer:'',addEventListener:(name,fn)=>events[name]=fn,createElement:()=>({}),head:{append(){},appendChild(){}},cookie:''};
 vm.runInNewContext(fs.readFileSync('src/assets/consent.js','utf8'),{window,document,location:{origin:'https://excursionsticketsdirect.com',pathname:'/'},setTimeout:f=>f()});
 const paid={reference:'QA-TEST',total:32,mode:'live',state:'paid',email:'private',items:[{name:'Tour',pkgName:'AM'}]};
 const purchases=()=>window.dataLayer.filter(x=>x[1]==='purchase');
 window.tdPurchase(paid);assert.equal(purchases().length,0);
 window.getCkyConsent=()=>({isUserActionCompleted:true,categories:{analytics:true}});
 events.cookieyes_banner_load();
 window.tdPurchase({...paid,mode:'demo'});window.tdPurchase({...paid,state:'review'});assert.equal(purchases().length,0);
 window.tdPurchase(paid);window.tdPurchase(paid);assert.equal(purchases().length,1);
 assert.ok(!JSON.stringify(purchases()).includes('private'));
});
