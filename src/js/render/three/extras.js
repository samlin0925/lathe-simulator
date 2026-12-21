/**
 * Extra 3D parts that appear only in some situations: the bar sticking out behind the spindle.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {MAT} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,endZ} from '../../sim/workpiece.js';
import {WH} from '../../sim/whirl.js';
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
/* workpiece-mesh.js 的 sync3D 每次重畫前呼叫 */
export function syncExtras(){
  syncBar();
  R3.G.position.y=WH.vib>0.05?(Math.random()-0.5)*4*WH.vib:0;   // 機台震動
}
