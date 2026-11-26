export function validPath(path){
  const clean=String(path).trim().replaceAll('\\','/');
  if(!clean||clean.startsWith('/')||/[\x00-\x1f:*?"<>|]/.test(clean)||clean.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('Use um nome relativo, como controle/programa.py.');
  return clean;
}
export function createWorkspace(seed,existing={},extensions={}){
  const files=Object.create(null);
  if(existing?.version!==2)for(const [name,file] of Object.entries(seed))files[name]={...file};
  if(existing?.version===2&&existing.files){
    for(const [name,file] of Object.entries(existing.files)){
      try{validPath(name);if(file&&typeof file.content==='string'&&typeof file.language==='string')files[name]={...file};}catch{}
    }
    if(!Object.keys(files).length)for(const [name,file] of Object.entries(seed))files[name]={...file};
    const activeFile=files[existing.activeFile]?existing.activeFile:Object.keys(files)[0];
    const tabs=(Array.isArray(existing.tabs)?existing.tabs:[]).filter(name=>files[name]);
    return {version:2,files,activeFile,tabs:[...new Set([...tabs,activeFile])]};
  }
  // Preserve files from the previous per-language editor without overwriting the project.
  for(const [language,content] of Object.entries(existing?.files||{})){
    if(typeof content==='string')files[`meus-programas/main-${language}${extensions[language]||'.txt'}`]={language,content};
  }
  return {version:2,files,activeFile:'src/main.cpp',tabs:['src/main.cpp','controle/simulacao.js']};
}
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
export function projectZip(files){
  const encode=new TextEncoder(),local=[],central=[];let offset=0,centralLength=0;
  for(const [name,file] of Object.entries(files)){
    const path=encode.encode(validPath(name)),data=encode.encode(file.content),crc=crc32(data);
    const header=new Uint8Array(30+path.length),h=new DataView(header.buffer);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,path.length,true);header.set(path,30);local.push(header,data);
    const entry=new Uint8Array(46+path.length),e=new DataView(entry.buffer);
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x800,true);e.setUint32(16,crc,true);e.setUint32(20,data.length,true);e.setUint32(24,data.length,true);e.setUint16(28,path.length,true);e.setUint32(42,offset,true);entry.set(path,46);central.push(entry);centralLength+=entry.length;offset+=header.length+data.length;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer),count=central.length;
  e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,centralLength,true);e.setUint32(16,offset,true);
  const result=new Uint8Array(offset+centralLength+22);let cursor=0;
  for(const chunk of [...local,...central,end]){result.set(chunk,cursor);cursor+=chunk.length;}return result;
}
