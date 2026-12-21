/**
 * High-speed hazards of the work itself: whirling of slender bars (critical speed) and unbalance of off-centre work.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ} from './workpiece.js';
import {FJ} from './fourjaw.js';
import {JAW_LEN,gripCap} from './grip.js';
import {ACC,accidentMode,triggerAccident} from './accident.js';
import {hazTip} from './hazard.js';
import {rumble} from '../input/haptics.js';
/* ---------- 高速甩動（簡化模型）----------
   臨界轉速：轉速接近棒料的橫向自然頻率時，一點點彎曲就會越甩越大。棒料視為一端固定的懸臂梁，不計夾爪與軸承的彈性。
   S.rear：棒料從主軸後方伸出的長度 mm（穿過主軸孔，後端沒有支撐）。
   q：目前轉速／最低的臨界轉速；t：超過 0.9 倍的累計秒數；slip：偏心工件在夾爪裡慢慢鬆脫的累計秒數；vib：機台震動 0～1（畫面用）；
   bend：後方棒料彎掉的角度（弧度，0 = 直的） */
export const WH={q:0,t:0,slip:0,vib:0,bend:0,next:0,rear:Infinity,front:Infinity,m:0,zc:0};
export const BORE=52;   // 主軸孔徑 mm：棒料比它粗就穿不過去
export function whirlReset(){Object.assign(WH,{q:0,t:0,slip:0,vib:0,bend:0,next:0});}
/* 主軸後方棒料的臨界轉速 rpm：均勻圓棒懸臂梁的第一自然頻率 ω = 3.516／L²·√(EI／ρA) */
export function rearRpm(){
  if(!(S.rear>0)||!ST)return Infinity;
  const m=MAT[S.mat],L=S.rear/1000;
  return 3.516/(L*L)*ST.R0/2000*Math.sqrt(m.E*1e9/(m.rho*1000))*30/PI;
}
/* 夾頭前方工件的臨界轉速 rpm：依目前輪廓，用 Rayleigh 法（自重撓度曲線）。細頸後面留著大頭時會低很多。
   尾座頂住時約為 4.4 倍（一端固定、一端支撐） */
