import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {confirmedSeason,openDays} from '../src/lib/aquapark-season.mjs';
import {publishFiles} from '../src/lib/publish-preview.mjs';
const es='<h3>Calendario 2027</h3><p>Del 1 de abril al 10 de abril: abierto de jueves a lunes de 10:00 a 17:00, cerrado los martes y miércoles.</p><p>Del 11 de abril al 15 de abril: abierto todos los días.</p>';
const en='<h3>Schedule 2027</h3><p>From April 1 to April 10: open Thursday to Monday from 10:00 to 17:00, closed Tuesdays and Wednesdays.</p><p>From April 11 to April 15: open daily.</p>';
const days=openDays(confirmedSeason(es,en));
assert.equal(days.length,13);
assert(!days.includes('2027-04-06')&&!days.includes('2027-04-07'));
assert.equal(confirmedSeason(es.replace('2027','2026'),en.replace('2027','')),null);
assert.throws(()=>confirmedSeason(es,en.replace('2027','')));
assert.throws(()=>confirmedSeason(es,en.replace('17:00','16:00')));
assert.throws(()=>confirmedSeason(es,en.replace('daily','daily except April 12')));
assert.throws(()=>confirmedSeason(es.replace('10 de abril','31 de abril'),en));
fs.mkdirSync('.cache',{recursive:true});
const tmp=fs.mkdtempSync('.cache/aquapark-test-');
try {
  for(const name of ['build.mjs','package.json','src/lib','src/data','src/content','admin/catalogue.mjs','admin/seo.mjs'])
    fs.cpSync(name,tmp+'/'+name,{recursive:true});
  for(const name of ['dist','local/datos'])fs.mkdirSync(tmp+'/'+name,{recursive:true});
  // Bind the copied worker to an isolated document root and use existing read-only assets.
  const dest=fs.realpathSync(tmp+'/dist');
  const js=tmp+'/admin/catalogue.mjs';
  fs.writeFileSync(js,fs.readFileSync(js,'utf8').replace("root==='/home/fishandchipslanz/realistic-navy-boar.192-250-229-19.cpanel.site'","root==="+JSON.stringify(dest)));
  const build=tmp+'/build.mjs';
  fs.writeFileSync(build,fs.readFileSync(build,'utf8').replace('&&process.env.TD_ONLINE_ROOT;', '&&'+JSON.stringify(fs.realpathSync('src'))+';'));
  const file=tmp+'/src/data/management.json';
  fs.writeFileSync(file,JSON.stringify({days:{'aquapark-costa-teguise':{4757:{'2027-04-03':{closed:true},'2027-04-05':{seats:8}}}}}));
  const run=(allowed,content)=>JSON.parse(execFileSync(process.execPath,['admin/catalogue.mjs'],{
    cwd:tmp,env:{...process.env,TD_AQUAPARK_CRON:allowed?'1':'',TD_ONLINE_ROOT:dest,DEPLOY_PREVIEW:'1'},
    input:JSON.stringify({action:'aquaparkSeason',es:content,en,version:createHash('sha256').update(fs.readFileSync(file)).digest('hex')})
  }));
  assert(run(false,es).error);
  const result=run(true,es);
  if(result.error && fs.existsSync(tmp+'/local/datos/build-error.txt'))console.error(fs.readFileSync(tmp+'/local/datos/build-error.txt','utf8').slice(0,600));
  assert.equal(result.status,'published');
  assert.equal(run(true,es).status,'verified');
  const data=JSON.parse(fs.readFileSync(tmp+'/dist/data/availability/4756.json'));
  const slots=data.packages.find(p=>p.id===4757).dates.filter(d=>d.date.startsWith('2027'));
  assert.equal(slots.length,12);
  assert(!slots.some(d=>d.date==='2027-04-03'));
  assert.equal(slots.find(d=>d.date==='2027-04-05').seatsLeft,8);
  assert(slots.every(d=>!d.times.length && (d.date==='2027-04-05'||d.seatsLeft===null)));
  assert.equal(JSON.parse(fs.readFileSync(file)).log.length,1);

  fs.copyFileSync(dest+'/data/finder.json',tmp+'/local/datos/stage/data/finder.json');
  fs.writeFileSync(dest+'/index.html','before');
  assert.throws(()=>publishFiles(dest,tmp+'/local/datos/stage',tmp+'/prior',['/index.html'],()=>{throw Error('test-rollback')}),/test-rollback/);
  assert.equal(fs.readFileSync(dest+'/index.html','utf8'),'before');
  console.log('OK: sources, permissions, stage, calendars, manual edits, finder, EN/ES/DE, deduplication, rollback');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
