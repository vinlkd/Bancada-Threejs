export function createRoomMenu(walker){
  const dialog=document.createElement('dialog');dialog.className='room-menu';dialog.setAttribute('aria-labelledby','room-menu-title');
  dialog.innerHTML=`<div class="room-menu-heading"><span>Sala técnica</span><kbd>Esc</kbd></div><h2 id="room-menu-title">Menu</h2><p class="room-menu-description">Explore as cabines ou consulte a planta da sala.</p><div class="room-menu-actions"><button id="room-resume" class="room-menu-primary">Continuar na sala</button><button id="room-show-map">Planta da sala</button></div><section id="room-map-panel" hidden><div class="room-map-heading"><h3>Planta da sala</h3><span>10,80 × 7,20 m</span></div><canvas id="room-map" width="1040" height="740" aria-label="Planta com três cabines, estações de trabalho, bancadas Festo e sua posição atual"></canvas><div class="room-map-legend"><span><i class="map-computers"></i>Computadores</span><span><i class="map-festo"></i>Festo</span><span><i class="map-esp32"></i>Mesa ESP32</span><span><i class="map-person"></i>Você</span></div><div class="room-map-buttons"><button id="room-map-back">Voltar ao menu</button><button id="room-map-resume" class="room-menu-primary">Continuar na sala</button></div></section>`;
  document.body.append(dialog);
  const $=id=>dialog.querySelector('#'+id);
  let previousFocus=null;
  function drawMap(){
    const canvas=$('room-map'),c=canvas.getContext('2d'),scale=77,ox=104,oy=66;
    const project=(x,z)=>[ox+(x+5.4)*scale,oy+(z+3.6)*scale];
    c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle='#eef3f7';c.fillRect(0,0,canvas.width,canvas.height);
    function rect(x,z,w,d,color,stroke){const [px,py]=project(x-w/2,z-d/2);c.fillStyle=color;c.fillRect(px,py,w*scale,d*scale);if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.strokeRect(px,py,w*scale,d*scale);}}
    function line(x1,z1,x2,z2,color,width=2){c.beginPath();c.moveTo(...project(x1,z1));c.lineTo(...project(x2,z2));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    function text(value,x,z,size=18,color='#4c6578'){c.font=`500 ${size}px Segoe UI, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(value,...project(x,z));}
    rect(0,0,10.8,7.2,'#fff','#7e98a9');rect(0,2.9,10.7,1.38,'#e5edf3');
    c.setLineDash([7,6]);line(-5.4,2.2,5.4,2.2,'#a1b4c2',1.5);c.setLineDash([]);
    for(const x of [-1.8,1.8])line(x,-3.6,x,2.2,'#718c9e',5);
    for(const [index,center] of [-3.6,0,3.6].entries()){
      rect(center,-3.04,3.45,.85,'#dce9f2','#9cb6c7');
      for(const dx of [-.85,.85]){
        rect(center+dx,-2.02,.58,.60,'#6c879a','#4d697d');
        for(const offset of [-.29,.29])rect(center+dx+offset,-3.24,.53,.09,'#25475e');
      }
      const wall=center-1.8;
      rect(wall+.44,.45,.8,1,'#45a8ba','#237f95');
      rect(wall+.39,-.85,.7,1.1,'#f3f5f8','#9cabb6');rect(wall+.39,-.77,.27,.40,'#58a68d');
      text(`Cabine ${index+1}`,center+.30,-1.05,21,'#294b61');text('2 PCs · 4 monitores',center+.30,-.65,14);
      text('Festo',wall+.44,.45,13,'#ffffff');text('ESP32',wall+.39,-.85,10,'#254f44');
    }
    text('Circulação livre · 1,40 m',0,2.55,19,'#5a7589');
    const {position,yaw}=walker.summary,[px,py]=project(position[0],position[2]);
    c.save();c.translate(px,py);c.rotate(-yaw);c.beginPath();c.moveTo(0,-20);c.lineTo(-8,-5);c.lineTo(8,-5);c.closePath();c.fillStyle='#d78129';c.fill();c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fillStyle='#e19a45';c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();c.restore();
    text('10,80 m',0,-4.10,17);text('Entrada',0,3.95,15);c.fillStyle='#8498a7';c.font='15px Segoe UI';c.textAlign='right';c.fillText('Vista superior · dimensões ilustrativas',936,698);
  }
  function open(){
    if(dialog.open||document.querySelector('dialog[open]'))return;
    previousFocus=document.activeElement;walker.setSuspended(true);dialog.classList.remove('show-map');$('room-map-panel').hidden=true;dialog.showModal();$('room-resume').focus();
  }
  function close(){if(!dialog.open)return;dialog.close();walker.setSuspended(false);previousFocus?.focus();}
  $('room-show-map').addEventListener('click',()=>{dialog.classList.add('show-map');$('room-map-panel').hidden=false;drawMap();$('room-map-back').focus();});
  $('room-map-back').addEventListener('click',()=>{dialog.classList.remove('show-map');$('room-map-panel').hidden=true;$('room-show-map').focus();});
  for(const id of ['room-resume','room-map-resume'])$(id).addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.repeat&&!document.querySelector('dialog[open]')){event.preventDefault();open();}});
  return {open,close,get isOpen(){return dialog.open;}};
}
