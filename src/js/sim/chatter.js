/**
 * Regenerative chatter: when a cut is too wide for the stiffness of the work, it squeals and leaves marks.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {MAT,RT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ,maxRin,toolType} from './workpiece.js';
import {HZ,deflect,hazTip} from './hazard.js';
import {TC,centreRattle} from './centre.js';
/* ---------- 顫振（簡化模型）----------
   再生顫振的穩定極限（切屑寬度，mm）：b = 2ζ(1 + ζ)／(Kf·G)。
   ζ：阻尼比；Kf：單位切屑面積的徑向力 = 徑向力比 × kc；G：柔度 mm/N = 機台與刀具 G0 + 工件在切削點的撓度（deflect）。
   低速時刀腹摩擦已車好的波紋，會把振動壓下來（製程阻尼），極限乘 1 + 20／V；進給量小時較容易振。
   ζ、G0、40 與進給的修正都是教學用的概略值，沒有用實機校正；高速時的穩定葉瓣不計。
   只算外徑、錐度、仿形、端面、R 成型刀與切斷；搪孔、螺紋、壓花、倒角與 DEMO 不算。
   q：目前切屑寬度／極限（大於 1 = 顫振）；amp：振動強度 0～1（聲音、震動與畫面用）；t：多久沒切到就歸零 */
export const CHT={q:0,amp:0,t:0};
const CH_ZETA=0.05,CH_G0=1.5e-5;
/* tool 刀具種類、z 切削點、Vc 切削速度 m/min；face：橫向車端面，力沿軸向，工件不會被推彎 */
export function chatLimit(tool,z,Vc,face=false,sup=TC.sup){
  const form=tool==='radius'||tool==='part',f=Math.max(S.f,0.02);
  const G=CH_G0+(face?0:deflect(1,z,sup)),K=(form?0.5:0.3)*MAT[S.mat].kc;   // 成型刀、切斷刀整段刀刃都往徑向推
  const kf=form?Math.sqrt(0.08/Math.max(f,0.08)):Math.pow(f/0.2,0.3);   // 成型刀進給太大反而容易振
  return 2*CH_ZETA*(1+CH_ZETA)/(K*G)*(1+20/Math.max(Vc,5))*kf;
}
/* 切屑寬度 mm：不會顫振的加工回傳 0 */
export function chatWidth(tool,engage){
  if(!(engage>0))return 0;
  if(tool==='turn'||tool==='profile')return engage;
  if(tool==='part')return 3;
  if(tool==='radius'){const d=Math.min(engage,RT);return 2*Math.sqrt(2*RT*d-d*d);}
  return 0;
}
/* motion.js 每一小步切削前呼叫 */
export function chatterCut(x,z,engage){
  const tool=toolType(),face=(tool==='turn'||tool==='profile')&&Math.abs(z-S.tz)<1e-9;
  if(tool==='turn'&&!face)engage=Math.min(engage,maxRin(z+ST.dz+1e-3,z+12)-Math.max(x,0));   // 刀尖後面的肩部沒有在切
  const w=S.demo?0:chatWidth(tool,engage);
  if(!w){CHT.q=0;return;}
  CHT.q=w/chatLimit(tool,z,2*PI*Math.max(x,1)*Math.abs(S.rpm)/1000,face);CHT.t=0.15;
  const loose=face?0:centreRattle();CHT.q=Math.max(CHT.q,loose);
  if(CHT.q<=1)return;
  if(loose>1){hazTip('loose','頂心太鬆，頂不住切削力：工件在頂心上晃動，表面留下振紋。請把頂心頂緊一點，或減少吃刀量。');return;}
  const now=performance.now(),last=k=>now-(HZ.tip[k]||-9e9);
  if(last('chat')<8000||last('bend')<4000||last('spring')<4000)return;   // 不要一直蓋掉讓刀、推彎的訊息
  hazTip('chat',tool==='radius'||tool==='part'?'振刀（顫振）：刀刃接觸面太寬，發出尖銳聲，表面留下振紋。請降低轉速、縮短工件伸出長度，進給量用 0.05～0.08 mm/rev。'
    :`振刀（顫振）：發出尖銳聲，表面留下振紋。這個條件下吃刀量約 ${Math.max(0.05,w/CHT.q).toFixed(2)} mm 以下才穩定。請減少吃刀量、降低轉速、加大進給量${S.tail?'':'，伸出長時用尾座頂住'}。`);
}
/* 振紋：粗糙度多出來的 µm，以及畫面上的深淺（0、0.5、0.75、1） */
export const chatRa=()=>CHT.q>1?2+6*Math.min(1,CHT.q-1):0;
export const chatMark=()=>CHT.q>1?0.5+Math.round(2*Math.min(1,CHT.q-1))/4:0;
/* 每幀更新（dt 是實際時間） */
export function stepChatter(dt){
  CHT.t-=dt;if(CHT.t<=0)CHT.q=0;
  const to=CHT.q>1?Math.min(1,0.35+0.65*(CHT.q-1)):0;
  CHT.amp+=(to-CHT.amp)*Math.min(1,dt*(to?5:8));if(CHT.amp<0.005&&!to)CHT.amp=0;
}
/* 數據頁的提醒：照目前設定自動車一刀會不會振刀。回傳 [切屑寬度, 極限] */
export function chatForecast(a,Vc,sup=1){
  const tool=toolType(),e=endZ();if(e<=0||!ST)return [0,Infinity];
  const pl=Math.min(0.3*ST.L0,25,e-8),z=tool==='radius'||tool==='part'?e-pl:S.tail?Math.max(e*0.6,e-0.6*ST.L0):e;
  return [chatWidth(tool,tool==='radius'?RT:a),chatLimit(tool,z,Vc,S.op==='face',sup)];
}
