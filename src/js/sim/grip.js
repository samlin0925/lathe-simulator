/**
 * Chuck clamping: how tight the jaws are, workpiece mass and inertia, and whether the grip can hold the cutting torque.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ} from './workpiece.js';
import {TC} from './centre.js';
/* ---------- 夾持力（簡化模型）----------
   夾緊程度 S.grip 0～100 %：裝上新料只用手轉緊（30 %），用夾頭扳手每鎖一次 +35 %，100 % = 鎖緊。
   夾持扭矩容量 ∝ 夾緊程度 × 夾持長度 × 半徑；需求扭矩 = 切削力 Fc × (切削半徑 + 伸出力臂)。
   伸出越長，切削力把工件從夾爪扳歪、拉出的力矩越大；尾座頂心頂住時力臂大幅減少（頂太鬆時減少得比較少）。 */
export const JAW_LEN=25;          // 夾爪夾持長度（mm）
const GRIP_K=480;                 // 校正係數：Ø50 鎖緊時約 300 N·m
export const GRIP_HAND=30, GRIP_STEP=35;
/* 工件質量（kg）與轉動慣量（kg·m²），用目前的輪廓與材料密度 rho（g/cm³）積分 */
export function workMass(){
  if(!ST)return 0;const rho=MAT[S.mat].rho||7.85;let v=0;
  for(let i=0;i<ST.n;i++){const r=ST.r[i];if(r>0)v+=Math.PI*(r*r-ST.ri[i]*ST.ri[i])*ST.dz;}
  return v*rho*1e-6;
}
export function workInertia(){
  if(!ST)return 0;const rho=MAT[S.mat].rho||7.85;let I=0;
  for(let i=0;i<ST.n;i++){const r=ST.r[i],ri=ST.ri[i];if(r>0){const dm=Math.PI*(r*r-ri*ri)*ST.dz*rho*1e-6;I+=0.5*dm*(r*r+ri*ri)*1e-6;}}
  return I;
}
/* 夾持扭矩容量（N·mm） */
export function gripCap(){return ST?S.grip/100*GRIP_K*JAW_LEN*ST.R0:0;}
/* 夾持負載 = 需求 ／ 容量（1 = 剛好抓不住）。Fc 切削力 N、r 切削半徑 mm、z 切削點離夾頭端面 mm */
export function gripLoad(Fc,r,z){
  const need=Fc*(Math.max(r,0)+(S.tail?0.25-0.2*TC.sup:0.25)*Math.max(z,0)),cap=gripCap();
  return need<=0?0:cap>0?need/cap:Infinity;
}
/* 主軸起動時的慣性扭矩（主軸每秒加速約 1000 rpm）對夾持的負載 */
export function spinLoad(){
  if(!ST||endZ()<=0)return 0;
  const need=workInertia()*(1000*2*Math.PI/60)*1000,cap=gripCap();   // N·m → N·mm
  return cap>0?need/cap:Infinity;
}
/* 伸出長度／直徑 */
export function overhangLD(){return ST&&ST.R0>0?endZ()/(2*ST.R0):0;}
