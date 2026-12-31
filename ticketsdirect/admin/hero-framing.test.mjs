import test from 'node:test';
import assert from 'node:assert/strict';
import {frameEditor,saveFrame,frameStyles} from '../src/lib/hero-framing.mjs';

const photo={slug:'private-boat-trip-papagayo-beaches',src:'/photo.webp',width:1536,focus:73,es:['Mar','Papagayo']};
const other={...photo,slug:'second'};
const changed={src:photo.src,mobile:{x:12,y:26,zoom:200},desktop:{x:83,y:70,zoom:130}};

test('Unedited frames and independent device reset keep original focal points',()=>{
  const panel={};
  const {defaults}=frameEditor(panel,'world',photo);
  assert.equal(defaults.desktop.y,91);
  assert.equal(defaults.mobile.y,50);
  assert.equal(frameStyles(panel,'world',[photo]),'');
  saveFrame(panel,'world',photo,{...changed,desktop:defaults.desktop});
  const css=frameStyles(panel,'world',[photo]);
  assert.match(css,/@media \(max-width:800px\).*object-position:12% 26%.*scale\(2\)/);
  assert(!css.includes('not all'));
  saveFrame(panel,'world',photo,{src:photo.src,...defaults});
  assert.equal(frameStyles(panel,'world',[photo]),'');
});

test('Two crops follow the slide after reordering and stay scoped to the page, trip and photo',()=>{
  const panel={};
  saveFrame(panel,'world',photo,changed);
  const css=frameStyles(panel,'world',[other,photo]);
  assert(!css.includes('#experience-0'));
  assert.match(css,/@media not all and \(max-width:800px\).*#experience-1.*object-position:83% 70%.*scale\(1.3\)/);
  assert.match(css,/12% 26%/);
  assert.equal(frameStyles(panel,'wp297',[photo]),'');
  assert.equal(frameStyles(panel,'world',[{...photo,src:'/new.webp'}]),'');
  assert.deepEqual(frameEditor(panel,'world',photo).values.mobile,changed.mobile);
  assert(!panel.carousels&&!panel.heroOrder);
});

test('Reject stale photos, missing devices and invalid CSS values before writing',()=>{
  const panel={};
  for(const edit of [{src:'/other.webp'},{mobile:null},{desktop:{...changed.desktop,x:'50'}},
    {mobile:{...changed.mobile,y:101}},{desktop:{...changed.desktop,zoom:99}},{mobile:{...changed.mobile,zoom:251}}]){
    assert.throws(()=>saveFrame(panel,'world',photo,{...changed,...edit}),{safe:true});
  }
  assert.throws(()=>saveFrame(panel,'world',undefined,changed),{safe:true});
  assert.deepEqual(panel,{});
});
