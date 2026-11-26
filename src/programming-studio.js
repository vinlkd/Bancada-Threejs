import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import TSWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';
import JSONWorker from 'monaco-editor/language/json/json.worker.js?worker';
import CSSWorker from 'monaco-editor/language/css/css.worker.js?worker';
import HTMLWorker from 'monaco-editor/language/html/html.worker.js?worker';
import ProgramWorker from './program.worker.js?worker';
import { initialStationState, applyStationCommand, starterFor } from './station-program.js';
import './vscode-workbench.css';
import { createWorkbench } from './vscode-workbench.js';

self.MonacoEnvironment={getWorker(_id,label){
  if(label==='javascript'||label==='typescript')return new TSWorker();
  if(label==='json')return new JSONWorker();
  if(['css','scss','less'].includes(label))return new CSSWorker();
  if(['html','handlebars','razor'].includes(label))return new HTMLWorker();
  return new EditorWorker();
}};
monaco.languages.register({id:'structured-text',aliases:['Structured Text (CLP)'],extensions:['.st']});
monaco.languages.setMonarchTokensProvider('structured-text',{ignoreCase:true,tokenizer:{root:[[/\(\*/, 'comment', '@comment'],[/\b(PROGRAM|END_PROGRAM|VAR|END_VAR|IF|THEN|ELSE|END_IF|CASE|END_CASE|OF|TRUE|FALSE)\b/,'keyword'],[/\b(BOOL|INT|REAL|TIME|STRING)\b/,'type'],[/\d+/,'number'],[/'.*?'/,'string']] ,comment:[[/[^*]+/,'comment'],[/\*\)/,'comment','@pop'],[/\*/,'comment']]}});
monaco.typescript.javascriptDefaults.setDiagnosticsOptions({noSemanticValidation:true,noSyntaxValidation:false});
monaco.typescript.javascriptDefaults.addExtraLib(`declare const bancada: {
  empurrar(): Promise<void>; pegar(): Promise<void>; girar(angulo: 0 | 180): Promise<void>;
  soltar(): Promise<void>; repor(): Promise<void>; estado(): Promise<any>; esperar(ms: number): Promise<void>; publicar(saidas: Record<string, boolean>): Promise<void>;
};`,'ts:sala/bancada.d.ts');

export function createProgrammingStudio(options){return createWorkbench(monaco,ProgramWorker,options);}
