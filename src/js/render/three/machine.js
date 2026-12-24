/**
 * 3D lathe model: scene, machine parts, jaws and tools.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$} from '../../core/dom.js';
import {PI} from '../../core/math.js';
import {EMERY,FEEDS,PITCHES,RT,SPEEDS} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,barLen,maxRin,toolType} from '../../sim/workpiece.js';
import {polishTool} from './extras.js';
import {compDir} from '../../sim/compound.js';
import {boreBarD,geom} from '../../sim/geometry.js';
import {isTailOp,tailTool} from '../../sim/tailstock.js';
import {FJ,fjAng,fjJawOff} from '../../sim/fourjaw.js';
import {ACC} from '../../sim/accident.js';
import {screen} from '../detail/canvas2d.js';
import {addMesh,box,canvasTex,cylX,cylY,cylZ,dialTex,handwheel,leverY,leverZ,mergeStatic,plate,setIA,sph,std,tdTex} from './builders.js';
import {buildWork} from './workpiece-mesh.js';
import {camFree,setCam} from './camera.js';
import {GFX} from './quality.js';
import {bindPointer} from '../../input/pointer.js';
import {initMobileView} from '../../ui/mobile.js';
/* =================================================================
   3D 車床
   座標：x = 主軸軸向（往尾座為 +），y = 上，z = 往操作者為 +；單位 mm
   ================================================================= */
