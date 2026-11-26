import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorkspace,validPath,projectZip } from '../src/project-workspace.js';
import { parseOutputs,OUTPUT_GPIO } from '../src/output-protocol.js';

test('the six output payload matches the ESP32 protocol',()=>{
  const data={saida1:true,saida2:false,saida3:true,saida4:false,saida5:false,saida6:false};
  assert.deepEqual(parseOutputs(JSON.stringify(data)),data);
  assert.deepEqual(OUTPUT_GPIO,[23,17,21,19,18,5]);
  assert.throws(()=>parseOutputs({...data,saida2:1}),/true ou false/);
  assert.throws(()=>parseOutputs({saida1:true}),/saida2/);
  assert.throws(()=>parseOutputs({...data,camera:true}),/desconhecida/);
});
test('existing per-language files survive project migration',()=>{
  const seed={'src/main.cpp':{language:'cpp',content:'firmware'}};
  const workspace=createWorkspace(seed,{files:{python:'my saved code'}},{python:'.py'});
  assert.equal(workspace.files['meus-programas/main-python.py'].content,'my saved code');
  assert.equal(workspace.files['src/main.cpp'].content,'firmware');
});
test('renamed project files remain renamed after reloading',()=>{
  const existing={version:2,files:{'src/control.cpp':{language:'cpp',content:'edited'}},activeFile:'src/control.cpp',tabs:['src/control.cpp']};
  const workspace=createWorkspace({'src/main.cpp':{language:'cpp',content:'original'}},existing);
  assert.equal(workspace.activeFile,'src/control.cpp');
  assert.equal(workspace.files['src/main.cpp'],undefined);
  assert.equal(workspace.files['src/control.cpp'].content,'edited');
});
test('project paths cannot escape the exported project',()=>{
  for(const path of ['../x','/x','a/../x','C:\\temp\\x','a//b'])assert.throws(()=>validPath(path));
  assert.equal(validPath('controle\\programa.py'),'controle/programa.py');
});
test('exported ZIP preserves paths and file bytes with a standard CRC',()=>{
  const zip=projectZip({'src/main.cpp':{content:'hello'}}),view=new DataView(zip.buffer);
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(14,true),0x3610a686);
  const nameLength=view.getUint16(26,true);
  assert.equal(new TextDecoder().decode(zip.slice(30,30+nameLength)),'src/main.cpp');
  assert.equal(new TextDecoder().decode(zip.slice(30+nameLength,35+nameLength)),'hello');
  assert.equal(view.getUint32(zip.length-22,true),0x06054b50);
});
test('the adapted project contains no computer vision imports or original network credentials',()=>{
  const root=new URL('../examples/bancada-esp32/',import.meta.url);
  const firmware=fs.readFileSync(new URL('src/main.cpp',root),'utf8');
  const python=fs.readFileSync(new URL('controle/manual.py',root),'utf8');
  const requirements=fs.readFileSync(new URL('controle/requirements.txt',root),'utf8');
  assert.match(firmware,/WIFI_PASSWORD = "SUA_SENHA"/);
  assert.match(firmware,/PINO_2 = 17/);
  assert.doesNotMatch(python,/import (cv2|mediapipe)|VideoCapture|getUserMedia/);
  assert.doesNotMatch(requirements,/opencv|mediapipe/i);
});
