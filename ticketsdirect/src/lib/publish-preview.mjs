import fs from 'node:fs';
import path from 'node:path';

// The caller authorises the public root. Resolve the new private backup directory
// before checking its descendants against realpath (which is always absolute).
export function publishFiles(root,stage,prior,selection=null,verify=null){
  const valid=ok=>{if(!ok)throw Error('Ruta o compilación de vista previa no válida')};
  const files=[];
  function gather(path){
    for(const entry of fs.readdirSync(stage+path,{withFileTypes:true})){
      const relative=path+'/'+entry.name;
      if(entry.isDirectory())gather(relative);
      if(!entry.isFile()||!(/\.(?:html|json|xml|webmanifest|txt)$/.test(relative)||relative==='/sw.js'))continue;
      valid(!/\/(?:\.|api\/|admin\/|local\/)/i.test(relative)&&!relative.includes('\\'));
      files.push(relative);
    }
  }
  gather('');
  valid(files.includes('/index.html')&&files.includes('/data/finder.json')&&files.length>500);
  if(selection)valid(selection.length && selection.every(file=>files.includes(file)));
  const updated=[];
  const ensureDir=(parent,dir)=>{
    let at=parent;
    for(const part of dir.split('/').filter(Boolean)){
      at=path.join(at,part);
      if(!fs.existsSync(at)){fs.mkdirSync(at);if(parent===root)fs.chmodSync(at,0o755)}
      valid(fs.realpathSync(at)===at&&fs.statSync(at).isDirectory());
    }
  };
  fs.mkdirSync(prior);
  prior=fs.realpathSync(prior);
  try{
    for(const relative of selection||files){
      const dir=relative.slice(0,relative.lastIndexOf('/'));
      ensureDir(root,dir);
      const dest=path.join(root,relative),src=path.join(stage,relative);
      const existed=fs.existsSync(dest);
      if(existed){
        valid(fs.realpathSync(dest)===dest&&fs.statSync(dest).isFile());
        ensureDir(prior,dir);
        fs.copyFileSync(dest,prior+relative);
      }
      fs.chmodSync(src,0o644);
      fs.renameSync(src,dest);
      updated.push([relative,existed]);
    }
    if(verify)verify(root);
  }catch(error){
    for(const [rel,existed] of updated.reverse()){
      if(existed)fs.renameSync(prior+rel,root+rel);
      else fs.unlinkSync(root+rel);
    }
    throw error;
  }
}
