/**
 * Tailstock drilling and reaming: center drill, twist drill and reamer shapes, quill travel,
 * chip clearing (pecking), reaming allowance and the size and finish a reamer leaves.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI,clamp} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ} from './workpiece.js';
import {TH} from './thermal.js';
/* ---------- 尾座鑽孔 ----------
   中心孔、鑽孔時，S.tz 是鑽尖位置（鑽頭在主軸中心線上，S.tx = 0），往復台停在 S.park。
   S.qh = 套筒縮回時的鑽尖位置；S.tsz = 尾座本體位置。 */
export const CTR={d:2.5,D:6.3,lp:3.1};           // A 型中心鑽 2.5／6.3：導孔 Ø2.5、長 3.1，60° 錐面，本體 Ø6.3
export const DRILLS=[3,4,5,5.8,6,7.8,8,9.8,10,11.8,12,14,15.8,16,18,19.7,20];   // 5.8、7.8…：鉸孔前的底孔
export const REAMERS=[6,8,10,12,16,20];             // H7 機械鉸刀
export const REAM_LEAD=0.5;                       // 鉸刀前端 45° 導角（半徑方向 mm）：只有這段切削
export const QUILL=120, TW=5;                     // 尾座套筒行程（mm）、尾座手輪每轉進給（mm）
const TIP=Math.tan(59*PI/180), CONE=Math.tan(30*PI/180);   // 118° 鑽尖、60° 中心孔
export const isTailOp=()=>S.op==='center'||S.op==='drill'||S.op==='ream';
export const drillTip=D=>D/2/TIP;                 // 鑽尖長度（約 0.3D）
export const ctrDepth=Dc=>CTR.lp+(Dc/2-CTR.d/2)/CONE;   // 中心孔口徑鑽到 Dc 時，中心鑽尖的深度
export const CTR_MAX=ctrDepth(CTR.D);             // 再深就是本體在擠工件
const flute=D=>Math.min(130,30+5*D);
/* 刀具外形：rad(s) = 距鑽尖 s 處的半徑；len = 切削部長度；TL = 鑽尖到套筒前端的長度 */
export function tailTool(){
  if(S.op==='center'){const rp=CTR.d/2,rb=CTR.D/2;
    return {D:CTR.D,len:22,sk:0,TL:67,tip:0,rad:s=>s<0?0:s<CTR.lp?Math.min(rp,s*TIP):Math.min(rb,rp+(s-CTR.lp)*CONE)};}
  if(S.op==='ream'){const D=S.rd,r=D/2,fl=Math.min(90,25+3*D);
    return {D,len:fl,sk:15,TL:fl+60,tip:REAM_LEAD,rad:s=>s<0?0:Math.min(r,r-REAM_LEAD+s)};}
  const D=S.dd,r=D/2,fl=flute(D),w=S.walk?0.15:0;     // 沒有中心孔：鑽頭偏擺，孔徑變大
  return {D,len:fl,sk:15,TL:fl+60,tip:drillTip(D),rad:s=>s<0?0:Math.min(r,s*TIP)+w};
}
/* 從端面起連續有孔的深度（含鑽尖錐部） */
export function holeDepth(){
  const e=endZ(),b=Math.round(e/ST.dz);let i=b;
  while(i>=0&&ST.r[i]>0&&ST.ri[i]>0)i--;
  return Math.max(0,e-(i+1)*ST.dz);
}
export function tailHome(){
  const e=endZ(),t=tailTool();
  S.qh=e+15;S.tsz=S.qh+t.TL+2;S.park={z:Math.max(12,e-50),x:ST.R0+25};
  S.tx=0;S.tz=S.qh;S.cu=0;S.gap.c=0;S.dIn=false;S.walk=false;S.dclr=holeDepth();S.ralw=reamAllow();
}
/* 套筒移動的限制 */
export function tailLimit(z){
  if(z<1.5)return [S.op==='ream'?'鉸刀撞到夾頭！套筒進給已停止。':'鑽頭撞到夾頭！套筒進給已停止。','danger'];
  if(S.qh-z>QUILL)return [`尾座套筒已伸出到極限（${QUILL} mm）。`,'warn'];
  return null;
}
/* 鑽尖退出孔外：切屑已排出 */
export function tailOut(){S.dIn=false;S.walk=false;S.dclr=holeDepth();}
/* 開始切入：沒有中心孔就鑽，鑽頭會偏擺 */
export function tailEnter(){
  S.dIn=true;
  if(S.op==='ream'){const a=2*(S.ralw=reamAllow());
    if(TH.dT>8&&!S.demo&&!S.lesson)return `工件還溫熱（約 ${Math.round(20+TH.dT)} °C）就鉸孔：冷卻後孔會縮小約 ${(S.rd*MAT[S.mat].al*1e-6*TH.dT).toFixed(3)} mm，精密孔會不合格。請先放涼再鉸。`;
    if(a>0.4)return `鉸削裕量太大（直徑 ${a.toFixed(2)} mm）：鉸刀負荷大，孔會鉸大、孔壁粗糙。底孔應比鉸刀小 0.1～0.3 mm。`;
    if(a<0.08)return `鉸削裕量太小（直徑 ${a.toFixed(2)} mm）：鉸刀只在孔壁上摩擦擠壓，孔壁反而粗糙。`;
    return null;}
  if(S.op!=='drill')return null;
  const b=Math.round(endZ()/ST.dz);
  if(ST.ri[b]<0.8){S.walk=true;return '沒有先鑽中心孔：鑽頭在端面上滑動偏擺，孔會鑽歪、鑽大。';}
  return null;
}
/* 切削中的檢查：中心鑽太深、排屑槽埋入、切屑塞住（要啄鑽） */
export function tailCut(z){
  const dep=endZ()-z;
  if(S.op==='ream')return dep>tailTool().len-2?['鉸刀的刃部已全部進入孔內，不能再深。','warn']:null;
  if(S.op==='center')return dep>CTR_MAX+0.3?['中心鑽鑽太深！錐面已超過本體直徑，中心鑽很細，容易折斷。','danger']:null;
  if(dep>tailTool().len-2)return ['鑽頭的排屑槽已全部進入孔內，不能再鑽深。','warn'];
  if(drillPack(z)>1)return [`切屑塞住鑽頭的排屑槽！現在這個深度每鑽約 ${(0.7*drillSafe(dep)).toFixed(0)} mm，就要把鑽頭整個退出孔外排屑（啄鑽）；孔越深，要退得越勤。`,'warn'];
  if(drillLoad(z)>=1)return ['鑽頭的扭矩已經到極限，快要扭斷了！請退出孔外排屑，並減少進給量。','danger'];
  return null;
}
/* 後果模式：不再只是提醒，刀具真的會斷的深度（中心鑽太深、排屑槽全部埋入、扭矩到極限） */
export function tailBreak(z){
  const dep=endZ()-z;
  return S.op==='center'?dep>CTR_MAX+0.3:dep>tailTool().len-2||drillLoad(z)>=1;
}
/* ---------- 深孔：排屑越來越難、扭矩越來越大 ----------
   drillSafe：在深度 dep 時，一次最多鑽幾 mm 切屑就塞滿：3 倍直徑深以內是 3D，再深每多 1D 少 0.35D，最少 1D；切削液幫忙沖出切屑，脆性材料切屑碎、好排。
   drillPack：排屑槽塞滿的程度（1 = 塞滿）。drillLoad：鑽頭扭矩／會扭斷的扭矩 = 進給量（0.04D 就會斷）× 孔壁摩擦 + 切屑塞住多出來的。都是教學用的概略值。
   手搖進給沒有固定的進給量，當作 0.015D */