const PAINTS={
  ivory:{paint:'#d9d5c7',paint2:'#5b636b',base:'#4d555c',trim:'#2c5f93'},
  green:{paint:'#8fb7a2',paint2:'#4f6f60',base:'#3f5a4d',trim:'#2f6b55'},
  blue:{paint:'#a9bccc',paint2:'#45586b',base:'#36495b',trim:'#244e78'}
};
export let R3=null;
export function init3D(){
  const stage=$('#stage');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:!GFX.low});}catch(e){stage.insertAdjacentHTML('beforeend','<div class="err3d">此瀏覽器無法啟用 WebGL 3D 顯示，請改用電腦版 Chrome／Edge／Safari。</div>');return;}
  renderer.setPixelRatio(Math.min(GFX.low?1:2,window.devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.82;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  stage.prepend(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#cdd5db');scene.fog=new THREE.Fog('#cdd5db',4200,9000);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
  const cam=new THREE.PerspectiveCamera(32,1.6,10,12000);
  const hemi=new THREE.HemisphereLight(0xffffff,0x7d868d,0.55);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(600,1500,1000);sun.castShadow=!GFX.low;{const sm=Math.min(screen.width,screen.height)<=600?1024:2048;sun.shadow.mapSize.set(sm,sm);}
  Object.assign(sun.shadow.camera,{left:-1100,right:1100,top:1100,bottom:-1100,near:200,far:4500});sun.shadow.bias=-0.0004;scene.add(sun);
  const P=PAINTS.ivory;
  const M={
    paint:std(P.paint,0.15,0.5),paint2:std(P.paint2,0.2,0.5),base:std(P.base,0.2,0.6),trim:std(P.trim,0.2,0.45),
    steel:std('#c7cdd2',1,0.26),steelD:std('#7c858c',0.9,0.38),ways:std('#d4d9dd',1,0.18),
    chuck:std('#9aa2a8',0.95,0.3),jaw:std('#6c757b',0.9,0.35),post:std('#3c454b',0.7,0.38),
    knob:std('#141719',0.2,0.25),wheel:std('#b9c0c5',0.95,0.25),black:std('#202428',0.3,0.5),
    red:std('#cf2a22',0.1,0.4),yellow:std('#f0c02c',0.1,0.45),orange:std('#e2741b',0.1,0.5),
    floor:std('#a4a8a7',0,0.92),line:std('#f2c21b',0,0.7),pan:std('#5f676d',0.7,0.45),
    guard:new THREE.MeshPhysicalMaterial({color:'#ffb02e',metalness:0,roughness:0.15,transmission:0.0,transparent:true,opacity:0.38,side:THREE.DoubleSide,depthWrite:false}),
    insert:std('#c99a26',0.85,0.3),burnt:std('#2a2522',0.5,0.75),hss:std('#e4e8eb',1,0.2),hose:std('#2a5ea8',0.2,0.45),bulb:std('#fff7d6',0,0.4,{emissive:'#fff2c4',emissiveIntensity:0}),
    led:std('#2c3a32',0,0.4,{emissive:'#25e06a',emissiveIntensity:0})
  };
  const G=new THREE.Group();scene.add(G);
  /* 地板與安全線 */
  const fl=addMesh(G,new THREE.PlaneGeometry(9000,9000),M.floor,0,-1000,0,false);fl.rotation.x=-PI/2;
  [[-560,980,-480,-450],[-560,980,560,590],[-560,-530,-480,590],[950,980,-480,590]].forEach(([x0,x1,z0,z1])=>{const l=addMesh(G,new THREE.PlaneGeometry(x1-x0,z1-z0),M.line,(x0+x1)/2,-999,(z0+z1)/2,false);l.rotation.x=-PI/2;});
  /* 床腳（櫃式） */
  box(G,M.base,-340,-40,-1000,-330,-175,175,8);
  box(G,M.base,470,700,-1000,-330,-175,175,8);
  box(G,M.black,-330,-50,-1000,-960,-165,165);box(G,M.black,480,690,-1000,-960,-165,165);
  // 電氣箱
  const elec=box(G,M.paint,-310,-80,-640,-380,175,186,4);
  setIA(elec,'elec','電氣箱','點總電源、切削液、工作燈開關');
  const pwr=new THREE.Group();pwr.position.set(-260,-470,186);G.add(pwr);
  cylZ(pwr,M.yellow,0,6,30,0,0,32);cylZ(pwr,M.red,6,20,14,0,0,24);box(pwr,M.red,-6,6,-26,26,10,26,3);
  setIA(pwr,'power','總電源開關','點一下 開／關 電源');
  const led=sph(G,M.led,7,-200,-410,188);
  const coolSw=new THREE.Group();coolSw.position.set(-165,-470,186);G.add(coolSw);cylZ(coolSw,M.black,0,14,15);const csh=box(coolSw,M.steel,-3,3,-14,14,14,22);
  setIA(coolSw,'coolSw','切削液開關','點一下 開／關 切削液幫浦');
  const lampSw=new THREE.Group();lampSw.position.set(-115,-470,186);G.add(lampSw);cylZ(lampSw,M.black,0,14,15);const lsh=box(lampSw,M.steel,-3,3,-14,14,14,22);
  setIA(lampSw,'lampSw','工作燈開關','點一下 開／關 工作燈');
  plate(G,canvasTex(512,128,(g,w,h)=>{g.fillStyle='#e9e6dc';g.fillRect(0,0,w,h);g.fillStyle='#222';g.font='bold 34px Noto Sans TC,sans-serif';g.textAlign='center';
    g.fillText('總電源',90,112);g.fillText('切削液',290,112);g.fillText('工作燈',430,112);}),220,40,-195,-530,187);
  // 煞車踏板
  cylX(G,M.steelD,-40,470,9,-880,205);box(G,M.steelD,-60,-40,-900,-860,170,215);box(G,M.steelD,470,490,-900,-860,170,215);
  /* 切屑盤、防濺擋板 */
  /* 切屑盤、床軌、導螺桿、進刀桿：只在收工保養的步驟可以點（ia.care，見 pointer.js），平常不會擋住其他零件的提示 */
  const careIA=(o,id,name,hint)=>{setIA(o,id,name,hint);o.userData.ia.care=true;return o;};
  const panG=new THREE.Group();G.add(panG);careIA(panG,'pan','切屑盤','收工時清除切屑：用刷子或鉤子，不可以用手');
  box(panG,M.pan,-40,470,-425,-410,-200,240);box(panG,M.pan,-40,470,-425,-370,232,240);box(panG,M.pan,-40,-30,-425,-370,-200,240);box(panG,M.pan,460,470,-425,-370,-200,240);
  box(G,M.paint,-40,700,-410,-40,-186,-176,3);
  /* 床台 */
  box(G,M.paint,-310,690,-330,-187,-150,150,6);
  const waysG=new THREE.Group();G.add(waysG);careIA(waysG,'ways','床軌（導軌）','收工時擦拭、上油');
  box(waysG,M.ways,-310,690,-187,-166,96,140);box(waysG,M.ways,-310,690,-187,-166,-140,-96);
  box(waysG,M.ways,-310,690,-187,-172,-80,-56);box(waysG,M.ways,-310,690,-187,-172,40,64);
  for(let x=-200;x<680;x+=110) box(G,M.paint2,x,x+16,-200,-188,-94,94);
  box(G,M.steelD,-300,690,-222,-206,150,157); // 齒條
  /* 導螺桿、進刀桿、操作桿 */
  const lsTex=canvasTex(64,64,(g)=>{g.fillStyle='#c5cbd0';g.fillRect(0,0,64,64);g.fillStyle='#6f777d';for(let i=0;i<4;i++)g.fillRect(0,i*16,64,6);});
  lsTex.wrapS=lsTex.wrapT=THREE.RepeatWrapping;lsTex.repeat.set(1,160);
  const lscrew=cylX(G,new THREE.MeshStandardMaterial({map:lsTex,metalness:0.9,roughness:0.3}),-110,660,11,-240,178,24);
  const frod=cylX(G,M.steel,-110,660,9,-275,178,20);
  const crod=cylX(G,M.steel,-110,660,7,-305,178,16);
  careIA(lscrew,'screw','導螺桿','收工時擦拭、上油');careIA(frod,'screw','進刀桿','收工時擦拭、上油');
  box(G,M.paint,650,695,-330,-210,150,200,4);
  /* 頭座 */
  box(G,M.paint,-325,-85,-187,145,-155,155,12);
  box(G,M.paint,-315,-95,140,152,-140,140,5);
  // 頭座面板與變速桿
  const spdTex=canvasTex(512,300,(g,w,h)=>{g.fillStyle='#ece8db';g.fillRect(0,0,w,h);g.strokeStyle='#333';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#1d2328';g.font='bold 36px Noto Sans TC,sans-serif';g.textAlign='center';g.fillText('主軸轉速 rpm',w/2,52);
    g.font='bold 28px IBM Plex Mono,monospace';const cols=['低','中','高'];
    for(let r=0;r<3;r++){g.font='bold 28px Noto Sans TC,sans-serif';g.fillText(cols[r],60,120+r*60);g.font='bold 28px IBM Plex Mono,monospace';
      for(let c=0;c<3;c++){g.fillText(String(SPEEDS[r*3+c]),170+c*120,120+r*60);}}
    g.font='22px Noto Sans TC,sans-serif';g.fillStyle='#8a1d17';g.fillText('※ 停車後才能變速',w/2,h-18);});
  plate(G,spdTex,150,88,-215,60,155.6);
  plate(G,canvasTex(512,96,(g,w,h)=>{g.fillStyle='#1d2a30';g.fillRect(0,0,w,h);g.fillStyle='#e8eef0';g.font='bold 40px Noto Sans TC,sans-serif';g.textAlign='center';g.fillText('高速精密車床  CL-1740',w/2,48);g.font='22px IBM Plex Mono,monospace';g.fillText('MADE IN TAIWAN',w/2,82);}),130,24,-215,122,155.6);
  const spL1=new THREE.Group();spL1.position.set(-270,-60,155);G.add(spL1);cylZ(spL1,M.steel,0,10,26);const spL1a=leverY(50,M);spL1a.position.z=12;spL1.add(spL1a);
  const spL2=new THREE.Group();spL2.position.set(-165,-60,155);G.add(spL2);cylZ(spL2,M.steel,0,10,26);const spL2a=leverY(50,M);spL2a.position.z=12;spL2.add(spL2a);
  setIA(spL1,'speed','主軸變速桿（低／中／高）','點一下選擇主軸轉速（須停車）');setIA(spL2,'speed','主軸變速桿（1／2／3）','點一下選擇主軸轉速（須停車）');
  // 緊急停止
  const es=new THREE.Group();es.position.set(-112,100,155);G.add(es);
  box(es,M.yellow,-28,28,-28,28,0,8,4);const esb=cylZ(es,M.red,8,30,20,0,0,32,22);sph(es,M.red,20,0,0,26).scale.set(1,1,0.45);
  setIA(es,'estop','緊急停止按鈕','拍下立即停止；再點一次解除');
  // 主軸鼻端、夾頭
  cylX(G,M.steel,-85,-70,62,0,0,40);
  const chuckG=new THREE.Group();G.add(chuckG);
  cylX(chuckG,M.chuck,-70,-18,82,0,0,56);cylX(chuckG,M.chuck,-18,-14,80,0,0,56,82);
  for(let k=0;k<3;k++){const a=k*2*PI/3+PI/3;const h=cylX(chuckG,M.black,-15,-13.5,6,Math.cos(a)*62,Math.sin(a)*62,12);}
  setIA(chuckG,'chuck','三爪夾頭','點一下：重新裝夾新料、用扳手鎖緊（須停車）');
  const jaws=[];for(let k=0;k<4;k++){const j=new THREE.Group();chuckG.add(j);jaws.push(j);}
  const workG=new THREE.Group();chuckG.add(workG);
  setIA(workG,'work','工件','停車後點一下：用游標卡尺量測');
  // 夾頭扳手
  const keyG=new THREE.Group();keyG.position.set(-42,0,0);G.add(keyG);
  const kk=new THREE.Group();keyG.add(kk);kk.rotation.x=-PI/4;
  cylY(kk,M.steelD,70,125,7,0,0,12);box(kk,M.red,-60,60,122,138,-8,8,6);
  setIA(keyG,'key','夾頭扳手','點一下：鎖緊／放鬆夾頭、取下扳手（主軸須停止）');
  // 夾頭護罩
  const guardG=new THREE.Group();guardG.position.set(-40,0,0);G.add(guardG);
  const gg=new THREE.CylinderGeometry(112,112,104,40,1,true,0,PI);gg.rotateZ(PI/2);
  const gm=addMesh(guardG,gg,M.guard,0,0,0,false);gm.rotation.x=-PI/2;
  const gEdge=new THREE.TorusGeometry(112,2.5,6,40,PI);gEdge.rotateY(PI/2);
  const e1=addMesh(guardG,gEdge,M.orange,-52,0,0,false);e1.rotation.x=0;const e2=addMesh(guardG,gEdge.clone(),M.orange,52,0,0,false);
  setIA(guardG,'guard','夾頭護罩','點一下 開／關（有安全連鎖）');
  /* 進給箱 */
  box(G,M.paint,-325,-110,-330,-187,155,202,8);
  const thTex=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#ece8db';g.fillRect(0,0,w,h);g.strokeStyle='#333';g.lineWidth=3;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle='#1d2328';g.textAlign='center';g.font='bold 30px Noto Sans TC,sans-serif';g.fillText('進給量 mm/rev ／ 螺距 mm',w/2,42);
    g.font='bold 24px IBM Plex Mono,monospace';FEEDS.forEach((f,i)=>g.fillText(f.toFixed(2),70+(i%3)*85,90+Math.floor(i/3)*40));
    PITCHES.forEach((p,i)=>g.fillText('P'+p,350+(i%2)*80,90+Math.floor(i/2)*36));
    g.fillRect(300,60,2,180);});
  plate(G,thTex,120,60,-260,-235,202.6);
  const fbL=new THREE.Group();fbL.position.set(-165,-218,202);G.add(fbL);cylZ(fbL,M.steel,0,8,22);const fbLa=leverY(40,M);fbLa.position.z=10;fbL.add(fbLa);
  const fbL2=new THREE.Group();fbL2.position.set(-165,-290,202);G.add(fbL2);cylZ(fbL2,M.steel,0,8,22);const fbLb=leverY(40,M);fbLb.position.z=10;fbL2.add(fbLb);
  setIA(fbL,'feed','進給箱手柄','點一下選擇進給量／螺距');setIA(fbL2,'feed','進給箱手柄','點一下選擇進給量／螺距');
  /* 工作燈 */
  const lampG=new THREE.Group();G.add(lampG);
  cylY(lampG,M.black,145,330,6,-250,-120,12);cylX(lampG,M.black,-250,-60,6,330,-120,12);
  const shade=new THREE.ConeGeometry(34,46,24,1,true);const sh=addMesh(lampG,shade,M.paint2,-60,305,-95);sh.material=std('#3d454b',0.3,0.5,{side:THREE.DoubleSide});sh.rotation.x=-0.5;
  const bulb=sph(lampG,M.bulb,14,-60,298,-88);
  setIA(lampG,'lamp','工作燈','點一下 開／關');
  const spot=new THREE.SpotLight(0xfff0d0,0,1800,0.55,0.5,1.2);spot.position.set(-60,295,-85);spot.castShadow=false;scene.add(spot);scene.add(spot.target);
  /* 掛輪箱、油窗、櫃門、進給方向手柄 */
  box(G,M.paint,-352,-322,-187,125,-145,145,10);
  plate(G,canvasTex(256,64,(g,w,h)=>{g.fillStyle='#ece8db';g.fillRect(0,0,w,h);g.fillStyle='#222';g.font='bold 36px Noto Sans TC,sans-serif';g.textAlign='center';g.fillText('掛輪箱',w/2,46);}),60,15,-353,60,0,-PI/2);
  const glass=std('#e0a92c',0.1,0.08,{emissive:'#6b4a00',emissiveIntensity:0.25});
  const oil1=new THREE.Group();oil1.position.set(-125,-150,155);G.add(oil1);cylZ(oil1,M.steel,0,4,14);cylZ(oil1,glass,3,5,10);
  const oil2=new THREE.Group();oil2.position.set(-300,5,155);G.add(oil2);cylZ(oil2,M.steel,0,4,12);cylZ(oil2,glass,3,5,8);
  const fdir=new THREE.Group();fdir.position.set(-120,-100,155);G.add(fdir);cylZ(fdir,M.steel,0,8,18);const fdl=leverY(36,M);fdl.position.z=9;fdl.rotation.z=-0.5;fdir.add(fdl);
  setIA(fdir,'fdir','進給方向變換手柄','改變導螺桿／進刀桿旋轉方向（本模擬固定為向主軸頭進給）');
  [[-325,-55],[485,675]].forEach(([x0,x1])=>{box(G,M.base,x0,x1,-945,-660,175,178,3);cylY(G,M.black,-830,-760,5,x1-30,184,12);});
  box(G,M.base,485,675,-640,-360,175,178,3);
  plate(G,canvasTex(256,64,(g,w,h)=>{g.fillStyle='#2b3238';g.fillRect(0,0,w,h);g.fillStyle='#e8eef0';g.font='bold 30px Noto Sans TC,sans-serif';g.textAlign='center';g.fillText('切削液水箱',w/2,44);}),110,26,580,-420,179);
  const oil3=new THREE.Group();oil3.position.set(560,-500,178);G.add(oil3);cylZ(oil3,M.steel,0,4,12);cylZ(oil3,new THREE.MeshStandardMaterial({color:'#5fa9e8',roughness:0.1,metalness:0.1}),3,5,8);
  /* 數位顯示器 DRO（光學尺）*/
  const droG=new THREE.Group();droG.position.set(215,0,-181);G.add(droG);
  cylY(droG,M.black,-40,225,11,0,0,16);box(droG,M.black,-24,24,-60,-30,-6,10,3);
  cylZ(droG,M.black,0,40,9,0,225,16);
  const head=new THREE.Group();head.position.set(0,228,62);head.rotation.x=-0.3;droG.add(head);
  box(head,std('#2a2f33',0.3,0.45),-150,150,-104,104,-34,0,10);
  const droCv=document.createElement('canvas');droCv.width=768;droCv.height=532;
  const droTex=new THREE.CanvasTexture(droCv);droTex.colorSpace=THREE.SRGBColorSpace;droTex.anisotropy=8;
  const scr=addMesh(head,new THREE.PlaneGeometry(288,200),new THREE.MeshBasicMaterial({map:droTex,toneMapped:false}),0,0,0.8,false);
  setIA(scr,'dro','數位顯示器（DRO 光學尺）','點螢幕下方按鍵：X0／Z0 歸零、ABS／INC、直徑／半徑、mm／inch');
  // X、Z 光學尺本體
  box(G,M.black,-300,690,-200,-186,-160,-150,2);
  /* 尾座 */
  const tailG=new THREE.Group();G.add(tailG);
  box(tailG,M.paint,20,205,-166,-138,-130,130,5);
  box(tailG,M.paint,35,190,-138,45,-95,95,14);
  const twheel=handwheel(60,M);twheel.rotation.y=PI/2;twheel.position.set(232,0,0);tailG.add(twheel);
  setIA(twheel,'tw','尾座手輪','拖曳轉動（或滾輪）。頂心頂上時：順時針頂緊、逆時針放鬆。鑽孔時：進給套筒，1 圈 = 5 mm，順時針鑽入');
  cylX(tailG,M.steel,190,230,12,0,0,16);
  const tlock=new THREE.Group();tlock.position.set(170,45,60);tailG.add(tlock);tlock.add(leverY(40,M));
  const quill=cylX(tailG,M.steel,0,40,25,0,0,32);
  const centerG=new THREE.Group();tailG.add(centerG);
  cylX(centerG,M.steel,22,40,16,0,0,24);cylX(centerG,M.steel,8,22,4.5,0,0,24);cylX(centerG,M.steel,0,8,0.5,0,0,24,4.5);   // 細長型頂心，尺寸同 cutting.js 的 obstacle
  const drillG=new THREE.Group();drillG.visible=false;tailG.add(drillG);   // 中心鑽／鑽頭＋鑽夾頭（鑽尖在原點，往 +x）
  setIA(tailG,'tail','尾座','點一下：選擇活頂心、中心鑽、鑽頭或鉸刀');
  /* 往復台 */
  const carG=new THREE.Group();G.add(carG);
  box(carG,M.paint,-95,95,-166,-138,-150,150,4);
  box(carG,M.paint,-125,98,-335,-150,148,196,8);
  const aw=handwheel(72,M);aw.position.set(-95,-255,206);carG.add(aw);
  const awDial=new THREE.Mesh(new THREE.CylinderGeometry(28,28,14,48,1,true),new THREE.MeshStandardMaterial({map:dialTex(100),metalness:0.6,roughness:0.35}));awDial.geometry.rotateX(PI/2);awDial.position.set(-95,-255,201);carG.add(awDial);
  setIA(aw,'aw','縱向進給手輪','拖曳轉動（或滾輪），1 圈 = 25 mm；順時針往尾座');
  const afPiv=new THREE.Group();afPiv.position.set(25,-200,196);carG.add(afPiv);afPiv.add(leverZ(52,M));
  setIA(afPiv,'af','自動進給桿','點一下：停／縱向／橫向自動進給');
  const hnPiv=new THREE.Group();hnPiv.position.set(60,-290,196);carG.add(hnPiv);hnPiv.add(leverZ(48,M,M.red));
  setIA(hnPiv,'hn','半螺帽把手','點一下：嚙合／脫開導螺桿（車螺紋）');
  const spPiv=new THREE.Group();spPiv.position.set(118,-305,178);carG.add(spPiv);const spLev=leverY(95,M);spPiv.add(spLev);
  setIA(spPiv,'sp','主軸操作桿','點一下：正轉／停止／反轉');
  const tdG=new THREE.Group();tdG.position.set(110,-178,165);carG.add(tdG);
  cylY(tdG,M.paint2,-20,0,14,0,0,20);
  const tdFace=cylZ(tdG,new THREE.MeshStandardMaterial({map:tdTex(1),metalness:0.4,roughness:0.4}),0,10,18,0,10,32);
  box(tdG,M.red,-1.5,1.5,30,36,9,12);
  tdFace.geometry.rotateZ(0);
  setIA(tdG,'td','牙標（螺紋指示器）','指示半螺帽嚙合時機');
  // 橫向
  const crossG=new THREE.Group();carG.add(crossG);
  box(crossG,M.paint,-58,58,-138,-112,-250,150,3);
  box(crossG,M.steelD,-46,46,-112,-108,-200,120);
  const cw=handwheel(55,M);cw.position.set(0,-125,178);crossG.add(cw);
  const cwDial=new THREE.Mesh(new THREE.CylinderGeometry(26,26,16,48,1,true),new THREE.MeshStandardMaterial({map:dialTex(100),metalness:0.6,roughness:0.35}));cwDial.geometry.rotateX(PI/2);cwDial.position.set(0,-125,160);crossG.add(cwDial);
  cylZ(crossG,M.steel,150,168,10,0,-125,16);
  box(crossG,M.black,58,64,-136,-116,-200,120,1);
  setIA(cw,'cw','橫向進給手輪（刻度環）','拖曳轉動（或滾輪），每格 = 直徑 0.05 mm；順時針進刀');
  cylY(crossG,M.paint,-108,-98,54,0,0,40);
  const compG=new THREE.Group();compG.position.set(0,0,0);crossG.add(compG);
  box(compG,M.paint,-82,82,-98,-74,-40,40,4);
  cylX(compG,M.steel,82,110,7,-86,0,12);const cmwP=new THREE.Group();cmwP.rotation.y=PI/2;cmwP.position.set(118,-86,0);compG.add(cmwP);
  const cmw=handwheel(26,M);cmw.scale.set(1,1,0.6);cmwP.add(cmw);
  const cmDial=new THREE.Mesh(new THREE.CylinderGeometry(13,13,8,40,1,true),new THREE.MeshStandardMaterial({map:dialTex(100),metalness:0.6,roughness:0.35}));cmDial.geometry.rotateX(PI/2);cmDial.position.set(0,0,-8);cmwP.add(cmDial);
  setIA(cmw,'cmw','複式刀座手輪（刻度環）','拖曳轉動（或滾輪），每格 0.025 mm；順時針進刀');
  setIA(compG,'comp','複式刀座','車錐度時偏轉 α 角；車螺紋偏轉 29.5°');
  const postG=new THREE.Group();crossG.add(postG);
  box(postG,M.post,-30,30,-74,22,-30,30,3);
  [[-14,-14],[14,-14],[-14,14],[14,14]].forEach(([a,b])=>cylY(postG,M.steel,22,34,6,a,b,12));
  cylY(postG,M.steel,22,38,11,0,0,16);
  /* 鎖緊手柄：鎖緊後朝操作者與尾座側、與中心線成 45°，不可朝向夾頭（手撞到或被夾爪掃到） */
  const tpH=new THREE.Group();postG.add(tpH);box(tpH,M.steel,0,64,30,37,-4,4,3);sph(tpH,M.knob,8,68,33,0);tpH.rotation.y=-PI/4;
  setIA(postG,'post','四方刀座','點一下：換刀（選擇加工方式）');
  const toolG=new THREE.Group();crossG.add(toolG);
  // 切削液噴管
  const hoseG=new THREE.Group();crossG.add(hoseG);
  setIA(hoseG,'nozzle','切削液噴嘴','點一下 開／關 切削液');
  /* 切屑、切削液粒子 */
  const curlG=new THREE.TorusGeometry(2.4,0.45,4,12,4.4),bitG=new THREE.BoxGeometry(1.4,0.7,1.4);
  const chipMat=std('#9aa0a6',0.9,0.35),chipIM=std('#ffffff',0.35,0.45);   // chipIM：飛出的切屑，每一片有自己的顏色
  const chipsC=new THREE.InstancedMesh(curlG,chipIM,900);chipsC.count=0;chipsC.castShadow=true;scene.add(chipsC);
  const chipsB=new THREE.InstancedMesh(bitG,chipIM,900);chipsB.count=0;scene.add(chipsB);
  chipsC.frustumCulled=chipsB.frustumCulled=false;   // three.js 只在第一次（還沒有切屑時）算可見範圍，之後會一直不畫
  const coolGeo=new THREE.BufferGeometry();coolGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(500*3),3));
  const coolPts=new THREE.Points(coolGeo,new THREE.PointsMaterial({color:'#4c9be8',size:3.2,transparent:true,opacity:0.75,depthWrite:false}));coolPts.frustumCulled=false;scene.add(coolPts);
  const knTex=canvasTex(64,64,(g)=>{g.fillStyle='#777';g.fillRect(0,0,64,64);const gr=g.createLinearGradient(0,0,64,64);g.fillStyle='#d6d6d6';g.beginPath();g.moveTo(32,4);g.lineTo(60,32);g.lineTo(32,60);g.lineTo(4,32);g.closePath();g.fill();});
  knTex.wrapS=knTex.wrapT=THREE.RepeatWrapping;
  const workMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0.88,roughness:0.3});
  const pieceGroup=new THREE.Group();scene.add(pieceGroup);
  mergeStatic(G,new Set([...jaws,workG,toolG,hoseG,lscrew,frod,crod,led,csh,lsh,esb,quill,drillG,tdFace,gm,scr,awDial,cwDial,cmDial,bulb,sh]));
  R3={droCv,droTex,droKey:'',renderer,scene,cam,sun,ctl:null,M,G,chuckG,jaws,workG,keyG,guardG,gm,tailG,quill,centerG,drillG,twheel,drillKey:'',carG,crossG,compG,postG,toolG,hoseG,aw,awDial,cw,cwDial,cmw,cmDial,tdM:1,afPiv,hnPiv,spPiv,tdFace,
      spL1a,spL2a,fbL,fbL2,lscrew,frod,crod,pwr,led,csh,lsh,lampG,bulb,spot,es,esb,chipsC,chipsB,chipMat,coolPts,coolGeo,knTex,workMat,pieceGroup,
      chips:[],cool:[],pieces:[],workMesh:null,knMeshes:[],lastBuild:0,toolKey:'',stage,dummy:new THREE.Object3D(),follow:false,camMode:'op'};
  // 控制器（先註冊自己的指標事件，再建立 OrbitControls）
  bindPointer(renderer.domElement);
  const ctl=new OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.dampingFactor=0.12;ctl.minDistance=60;ctl.maxDistance=4500;ctl.maxPolarAngle=PI*0.94;
  ctl.addEventListener('start',()=>{R3.follow=false;camFree();});
  R3.ctl=ctl;setTimeout(initMobileView,0);
  applyPaint('ivory');setCam('op',true);rebuildJaws();buildTool();buildWork();
}
export function applyPaint(k){const P=PAINTS[k],M=R3.M;M.paint.color.set(P.paint);M.paint2.color.set(P.paint2);M.base.color.set(P.base);M.trim.color.set(P.trim);}
export function rebuildJaws(){
  const R0=ST.R0;
  const four=FJ.on;R3.chuckG.userData.ia.name=four?'四爪夾頭':'三爪夾頭';
  R3.jaws.forEach((j,k)=>{j.children.forEach(o=>o.geometry?.dispose());j.clear();j.visible=four||k<3;if(!j.visible)return;
    if(four){   // 四爪單動：每支爪各有一根調整螺桿（外緣的方孔），接觸面跟著工件偏心進退
      const r=R0+fjJawOff(k);j.rotation.x=fjAng(k);
      box(j,R3.M.jaw,-16,0,r,r+12,-9,9,1.5);box(j,R3.M.jaw,-16,-5,r+12,r+22,-9,9,1.5);box(j,R3.M.jaw,-16,-8,r+22,r+30,-9,9,1.5);
      for(let t=0;t<4;t++) box(j,R3.M.steelD,-8,0,r-0.01,r+0.6,-9+t*5,-7.5+t*5);
      cylY(j,R3.M.black,80,83,4.5,-44,0,4);   // 外緣的調整螺桿方孔
    }else{
      const a=k*2*PI/3+PI/2;j.rotation.x=a;
      box(j,R3.M.jaw,-14,0,R0,R0+14,-8,8,1.5);box(j,R3.M.jaw,-14,-6,R0+14,R0+26,-8,8,1.5);
      for(let t=0;t<4;t++) box(j,R3.M.steelD,-6,0,R0-0.01+t*0+0,R0+0.6,-8+t*4,-6.5+t*4);
    }
    mergeStatic(j,new Set());
  });
}
export function buildTool(){
  const TT=isTailOp()?'turn':toolType(),key=TT+'|'+S.toolMat+'|'+(TT==='bore'?barLen().toFixed(0)+boreBarD().toFixed(1):'')+(TT==='polish'?S.pol+Math.round(maxRin(S.tz-EMERY,S.tz+EMERY)||R3.polR||ST.R0):'')+(ACC.broken?'|x':'');
  if(key===R3.toolKey) return;R3.toolKey=key;
  const g=R3.toolG,M=R3.M;g.clear();
  const ins=S.toolMat==='carb'?M.insert:M.hss;
  const ext=(pts,thick)=>{const sh=new THREE.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));const ge=new THREE.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false});ge.rotateX(PI/2);return ge;};
  if(TT==='turn'){box(g,M.steelD,1,17,-17,-5,11,95,1);addMesh(g,ext([[0,0],[11,2],[13.5,12],[1.5,12]],5),ins,0,0,0);}
  else if(TT==='profile'){box(g,M.steelD,-2,14,-17,-5,12,95,1);addMesh(g,ext([[0,0],[6,7.7],[4,14],[-0.8,8]],5),ins,0,0,0);}
  else if(TT==='part'){box(g,M.hss,-1.5,1.5,-16,0,0.3,42);box(g,M.steelD,-1.5,18,-22,2,42,96,1);if(S.toolMat==='carb')box(g,M.insert,-1.6,1.6,-5,0.2,0,4);}
  else if(TT==='chamfer'){box(g,M.steelD,-8,8,-17,-5,12,95,1);addMesh(g,ext([[0,0],[6,6],[6,12],[-6,12],[-6,6]],5),ins,0,0,0);}
  else if(TT==='radius'){const arc=[];for(let k=0;k<=16;k++){const t=k/16*PI;arc.push([RT*Math.cos(t),RT-RT*Math.sin(t)]);}   // 半圓刀刃，最低點是刀尖
    box(g,M.steelD,-RT-2,RT+2,-17,-5,12,95,1);addMesh(g,ext([...arc,[-RT,12],[RT,12]],5),ins,0,0,0);}
  else if(TT==='thread'){box(g,M.steelD,-6,10,-17,-5,12,95,1);addMesh(g,ext([[0,0],[3.2,5.5],[3.2,12],[-3.2,12],[-3.2,5.5]],5),ins,0,0,0);}
  else if(TT==='polish'){R3.polR=Math.round(maxRin(S.tz-EMERY,S.tz+EMERY)||R3.polR||ST.R0);polishTool(g,R3.polR,S.pol==='hand',M);}
  else if(TT==='knurl'){const wg=new THREE.CylinderGeometry(10,10,10,40);wg.rotateZ(PI/2);const km=new THREE.MeshStandardMaterial({map:R3.knTex,bumpMap:R3.knTex,bumpScale:2,metalness:0.9,roughness:0.35});
    R3.knTex.repeat.set(1,8);addMesh(g,wg,km,0,0,10);cylX(g,M.steel,-8,8,3,0,10,12);box(g,M.steelD,-12,-6,-10,10,4,96,1);box(g,M.steelD,6,12,-10,10,4,96,1);box(g,M.steelD,-12,12,-10,10,60,96,1);}
  else if(TT==='bore'){const bd=boreBarD(),bl=barLen();cylX(g,M.steelD,0.5,bl+30,bd/2,0,-(0.6+bd/2),24);addMesh(g,ext([[0,0],[3.6,-0.5],[3.6,-4],[0.5,-4]],4),ins,0,2,0);}
  if(ACC.broken)for(const o of g.children)if(o.material===ins||(TT==='part'&&o.material===M.hss)){   // 崩損的刀：刀尖缺一塊、燒黑
    o.material=M.burnt;if(TT==='part')o.position.z+=18;else if(TT!=='knurl'){o.scale.set(0.7,0.8,0.6);o.position.z+=5;o.position.x+=2;}}
  // 噴管
  const hg=R3.hoseG;hg.clear();
  const t=toolTipLocal(),cd0=compDir();t.x-=S.cu*cd0.uz;t.z-=S.cu*cd0.ux;
  const a=new THREE.Vector3(55,-100,-25),e=new THREE.Vector3(t.x+(TT==='bore'?-8:22),t.y+38,t.z+(TT==='bore'?-6:-18));
  const curve=new THREE.CatmullRomCurve3([a,new THREE.Vector3(70,0,-40),new THREE.Vector3(e.x+30,e.y+40,e.z-20),e]);
  addMesh(hg,new THREE.TubeGeometry(curve,40,5,10,false),M.hose);
  const nz=new THREE.ConeGeometry(4,16,12);const dir=new THREE.Vector3(t.x,t.y,t.z).sub(e).normalize();const nm=addMesh(hg,nz,M.orange,e.x+dir.x*8,e.y+dir.y*8,e.z+dir.z*8);
  nm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
  R3.nozzleLocal=e.clone().addScaledVector(dir,14);
}
/* 尾座上的中心鑽／鑽頭／鉸刀（旋轉體）與鑽夾頭 */
export function buildDrill(){
  const t=tailTool(),g=R3.drillG,M=R3.M;g.children.forEach(o=>o.geometry?.dispose());g.clear();
  const rs=Math.min(t.D/2,t.rad(t.len)),b=ACC.dBroken?20:0,pts=[new THREE.Vector2(0.01,t.len*b/32)];   // 折斷的鑽頭只剩後段
  for(let k=b+1;k<=32;k++){const s=t.len*k/32;pts.push(new THREE.Vector2(Math.max(0.01,Math.min(t.D/2,t.rad(s))),s));}
  pts.push(new THREE.Vector2(rs,t.len+t.sk),new THREE.Vector2(0.01,t.len+t.sk));
  const lg=new THREE.LatheGeometry(pts,32);lg.rotateZ(-PI/2);addMesh(g,lg,M.hss);
  const c0=t.len+t.sk;cylX(g,M.steelD,c0,c0+12,12,0,0,32,18);cylX(g,M.steelD,c0+12,t.TL,18,0,0,32);
  cylX(g,M.black,c0+20,c0+26,18.6,0,0,32);
}
export function toolTipLocal(){const g=geom();return new THREE.Vector3(g.tipZ-g.az,0,g.tipX-(-g.ay));}
