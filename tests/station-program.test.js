import test from 'node:test';
import assert from 'node:assert/strict';
import { initialStationState, applyStationCommand } from '../src/station-program.js';

test('a complete cycle transfers exactly one piece and returns the arm',()=>{
  let state=initialStationState();
  for(const [command,value] of [['empurrar'],['pegar'],['girar',180],['soltar'],['girar',0]])state=applyStationCommand(state,command,value);
  assert.deepEqual({...state,last:undefined,outputs:undefined},{pieces:5,tray:false,holding:false,angle:0,cycles:1,last:undefined,outputs:undefined});
});
test('invalid commands preserve the current station state',()=>{
  const initial=initialStationState(),snapshot={...initial};
  assert.throws(()=>applyStationCommand(initial,'pegar'),/peça na saída/);
  assert.throws(()=>applyStationCommand(initial,'girar',90),/180/);
  assert.throws(()=>applyStationCommand(initial,'unknown'),/desconhecido/);
  assert.deepEqual(initial,snapshot);
  const onTray=applyStationCommand(initial,'empurrar');
  assert.throws(()=>applyStationCommand(onTray,'empurrar'),/já tem uma peça/);
});
test('the piece cannot be released before reaching the downstream position',()=>{
  const picked=applyStationCommand(applyStationCommand(initialStationState(),'empurrar'),'pegar');
  assert.throws(()=>applyStationCommand(picked,'soltar'),/180/);
  assert.equal(picked.holding,true);
});
test('cabins have independent station states and an empty magazine can be refilled',()=>{
  const cabin1=initialStationState(),cabin2=initialStationState();
  let current={...cabin1,pieces:0};
  assert.throws(()=>applyStationCommand(current,'empurrar'),/vazio/);
  current=applyStationCommand(current,'repor');
  current=applyStationCommand(current,'empurrar');
  assert.equal(current.pieces,5);
  assert.equal(cabin2.pieces,6);
  assert.equal(cabin1.pieces,6);
});
