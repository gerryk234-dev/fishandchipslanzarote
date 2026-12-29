// Run after the preview build. No external media or live reservations are required.
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadCatalog } from "../src/lib/catalog.mjs";
import { tripVideos, videoSource, validateVideos, videoSection } from "../src/lib/trip-videos.mjs";
const C=loadCatalog("src/data");
const reels=JSON.parse(fs.readFileSync("src/data/reels.json")).items;
const trips=JSON.parse(fs.readFileSync("dist/data/finder.json")).trips;
const sample="5oT6kMSwhQU";
const youtube="https://youtu.be/"+sample;
const shorts="https://youtube.com/shorts/"+sample;
assert.equal(videoSource(shorts).url,videoSource(youtube).url);
assert.match(videoSource("https://vimeo.com/12345678").player,/^https:\/\/player\.vimeo\.com\//);
assert.equal(videoSource("https://example.test/a.mp4?x=3").kind,"file");
assert.throws(()=>validateVideos([{url:youtube},{url:shorts}]));
for(const url of ["https://example.test/x","http://example.test/b.mp4","javascript:bad","/admin/","https://www.youtube.com/watch?v=shorts","https://not-youtube.example/watch?v="+sample])assert.throws(()=>videoSource(url));
assert.throws(()=>validateVideos([{url:youtube,es:"<img>"}]));
const example={slug:"demo",video:youtube};
const list=[{tour:"demo",platform:"youtube",id:sample}];
assert.equal(tripVideos(example,{},list).length,1);
assert.deepEqual(tripVideos(example,{trip:{demo:{videos:[]}}},list),[]);
assert.equal(tripVideos(example,{newTrips:{demo:{videos:[{url:shorts}]}}},[]).length,1);
assert.equal(videoSection("en",example,[]),"");
let count=0,pages=0,clips=0;
for(const t of [...C.tours,...C.enquiryTours]){
  const expected=tripVideos(t,C.panel,reels);
  if(expected.length){count++;clips+=expected.length;}
  const entry=trips.find(x=>x.slug===t.slug);
  for(const path of new Set(entry.link)){
    const html=fs.readFileSync("dist"+path+"index.html","utf8");
    assert.equal((html.match(/class="trip-video"/g)||[]).length,expected.length,path);
    assert.equal(html.includes('class="trip-player"'),!!expected.length,path);
    assert(!html.includes('class="tour-shorts"'));
    const block=html.match(/<section class="trip-videos"[\s\S]*?<\/section>/)?.[0]||"";
    assert(!/<(?:iframe|video)\b/.test(block),path);
    for(const item of expected)assert(block.includes(item.url.replaceAll("&","&amp;")),path);
    ++pages;
  }
}
console.log("Videos OK",{pages,count,clips});
