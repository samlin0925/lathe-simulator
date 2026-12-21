/**
 * Physical limits used by consequence mode: motor overload and heating, workpiece deflection, off-centre work, entanglement.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {EMERY,MAT,MOTOR_KW,RT,motorKW} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ,maxRin,toolType} from './workpiece.js';
import {spinning} from './cutting.js';
import {ACC,accidentMode,triggerAccident} from './accident.js';
import {fjRunout} from './fourjaw.js';
import {WEAR} from './toolwear.js';
import {TC} from './centre.js';
import {fxPuff} from '../render/three/effects.js';
import {cueTip,msg} from '../ui/notify.js';
/* ---------- 危險判定（簡化模型）----------
   P：這一瞬間切削需要的馬達功率 kW（t 秒內沒再切到就歸零）；mot：馬達線圈溫度 0～1，1 = 燒毀；droop：過載時主軸被拖慢的比例；
   ecc：偏心工件斷續敲擊車刀的累計秒數（eccT > 0：正在切偏心工件）；wrap：沒做防護檢查又開著護罩旋轉的秒數；puff：下一團煙的倒數；
   em：徒手拿砂布貼在旋轉工件上的累計秒數 */
export const HZ={P:0,t:0,mot:0,droop:0,ecc:0,eccT:0,wrap:0,puff:0,em:0,tip:{}};
export function hazReset(){Object.assign(HZ,{P:0,t:0,mot:0,droop:0,ecc:0,eccT:0,wrap:0,puff:0,em:0});}
/* 砂布正貼在工件上 */
export const clothOn=()=>S.op==='polish'&&S.tx<maxRin(S.tz-EMERY,S.tz+EMERY);
/* 同一種提醒每 4 秒最多一次 */
export function hazTip(k,t,lv='warn'){const n=performance.now();if(n-(HZ.tip[k]||-9e9)<4000)return;HZ.tip[k]=n;cueTip(k,t,lv);}
/* 工件在 z 處受力 F 的撓度（mm）；F 切削力 N、z 切削點離夾頭端面 mm。彎矩面積法，I 依每一段目前的內外徑計算：
   懸臂 δ = (F／E)·A，A = ∫₀ᶻ (z−s)²／I ds。
   尾座頂住（夾頭端固定、頂心端 L 簡支）δ = (F／E)·(A − B²／C)，B = ∫₀ᶻ (z−s)(L−s)／I ds，C = ∫₀ᴸ (L−s)²／I ds；
   等直徑時中央約為同一位置懸臂的 0.22 倍，靠近夾頭幫助很小，靠近頂心趨近 0。夾頭與頂心本身的彈性不計。
   sup：頂心撐得住的比例（太鬆時小於 1，0 = 等於沒頂），amp：頂得太緊時撓度放大的倍數（centre.js）。
   切斷時切槽裡的細頸不算：細頸很短，最後只會斷開、工件落下，不是細長工件被推彎 */