export function drillSafe(dep,cool=S.coolant){return S.dd*clamp(3-0.35*(dep/S.dd-3),1,3)*(cool?1.2:1)*(MAT[S.mat].curl?1:1.3);}
export function drillPack(z){if(S.op!=='drill')return 0;const dep=endZ()-z;return Math.max(0,dep-S.dclr)/drillSafe(dep);}
const drillFr=()=>(S.running?S.f:0.015*S.dd)/(0.04*S.dd);
export function drillLoad(z,p=drillPack(z),fr=drillFr()){return fr*(1+0.05*Math.max(0,endZ()-z)/S.dd)+0.6*Math.pow(p/1.5,3);}
/* 扭矩是剛開始鑽時的幾倍 */
export const drillK=z=>S.op==='drill'?drillLoad(z)/drillFr():1;
/* 啄鑽路徑：每次鑽到排屑槽約七成滿（最多 2D，越深越短），退出孔外排屑，再快速回到孔底繼續 */
export function peckPath(F,RP,e,zt,home){
  RP(0,e+3);let z=e;
  for(;;){const zc=Math.max(zt,z-Math.min(2*S.dd,0.7*drillSafe(e-z+2*S.dd,false)));F(0,zc);RP(0,e+3);if(zc<=zt+1e-6)break;RP(0,zc+0.5);z=zc;}
  RP(0,home);
}
/* 鉸削裕量（半徑）：鉸刀半徑減去孔口內 1 mm 處的孔半徑；沒有孔時為 NaN */
export function reamAllow(){
  const i=Math.round((endZ()-1)/ST.dz);
  return i>=0&&ST.r[i]>0&&ST.ri[i]>0?S.rd/2-ST.ri[i]:NaN;
}
/* 鉸孔的建議值：轉速約鑽孔的 1/3（HSS），進給量約 0.1 + 0.01D mm/rev */
export const reamVc=()=>MAT[S.mat].vc.hss*0.4;
export const reamFeed=D=>Math.min(0.4,0.1+0.01*D);
/* 鉸出來的孔：over = 比鉸刀大多少（直徑 mm），ra = 孔壁粗糙度（µm）；al = 鉸削裕量（半徑，切入時量的） */
export function reamOut(al=S.ralw){
  const a=2*al,vc=PI*S.rd*S.N/1000,vr=reamVc(),fr=reamFeed(S.rd);
  let over=0.005,ra=0.8;
  if(a>0.4){over+=0.01+(a-0.4)*0.04;ra=3.2;}          // 裕量太大：鉸刀被推偏、擠壓，孔鉸大
  else if(a<0.08)ra=3.2;                              // 裕量太小：摩擦擠壓
  if(vc>1.5*vr){over+=0.012;ra=Math.max(ra,3.2);}    // 轉速太高：振動、積屑，孔鉸大
  if(S.f>1.8*fr||S.f<0.4*fr)ra=Math.max(ra,1.6);
  if(!S.coolant&&S.mat!=='fc250')ra*=2;               // 鋼、鋁、銅鉸孔要加切削油
  return {over,ra};
}