export function frontRpm(){
  if(!ST||endZ()<=0)return Infinity;
  const m=MAT[S.mat],q=4,d=ST.dz*q/1000,E=m.E*1e9,w=[],I=[];
  for(let i=0;i<ST.n&&ST.r[i]>0;i+=q){const r=ST.r[i]/1000,ri=ST.ri[i]/1000;w.push(m.rho*1000*9.81*PI*(r*r-ri*ri)*d);I.push(PI/4*Math.max(1e-16,r**4-ri**4));}
  const n=w.length;if(n<8)return Infinity;
  const M=new Array(n);let V=0,mo=0;for(let i=n-1;i>=0;i--){mo+=V*d;V+=w[i];M[i]=mo;}
  let th=0,y=0,a=0,b=0;for(let i=0;i<n;i++){th+=M[i]/(E*I[i])*d;y+=th*d;a+=w[i]*y;b+=w[i]*y*y;}
  return b>0?Math.sqrt(9.81*a/b)*30/PI*(S.tail?4.4:1):Infinity;
}
/* 工件質量 kg 與質心離夾頭端面的距離 mm */
function centroid(){
  let v=0,s=0;for(let i=0;i<ST.n;i++){const r=ST.r[i];if(r<=0)continue;const a=r*r-ST.ri[i]*ST.ri[i];v+=a;s+=a*i*ST.dz;}
  return [v*PI*ST.dz*MAT[S.mat].rho*1e-6,v>0?s/v:0];
}
/* 偏心工件在 rpm 轉速下的離心力 F = m·e·ω²（N），與它扳開夾爪的力矩佔夾持容量的比例 load。尾座頂住時力臂剩約 1/4 */
export function unbalance(rpm,m=WH.m,zc=WH.zc){
  const e=FJ.on?Math.hypot(FJ.e[0],FJ.e[1]):0,w=rpm*PI/30,F=m*e/1000*w*w,cap=gripCap();
  return {e,F,load:F<=0?0:cap>0?F*(zc+JAW_LEN/2)*(S.tail?0.25:1)/cap:Infinity};
}
/* 用轉速 rpm 開車會不會出事（空字串 = 不會）。後果模式關閉時，安全連鎖用它擋下開車 */
export function spinRisk(rpm){
  if(!ST||endZ()<=0)return '';
  const a=rearRpm(),b=frontRpm(),u=unbalance(rpm,...centroid());
  if(rpm>0.85*a)return `棒料從主軸後方伸出 ${S.rear} mm 又沒有支撐，臨界轉速只有約 ${Math.round(a)} rpm，用 ${rpm} rpm 開車會甩彎。請把棒料鋸短，或降低轉速。`;
  if(rpm>0.85*b)return `工件太細長，臨界轉速只有約 ${Math.round(b)} rpm，用 ${rpm} rpm 開車會甩彎。請用尾座頂心頂住，或降低轉速。`;
  if(u.load>0.5)return `工件偏心約 ${u.e.toFixed(1)} mm，${rpm} rpm 時離心力約 ${Math.round(u.F)} N，會從夾頭甩出去。請先找正，或降低轉速。`;
  return '';
}
/* 每幀更新（dt 是實際時間）。先提醒、機台震動，再出事 */
export function stepWhirl(dt){
  const n=Math.abs(S.rpm);
  if(S.lesson||S.demo||ACC.busy||n<30||endZ()<=0){WH.q=WH.t=WH.slip=WH.vib=WH.next=0;return;}
  if((WH.next-=dt)<=0){WH.next=0.25;WH.rear=rearRpm();WH.front=S.op==='part'?Infinity:frontRpm();[WH.m,WH.zc]=centroid();}   // 切斷時的細頸最後只會斷開，不算
  const rear=WH.rear<=WH.front,nc=Math.min(WH.rear,WH.front),u=unbalance(n),acc=accidentMode();
  WH.q=n/nc;WH.vib=Math.min(1,Math.max(u.F/2500,WH.q>0.6?(WH.q-0.6)*2:0));
  if(acc&&WH.bend&&n>250){triggerAccident('whip','主軸後方的棒料已經彎了還開車，又甩起來了！',{rear:true});return;}
  if(WH.q>0.7)hazTip('whirl',rear?`主軸後方的棒料開始甩動：臨界轉速約 ${Math.round(nc)} rpm，現在 ${Math.round(n)} rpm。立刻停車！`:`工件開始甩動：臨界轉速約 ${Math.round(nc)} rpm，現在 ${Math.round(n)} rpm。立刻停車，用尾座頂住！`,'danger');
  else if(u.F>200){hazTip('unbal',`工件偏心約 ${u.e.toFixed(1)} mm：${Math.round(n)} rpm 時離心力約 ${Math.round(u.F)} N，機台在震動。請停車找正，或降低轉速。`);if(Math.random()<dt*2)rumble(0.4*WH.vib,0.2,120);}
  if(!acc)return;
  WH.t=WH.q>0.9?WH.t+dt:0;
  if(WH.t>0.5){triggerAccident('whip',rear?`棒料從主軸後方伸出 ${S.rear} mm，轉速超過臨界轉速（約 ${Math.round(nc)} rpm），整根甩彎了！`:`工件太細長，轉速超過臨界轉速（約 ${Math.round(nc)} rpm），甩彎了！`,{rear});return;}
  WH.slip=u.load>0.5?WH.slip+dt*(u.load>=1?9:1):0;   // 超過夾持容量：馬上鬆脫；超過一半：在震動下約 3 秒鬆脫
  if(WH.slip>3)triggerAccident('unbal',`工件偏心約 ${u.e.toFixed(1)} mm，離心力約 ${Math.round(u.F)} N，把夾爪扳鬆，工件甩出去了！`);
}
