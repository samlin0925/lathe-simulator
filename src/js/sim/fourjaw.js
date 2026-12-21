/**
 * Four-jaw independent chuck: random eccentricity after loading, dial-indicator reading and jaw adjustment (truing).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
/* ---------- 四爪單動夾頭（第一階段：打表找正；找正後與三爪一樣是軸對稱切削）----------
   on：目前裝的是四爪夾頭；e：工件中心相對主軸中心的偏移 [y, z]（mm，夾頭座標）；
   z0：百分表歸零時的讀值；lo／hi：歸零後轉動夾頭看到的最小／最大讀值；sel：選取的爪（0～3）；done：已完成找正。
   百分表固定在工件正上方，夾頭轉角 φ（S.angle）時的讀值 = e_y·cos φ + e_z·sin φ；
   第 k 爪的方向角 fjAng(k)，轉到 φ = fjAng(k) 時第 k 爪正對百分表。 */
export const FJ={on:false,e:[0,0],z0:0,lo:0,hi:0,sel:0,step:0.05,done:false,rough:false};
export const FJ_TOL=0.02;   // 找正合格：跳動（全量 TIR）小於 0.02 mm
export function fjAng(k){return k*PI/2+PI/2;}
/* 裝上新料：四爪各自用手轉緊，工件偏心 0.15～0.6 mm（跳動 0.3～1.2 mm，方向隨機） */
export function fjLoad(){   // rough：隨手放上，沒有先對中（偏心 6～9 mm）
  const m=FJ.rough?6+Math.random()*3:0.15+Math.random()*0.45,a=Math.random()*2*PI;
  FJ.e=[m*Math.cos(a),m*Math.sin(a)];FJ.z0=0;FJ.lo=FJ.hi=0;FJ.sel=0;FJ.done=false;
}
export function fjRaw(phi){return FJ.e[0]*Math.cos(phi)+FJ.e[1]*Math.sin(phi);}
/* 百分表讀值（歸零後，mm） */
export function fjRead(phi){return fjRaw(phi)-FJ.z0;}
/* 跳動（全量）= 2 × 偏心量 */
export function fjRunout(){return 2*Math.hypot(FJ.e[0],FJ.e[1]);}
/* 可以切削了：三爪，或四爪已找正 */
export function fjTrue(){return !FJ.on||fjRunout()<FJ_TOL;}
/* 鎖緊第 k 爪 s mm（對面的爪先放鬆同樣的量）：工件中心往遠離第 k 爪的方向移動 s；s < 0 = 放鬆這一爪、鎖緊對面 */
export function fjAdjust(k,s){const a=fjAng(k);FJ.e[0]-=s*Math.cos(a);FJ.e[1]-=s*Math.sin(a);}
/* 第 k 爪的接觸面半徑偏移（工件偏向第 k 爪時，這一爪要退出去） */
export function fjJawOff(k){const a=fjAng(k);return FJ.e[0]*Math.cos(a)+FJ.e[1]*Math.sin(a);}
