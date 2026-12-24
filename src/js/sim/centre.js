/**
 * Tailstock centre pressure: too loose and the work rattles, too tight and the centre overheats or the work bows.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI,clamp} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {endZ,maxR,toolType} from './workpiece.js';
import {TH} from './thermal.js';
import {deflect,hazTip} from './hazard.js';
import {stopFeeds} from './programs.js';
import {ACC,accidentMode,triggerAccident} from './accident.js';
import {fxPuff} from '../render/three/effects.js';
import {log,msg} from '../ui/notify.js';
/* ---------- 頂心壓力（簡化模型）----------
   F：頂心現在的推力 N = 轉尾座手輪頂上的力 set + 工件受熱伸長多出來的力（伸長量 × 尾座與工件串聯的剛性）；ref：上次調整時工件的溫升。
   太鬆：60° 頂心靠推力把工件壓在錐面上，推力小於「徑向反力 × tan 30°」時就壓不住；sup = 撐得住的比例 0～1。
   太緊：頂心軸承發熱，heat 1 = 燒壞；或超過工件的挫曲力 Pcr，rho = F／Pcr，撓度放大 amp = 1／(1 − rho)。
   推力檔位、尾座剛性、軸承發熱都是教學用的概略值。教學課程與 DEMO 不算 */
const TP=[200,500,1000,1500,2200,3200,4500,6500,9000],TP0=1000,K_TS=30e3;   // K_TS：尾座剛性 N/mm
export const TC={set:TP0,ref:0,F:TP0,heat:0,warn:0,sup:1,t:0,amp:1,rho:0,pcr:Infinity,next:0,puff:0,wa:0,acc:0};   // wa：3D 尾座手輪轉角（弧度）；acc：還不到一檔的手輪轉量（圈）
/* 頂上工件、換新料：回到適中的壓力 */
export function centreReset(){Object.assign(TC,{set:TP0,ref:TH.dT,F:TP0,warn:0,sup:1,amp:1,rho:0,pcr:Infinity,next:0,acc:0});}
export const centreOn=()=>S.tail&&!S.lesson&&!S.demo&&endZ()>0;
/* 轉尾座手輪：dir 1 頂緊、-1 放鬆，從目前的推力跳到上一檔或下一檔 */
const CW_STEP=0.25;   // 尾座手輪每轉 1/4 圈跳一檔推力
const centreNext=dir=>dir>0?TP.find(v=>v>TC.F+20):[...TP].reverse().find(v=>v<TC.F-20);
export function centreTurn(dir,wheel=false){   // wheel：從手輪來的，手輪已經自己轉過
  if(!S.tail){msg('頂心還沒有頂上工件：先按「尾座頂心」。','info');return false;}
  if(S.lesson)return false;
  const to=centreNext(dir);
  if(!to){msg(dir>0?'尾座手輪已經轉不動了，不能再頂緊。':'頂心只剩輕輕碰著工件；要完全退開請按「尾座頂心」。','warn');return false;}
  TC.set=TC.F=to;TC.ref=TH.dT;TC.next=0;if(!wheel)TC.wa+=dir*CW_STEP*2*PI;   // 按鈕：等於把手輪轉一檔
  const t=dir>0?'頂心頂緊一點':'頂心放鬆一點';log(t,'info');msg(`${t}。壓力要剛好：太鬆工件會晃，太緊頂心會發燙。`,'info');
  return true;
}
/* 頂心頂上時直接轉尾座手輪（3D 手輪拖曳或滾輪）：turns > 0 順時針 = 頂緊。每轉 CW_STEP 圈跳一檔；
   已經到最緊／最鬆那一側時手輪不轉，再轉滿一檔才提示一次（拖曳時不洗訊息）。回傳 true = 推力有變 */
export function centreWheel(turns){
  if(!turns||!S.tail||S.lesson)return false;
  const d=Math.sign(turns);
  if(centreNext(d))TC.wa+=turns*2*PI;
  if(Math.sign(TC.acc)===-d)TC.acc=0;   // 換向：重新累計
  TC.acc+=turns;let hit=false;
  while(Math.abs(TC.acc)>=CW_STEP){TC.acc-=d*CW_STEP;if(!centreTurn(d,true)){TC.acc=0;break;}hit=true;}
  return hit;
}
/* 切削力 Fc（N）作用在 z 時，頂心至少要多少推力：反力用一端固定、一端頂住的梁計算 */
export function centreNeed(Fc,z){const e=endZ(),u=e>0?clamp(z/e,0,1):0;return 0.6*1.04*Fc*u*u*(3-u)/2;}
export function centreSup(Fc,z){const n=centreOn()?centreNeed(Fc,z):0;return n>0?clamp(TC.F/n,0,1):1;}
/* motion.js 每一小步切削前呼叫：c 是 cutForce 的結果 */
export function centreCut(c){TC.sup=c?centreSup(c[0],c[2]):1;TC.t=0.15;}
/* 頂心太鬆時的晃動，和顫振的 q 同一個尺度（大於 1 就會振動） */
export const centreRattle=()=>S.tail&&TC.sup<0.9?1.9-TC.sup:0;
/* 每幀更新；dt 實際時間、sdt 模擬時間 */
export function stepCentre(dt,sdt){
  TC.t-=dt;if(TC.t<=0)TC.sup=1;
  const n=Math.abs(S.rpm),on=centreOn()&&!ACC.busy;
  if(on){
    const m=MAT[S.mat],L=endZ(),R=maxR(),kw=m.E*1000*PI*R*R/L;
    TC.F=Math.max(0,TC.set+m.al*1e-6*L*(TH.dT-TC.ref)*K_TS*kw/(K_TS+kw));
    if((TC.next-=dt)<=0){TC.next=0.25;const d=toolType()==='part'?0:deflect(1,0.6*L,1,1);TC.pcr=d>0?0.1977*L/d:Infinity;}   // 等直徑時等於 20.19·EI／L²；切斷的細頸不算
    TC.rho=TC.F/TC.pcr;TC.amp=1/(1-Math.min(0.9,TC.rho));
  }else{TC.rho=0;TC.amp=1;}
  TC.heat+=((on?TC.F/5000*n/1000:0)-TC.heat)*Math.min(1,sdt/20);
  if(!on||n<30){TC.warn=0;return;}
  if(TC.heat>0.6){
    TC.warn+=dt;hazTip('centre',`頂心發燙冒煙：壓得太緊${TH.dT-TC.ref>5?'（工件受熱伸長，越頂越緊）':''}。請把頂心放鬆一點，或降低轉速。`);
    if((TC.puff-=dt)<=0){TC.puff=0.15;fxPuff([endZ()+10,8,2],TC.heat>0.85?'dark':'smoke',0.4);}
  }else TC.warn=0;
  if(TC.rho>0.4)hazTip('bow','頂心壓得太緊，細長工件開始彎曲、擺動。請放鬆頂心。');
  if(TC.heat>=1&&TC.warn>2)centreFail('centre','頂心壓得太緊又高速旋轉，軸承燒壞、冒煙卡死了！');
  else if(TC.rho>0.7)centreFail('bow',`頂心推力約 ${(TC.F/1000).toFixed(1)} kN，細長工件承受不住，被頂彎了！`);
}
function centreFail(type,t){
  if(accidentMode()){triggerAccident(type,t);return;}
  stopFeeds();S.spindle=0;TC.heat=Math.min(TC.heat,0.9);msg('頂心壓得太緊，已停止主軸。請放鬆頂心再開車。','danger');
}
