/**
 * Extra 3D parts that appear only in some situations: the bar sticking out behind the spindle and tangled long chips.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {MAT} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,endZ} from '../../sim/workpiece.js';
import {WH} from '../../sim/whirl.js';
import {NEST,nestOn} from '../../sim/nest.js';
import {PI} from '../../core/math.js';
import {GFX} from './quality.js';
import {setIA,std} from './builders.js';
import {R3} from './machine.js';
/* ---------- 主軸後方伸出的棒料 ----------
   從掛輪箱外側（x = -352）往左伸出，跟著主軸轉。B = 彎曲角度（弧度）：靠近主軸的一小段折彎，後面是直的 */
const BAR_X=-352;
function barGeo(r,L,B){
  const n=50,g=new THREE.CylinderGeometry(r,r,L,20,n),p=g.attributes.position,C=[[BAR_X,0,0]],th=k=>B*Math.min(1,Math.max(0,k/n-0.04)/0.1);
  for(let k=1;k<=n;k++){const [x,y]=C[k-1],a=(th(k)+th(k-1))/2;C.push([x-Math.cos(a)*L/n,y+Math.sin(a)*L/n]);}
  for(let i=0;i<p.count;i++){const k=Math.round((L/2-p.getY(i))/L*n),a=th(k),o=p.getX(i);p.setXYZ(i,C[k][0]+Math.sin(a)*o,C[k][1]+Math.cos(a)*o,p.getZ(i));}
  g.computeVertexNormals();return g;
}
let barB=0;
function syncBar(){
  if(!R3.barG){R3.barG=new THREE.Group();R3.G.add(R3.barG);R3.barG.add(new THREE.Mesh(new THREE.BufferGeometry(),std('#4a4743',0.7,0.45,{side:THREE.DoubleSide})));R3.barG.children[0].castShadow=true;
    setIA(R3.barG,'bar','主軸後方的棒料','從主軸孔穿出來的長料，後端沒有支撐，高速時會甩彎');}
  R3.barG.visible=S.rear>0&&endZ()>0;if(!R3.barG.visible){barB=0;return;}
  const goal=WH.bend||(WH.q>0.6?(WH.q-0.6)*0.12:0);
  barB=goal>barB?Math.min(goal,barB+0.09):goal;   // 甩彎是一瞬間的事，但看得到過程
  const key=[S.mat,ST.R0,S.rear,barB.toFixed(3)].join();
  if(R3.barKey!==key){R3.barKey=key;const m=R3.barG.children[0];m.geometry.dispose();m.geometry=barGeo(ST.R0,S.rear,barB);m.material.color.set(MAT[S.mat].raw).lerp(new THREE.Color(MAT[S.mat].cut),0.35);}
  R3.barG.rotation.x=-S.angle;
}
/* ---------- 長切屑：捲成小螺旋的長條，亂繞成一團 ---------- */
class CurlPath extends THREE.Curve{   // 沿著 base 曲線繞小圈：切屑的螺旋捲
  constructor(base,turns,r){super();this.b=base;this.n=turns;this.r=r;}
  getPoint(t,o=new THREE.Vector3()){this.b.getPoint(t,o);const a=t*this.n*2*PI;return o.add(_cv.set(Math.sin(a)*this.r,Math.cos(a)*this.r,Math.sin(a+1)*this.r));}
}
const _cv=new THREE.Vector3();
const curlGeo=(pts,turns,r=2.4)=>new THREE.TubeGeometry(new CurlPath(new THREE.CatmullRomCurve3(pts),turns,r),turns*(GFX.low?7:10),0.55,4,false);
function syncNest(){
  if(!R3.nestG){R3.nestG=new THREE.Group();R3.scene.add(R3.nestG);setIA(R3.nestG,'nest','長切屑','點一下：清切屑（要先停主軸）');}
  const G=R3.nestG;G.visible=nestOn();if(!G.visible){R3.nestKey='';return;}
  const n=Math.min(6,1+Math.floor(NEST.len/15)),key=n+'|'+GFX.low;
  if(R3.nestKey!==key){R3.nestKey=key;G.children.forEach(o=>o.geometry.dispose());G.clear();
    const R=10+n*4;let s=n*17;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647-0.5;};
    for(let k=0;k<n;k++){const pts=[];for(let i=0;i<9;i++)pts.push(new THREE.Vector3(rnd()*2.4*R,rnd()*1.7*R,rnd()*1.7*R));
      if(k%2===0)pts.push(new THREE.Vector3(rnd()*R,-R*1.8,R*0.6),new THREE.Vector3(rnd()*R*2,-R*3-12*n,R*0.8));   // 垂下來的一段
      const m=new THREE.Mesh(curlGeo(pts,42),R3.chipMat);m.castShadow=true;G.add(m);}}
  G.position.set(S.tz+10,8,S.tx+8);G.rotation.x=Math.abs(S.rpm)>20?Math.sin(S.angle*3)*0.25:0;   // 被工件帶著抖動
}
/* 事故用：長切屑在半徑 R、位置 x 處纏在工件上（len = 纏繞寬度的概略值） */
export function chipCoil(R,x,len){
  const G=new THREE.Group();if(!R3)return null;
  for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=36;i++){const a=i/36*2*PI*3+k*2;pts.push(new THREE.Vector3(x-len/2+((i*0.37+k*0.33)%1)*len,Math.cos(a)*(R+4+k*2),Math.sin(a)*(R+4+k*2)));}
    pts.push(new THREE.Vector3(x+10*k,R+30,20),new THREE.Vector3(x+16*k-10,R+52,50));G.add(new THREE.Mesh(curlGeo(pts,70),R3.chipMat));}
  return G;
}
/* workpiece-mesh.js 的 sync3D 每次重畫前呼叫 */
export function syncExtras(){
  syncBar();syncNest();
  R3.G.position.y=WH.vib>0.05?(Math.random()-0.5)*4*WH.vib:0;   // 機台震動
}
