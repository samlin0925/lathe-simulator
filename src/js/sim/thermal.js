/**
 * Workpiece heating: cutting heat makes the work expand, so a part measured hot comes out smaller once it cools.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI,clamp} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {endZ,maxR} from './workpiece.js';
import {workMass} from './grip.js';
import {isTailOp} from './tailstock.js';
/* ---------- 工件受熱膨脹（簡化模型）----------
   整支工件當成同一個溫度，dT = 比室溫（20 °C）高幾度；E：這一幀流進工件的熱 J。
   切削功 = kc × 切掉的體積；大部分的熱被切屑帶走，流進工件的比例：車削約 0.17×(100／V)^0.4，鑽孔約 0.4，切削液開著再減半（概略值）。
   散熱：表面（空氣或切削液）加上從夾頭傳走。
   ST.r 記的是冷卻到室溫後的尺寸；刀尖切在熱的工件上，所以冷卻後的半徑 = 刀尖半徑／heatK()。長度方向的膨脹不計（比 0.25 mm 的格子小很多）。
   教學課程與 DEMO 不算 */
export const TH={dT:0,E:0};
export function heatReset(){TH.dT=TH.E=0;}
const heatOn=()=>!S.lesson&&!S.demo;
export const heatK=()=>heatOn()?1+MAT[S.mat].al*1e-6*TH.dT:1;
/* motion.js 每一小步切削後呼叫：rem 切掉的截面積 mm²，r 切削半徑 mm，k 鑽孔扭矩的倍數 */
export function heatCut(rem,r,k=1){
  if(!heatOn())return;
  const v=2*PI*r*Math.abs(S.rpm)/1000,q=isTailOp()?0.4:clamp(0.17*Math.pow(100/Math.max(v,1),0.4),0.05,0.5);
  TH.E+=q*(S.coolant?0.5:1)*MAT[S.mat].kc*2*PI*r*rem/1000*k;
}
/* 熱容量 J/K、散熱 W/K */
function thermo(){
  const m=MAT[S.mat],R=maxR()/1000,L=Math.max(endZ(),5)/1000;
  const h=S.coolant&&S.power&&!S.estop?1500:12+25*Math.min(1,Math.abs(S.rpm)/1000);
  return [Math.max(5,workMass()*m.c),h*2*PI*R*L+m.k*PI*R*R/(L/2)];
}
/* 每幀更新；sdt 是模擬時間 */
export function stepHeat(sdt){
  if(endZ()<=0){heatReset();return;}
  if(!TH.E&&TH.dT<0.01){TH.dT=0;return;}
  const [C,G]=thermo();
  TH.dT=Math.min(400,(TH.dT+TH.E/C)*Math.exp(-G/C*sdt));TH.E=0;
}
/* 停著放涼到只比室溫高 0.5 °C 要幾分鐘 */
export function coolMinutes(){const [C,G]=thermo();return TH.dT>0.5?C/G*Math.log(TH.dT/0.5)/60:0;}
