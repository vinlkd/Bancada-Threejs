import * as THREE from 'three';

// A route occupies free space, including the cable's radius. Grid cells are
// conservatively expanded so a cable cannot jump across a thin panel.
const RADIUS=.006, CLEARANCE=.006, STEP=.045;
function intersectsSegment(a,b,box){
  let lo=0,hi=1;
  for(const axis of ['x','y','z']){
    const d=b[axis]-a[axis];
    if(Math.abs(d)<1e-10){if(a[axis]<box.min[axis]||a[axis]>box.max[axis])return false;}
    else{let near=(box.min[axis]-a[axis])/d,far=(box.max[axis]-a[axis])/d;if(near>far)[near,far]=[far,near];lo=Math.max(lo,near);hi=Math.min(hi,far);if(lo>hi)return false;}
  }
  return true;
}
class Heap{
  data=[];
  push(item){const a=this.data;a.push(item);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p][1]<=item[1])break;a[i]=a[p];i=p;}a[i]=item;}
  pop(){const a=this.data,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1][1]<a[c][1])c++;if(a[c][1]>=last[1])break;a[i]=a[c];i=c;}a[i]=last;}return first;}
}
function makeGrid(bounds,obstacles,options={}){
  const RADIUS=options.radius??.006,CLEARANCE=options.clearance??.006,STEP=options.step??.045;
  const min=bounds.min, nx=Math.floor((bounds.max.x-min.x)/STEP)+1,ny=Math.floor((bounds.max.y-min.y)/STEP)+1,nz=Math.floor((bounds.max.z-min.z)/STEP)+1;
  const stride=nx*ny,total=stride*nz,blocked=new Uint8Array(total);
  const at=(i,j,k)=>i+nx*j+stride*k;
  const coords=id=>{const k=Math.floor(id/stride),j=Math.floor((id-k*stride)/nx);return[id%nx,j,k];};
  const point=id=>{const [i,j,k]=coords(id);return new THREE.Vector3(min.x+i*STEP,min.y+j*STEP,min.z+k*STEP);};
  for(const obstacle of obstacles){
    const box=obstacle.clone().expandByScalar(RADIUS+CLEARANCE+STEP*.51);
    const low=['x','y','z'].map((a)=>Math.ceil((box.min[a]-min[a])/STEP));
    const high=['x','y','z'].map((a)=>Math.floor((box.max[a]-min[a])/STEP));
    for(let k=Math.max(0,low[2]);k<=Math.min(nz-1,high[2]);k++)for(let j=Math.max(0,low[1]);j<=Math.min(ny-1,high[1]);j++)for(let i=Math.max(0,low[0]);i<=Math.min(nx-1,high[0]);i++)blocked[at(i,j,k)]=1;
  }
  const padded=obstacles.map(b=>b.clone().expandByScalar(RADIUS+CLEARANCE));
  const clear=(a,b)=>!padded.some(box=>intersectsSegment(a,b,box));
  function nearest(p){
    const base=['x','y','z'].map(a=>Math.round((p[a]-min[a])/STEP)),candidates=[];
    for(let dk=-5;dk<=5;dk++)for(let dj=-5;dj<=5;dj++)for(let di=-5;di<=5;di++){
      const i=base[0]+di,j=base[1]+dj,k=base[2]+dk;if(i<0||i>=nx||j<0||j>=ny||k<0||k>=nz)continue;
      const id=at(i,j,k);if(!blocked[id])candidates.push([id,point(id).distanceToSquared(p)]);
    }
    candidates.sort((a,b)=>a[1]-b[1]);
    for(const [id] of candidates)if(clear(p,point(id)))return id;
    throw new Error('Sem espaço livre junto a '+p.toArray().join(', '));
  }
  function route(start,end){
    if(clear(start,end))return[start,end];
    const source=nearest(start),target=nearest(end),goal=coords(target);
    const heuristic=id=>{const p=coords(id);return Math.abs(p[0]-goal[0])+Math.abs(p[1]-goal[1])+Math.abs(p[2]-goal[2]);};
    const costs=new Float32Array(total);costs.fill(Infinity);costs[source]=0;
    const parents=new Int32Array(total);parents.fill(-1);const closed=new Uint8Array(total),heap=new Heap();heap.push([source,heuristic(source)]);
    while(heap.data.length){
      const [id]=heap.pop();if(closed[id])continue;
      if(id===target){const path=[];let current=id;while(current!==-1){path.push(point(current));current=parents[current];}path.reverse();path.unshift(start);path.push(end);
        // Remove redundant corners only when the full segment remains clear.
        const compact=[path[0]];let a=0;while(a<path.length-1){let b=path.length-1;while(b>a+1&&!clear(path[a],path[b]))b--;compact.push(path[b]);a=b;}return compact;}
      closed[id]=1;const [i,j,k]=coords(id);
      for(const [di,dj,dk] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
        const ni=i+di,nj=j+dj,nk=k+dk;if(ni<0||ni>=nx||nj<0||nj>=ny||nk<0||nk>=nz)continue;const next=at(ni,nj,nk);
        if(blocked[next]||closed[next])continue;const score=costs[id]+1;if(score<costs[next]){costs[next]=score;parents[next]=id;heap.push([next,score+heuristic(next)]);}
      }
    }
    throw new Error('Não foi encontrado um trajeto de cabo sem colisões.');
  }
  return {route,clear};
}
function solidBounds(root){
  const boxes=[];
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.geometry.type==='PlaneGeometry'||mesh.userData.cableConnector)return;
    if(mesh.geometry.type==='TubeGeometry'){
      const {path,radius}=mesh.geometry.parameters;
      for(const point of path.getSpacedPoints(150)){
        const world=point.applyMatrix4(mesh.matrixWorld);
        boxes.push(new THREE.Box3(world.clone().addScalar(-radius),world.clone().addScalar(radius)));
      }
    }else boxes.push(new THREE.Box3().setFromObject(mesh));
  });
  return boxes;
}
export function routeStationHoses(station,descriptors){
  const obstacles=solidBounds(station),reserved=[];
  const endpoints=descriptors.map(descriptor=>{
    descriptor.parent.updateWorldMatrix(true,false);
    return [descriptor.points[0],descriptor.points.at(-1)].map(p=>descriptor.parent.localToWorld(new THREE.Vector3(...p)));
  });
  const bounds=new THREE.Box3(new THREE.Vector3(-.56,.842,-.45),new THREE.Vector3(.56,1.5,.46));
  const report={connections:0,intersections:0};
  for(const [index,descriptor] of descriptors.entries()){
    descriptor.parent.updateWorldMatrix(true,false);
    const worldPoints=descriptor.points.map(p=>descriptor.parent.localToWorld(new THREE.Vector3(...p)));
    const start=worldPoints[0],end=worldPoints.at(-1);
    const protectedPorts=endpoints.flatMap((pair,i)=>i===index?[]:pair.map(p=>new THREE.Box3(p.clone().addScalar(-.009),p.clone().addScalar(.009))));
    const grid=makeGrid(bounds,[...obstacles,...reserved,...protectedPorts],{radius:descriptor.radius,clearance:.002,step:.014});
    let path;try{path=grid.route(start,end);}catch(error){throw new Error('Mangueira '+(index+1)+': '+error.message);}
    const curve=new THREE.CurvePath();
    for(let i=1;i<path.length;i++){
      if(!grid.clear(path[i-1],path[i]))report.intersections++;
      curve.add(new THREE.LineCurve3(path[i-1],path[i]));
    }
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(100,path.length*20),descriptor.radius,8,false),new THREE.MeshStandardMaterial({color:descriptor.color,roughness:.6}));
    mesh.userData.isCable=true;
    mesh.name='Mangueira pneumática '+(index+1);station.add(mesh);
    for(const p of curve.getSpacedPoints(150))reserved.push(new THREE.Box3(p.clone().addScalar(-descriptor.radius),p.clone().addScalar(descriptor.radius)));
    report.connections++;
  }
  return report;
}
export function routeRoomCables(room,desks,cabinCenters){
  room.updateMatrixWorld(true);
  const solids=solidBounds(room);
  const report={connections:0,intersections:0,routes:[]};
  for(const [index,desk] of desks.children.entries()){
    const center=cabinCenters[index],bounds=new THREE.Box3(new THREE.Vector3(center-1.75,.09,-3.55),new THREE.Vector3(center+1.75,1.5,2.14));
    const obstacles=solids.filter(box=>box.intersectsBox(bounds));
    const reserved=[];
    for(const connection of desk.userData.connections){
      const grid=makeGrid(bounds,[...obstacles,...reserved]);
      const waypoints=connection.points.map(p=>new THREE.Vector3(...p)),path=[];
      for(let i=1;i<waypoints.length;i++){const section=grid.route(waypoints[i-1],waypoints[i]);path.push(...(i===1?section:section.slice(1)));}
      const clean=path.filter((p,i)=>i===0||p.distanceTo(path[i-1])>1e-6);
      for(let i=1;i<clean.length;i++)if(!grid.clear(clean[i-1],clean[i]))report.intersections++;
      const curve=new THREE.CurvePath();for(let i=1;i<clean.length;i++)curve.add(new THREE.LineCurve3(clean[i-1],clean[i]));
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(120,clean.length*16),RADIUS,8,false),new THREE.MeshStandardMaterial({color:connection.color,roughness:.65}));mesh.name=connection.name;mesh.castShadow=true;mesh.userData.isCable=true;desk.add(mesh);
      // Reserve separate space for subsequent wires, including their diameter.
      for(let i=1;i<clean.length;i++){
        const length=clean[i-1].distanceTo(clean[i]),steps=Math.ceil(length/.025);
        for(let j=0;j<=steps;j++){const p=clean[i-1].clone().lerp(clean[i],j/steps);reserved.push(new THREE.Box3(p.clone().addScalar(-RADIUS),p.clone().addScalar(RADIUS)));}
      }
      connection.path=clean.map(p=>p.toArray());report.connections++;report.routes.push({name:connection.name,cabin:index+1,segments:clean.length-1});
    }
  }
  return report;
}
export function auditFurniture(groups){
  const entries=groups.map(group=>{
    const bounds=new THREE.Box3();
    group.updateWorldMatrix(true,true);
    group.traverse(mesh=>{if(mesh.isMesh&&!mesh.userData.isCableSupport&&mesh.geometry.type!=='TubeGeometry'&&mesh.geometry.type!=='PlaneGeometry')bounds.union(new THREE.Box3().setFromObject(mesh));});
    return {name:group.name,bounds};
  });
  const collisions=[];
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
    const intersection=entries[i].bounds.clone().intersect(entries[j].bounds);
    if(!intersection.isEmpty()){
      const size=intersection.getSize(new THREE.Vector3());
      if(Math.min(size.x,size.y,size.z)>.002)collisions.push([entries[i].name,entries[j].name]);
    }
  }
  return {objects:entries.length,intersections:collisions.length,collisions};
}
