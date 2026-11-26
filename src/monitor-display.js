import * as THREE from 'three';
export function createMonitorDisplay(cabin,pc,secondary=false){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=600;
  const context=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  function update({language='javascript',code='',status='Bancada pronta'}={}){
    const c=context;c.fillStyle='#1e1e1e';c.fillRect(0,0,1024,600);
    c.fillStyle='#323233';c.fillRect(0,0,1024,60);c.fillStyle='#ededed';c.font='24px Segoe UI';c.fillText(`Cabine ${cabin+1} · PC ${pc+1}`,30,39);
    c.fillStyle='#27272a';c.fillRect(0,60,52,500);c.fillStyle='#007acc';c.fillRect(0,565,1024,35);
    c.fillStyle='white';c.font='19px Segoe UI';c.fillText(`${language}    ·    Clique para programar`,28,590);
    c.fillStyle='#dcdcdc';c.font='23px Consolas, monospace';
    if(secondary){
      c.fillStyle='#4ec9b0';c.fillText('MPS · Distribuição',85,120);c.fillStyle='#dcdcdc';c.fillText('ESP32  /  Simulação',85,175);c.fillText(status,85,235);c.fillStyle='#569cd6';c.fillText('Magazine → Ventosa → Transferência',85,320);
    }else{
      c.fillStyle='#cccccc';c.fillText(language==='javascript'?'main.js':`main · ${language}`,85,104);
      const lines=(code||'// Programe sua bancada\nawait bancada.empurrar();\nawait bancada.pegar();\nawait bancada.girar(180);\nawait bancada.soltar();').split('\n').slice(0,12);
      lines.forEach((line,i)=>{c.fillStyle='#777777';c.fillText(String(i+1),75,155+i*30);c.fillStyle=line.trim().startsWith('//')?'#6a9955':'#9cdcfe';c.fillText(line.slice(0,65),120,155+i*30);});
    }
    texture.needsUpdate=true;
  }
  update();return {texture,update,cabin,pc};
}
