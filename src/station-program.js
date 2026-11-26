import { outputState,parseOutputs } from './output-protocol.js';
export function initialStationState(){return {pieces:6,tray:false,holding:false,angle:0,cycles:0,last:'Pronta',outputs:outputState()};}
export function applyStationCommand(state,command,value){
  const next={...state};
  switch(command){
    case 'empurrar':
      if(next.tray)throw new Error('A saída já tem uma peça. Retire-a antes de empurrar outra.');
      if(next.pieces===0)throw new Error('Magazine vazio. Use bancada.repor().');
      next.pieces--;next.tray=true;next.last='Peça na saída';break;
    case 'pegar':
      if(next.angle!==0)throw new Error('Volte o braço a 0° antes de pegar a peça.');
      if(!next.tray||next.holding)throw new Error('É preciso uma peça na saída e a ventosa livre.');
      next.tray=false;next.holding=true;next.last='Ventosa com peça';break;
    case 'girar':
      if(value!==0&&value!==180)throw new Error('Use bancada.girar(0) ou bancada.girar(180).');
      next.angle=value;next.last=`Braço em ${value}°`;break;
    case 'soltar':
      if(!next.holding)throw new Error('A ventosa está sem peça.');
      if(next.angle!==180)throw new Error('Gire o braço a 180° para soltar na saída.');
      next.holding=false;next.cycles++;next.last='Peça transferida';break;
    case 'repor':next.pieces=6;next.last='Magazine abastecido';break;
    case 'publicar':next.outputs=parseOutputs(value);next.last='Seis saídas virtuais atualizadas';break;
    case 'estado':return next;
    default:throw new Error('Comando de bancada desconhecido: '+command);
  }
  return next;
}
export const JS_EXAMPLE=`// Simulação da MPS Distribuição · ESP32
// Use await para aguardar cada movimento.
console.log("Iniciando o ciclo de distribuição");

await bancada.empurrar();
await bancada.esperar(400);
await bancada.pegar();
await bancada.girar(180);
await bancada.soltar();
await bancada.girar(0);

console.log("Ciclo concluído", await bancada.estado());
`;
export function starterFor(language){
  if(language==='javascript')return JS_EXAMPLE;
  if(language==='python')return `# Programa da bancada MPS · Python\n# Edição e exportação. Execução requer um driver externo para ESP32.\n\nasync def ciclo(bancada):\n    await bancada.empurrar()\n    await bancada.pegar()\n    await bancada.girar(180)\n    await bancada.soltar()\n    await bancada.girar(0)\n`;
  if(language==='cpp'||language==='c')return `// Programa da bancada MPS · ${language==='cpp'?'C++ / Arduino':'C'}\n// Adicione o driver e a comunicação com sua ESP32.\n\nvoid setup() {\n  // Inicialização da interface\n}\n\nvoid loop() {\n  // Escreva a lógica de distribuição aqui.\n}\n`;
  if(language==='structured-text')return `PROGRAM Distribuicao\nVAR\n    iniciar : BOOL := FALSE;\n    etapa : INT := 0;\nEND_VAR\n\n(* Associe as variáveis às entradas e saídas no seu ambiente de CLP. *)\nIF iniciar THEN\n    etapa := 1;\nEND_IF;\nEND_PROGRAM\n`;
  return '';
}
