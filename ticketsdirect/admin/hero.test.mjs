import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/lib/catalog.mjs';
import {experiences} from '../src/content/experiences.mjs';
import {heroCatalogue,heroEditor,saveHero} from '../src/lib/hero-editor.mjs';

const base=loadCatalog('src/data');
function fixture(panel={}){
  const read=()=>heroCatalogue({...base,panel},experiences);
  const model=heroEditor(read());
  const extra=model.tours.find(t=>!model.slides.some(x=>x.slug===t.slug));
  return {panel,read,extra,...model};
}
test('Sin ediciones se conserva íntegro el carrusel original',()=>{
  const {read}=fixture();
  assert.equal(experiences.length,12);
  assert.deepEqual(read().slides,experiences);
});
test('Orden e imágenes independientes de las galerías y textos por idioma',()=>{
  const {panel,read,slides,extra}=fixture();
  const original=structuredClone(base.tourBy[extra.slug].images);
  const {slug,images}=extra,src=images.at(-1).src;
  panel.hero={[slug]:{'es.0':'Mi ruta'}};
  const rows=[slides[1],{slug,src},slides[0]];
  saveHero(panel,read(),rows);
  assert.deepEqual(heroEditor(read()).slides,rows);
  const slide=read().slides[1];
  assert.equal(slide.es[0],'Mi ruta');
  for(const lang of ['en','de','es'])assert.equal(slide[lang].length,6);
  assert.deepEqual(base.tourBy[slug].images,original);
  saveHero(panel,read(),[slides[0]]);
  assert.equal(read().slides.length,1);
  assert.equal(read().options.get(slug).slide.src,src);
});
test('Multimedia aporta las dimensiones reales y se puede recuperar la foto original',()=>{
  const image={src:'/assets/img/panel/test.webp',w:1920,h:1080};
  const {panel,read,slides}=fixture({media:[image]});
  saveHero(panel,read(),[{...slides[0],src:image.src,width:5}]);
  const [slide]=read().slides;
  assert.equal(slide.width,image.w);
  assert.equal(slide.height,image.h);
  saveHero(panel,read(),[slides[0]]);
  assert.deepEqual(read().slides[0],experiences[0]);
});
test('Rechaza duplicados, fotos ajenas, viajes no disponibles y listas vacías sin modificar datos',()=>{
  const {panel,read,slides,extra}=fixture();
  panel.trip={[extra.slug]:{paused:true}};
  const before=structuredClone(panel);
  const a=slides[0];
  for(const rows of [null,[],[null],[a,a],[extra],[{...a,slug:'missing'}],[{...a,src:slides[1].src}],[{...a,src:'https://example.org/a.jpg'}]]){
    assert.throws(()=>saveHero(panel,read(),rows),{safe:true});
    assert.deepEqual(panel,before);
  }
});
