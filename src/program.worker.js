// User-authored JavaScript runs off the UI thread and can be terminated.
let nextId=0;
const waiting=new Map();
self.onmessage=async ({data})=>{
  if(data.type==='result'){
    const pending=waiting.get(data.id);if(!pending)return;waiting.delete(data.id);
    if(data.error)pending.reject(new Error(data.error));else pending.resolve(data.state);
    return;
  }
  if(data.type!=='run')return;
  const request=(command,value)=>new Promise((resolve,reject)=>{
    const id=++nextId;waiting.set(id,{resolve,reject});self.postMessage({type:'command',id,command,value});
  });
  const bancada=Object.freeze(Object.fromEntries(['empurrar','pegar','girar','soltar','repor','estado','esperar','publicar'].map(command=>[command,value=>request(command,value)])));
  const print=(...args)=>self.postMessage({type:'log',text:args.map(a=>typeof a==='string'?a:JSON.stringify(a)).join(' ')});
  try{
    const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
    await new AsyncFunction('bancada','console',data.code)(bancada,Object.freeze({log:print,info:print,warn:print,error:print}));
    // Calls without await are still completed before the run is marked done.
    while(waiting.size)await new Promise(resolve=>setTimeout(resolve,20));
    self.postMessage({type:'done'});
  }catch(error){self.postMessage({type:'error',text:error.message});}
};
