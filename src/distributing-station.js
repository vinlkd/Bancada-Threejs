import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { routeStationHoses } from './cable-routing.js';

// Visual interpretation of the classic MPS distributing station described by
// the user. Dimensions are illustrative; this is not a manufacturer CAD model.
export function createDistributingStation() {
  const station = new THREE.Group();
  station.name = 'Festo MPS Distribuição clássica';
  const mat = (color, metalness=0, roughness=.55) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const aluminium=mat('#bfcbd2',.75,.28), steel=mat('#677d89',.65,.32);
  const black=mat('#24313a'), blue=mat('#0579b4'), white=mat('#f1f4f5');
  const red=mat('#d63c31'), brass=mat('#b8a363',.7,.3);
  const clear=new THREE.MeshPhysicalMaterial({color:'#dbf4ff',transparent:true,opacity:.24,roughness:.12,metalness:0,depthWrite:false,side:THREE.DoubleSide});
  const hoses=[];
  function box(w,h,d,x,y,z,m,parent=station,r=0) {
    const mesh=new THREE.Mesh(r?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),m);
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function cyl(radius,height,x,y,z,m,parent=station,topRadius=radius) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(topRadius,radius,height,32),m);
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function hose(points,color,parent=station,radius=.006) {
    hoses.push({points,color,parent,radius});
  }
  function module(name) {const group=new THREE.Group();group.name=name;station.add(group);return group;}
  function faceText(text,w,h,x,y,z,color='#ffffff',background='#0579b4') {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
    const ctx=canvas.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,192);
    ctx.font='600 88px Segoe UI';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,512,96);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));mesh.position.set(x,y,z);station.add(mesh);
  }
  // Mobile aluminium-profile trolley, lower equipment shelf and control console.
  const cart=module('Carrinho de perfis com rodízios');
  for(const x of [-.43,.43])for(const z of [-.33,.33]) {
    box(.045,.67,.045,x,.46,z,aluminium,cart);
    for(const dx of [-.012,.012])box(.004,.61,.002,x+dx,.46,z+.024,steel,cart);
    box(.07,.06,.055,x,.12,z,steel,cart);
    const wheel=cyl(.05,.035,x,.085,z,black,cart);wheel.rotation.z=Math.PI/2;
    cyl(.022,.04,x,.085,z,aluminium,cart).rotation.z=Math.PI/2;
  }
  for(const y of [.22,.77]) {
    for(const z of [-.33,.33])box(.9,.045,.04,0,y,z,aluminium,cart);
    for(const x of [-.43,.43])box(.045,.045,.7,x,y,0,aluminium,cart);
  }
  box(.84,.025,.62,0,.245,0,steel,cart);
  box(.75,.36,.44,0,.445,-.06,white,cart,.012);
  box(.7,.28,.012,0,.445,.168,blue,cart,.006);
  box(.09,.025,.02,.25,.5,.183,aluminium,cart,.005);
  faceText('FESTO',.30,.055,-.15,.45,.176);
  // Slotted plate, without the generic tall training panel of the old model.
  box(1,.04,.8,0,.815,0,aluminium,cart,.008);
  for(let i=0;i<21;i++)box(.003,.002,.76,-.47+i*.047,.836,0,steel,cart);
  for(const x of [-.46,.46])for(const z of [-.36,.36])cyl(.008,.003,x,.838,z,black,cart);
  const console=box(.64,.085,.12,0,.75,.365,black,cart,.008);console.rotation.x=.16;
  for(const [x,m] of [[-.22,mat('#35af70')],[-.12,black],[-.02,white]])cyl(.02,.018,x,.803,.37,m,cart);
  cyl(.033,.012,.2,.8,.37,mat('#e2ba2a'),cart);
  cyl(.024,.035,.2,.824,.37,red,cart);
  faceText('MPS · Distribuição',.5,.043,0,.74,.432,'#e8f3f9','#24313a');

  const magazine=module('Magazine de empilhamento com cilindro e sensor óptico');
  box(.24,.035,.26,.21,.86,-.03,black,magazine);
  box(.13,.085,.15,.23,.918,-.055,black,magazine,.006);
  const tube=cyl(.061,.35,.23,1.135,-.055,clear,magazine);tube.castShadow=false;
  for(let i=0;i<6;i++)cyl(.049,.045,.23,.985+i*.047,-.055,[red,aluminium,black][i%3],magazine);
  for(const y of [.966,1.31]) {
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.061,.007,8,32),aluminium);ring.rotation.x=Math.PI/2;ring.position.set(.23,y,-.055);magazine.add(ring);
  }
  for(const dx of [-.073,.073])box(.012,.39,.018,.23+dx,1.12,-.09,steel,magazine);
  // Double-acting ejector cylinder, piston rod and output cradle.
  const ejector=cyl(.023,.18,.23,.902,-.21,aluminium,magazine);ejector.rotation.x=Math.PI/2;
  const rod=cyl(.009,.16,.23,.902,-.075,steel,magazine);rod.rotation.x=Math.PI/2;
  // Longer receiving tray, with continuous guides and an end stop.
  const outputStart=.015, outputEnd=.355, pickupZ=.28;
  const outputLength=outputEnd-outputStart;
  const outputCenter=(outputStart+outputEnd)/2;
  const output=box(.17,.012,outputLength,.23,.864,outputCenter,aluminium,magazine);
  output.name='Base de saída alongada';
  for(const dx of [-.08,.08])box(.014,.045,outputLength,.23+dx,.892,outputCenter,black,magazine);
  box(.17,.035,.014,.23,.887,outputEnd,black,magazine);
  cyl(.049,.045,.23,.9,pickupZ,red,magazine);
  for(const dx of [-.09,.09]) {
    box(.026,.045,.036,.23+dx,.92,.015,black,magazine);
    box(.01,.012,.003,.23+dx,.926,.035,mat('#d14935'),magazine);
  }

  const changer=module('Transferidor com atuador semi-rotativo e ventosa');
  box(.19,.025,.21,-.15,.855,.04,black,changer);
  cyl(.073,.115,-.15,.925,.04,aluminium,changer);
  cyl(.054,.035,-.15,1.002,.04,black,changer);
  cyl(.024,.13,-.15,1.07,.04,steel,changer);
  // Keep the suction cup aligned with the workpiece on the extended tray.
  const reach=Math.hypot(.23-(-.15),pickupZ-.04);
  const arm=new THREE.Group();arm.position.set(-.15,1.084,.04);arm.rotation.y=-Math.atan2(pickupZ-.04,.38);changer.add(arm);
  box(reach+.05,.034,.075,reach/2,0,0,aluminium,arm,.006);
  box(reach-.01,.007,.018,reach/2,.021,0,black,arm);
  cyl(.018,.17,reach,-.065,0,steel,arm);
  cyl(.035,.028,reach,-.145,0,black,arm,.017);
  const vacuumFitting=cyl(.008,.06,reach,-.10,.05,brass,arm);vacuumFitting.rotation.x=Math.PI/2;vacuumFitting.userData.cableConnector=true;
  const vacuumElbow=box(.014,.014,.045,.04,.024,.043,brass,arm);vacuumElbow.userData.cableConnector=true;
  const vacuumInlet=cyl(.008,.04,.04,.043,.06,brass,arm);vacuumInlet.userData.cableConnector=true;
  hose([[.04,.065,.06],[reach,-.10,.09]],'#1e8ace',arm,.004);
  for(const dx of [-.085,.085])box(.025,.06,.045,-.15+dx,.92,.04,black,changer);

  const valves=module('Bloco de válvulas e terminal de I/O SysLink');
  box(.25,.035,.16,-.31,.865,-.23,aluminium,valves);
  for(let i=0;i<4;i++) {
    const x=-.395+i*.055;
    box(.045,.065,.09,x,.915,-.24,steel,valves,.004);
    box(.038,.035,.05,x,.925,-.175,blue,valves,.003);
    for(const z of [-.255,-.22])cyl(.008,.02,x,.957,z,brass,valves);
    const targets=[[.23,.902,-.32],[.275,.902,-.21],[-.15,.925,-.06],[-.15,.925,.14]];
    hose([[x,.976,-.22],targets[i]],'#168bca',valves,.004);
  }
  box(.23,.046,.09,-.28,.866,.25,black,valves,.004);
  box(.09,.025,.04,-.28,.9,.25,aluminium,valves);
  for(let i=0;i<12;i++)cyl(.003,.005,-.325+i*.008,.915,.25,brass,valves);
  for(let i=0;i<6;i++)box(.017,.015,.018,-.37+i*.032,.9,.27,blue,valves);
  const externalSocket=box(.04,.025,.054,-.28,.866,.322,black,valves,.004);
  externalSocket.userData.cableConnector=true;

  const air=module('Filtro e regulador de ar com manômetro');
  box(.05,.22,.045,.435,.96,-.235,steel,air);
  box(.10,.085,.095,.405,1.035,-.225,blue,air,.008);
  cyl(.033,.105,.405,.942,-.225,clear,air);
  cyl(.032,.025,.405,.881,-.225,aluminium,air);
  cyl(.032,.04,.405,1.098,-.225,black,air);
  for(const x of [.335,.475])cyl(.012,.04,x,1.035,-.225,brass,air).rotation.z=Math.PI/2;
  const gauge=cyl(.045,.025,.405,1.041,-.16,black,air);gauge.rotation.x=Math.PI/2;
  const dial=cyl(.037,.003,.405,1.041,-.145,white,air);dial.rotation.x=Math.PI/2;
  const needle=box(.003,.027,.002,.411,1.05,-.142,red,air);needle.rotation.z=-.55;
  hose([[.305,1.035,-.225],[-.395,.976,-.255]],'#168bca',air,.004);
  const hoseAudit=routeStationHoses(station,hoses);
  station.userData={model:'MPS Distributing Station (classic)',width:1,depth:.8,illustrative:true,hoseAudit,modules:['stacking-magazine','changer','valve-block-syslink','air-service-unit']};
  return station;
}
