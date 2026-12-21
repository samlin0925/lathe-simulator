/**
 * Tool condition: tip temperature, flank wear (simplified Taylor tool life) and chipping.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {toolType} from './workpiece.js';
import {isTailOp} from './tailstock.js';
import {cueTip} from '../ui/notify.js';
import {CHT} from './chatter.js';
import {ACC} from './accident.js';
/* ---------- 刀況：溫度、磨耗、崩刃（以目前刀座上的刀為單位，換刀歸零）----------
   heat：刀尖溫度，1 = 刀刃開始軟化；0.95 以上持續 2 秒就崩刃。
   wear：磨耗 0～1；超過 0.6 表面變粗，到 1 崩刃。
   warn：已經有崩刃前兆的實際秒數；聽得到爆裂聲 WARN_T 秒以上才會崩（模擬速度快時也來得及退刀）。
   peak：任務期間的最高磨耗（tasks.js 評分時給建議）。 */
export const WEAR={heat:0,wear:0,peak:0,cut:0,x:0,eng:0,over:0,shock:0,warn:0,r:1,hotTip:0,wornTip:false};
/* Taylor 刀具壽命 V·Tⁿ = C 的簡化：在建議切削速度下約可切削 T 秒，速度是建議值的 r 倍時壽命 = T／r^(1/n) */
const WEAR_LIFE={hss:{n:0.125,T:900},carb:{n:0.25,T:900}};
/* 會磨耗的刀：刀座上的車刀（尾座的鑽頭、鉸刀和壓花輪不計） */
export function wearOn(){const T=toolType();return !isTailOp()&&T!=='knurl'&&T!=='polish';}
export function wearVrec(){return MAT[S.mat].vc[S.toolMat]*({thread:0.35,knurl:0.25,part:0.6}[S.op]||1);}
export function wearReset(){Object.assign(WEAR,{heat:0,wear:0,over:0,shock:0,warn:0,wornTip:false});}
const WARN_T=0.8;
/* 崩刃前兆 0～1（audio.js 的斷續爆裂聲）：持續過熱、磨耗到極限、吃刀太接近上限 */
export function wearRisk(){
  if(WEAR.cut<=0||ACC.broken||S.demo)return 0;
  return Math.min(1,Math.max(WEAR.over>0?0.4+0.3*WEAR.over:0,(WEAR.heat-0.85)*4,(WEAR.wear-0.85)/0.15,WEAR.shock>0?0.5+WEAR.shock:0,(WEAR.eng-0.75)*2,0));
}
/* 磨耗超過 60 % 時，理論粗糙度乘上的倍數 */
export function wearRaK(){return WEAR.wear>0.6?1+(WEAR.wear-0.6)/0.4:1;}
/* motion.js 每一小步實際切到材料時呼叫：x = 刀尖半徑（mm），e = 吃刀量／上限 */
export function wearMark(x,e){if(S.demo||!wearOn())return;WEAR.cut=0.15;WEAR.x=x;WEAR.eng=e;}
/* 每幀更新；dt 是實際時間，sdt 是模擬時間。回傳崩刃原因（字串）或 null */
export function wearStep(dt,sdt){
  const on=WEAR.cut>0&&!S.demo&&wearOn();WEAR.cut-=dt;
  const cool=S.coolant&&S.mat!=='fc250';   // 鑄鐵乾切削，切削液不算
  if(!on){WEAR.heat-=WEAR.heat*Math.min(1,sdt/(cool?1.2:3));WEAR.over=WEAR.shock=WEAR.warn=0;return null;}
  const vc=PI*2*Math.max(WEAR.x,1)*Math.abs(S.rpm)/1000,r=Math.max(0.2,vc/wearVrec());WEAR.r=r;
  const s=r*(0.85+0.3*Math.min(1,WEAR.eng))*Math.pow(Math.max(S.f,0.02)/0.2,0.25)*(cool?0.7:1)*(1+0.4*WEAR.wear);
  WEAR.heat+=(s/1.4-WEAR.heat)*Math.min(1,sdt/1.5);
  const L=WEAR_LIFE[S.toolMat],life=L.T*Math.pow(1/r,1/L.n);
  WEAR.wear=Math.min(1,WEAR.wear+sdt/life*(1+3*Math.max(0,WEAR.heat-0.7))*(cool?0.8:1)*(1+2*CHT.amp));   // 顫振時刀刃一直被敲擊，磨耗加快
  WEAR.peak=Math.max(WEAR.peak,WEAR.wear);
  WEAR.over=WEAR.heat>=0.95?WEAR.over+sdt:0;
  WEAR.shock=WEAR.eng>0.9?WEAR.shock+sdt:0;
  WEAR.warn=wearRisk()>0?WEAR.warn+dt:0;const heard=WEAR.warn>WARN_T;
  const why=S.lesson?null   // 教學課程只提醒、不崩刃
    :MAT[S.mat].hard&&S.toolMat==='hss'?'高速鋼車刀切不動熱處理鋼（58 HRC），刀刃一碰就崩。熱處理鋼要用 CBN 刀片，傳統車床不建議車削；練習時請改用碳化鎢車刀、低轉速輕切。'
    :heard&&WEAR.over>2?`刀尖溫度過高（切削速度約建議值的 ${r.toFixed(1)} 倍${cool?'':'、沒開切削液'}），刀刃軟化崩裂。請降低轉速${cool?'':'、開切削液'}。`
    :heard&&WEAR.wear>=1?'刀刃已磨耗到極限。磨耗超過 60% 就該換刀片。'
    :heard&&WEAR.shock>0.4?'吃刀量太接近上限，刀刃承受不住切削衝擊。粗車每刀吃刀量要留餘裕。':null;
  if(why){WEAR.cut=0;WEAR.over=WEAR.shock=WEAR.warn=0;return why;}   // 只觸發一次；換刀前 motion.js 不再讓車刀切削
  const now=performance.now();
  if(WEAR.heat>0.85&&now-WEAR.hotTip>6000){WEAR.hotTip=now;cueTip('hot',`刀尖溫度 ${Math.round(WEAR.heat*100)}%，快要燒刀了！請降低轉速${cool?'':'或開切削液'}、減少吃刀量。`,'warn');}
  if(WEAR.wear>0.6&&!WEAR.wornTip){WEAR.wornTip=true;cueTip('worn','車刀磨耗超過 60%，表面會越車越粗。精車前請停車換刀片（數據頁「換刀片」）。','warn');}
  return null;
}
