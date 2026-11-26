import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Visual connections only: this scene does not emulate an electrical interface.
export function createESP32Desk({ x, z, stationPort, pcPorts, cableWallX, rotation=0 }) {
  const group=new THREE.Group();
  group.name='Mesa auxiliar com caixa ESP32 e conexões';
  const material=(color,metalness=0,roughness=.6)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const white=material('#f8fbfd'),metal=material('#b9c8d0',.65,.3),black=material('#202f3a');
  const green=material('#147359'),gold=material('#d4b66c',.65,.3);
  function box(w,h,d,px,py,pz,mat,r=0){
    const mesh=new THREE.Mesh(r?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  function text(value,px,py,pz,width,color='#27556f'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
    const ctx=canvas.getContext('2d');ctx.font='600 76px Segoe UI';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,512,96);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));sprite.position.set(px,py,pz);sprite.scale.set(width,width*192/1024,1);group.add(sprite);
  }
  const top=box(1.1,.055,.7,x,.77,z,white,.018);top.name='Mesa branca girada junto à parede atrás da cadeira';
  for(const dx of [-.46,.46])for(const dz of [-.26,.26]){
    box(.04,.7,.04,x+dx,.395,z+dz,metal);
    box(.055,.025,.055,x+dx,.057,z+dz,black,.006);
  }
  box(.95,.06,.045,x,.65,z-.27,metal);
  // Open-sided clear lid lets the board and components remain visible.
  const boxX=x-.08,boxZ=z;
  const enclosure=box(.40,.025,.27,boxX,.814,boxZ,black,.012);enclosure.name='Caixa de interface ESP32';
  const clear=new THREE.MeshPhysicalMaterial({color:'#c6e6f3',transparent:true,opacity:.22,roughness:.13,depthWrite:false,side:THREE.DoubleSide});
  for(const dx of [-.194,.194])box(.012,.12,.27,boxX+dx,.875,boxZ,clear);
  for(const dz of [-.129,.129])box(.38,.12,.012,boxX,.875,boxZ+dz,clear);
  box(.4,.012,.27,boxX,.94,boxZ,clear,.006).castShadow=false;
  for(const dx of [-.17,.17])for(const dz of [-.10,.10])box(.012,.12,.012,boxX+dx,.88,boxZ+dz,metal);
  const board=box(.18,.012,.105,boxX-.045,.84,boxZ,green,.005);board.name='Placa ESP32';
  box(.068,.025,.059,boxX-.055,.86,boxZ-.012,metal,.003);
  box(.027,.015,.032,boxX+.016,.855,boxZ,black);
  box(.025,.016,.035,boxX-.14,.852,boxZ,metal);
  for(const side of [-1,1])for(let i=0;i<10;i++){
    box(.01,.012,.012,boxX-.122+i*.017,.853,boxZ+side*.046,black);
    box(.004,.01,.004,boxX-.122+i*.017,.866,boxZ+side*.046,gold);
  }
  for(let i=0;i<4;i++)box(.018,.002,.002,boxX+.018+i*.005,.848,boxZ-.035+i*.008,gold);
  box(.008,.005,.006,boxX-.10,.852,boxZ+.02,material('#4de29a'));
  box(.07,.03,.105,boxX+.105,.849,boxZ,green);
  for(let i=0;i<4;i++)box(.014,.02,.05,boxX+.08+i*.018,.87,boxZ,material('#3e9f83'));
  text('ESP32',boxX,.995,boxZ,.48);
  text('Festo',x-.40,.84,z+.25,.24,'#188cce');
  text('PC 1',x+.20,.84,z+.21,.22,'#a36a1d');
  text('PC 2',x+.41,.84,z+.21,.22,'#21826c');
  // Three sockets mounted on the accessible side of the enclosure.
  for(const dx of [-.10,0,.10]){
    const socket=box(.025,.025,.05,boxX+dx,.88,boxZ+.154,black,.004);
    socket.userData.cableConnector=true;
  }
  // Rotate only the desk assembly; cable destinations remain in room coordinates.
  const deskTransform=new THREE.Matrix4().makeTranslation(x,0,z)
    .multiply(new THREE.Matrix4().makeRotationY(rotation))
    .multiply(new THREE.Matrix4().makeTranslation(-x,0,-z));
  for(const child of group.children)child.applyMatrix4(deskTransform);
  const deskPoint=point=>new THREE.Vector3(...point).applyMatrix4(deskTransform).toArray();
  // Three distinct ports and cable paths terminate on the station and both PCs.
  const connections=[];
  function cable(name,points,color){
    connections.push({name,points,color,start:points[0],end:points.at(-1)});
  }
  const wallX=cableWallX-.10;
  // Open cable ducts follow the side and back walls. Their backplates are
  // attached by small spacers; the cables sit between the lower and upper lips.
  const ductMaterial=material('#c3cdd2',.45,.5);
  function duct(w,h,d,px,py,pz){
    const mesh=box(w,h,d,px,py,pz,ductMaterial);
    mesh.name='Canaleta fixada à parede';mesh.userData.isCableSupport=true;mesh.userData.isCableGuide=true;return mesh;
  }
  duct(.012,.12,2.08,wallX+.055,.225,-2.48);
  for(const y of [.17,.285])duct(.09,.008,2.08,wallX+.10,y,-2.48);
  for(const pz of [-1.58,-2.35,-3.26])duct(.02,.04,.045,wallX+.039,.225,pz);
  const rearEnd=Math.max(...pcPorts.map(p=>p[0]))+.08;
  const rearStart=wallX+.065,rearLength=rearEnd-rearStart;
  duct(rearLength,.12,.012,(rearStart+rearEnd)/2,.225,-3.55);
  for(const y of [.17,.285])duct(rearLength,.008,.09,(rearStart+rearEnd)/2,y,-3.51);
  for(let px=rearStart+.2;px<rearEnd;px+=.75)duct(.045,.04,.022,px,.225,-3.567);
  const mpsStart=deskPoint([boxX-.10,.88,boxZ+.195]);
  cable('ESP32 → Festo',[mpsStart,[wallX+.65,.88,mpsStart[2]],[wallX+.65,.811,mpsStart[2]],[wallX+.65,.811,-.36],[wallX+.08,.811,-.36],[wallX+.08,.87,-.12],[wallX+.08,.87,.91],[wallX+.80,.87,.91],stationPort],'#188cce');
  pcPorts.forEach((port,index)=>{
    const offset=index*.04;
    const start=deskPoint([boxX+index*.10,.88,boxZ+.195]);
    const lane=wallX+.65+offset;
    const wallLane=wallX+.09+index*.035;
    const height=.20+index*.045;
    cable(`ESP32 → PC ${index+1}`,[start,[lane,.88,start[2]],[lane,.811,start[2]],[lane,.811,-1.13-index*.06],[wallLane,.811,-1.13-index*.06],[wallLane,.811,-1.44],[wallLane,height,-1.44],[wallLane,height,-3.52],[port[0],height,-3.52],port],index===0?'#d59731':'#259e81');
  });
  group.userData={tableWidth:1.1,tableDepth:.7,tableX:x,tableZ:z,rotation,esp32:1,connections};
  return group;
}
