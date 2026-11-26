import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import "./style.css";
import { createDistributingStation } from "./distributing-station.js";
import { createESP32Desk } from "./esp32-desk.js";
import { routeRoomCables, auditFurniture } from "./cable-routing.js";
import { supportCables } from "./cable-supports.js";
import { createMonitorDisplay } from "./monitor-display.js";
import { createWalkMode } from "./walk-room.js";
import { createRoomMenu } from "./room-menu.js";

const viewport = document.querySelector("#viewport");
try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#eaf0f5");
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  viewport.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 4;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(0, 0.4, 0);
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x87929b, 2.5));
  const sun = new THREE.DirectionalLight(0xfff7e8, 4);
  sun.position.set(-3, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.5,
    far: 30,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0001;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd1e7ff, 1.8);
  fill.position.set(6, 5, -4);
  scene.add(fill);
  const room = new THREE.Group();
  scene.add(room);
  // Dimensions in metres. Each cabin is 3.6 m wide and 5.8 m deep,
  // followed by a shared 1.4 m circulation strip across the front.
  const roomWidth = 10.8,
    roomDepth = 7.2,
    cabinWidth = 3.6,
    cabinDepth = 5.8;
  const cabinCenters = [-3.6, 0, 3.6];
  const material = (color, roughness = 0.65, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const white = material("#fafcfd"),
    wall = material("#e0e7eb"),
    metal = material("#9baeb9", 0.32, 0.65);
  const dark = material("#24323e"),
    fabric = material("#455e70", 0.95),
    blue = material("#147cae");
  const cyan = material("#2aacca"),
    floorMat = material("#d5dfe1"),
    trim = material("#7d919e");
  function box(w, h, d, x, y, z, mat, parent = room, rounded = 0) {
    const geo = rounded
      ? new RoundedBoxGeometry(w, h, d, 3, rounded)
      : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function cylinder(r, h, x, y, z, mat, parent = room, r2 = r) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 20), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function line(points, color, parent = room) {
    const obj = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        points.map((p) => new THREE.Vector3(...p)),
      ),
      new THREE.LineBasicMaterial({ color }),
    );
    parent.add(obj);
    return obj;
  }
  function label(
    text,
    x,
    y,
    z,
    width = 1.4,
    parent = room,
    color = "#3d6077",
    bg = null,
  ) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext("2d");
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.fillStyle = color;
    ctx.font = "500 76px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 512, 96);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: t, depthTest: false }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(width, (width * 192) / 1024, 1);
    parent.add(sprite);
    return sprite;
  }
  box(roomWidth + 0.25, 0.2, roomDepth + 0.25, 0, -0.14, 0, trim, room, 0.06);
  box(roomWidth, 0.08, roomDepth, 0, 0, 0, floorMat);
  for (let x = -5.4; x <= 5.4; x += 0.6)
    line(
      [
        [x, 0.043, -3.6],
        [x, 0.043, 3.6],
      ],
      "#bfcccf",
    );
  for (let z = -3.6; z <= 3.6; z += 0.6)
    line(
      [
        [-5.4, 0.043, z],
        [5.4, 0.043, z],
      ],
      "#bfcccf",
    );
  const walls = new THREE.Group();
  room.add(walls);
  box(10.9, 2.65, 0.12, 0, 1.36, -3.64, wall, walls);
  box(0.12, 2.65, 7.2, -5.44, 1.36, 0, wall, walls);
  box(10.8, 0.12, 0.04, 0, 0.11, -3.56, trim, walls);
  box(0.04, 0.12, 7.1, -5.36, 0.11, 0, trim, walls);
  // A blue acoustic strip and a long window give the cutaway a clear back wall.
  box(10.55, 0.16, 0.035, 0, 2.26, -3.565, blue, walls);
  box(0.03, 1.15, 2.55, -5.365, 1.75, 0.55, white, walls);
  const glass = material("#9dc8df", 0.2, 0.1);
  box(0.045, 1.02, 2.4, -5.34, 1.75, 0.55, glass, walls);
  for (const z of [-0.65, 0.55, 1.75])
    box(0.05, 1.12, 0.035, -5.3, 1.75, z, white, walls);
  label("Sala técnica", 0, 2.48, -3.53, 1.55, walls);
  // Dividers have a solid acoustic lower section and a light translucent upper section.
  const dividerGlass = new THREE.MeshPhysicalMaterial({
    color: "#a8c7d5",
    transparent: true,
    opacity: 0.28,
    roughness: 0.3,
    metalness: 0.05,
    depthWrite: false,
  });
  for (const x of [-1.8, 1.8]) {
    box(0.065, 1.25, cabinDepth, x, 0.665, -0.7, material("#90a7b5"));
    box(0.065, 0.4, cabinDepth, x, 1.49, -0.7, dividerGlass);
    box(0.075, 0.045, cabinDepth + 0.03, x, 1.71, -0.7, metal);
    for (const z of [-3.53, 2.2]) box(0.08, 1.7, 0.065, x, 0.89, z, metal);
  }
  let pcCount = 0,
    monitorCount = 0,
    chairCount = 0;
  const programmableObjects=[],screenDisplays=[];
  function monitor(x, z, parent, workstation, secondary=false) {
    box(0.23, 0.025, 0.16, x, 0.805, z + 0.035, dark, parent, 0.01);
    box(0.035, 0.22, 0.035, x, 0.915, z, metal, parent);
    const panel = box(0.56, 0.345, 0.035, x, 1.16, z, dark, parent, 0.017);
    panel.name = "Monitor";
    monitorCount++;
    const screen = box(
      0.515,
      0.298,
      0.006,
      x,
      1.16,
      z + 0.022,
      material("#1e657f", 0.3),
      parent,
      0.006,
    );
    const display=createMonitorDisplay(workstation.cabin,workstation.pc,secondary);
    screen.material=new THREE.MeshBasicMaterial({map:display.texture});
    screenDisplays.push(display);
    for(const object of [panel,screen]){object.userData.workstation=workstation;programmableObjects.push(object);}
    return screen;
  }
  function chair(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    room.add(group);
    group.name = "Cadeira confortável";
    chairCount++;
    cylinder(0.045, 0.37, 0, 0.28, 0, metal, group);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const spoke = box(
        0.31,
        0.035,
        0.045,
        Math.cos(a) * 0.13,
        0.12,
        Math.sin(a) * 0.13,
        metal,
        group,
        0.012,
      );
      spoke.rotation.y = -a;
      const wheel = cylinder(
        0.045,
        0.055,
        Math.cos(a) * 0.28,
        0.08,
        Math.sin(a) * 0.28,
        dark,
        group,
      );
      wheel.rotation.z = Math.PI / 2;
    }
    box(0.55, 0.13, 0.53, 0, 0.51, 0, fabric, group, 0.06);
    box(0.56, 0.58, 0.13, 0, 0.84, 0.24, fabric, group, 0.06);
    box(0.32, 0.17, 0.13, 0, 1.22, 0.26, fabric, group, 0.05);
    for (const a of [-1, 1]) {
      box(0.035, 0.25, 0.035, a * 0.32, 0.59, 0.07, metal, group);
      box(0.09, 0.06, 0.36, a * 0.32, 0.73, -0.015, dark, group, 0.025);
    }
    return group;
  }
  const cabinPCs=[[],[],[]];
  const furniture=[];
  for (let cabin = 0; cabin < 3; cabin++) {
    const center = cabinCenters[cabin];
    const firstChild = room.children.length;
    const desk = box(
      3.45,
      0.075,
      0.85,
      center,
      0.765,
      -2.24,
      white,
      room,
      0.025,
    );
    desk.name = "Mesa branca longa";
    furniture.push(desk);
    for (const x of [center - 1.57, center + 1.57]) {
      box(0.055, 0.71, 0.64, x, 0.38, -2.24, white);
      box(0.08, 0.04, 0.7, x, 0.08, -2.24, metal);
    }
    box(3.2, 0.12, 0.05, center, 0.64, -2.58, white);
    for (const dx of [-0.85, 0.85]) {
      const x = center + dx;
      const workstation={cabin,pc:dx<0?0:1};
      monitor(x - 0.29, -2.44, room,workstation);
      monitor(x + 0.29, -2.44, room,workstation,true);
      const pc = box(0.17, 0.4, 0.35, x + 0.46, 0.25, -2.22, dark, room, 0.018);
      pc.name = "PC";
      pc.userData.workstation=workstation;programmableObjects.push(pc);
      cabinPCs[cabin].push(pc);
      const pcSocket=box(.04,.03,.028,x+.46,.32,-2.409,metal,room,.004);
      pcSocket.userData.cableConnector=true;
      pcCount++;
      box(0.025, 0.025, 0.003, x + 0.46, 0.39, -2.042, cyan, room, 0.007);
      box(
        0.43,
        0.025,
        0.145,
        x - 0.06,
        0.82,
        -2.015,
        material("#b2bec5"),
        room,
        0.01,
      );
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 12; k++)
          box(
            0.025,
            0.006,
            0.019,
            x - 0.25 + k * 0.033,
            0.836,
            -2.065 + r * 0.029,
            white,
          );
      box(0.065, 0.035, 0.1, x + 0.28, 0.83, -2.01, dark, room, 0.025);
      furniture.push(chair(x, -1.22));
    }
    label(`Cabine ${cabin + 1}`, center, 1.98, -2.72, 1.05);
    // Move each complete workstation row toward the enlarged back wall.
    for (const object of room.children.slice(firstChild))
      object.position.z -= 0.8;
  }
  // Each cart backs onto the left wall or divider of its own cabin.
  const festoBenches = new THREE.Group();
  room.add(festoBenches);
  const prototype = createDistributingStation();
  const benchPlacements = [];
  const esp32Desks=new THREE.Group();
  room.add(esp32Desks);
  for (const [index, center] of cabinCenters.entries()) {
    const bench = prototype.clone(true);
    bench.name = prototype.name + ' - cabine ' + (index + 1);
    const wallX = center - cabinWidth / 2;
    bench.rotation.y = Math.PI / 2;
    bench.position.set(wallX + .44, 0, .45);
    festoBenches.add(bench);
    furniture.push(bench);
    // Turn the auxiliary desk along the wall behind the left PC chair.
    bench.updateMatrixWorld(true);
    const stationPort=bench.localToWorld(new THREE.Vector3(-.28,.866,.36));
    const desk=createESP32Desk({
      x:wallX+.39,z:-.85,rotation:Math.PI/2,
      stationPort:stationPort.toArray(),
      pcPorts:cabinPCs[index].map(pc=>[pc.position.x,.32,pc.position.z-.215]),
      cableWallX:wallX+.10,
    });
    desk.name+=' - cabine '+(index+1);
    esp32Desks.add(desk);
    furniture.push(desk);
    benchPlacements.push({cabin:index+1,x:bench.position.x,z:bench.position.z,wallX,backEdgeX:wallX+.04});
    for (const z of [-.15,1.05]) line([[wallX+.04,.052,z],[wallX+.94,.052,z]], '#249dbe');
    for (const x of [wallX+.04,wallX+.94]) line([[x,.052,-.15],[x,.052,1.05]], '#249dbe');
    label('MPS Distribui\u00e7\u00e3o',center-.15,.12,1.25,1.7);
  }
  label("Circulação livre · 1,40 m", 0, 0.1, 2.95, 2.3, room, "#738b9b");
  const dims = new THREE.Group();
  room.add(dims);
  dims.visible = false;
  line(
    [
      [-5.4, 0.08, 3.95],
      [5.4, 0.08, 3.95],
    ],
    "#527d98",
    dims,
  );
  for (const x of [-5.4, 5.4])
    line(
      [
        [x, 0.08, 3.72],
        [x, 0.08, 4.15],
      ],
      "#527d98",
      dims,
    );
  label("10,80 m", 0, 0.12, 4.1, 1.1, dims);
  line(
    [
      [5.75, 0.08, -3.6],
      [5.75, 0.08, 3.6],
    ],
    "#527d98",
    dims,
  );
  for (const z of [-3.6, 3.6])
    line(
      [
        [5.55, 0.08, z],
        [5.95, 0.08, z],
      ],
      "#527d98",
      dims,
    );
  label("7,20 m", 5.92, 0.12, 0, 1.1, dims);
  for (const center of cabinCenters)
    label("Cabine 3,60 × 5,80 m", center, 0.15, -0.45, 2, dims);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    material("#eaf0f5"),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.255;
  ground.receiveShadow = true;
  scene.add(ground);
  const cableAudit=routeRoomCables(room,esp32Desks,cabinCenters);
  const cableSupportAudit=supportCables(room);
  const furnitureAudit=auditFurniture(furniture);
  const roof=new THREE.Group(),interiorWalls=new THREE.Group();
  roof.visible=false;interiorWalls.visible=false;room.add(roof,interiorWalls);
  box(10.9,.10,7.3,0,2.735,0,white,roof);
  box(.12,2.65,7.2,5.44,1.36,0,wall,interiorWalls);
  for(const x of [-3,3])box(4.8,2.65,.12,x,1.36,3.64,wall,interiorWalls);
  box(1.2,.45,.12,0,2.46,3.64,wall,interiorWalls);
  for(const x of [-3.6,0,3.6]){box(.85,.025,.22,x,2.67,-1.1,new THREE.MeshBasicMaterial({color:0xffffff}),roof);box(.85,.025,.22,x,2.67,1.65,new THREE.MeshBasicMaterial({color:0xffffff}),roof);}
  let walker,roomMenu;
  function updateRoof(){roof.visible=!!walker?.active;interiorWalls.visible=roof.visible;}
  let studioPromise,studioOpening=false;
  const screenState=new Map();
  function refreshScreens(update){
    const key=update.cabin+':'+update.pc;
    screenState.set(key,{...screenState.get(key),...update});
    for(const display of screenDisplays)if(display.cabin===update.cabin&&display.pc===update.pc)display.update(screenState.get(key));
  }
  async function openStudio(cabin=0,pc=0){
    if(studioOpening)return;
    studioOpening=true;
    const notice=document.getElementById('program-hint');
    notice.textContent='Carregando editor...';
    try{
      studioPromise??=import('./programming-studio.js').then(({createProgrammingStudio})=>createProgrammingStudio({
        onCode:refreshScreens,
        onState:(index,state)=>{for(const pc of [0,1])refreshScreens({cabin:index,pc,status:state.last});},
        onVisibility:visible=>{walker?.setSuspended(visible);controls.enabled=!visible&&!walker?.active;},
      }));
      (await studioPromise).open(cabin,pc);
    }catch(error){studioPromise=undefined;document.getElementById('program-hint').textContent='Falha ao abrir editor: '+error.message;console.error(error);}
    finally{studioOpening=false;if(notice.textContent==='Carregando editor...')notice.textContent='';}
  }
  const pointer=new THREE.Vector2(),picker=new THREE.Raycaster();let pointerStart;
  function pointAt(event){const r=renderer.domElement.getBoundingClientRect();if(walker?.active)pointer.set(0,0);else pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);picker.setFromCamera(pointer,camera);}
  renderer.domElement.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY};});
  renderer.domElement.addEventListener('pointermove',event=>{pointAt(event);renderer.domElement.style.cursor=picker.intersectObjects(programmableObjects,false).length?'pointer':'grab';});
  renderer.domElement.addEventListener('pointerup',event=>{
    if(event.button!==0||!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>5)return;
    pointAt(event);const hit=picker.intersectObjects(room.children,true).find(hit=>{let object=hit.object;while(object){if(!object.visible)return false;object=object.parent;}return hit.object.isMesh;});
    if(hit?.object.userData.workstation){const {cabin,pc}=hit.object.userData.workstation;openStudio(cabin,pc);}
  });
  walker=createWalkMode({camera,canvas:renderer.domElement,controls,room,
    onEnter:()=>{walls.visible=true;updateRoof();resize();},
    onExit:()=>{updateRoof();resize();},
    onMenu:()=>roomMenu?.open(),
  });
  roomMenu=createRoomMenu(walker);
  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.fov = walker?.active ? 68 : (innerWidth < 800 ? 51 : 38);
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();
  walker.enter();
  let lastFrame=performance.now();
  renderer.setAnimationLoop(() => {
    const now=performance.now(),dt=(now-lastFrame)/1000;lastFrame=now;
    if(walker.active)walker.update(dt);else controls.update();
    renderer.render(scene, camera);
  });
  document.querySelector("#loading").remove();
  // Read-only scene summary for checking the model in the browser.
  window.roomSummary = {
    cabins: 3,
    pcs: pcCount,
    programmablePCs: cabinPCs.flat().filter(pc=>pc.userData.workstation).length,
    monitors: monitorCount,
    chairs: chairCount,
    festoBenches: festoBenches.children.length,
    benchModel: prototype.userData.model,
    benchPlacements,
    benchModules: prototype.userData.modules,
    esp32Desks:esp32Desks.children.length,
    esp32Placements:esp32Desks.children.map(desk=>({x:desk.userData.tableX,z:desk.userData.tableZ})),
    esp32Connections:esp32Desks.children.map(desk=>desk.userData.connections),
    cableAudit,
    cableSupportAudit,
    hoseAudit:prototype.userData.hoseAudit,
    furnitureAudit,
    width: roomWidth,
    depth: roomDepth,
    cabinWidth,
    cabinDepth,
    circulationWidth: 1.4,
    get walkMode(){return walker.summary;},
    get ceilingVisible(){return roof.visible;},
    get menuOpen(){return roomMenu.isOpen;},
  };
} catch (error) {
  const msg = document.querySelector("#loading");
  msg.className = "failed";
  msg.textContent =
    "Não foi possível montar o modelo 3D: "+error.message;
  console.error(error);
}
