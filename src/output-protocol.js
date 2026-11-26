export const OUTPUT_NAMES=Array.from({length:6},(_,i)=>`saida${i+1}`);
export const OUTPUT_GPIO=[23,17,21,19,18,5];
export const OUTPUT_TOPIC='projeto/esp32/saidas';
export function outputState(){return Object.fromEntries(OUTPUT_NAMES.map(name=>[name,false]));}
export function parseOutputs(payload){
  const value=typeof payload==='string'?JSON.parse(payload):payload;
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Use um objeto JSON com saida1 a saida6.');
  if(Object.keys(value).some(key=>!OUTPUT_NAMES.includes(key)))throw new Error('O JSON contém uma saída desconhecida.');
  for(const name of OUTPUT_NAMES)if(typeof value[name]!=='boolean')throw new Error(`${name} deve ser true ou false.`);
  return Object.fromEntries(OUTPUT_NAMES.map(name=>[name,value[name]]));
}
