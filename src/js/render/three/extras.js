/**
 * Extra 3D parts that appear only in some situations: the bar sticking out behind the spindle and tangled long chips, emery cloth.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {EMERY,MAT} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,endZ} from '../../sim/workpiece.js';
import {WH} from '../../sim/whirl.js';
import {CHT} from '../../sim/chatter.js';
import {NEST,nestOn} from '../../sim/nest.js';
import {PI} from '../../core/math.js';
import {GFX} from './quality.js';
import {addMesh,box,setIA,std} from './builders.js';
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
/* ---------- 砂布 ----------
   拋光用（buildTool 呼叫）：刀尖在原點、工件中心在 z = -R。砂布從上面繞過工件背面，兩端朝操作者；
   夾具 = 上下兩支夾臂夾住砂布，後端用鉸鏈連在刀桿上 */
export function polishTool(g,R,hand,M){
  const cloth=clothMat(),W=EMERY,r=R+0.8,P=[];
  for(let k=0;k<=24;k++){const a=PI/2+k/24*PI;P.push([Math.cos(a)*r-R,Math.sin(a)*r]);}
  const end=hand?95:26,Z=[[end,hand?r+14:r],...P,[end,hand?-r-14:-r]],v=[],ix=[];
  Z.forEach(([z,y],i)=>{v.push(-W,y,z,W,y,z);if(i){const b=i*2;ix.push(b-2,b-1,b,b-1,b+1,b);}});
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setIndex(ix);q.computeVertexNormals();
  addMesh(g,q,cloth);
  if(hand)return;
  for(const s of [1,-1]){const y0=s>0?r+1:-r-8;box(g,M.steelD,-8,8,y0,y0+7,-R-6,48,1.5);}
  box(g,M.steelD,-8,8,-r-8,r+8,48,58,2);box(g,M.steelD,-8,8,-17,-5,58,95,1);
}
const clothMat=()=>std('#54291a',0,1,{side:THREE.DoubleSide});
/* 事故用：砂布一圈圈纏在工件上，一端翹起來 */
export function clothWrap(R,x){
  const G=new THREE.Group();if(!R3)return null;const m=clothMat();
  for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(R+1.5+k,R+1.5+k,20,40,1,true),m);c.geometry.rotateZ(PI/2);c.position.x=x-8+k*8;c.rotation.z=(k-1)*0.05;G.add(c);}
  const f=new THREE.Mesh(new THREE.BoxGeometry(20,46,1),m);f.position.set(x+8,R+20,-R*0.3);f.rotation.x=0.5;G.add(f);return G;
}
/* workpiece-mesh.js 的 sync3D 每次重畫前呼叫 */
export function syncExtras(){
  syncBar();syncNest();
  const vib=Math.max(WH.vib,CHT.amp*0.2);R3.G.position.y=vib>0.05?(Math.random()-0.5)*4*vib:0;   // 機台震動（甩動、偏心、顫振）
}