export function deflect(F,z,sup=TC.sup,amp=TC.amp){
  const q=4,d=ST.dz*q,cut=toolType()==='part'?z-2:z,L=S.tail?endZ():0,end=Math.max(cut,L);let A=0,B=0,C=0;
  for(let i=0;i<ST.n&&i*ST.dz<=end;i+=q){
    const s=i*ST.dz,r=ST.r[i],ri=ST.ri[i];if(r<=0){if(s<=cut)return 0;C=0;break;}   // 已切開：頂心幫不上忙
    const w=(i?d:d/2)/(PI/4*Math.max(0.01,r**4-ri**4)),a=z-s,b=L-s;
    if(s<=cut){A+=a*a*w;B+=a*b*w;}if(s<L)C+=b*b*w;}
  return F/(MAT[S.mat].E*1000)*Math.max(0,C>0?(A-sup*B*B/C)*amp:A);
}
/* motion.js 每一小步切削前呼叫（後果模式）：記下功率，並檢查工件會不會被推彎。回傳 true = 可以繼續 */
export function hazardCut(x,z,engage){
  const T=toolType(),w=T==='part'?3:T==='radius'?2*RT:T==='turn'||T==='profile'?engage:0;   // w：切屑寬度 mm
  if(!(w>0)||engage<=0)return true;
  const F=MAT[S.mat].kc*w*S.f,P=motorKW(F,2*PI*Math.max(x+engage/2,1)*Math.abs(S.rpm)/1000);
  if(P>HZ.P||HZ.t<=0)HZ.P=P;HZ.t=0.15;
  const d=deflect(F,z);
  if(d>1)return triggerAccident('bend',`工件太細長，切削力把它推彎了約 ${Math.min(d,99).toFixed(1)} mm，工件爬到車刀上！`);
  if(d>0.25)hazTip('bend',`工件被切削力推彎約 ${d.toFixed(2)} mm，再重一點就會爬到車刀上。請用尾座頂心頂住，或減少吃刀量。`);
  return true;
}
export function eccCut(){HZ.eccT=0.15;hazTip('ecc',`工件偏心，轉一圈跳動約 ${fjRunout().toFixed(2)} mm：車刀一圈只切到一部分，一直被敲擊。車出來也會偏心，請停車找正。`);}
/* 高速反轉：馬達要先把主軸煞住再反向加速，電流是平常的好幾倍。回傳 false = 馬達燒了 */
export function plugging(){
  HZ.mot+=0.15+0.35*Math.abs(S.rpm)/1800;
  if(HZ.mot>=1)return triggerAccident('motor','一直高速正反轉切換，馬達線圈過熱燒毀了！');
  msg('主軸還沒停就反轉：馬達電流暴增、齒輪受到衝擊。多來幾次馬達就會燒掉，請先停車再換方向。','warn');return true;
}
/* 每幀更新；dt 是實際時間（不乘模擬速度，讓人看得到先冒煙、再燒毀的過程） */
export function stepHazard(dt){
  HZ.t-=dt;if(HZ.t<=0)HZ.P=0;
  const on=accidentMode()&&!ACC.busy,q=HZ.P/MOTOR_KW;
  HZ.droop=on&&q>1?Math.min(0.5,(q-1)*0.35):0;
  if(!on){if(!accidentMode())HZ.mot=HZ.ecc=HZ.wrap=HZ.em=0;return;}
  if(q>1){HZ.mot+=dt*(q*q-1)/3;hazTip('motor',`馬達過載：需要 ${HZ.P.toFixed(1)} kW，馬達只有 ${MOTOR_KW} kW，轉速被拖慢、馬達發燙。立刻退刀！`,'danger');}
  else HZ.mot=Math.max(0,HZ.mot-dt*0.04);
  HZ.eccT-=dt;HZ.ecc=HZ.eccT>0?HZ.ecc+dt:Math.max(0,HZ.ecc-dt);
  /* 冒煙：馬達過熱（左床腳）、刀尖過熱 */
  HZ.puff-=dt;
  if(HZ.puff<=0){HZ.puff=0.12;if(HZ.mot>0.4)fxPuff([-190,-620,190],HZ.mot>0.75?'dark':'smoke',1.2);if(WEAR.cut>0&&WEAR.heat>0.75)fxPuff([S.tz+1,5,S.tx],'smoke',0.35);}
  if(HZ.mot>=1){triggerAccident('motor',`馬達長時間過載（約 ${HZ.P.toFixed(1)} kW），線圈燒毀冒煙！`);return;}
  if(HZ.ecc>2&&fjRunout()>0.2&&!ACC.broken){triggerAccident('chip','工件偏心，每轉一圈車刀就被敲一次，刀刃崩裂了！');return;}
  if(ST.bent&&Math.abs(S.rpm)>250&&spinning()){triggerAccident('eject','工件已經彎了還開車，越轉越晃，從夾頭甩出去了！');return;}
  /* 徒手拿砂布：約 2.5 秒後砂布咬住工件，連手一起捲入（真實情況什麼時候咬住無法預料） */
  if(S.pol==='hand'&&clothOn()&&Math.abs(S.rpm)>20){HZ.em+=dt;hazTip('emery','徒手拿砂布貼在旋轉的工件上，隨時會被咬住捲進去！立刻退開，把砂布改成裝在夾具上。','danger');}else HZ.em=0;
  if(HZ.em>2.5){triggerAccident('emery','砂布咬住工件，連手套一起捲進去了！');return;}
  /* 沒做防護檢查、護罩開著、夾頭在轉：約 4 秒後手套被捲入 */
  HZ.wrap=!S.ppe&&!S.guard&&Math.abs(S.rpm)>100&&spinning()?HZ.wrap+dt:0;
  if(HZ.wrap>4)triggerAccident('wrap','沒有做防護檢查，護罩又開著：手套被旋轉的夾頭捲進去了！');
}
