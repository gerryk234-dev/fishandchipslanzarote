import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {publishFiles} from '../src/lib/publish-preview.mjs';

test('La publicación de cPanel admite copias privadas relativas y restaura ante un fallo',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'td-stage-'));
 try{
   const stage=path.join(dir,'stage'),dest=path.join(dir,'public');
   const write=(folder,file,body)=>{
     const f=path.join(folder,file);
     fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,body);
   };
   const read=(folder,file)=>fs.readFileSync(path.join(folder,file),'utf8');
   const gallery='es/trip/buggy/index.html';
   const build=()=>{
     for(let i=0;i<500;i++)write(stage,'data/'+i+'.json','{}');
     for(const file of ['index.html','data/finder.json',gallery,'z/index.html'])write(stage,file,'nuevo');
   };
   build();
   write(dest,gallery,'anterior');write(dest,'admin/index.php','privado');
   write(dest,'z','conflicto');
   const root=fs.realpathSync(dest);
   const backup=path.relative(process.cwd(),path.join(dir,'backup'));
   assert.throws(()=>publishFiles(root,stage,backup));
   assert.equal(read(dest,gallery),'anterior');assert(!fs.existsSync(path.join(dest,'data/finder.json')));
   fs.unlinkSync(path.join(dest,'z'));
   build();
   publishFiles(root,stage,backup+'-2');
   assert.equal(read(dest,gallery),'nuevo');
   assert.equal(read(backup+'-2',gallery),'anterior');
   assert.equal(read(dest,'admin/index.php'),'privado');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
