/**
 * Chips and coolant particles.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {toolType} from './workpiece.js';
import {geom} from './geometry.js';
import {WEAR} from './toolwear.js';
import {isTailOp} from './tailstock.js';
import {R3} from '../render/three/machine.js';
import {spawn3D} from '../render/three/workpiece-mesh.js';
/* ---------- 切屑的回火色 ----------
   鋼的切屑表面會氧化變色，溫度越高顏色越深：銀白 → 草黃 → 褐 → 紫 → 藍 → 灰藍；不鏽鋼要再高約 90 °C 才變色。
   鋁、銅、黃銅、鑄鐵的切屑不看顏色。溫度是概略估計：S45C、V = 120 m/min、0.2 mm/rev 乾切約 320 °C，切削液開著約 0.7 倍 */
const TEMPER={s20c:0,s45c:0,sus304:90,hrc58:0},TEMPER_C=[[200,''],[225,'#c9ae62'],[245,'#b98a3a'],[268,'#8c5a3c'],[285,'#6b4a86'],[308,'#3d55a8'],[340,'#6388bd'],[400,'#6d7886']];
export const tempers=()=>TEMPER[S.mat]!==undefined;
export function chipTemp(Vc,f=S.f){
  return 20+300*Math.sqrt(MAT[S.mat].kc/2300)*Math.sqrt(Math.max(Vc,0)/120)*Math.pow(Math.max(f,0.02)/0.2,0.2)*(S.coolant?0.7:1)*(1+0.3*WEAR.wear);
}
/* 溫度 t 時切屑的顏色（#rrggbb） */
export function chipCol(t){
  const base=MAT[S.mat].chip;if(!tempers())return base;
  const L=TEMPER_C,q=t-TEMPER[S.mat],at=k=>L[k][1]||base;let k=0;while(k<L.length&&q>L[k][0])k++;
  if(k===0)return base;if(k===L.length)return at(k-1);
  const w=(q-L[k-1][0])/(L[k][0]-L[k-1][0]),h=(c,i)=>parseInt(c.slice(i,i+2),16),a=at(k-1),b=at(k);
  return '#'+[1,3,5].map(i=>Math.round(h(a,i)+(h(b,i)-h(a,i))*w).toString(16).padStart(2,'0')).join('');
}
export function chipName(t){const q=t-(TEMPER[S.mat]||0);return q<213?'銀白色':q<256?'草黃色':q<276?'褐色':q<296?'紫色':q<360?'藍色':'灰藍色';}
/* ---------- 切屑與切削液 ---------- */
export function spawnChips(rem,x,z){
  S.chipAcc+=rem*(MAT[S.mat].curl?0.25:0.6);
  S.chipT=chipTemp(PI*2*x*Math.abs(S.rpm)/1000,S.op==='thread'?0.1:S.f);const col=chipCol(S.chipT);
  const inside=toolType()==='bore'||isTailOp();
  const nk=Math.floor(S.chipAcc);if(nk>0&&R3)spawn3D(Math.min(nk,40),x,z);
  while(S.chipAcc>=1){
    S.chipAcc-=1;if(S.chips.length>=260)continue;
    S.chips.push({z:z+(inside?2:1),y:inside?-x+1:-x-1,vz:(inside?60:15)+Math.random()*35,vy:inside?0:-(15+Math.random()*45),
      life:0,max:0.9+Math.random()*0.8,rot:Math.random()*6,vr:(Math.random()-.5)*12,s:1.2+Math.random()*2.2,col,curl:MAT[S.mat].curl});
  }
}
export function stepParticles(dt){
  for(const c of S.chips){c.life+=dt;c.z+=c.vz*dt;c.y+=c.vy*dt;c.vy*=0.97;c.vz*=0.97;c.rot+=c.vr*dt;}
  S.chips=S.chips.filter(c=>c.life<c.max);
  if(S.coolant&&S.power&&!S.estop){
    const g=geom();for(let k=0;k<3;k++) S.cool.push({z:g.nz,y:g.ny,tz:S.tz+1,ty:-S.tx-1,t:0,j:(Math.random()-.5)*3});
  }
  for(const p of S.cool) p.t+=dt*2.4;
  S.cool=S.cool.filter(p=>p.t<1.15);
  if(S.falling){S.falling.t+=dt;if(S.falling.t>1.4)S.falling=null;}
}
