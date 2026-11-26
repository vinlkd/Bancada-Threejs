import * as THREE from 'three';

export function createWalkMode({camera,canvas,controls,room,onEnter=()=>{},onExit=()=>{},onMenu=()=>{}}){
  const hud=document.createElement('div');hud.className='walk-hud';hud.hidden=true;
  hud.innerHTML='<span id="walk-help">WASD ou setas para andar · Mouse para olhar · Shift para acelerar</span><button id="walk-menu" aria-label="Abrir menu da sala">Menu <kbd>Esc</kbd></button>';
  canvas.parentElement.append(hud);
  const crosshair=document.createElement('div');crosshair.className='walk-crosshair';crosshair.hidden=true;canvas.parentElement.append(crosshair);
  const pad=document.createElement('div');pad.className='walk-pad';pad.hidden=true;pad.innerHTML='<button data-key="KeyW" aria-label="Andar para frente">↑</button><div><button data-key="KeyA" aria-label="Andar para esquerda">←</button><button data-key="KeyS" aria-label="Andar para trás">↓</button><button data-key="KeyD" aria-label="Andar para direita">→</button></div>';canvas.parentElement.append(pad);
  const keys=new Set(),colliders=[],body=new THREE.Box3(),coarse=matchMedia('(pointer:coarse)').matches;
  let active=false,suspended=false,yaw=0,pitch=0,restore=null,touch=null,wasLocked=false;
  function visible(object){for(let p=object;p;p=p.parent)if(!p.visible)return false;return true;}
  function refreshColliders(){
    room.updateWorldMatrix(true,true);colliders.length=0;
    room.traverse(mesh=>{if(!mesh.isMesh||mesh.userData.isCable||mesh.userData.isCableSupport||mesh.userData.cableConnector||['PlaneGeometry','TubeGeometry'].includes(mesh.geometry.type))return;const bounds=new THREE.Box3().setFromObject(mesh);if(bounds.max.y<.10||bounds.min.y>1.78)return;colliders.push({mesh,bounds});});
  }
  function blocked(x,z){
    if(x< -5.17||x>5.17||z< -3.37||z>3.37)return true;
    body.min.set(x-.18,.10,z-.18);body.max.set(x+.18,1.78,z+.18);
    return colliders.some(({mesh,bounds})=>visible(mesh)&&bounds.intersectsBox(body));
  }
  function look(){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0,'YXZ');}
  function capture(){if(!active||suspended||coarse)return;try{canvas.requestPointerLock()?.catch(()=>{});}catch{}}
  function enter(){
    if(active)return;restore={position:camera.position.clone(),target:controls.target.clone(),fov:camera.fov};active=true;suspended=false;yaw=0;pitch=-.03;
    controls.enabled=false;camera.position.set(0,1.62,3.05);camera.fov=68;camera.updateProjectionMatrix();look();hud.hidden=false;crosshair.hidden=false;pad.hidden=!coarse;
    canvas.closest('main').classList.add('walking');onEnter();refreshColliders();
    document.getElementById('walk-help').textContent=coarse?'Use as setas para andar · Arraste para olhar':'WASD ou setas · Clique na sala para olhar com o mouse · Esc abre o menu';
  }
  function exit(){
    if(!active)return;active=false;keys.clear();if(document.pointerLockElement===canvas)document.exitPointerLock();hud.hidden=true;crosshair.hidden=true;pad.hidden=true;
    canvas.closest('main').classList.remove('walking');camera.position.copy(restore.position);controls.target.copy(restore.target);camera.fov=restore.fov;camera.updateProjectionMatrix();controls.enabled=true;controls.update();onExit();
  }
  function setSuspended(value){suspended=value;keys.clear();crosshair.hidden=value||!active;pad.hidden=value||!active||!coarse;if(value&&document.pointerLockElement===canvas)document.exitPointerLock();}
  function update(dt){
    if(!active||suspended)return;look();
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const sideways=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    if(!forward&&!sideways)return;
    const speed=(keys.has('ShiftLeft')?3.2:1.8)*Math.min(dt,.04)/Math.max(1,Math.hypot(forward,sideways));
    const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*sideways)*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*sideways)*speed;
    // Resolve each axis separately to slide along walls without tunnelling.
    if(!blocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
    if(!blocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
    camera.position.y=1.62;
  }
  window.addEventListener('keydown',event=>{if(!active||suspended||event.target.closest?.('dialog,input,textarea,select'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(event.code)){keys.add(event.code);event.preventDefault();}});
  window.addEventListener('keyup',event=>keys.delete(event.code));window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===canvas;if(!locked){keys.clear();if(wasLocked&&active&&!suspended)onMenu();}wasLocked=locked;});
  document.addEventListener('mousemove',event=>{if(active&&!suspended&&document.pointerLockElement===canvas){yaw-=event.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-event.movementY*.002,-1.35,1.35);look();}});
  canvas.addEventListener('click',capture);
  canvas.addEventListener('pointerdown',event=>{if(active&&coarse){touch={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);}});
  canvas.addEventListener('pointermove',event=>{if(!active||!coarse||!touch||suspended)return;yaw-=(event.clientX-touch.x)*.005;pitch=THREE.MathUtils.clamp(pitch-(event.clientY-touch.y)*.005,-1.35,1.35);touch={x:event.clientX,y:event.clientY};look();});
  canvas.addEventListener('pointerup',()=>touch=null);canvas.addEventListener('pointercancel',()=>touch=null);
  pad.querySelectorAll('[data-key]').forEach(button=>{button.addEventListener('pointerdown',event=>{event.preventDefault();keys.add(button.dataset.key);button.setPointerCapture(event.pointerId);});for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>keys.delete(button.dataset.key));});
  document.getElementById('walk-menu').addEventListener('click',onMenu);
  return {enter,exit,setSuspended,update,get active(){return active;},get summary(){return {active,suspended,yaw,position:camera.position.toArray(),colliders:colliders.length};}};
}
