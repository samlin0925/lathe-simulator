/**
 * Accident effects: sparks, oil drops, smoke and flames.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {R3} from './machine.js';
import {GFX} from './quality.js';
/* ---------- 火花、油滴（短線段）、煙與火焰（貼圖面片）----------
   sp：火花 {p,v,c,t,max}；sm：煙與火焰 {o,v,t,max,s0,s1,a}；em：持續噴發的來源 {p,kind,t,rate,acc,size}（煙會冒好幾秒） */
const FX={sp:[],sm:[],em:[],pool:[],line:null,tex:null};
const SPMAX=300,_c=new THREE.Color();
function fxInit(){
  if(FX.line||!R3)return;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SPMAX*6),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(SPMAX*6),3));
  FX.line=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,toneMapped:false}));FX.line.frustumCulled=false;R3.scene.add(FX.line);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),gr=c.createRadialGradient(32,32,2,32,32,31);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);
  FX.tex=new THREE.CanvasTexture(cv);
}
const rnd=a=>(Math.random()-.5)*2*a;
/* p 位置、n 數量、speed 初速 mm/s、color 顏色（火花橘黃；油滴、銅屑另外指定）、dir 主要方向 */
export function fxSparks(p,n,speed=900,color='#ffc24a',dir=[0,0.6,0.7]){
  if(!R3)return;fxInit();_c.set(color);
  for(let k=0;k<n;k++){if(FX.sp.length>=SPMAX)FX.sp.shift();const s=speed*(0.4+Math.random()*0.8);
    FX.sp.push({p:new THREE.Vector3(...p),v:new THREE.Vector3(dir[0]+rnd(.7),dir[1]+rnd(.6),dir[2]+rnd(.6)).multiplyScalar(s),c:_c.clone(),t:0,max:0.35+Math.random()*0.5});}
}
/* 一團煙（kind = 'smoke' 灰、'dark' 黑）或火焰（'fire'） */
export function fxPuff(p,kind='smoke',size=1){
  if(!R3)return;fxInit();
  if(FX.sm.length>=(GFX.low?25:70))return;
  const fire=kind==='fire',o=FX.pool.pop()||new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false})),m=o.material;
  m.map=FX.tex;m.blending=fire?THREE.AdditiveBlending:THREE.NormalBlending;m.color.set(fire?(Math.random()<.5?'#ff7a1c':'#ffb238'):kind==='dark'?'#26282b':'#8d9296');
  m.rotation=Math.random()*6;m.opacity=0;m.needsUpdate=true;
  o.position.set(p[0]+rnd(10*size),p[1]+rnd(6*size),p[2]+rnd(8*size));R3.scene.add(o);
  FX.sm.push({o,v:new THREE.Vector3(rnd(18),fire?150:75+Math.random()*50,rnd(14)+12),t:0,max:fire?0.5+Math.random()*0.3:1.6+Math.random()*1.2,s0:(fire?34:16)*size,s1:(fire?12:95)*size,a:fire?0.9:0.55});
}
/* 持續噴發：sec 秒內每秒 rate 團 */
export function fxEmit(p,kind,sec,rate=12,size=1){FX.em.push({p,kind,t:sec,rate,acc:0,size});}
export function fxBusy(){return FX.sp.length>0||FX.sm.length>0||FX.em.length>0;}
export function fxClear(){FX.em.length=0;}
let spShown=0;
export function stepFx(dt){
  if(!FX.line&&!FX.em.length)return;
  for(const e of FX.em){e.t-=dt;e.acc+=dt*e.rate;while(e.acc>=1){e.acc--;fxPuff(e.p,e.kind,e.size);}}
  FX.em=FX.em.filter(e=>e.t>0);
  for(const s of FX.sm){s.t+=dt;const k=Math.min(1,s.t/s.max);s.o.position.addScaledVector(s.v,dt);s.o.scale.setScalar(s.s0+(s.s1-s.s0)*k);s.o.material.opacity=s.a*Math.min(1,k*6)*(1-k);}
  FX.sm=FX.sm.filter(s=>{if(s.t<s.max)return true;R3.scene.remove(s.o);FX.pool.push(s.o);return false;});
  for(const s of FX.sp){s.t+=dt;s.v.y-=4000*dt;s.p.addScaledVector(s.v,dt);}
  FX.sp=FX.sp.filter(s=>s.t<s.max);
  if(FX.line&&(FX.sp.length||spShown)){
    const P=FX.line.geometry.attributes.position,C=FX.line.geometry.attributes.color;
    FX.sp.forEach((s,i)=>{const f=1-s.t/s.max;P.setXYZ(i*2,s.p.x,s.p.y,s.p.z);P.setXYZ(i*2+1,s.p.x-s.v.x*.02,s.p.y-s.v.y*.02,s.p.z-s.v.z*.02);
      C.setXYZ(i*2,s.c.r,s.c.g,s.c.b);C.setXYZ(i*2+1,s.c.r*f,s.c.g*f,s.c.b*f);});
    P.needsUpdate=C.needsUpdate=true;spShown=FX.sp.length;FX.line.geometry.setDrawRange(0,spShown*2);}
}
