import * as THREE from 'three';

// Clamps have actual mounting feet on a raycast surface. They are not floating
// decorations: each stem connects a cable collar to furniture or the wall.
export function supportCables(root){
  root.updateWorldMatrix(true,true);
  const solids=[],cables=[];
  root.traverse(mesh=>{
    if(!mesh.isMesh||(mesh.userData.isCableSupport&&!mesh.userData.isCableGuide))return;
    if(mesh.userData.isCable)cables.push(mesh);
    else if(mesh.geometry.type!=='PlaneGeometry'&&mesh.geometry.type!=='TubeGeometry')solids.push(mesh);
  });
  const metal=new THREE.MeshStandardMaterial({color:'#a8b6bd',metalness:.65,roughness:.4});
  const polymer=new THREE.MeshStandardMaterial({color:'#394c59',roughness:.8});
  const directions=[[0,-1,0],[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,1,0]].map(p=>new THREE.Vector3(...p));
  const ray=new THREE.Raycaster(),zAxis=new THREE.Vector3(0,0,1),yAxis=new THREE.Vector3(0,1,0);
  const surfaceBounds=solids.map(mesh=>new THREE.Box3().setFromObject(mesh));
  const report={cables:cables.length,clamps:0,unmounted:0,maxStandOff:0,unmountedDetails:[]};
  for(const cable of cables){
    const {path,radius}=cable.geometry.parameters;
    const length=path.getLength(),count=Math.max(2,Math.ceil(length/(radius<.005?.10:.18)));
    const inverse=cable.parent.matrixWorld.clone().invert();
    const worldLengthScale=cable.matrixWorld.getMaxScaleOnAxis();
    const obstacles=[...solids,...cables.filter(other=>other!==cable)];
    function attach(mesh){mesh.userData.isCableSupport=true;mesh.castShadow=true;mesh.applyMatrix4(inverse);cable.parent.add(mesh);}
    for(let i=1;i<count;i++){
      const fraction=i/count;
      const p=path.getPointAt(fraction).applyMatrix4(cable.matrixWorld);
      const tangent=path.getTangentAt(fraction).transformDirection(cable.matrixWorld);
      const nearby=surfaceBounds.map(box=>box.clampPoint(p,new THREE.Vector3()).sub(p))
        .filter(v=>v.length()>.008).sort((a,b)=>a.lengthSq()-b.lengthSq()).slice(0,20)
        .map(v=>v.addScaledVector(tangent,-v.dot(tangent)).normalize()).filter(v=>v.lengthSq()>.5);
      let mount=null;
      for(const direction of [...directions,...nearby]){
        if(Math.abs(direction.dot(tangent))>.7)continue;
        ray.set(p,direction);ray.near=radius*worldLengthScale+.003;ray.far=1.5;
        const hit=ray.intersectObjects(obstacles,false)[0];
        if(!hit||hit.object.userData.isCable)continue;
        if(!mount||hit.distance<mount.hit.distance)mount={hit,direction};
      }
      if(!mount){report.unmounted++;report.unmountedDetails.push({cable:cable.name,position:p.toArray()});continue;}
      const {hit,direction}=mount;
      const collar=new THREE.Mesh(new THREE.TorusGeometry(radius+.0015,.0015,6,12),polymer);
      collar.position.copy(p);collar.quaternion.setFromUnitVectors(zAxis,tangent);collar.name='Presilha do cabo';attach(collar);
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.004,10),metal);
      foot.position.copy(hit.point).addScaledVector(direction,-.002);
      foot.quaternion.setFromUnitVectors(yAxis,direction);foot.name='Base fixada à superfície';attach(foot);
      const start=p.clone().addScaledVector(direction,radius+.003);
      const end=hit.point.clone().addScaledVector(direction,-.004);
      const span=start.distanceTo(end);
      if(hit.distance>radius+.007){
        const stem=new THREE.Mesh(new THREE.CylinderGeometry(.0025,.0025,span,8),metal);
        stem.position.copy(start).lerp(end,.5);stem.quaternion.setFromUnitVectors(yAxis,direction);stem.name='Suporte entre presilha e superfície';attach(stem);
      }
      report.clamps++;report.maxStandOff=Math.max(report.maxStandOff,hit.distance);
    }
  }
  return report;
}
