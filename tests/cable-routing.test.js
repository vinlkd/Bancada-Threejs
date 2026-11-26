import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { routeRoomCables } from '../src/cable-routing.js';
import { supportCables } from '../src/cable-supports.js';

function scene(connections){
  const room=new THREE.Group(),desks=new THREE.Group(),desk=new THREE.Group();
  desk.userData.connections=connections;desks.add(desk);room.add(desks);
  return {room,desks,desk};
}
const wire=(name,start,end)=>({name,color:'#198ac1',points:[start,end]});
test('a cable detours around a solid panel, including its full thickness',()=>{
  const {room,desks,desk}=scene([wire('panel route',[-.4,.5,-.8],[.4,.5,-.8])]);
  const panel=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,.7),new THREE.MeshBasicMaterial());
  panel.position.set(0,.5,-.8);room.add(panel);
  const report=routeRoomCables(room,desks,[0]);
  assert.equal(report.intersections,0);
  assert.ok(desk.userData.connections[0].path.length>2);
  const envelope=new THREE.Box3().setFromObject(panel).expandByScalar(.005);
  const cable=desk.children.find(m=>m.userData.isCable),vertices=cable.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++)assert.equal(envelope.containsPoint(new THREE.Vector3().fromBufferAttribute(vertices,i)),false,'rendered cable penetrates panel');
});
test('crossing cable routes are separated in three dimensions',()=>{
  const {room,desks,desk}=scene([
    wire('across',[-.4,.5,-.8],[.4,.5,-.8]),
    wire('along',[0,.5,-1.2],[0,.5,-.4]),
  ]);
  assert.equal(routeRoomCables(room,desks,[0]).intersections,0);
  const wires=desk.children.filter(m=>m.userData.isCable);
  const samples=wires.map(mesh=>mesh.geometry.parameters.path.getSpacedPoints(250));
  let closest=Infinity;
  for(const a of samples[0])for(const b of samples[1])closest=Math.min(closest,a.distanceTo(b));
  assert.ok(closest>.012,'two cables occupy the same space');
});
test('cable clamps mount on the actual tabletop surface',()=>{
  const {room,desks,desk}=scene([wire('supported',[-.3,.5,-.8],[.3,.5,-.8])]);
  const tabletop=new THREE.Mesh(new THREE.BoxGeometry(.8,.05,.8),new THREE.MeshBasicMaterial());
  tabletop.position.set(0,.4,-.8);room.add(tabletop);
  routeRoomCables(room,desks,[0]);
  const report=supportCables(room);
  assert.ok(report.clamps>0);
  assert.equal(report.unmounted,0);
  assert.ok(report.maxStandOff<.076);
  room.updateWorldMatrix(true,true);
  for(const foot of desk.children.filter(mesh=>mesh.name==='Base fixada à superfície')){
    const bottom=new THREE.Box3().setFromObject(foot).min.y;
    assert.ok(Math.abs(bottom-.425)<.00001,'mounting foot floats above or penetrates the tabletop');
  }
});
