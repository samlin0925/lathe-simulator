/**
 * Tool/material interaction: material removal, roughness, crash detection.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {T} from '../i18n/i18n.js';
import {PI} from '../core/math.js';
import {EMERY,EMERY_RA,MAT,RT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,toolType} from './workpiece.js';
import {crossMsg,psiDiff} from './thread-dial.js';
import {REAM_LEAD,drillPack,reamOut,tailTool} from './tailstock.js';
import {wearRaK} from './toolwear.js';
import {ACC} from './accident.js';
import {nestRa} from './nest.js';
import {POST_OFF} from './geometry.js';
import {FJ} from './fourjaw.js';
import {deflect} from './hazard.js';
import {chatMark,chatRa} from './chatter.js';
import {heatK} from './thermal.js';
/* ---------- 讓刀：工件被徑向切削力推開，車出來比刀尖位置大 ----------
   徑向力 = FR × 主切削力 = FR·kc·f·a（FR = 0.3 是外徑車刀的概略值），a 是實際切掉的深度 = 名目深度 − δ，
   所以 δ = 名目深度 × k／(1 + k)，k = 單位深度徑向力 × 工件柔度。再走一刀不進刀（空走刀），名目深度只剩上次的 δ，δ 就越來越小。
   只算縱向進給的外徑、錐度與仿形車削；DEMO 不算。δ 取到 0.002 mm，短而粗的工件因此是 0。 */
const FR=0.3;let held=0;   // held：仿形車刀目前的 δ
function springK(tz){return S.demo||Math.abs(tz-S.tz)<1e-9?0:FR*MAT[S.mat].kc*S.f*deflect(1,tz);}
const springOf=(k,a)=>a>0&&a<=Math.max(6,ST.R0*0.35)?Math.round(a*k/(1+k)*500)/500:0;   // 更深時是刀刃貼著端面軸向切入，沒有徑向推力
/* ---------- 刀具與材料交互 ---------- */
export function applyTool(tx,tz,dry){
  const X=tx,hk=1/heatK();tx*=hk;   // 工件是熱的：冷卻後的尺寸比刀尖位置小；X 是刀尖位置
  const st=ST,dz=st.dz,n=st.n,r=st.r,ri=st.ri;let rem=0,crash=null,def=0;
  const rng=(a,b)=>[Math.max(0,Math.ceil(a/dz-1e-6)),Math.min(n-1,Math.floor(b/dz+1e-6))];
  const T=toolType(),ra=dry?0:raNow(T,tx),cm=dry?0:chatMark();   // cm：這一步留下的振紋深淺
  if(T==='turn'||T==='part'){
    const [i0,i1]=T==='turn'?rng(tz+0.01,tz+12):rng(tz-1.5,tz+1.5);
    const nr=Math.max(tx,0);let k=T==='turn'?-1:0;   // k：讓刀係數，要切到材料時才算
    for(let i=i0;i<=i1;i++){ if(r[i]<=0||r[i]<=nr+1e-4) continue;
      const pass=i*dz<S.tz+0.01;   // 刀尖這一步剛走過這一格。走過之後留下的 δ 在刀尖後面，刀刃碰不到，等下一刀才切
      if(T==='turn'&&!pass&&X>=st.sx[i]-1e-4) continue;
      if(k<0) k=springK(tz);
      const thr=nr<=ri[i]+0.05, q=thr?0:springOf(k,r[i]-nr), d=thr?r[i]-ri[i]:r[i]-nr-q; rem+=d*dz;def=Math.max(def,q);
      if(!dry){ if(thr){r[i]=0;ri[i]=0;} else r[i]=nr+q; if(T==='turn')st.sx[i]=X; st.cut[i]=1; st.ra[i]=ra;st.cm[i]=cm; st.th[i]=Math.max(0,st.th[i]-d); st.th2[i]=Math.max(0,st.th2[i]-d); st.kn[i]=0; } }
  }else if(T==='profile'){
    const [i0,i1]=rng(tz-0.3,tz+6),ia=Math.max(0,i0-1);   // ia：刀尖前方還沒切到的一格，用來算名目深度
    const push=Math.abs(tz-S.tz)<1e-9?(X>=S.tx?held:0):springOf(springK(tz),r[ia]-Math.max(tx,0));   // 橫向退刀：工件還貼著刀，不會多切
    for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const q=i*dz-tz, lim=Math.max(0,tx+(q<0?-q*20:q*1.28))+push;
      if(r[i]<=lim+1e-4) continue; const thr=lim<=ri[i]+0.05, d=thr?r[i]-ri[i]:r[i]-lim; rem+=d*dz;
      if(!dry){ if(thr){r[i]=0;ri[i]=0;} else r[i]=lim; st.cut[i]=1; st.ra[i]=ra;st.cm[i]=cm; st.th[i]=Math.max(0,st.th[i]-d); st.th2[i]=Math.max(0,st.th2[i]-d); st.kn[i]=0; } }
    if(!dry)held=push;def=rem>0?push:0;
  }else if(T==='radius'){   // R 成型刀：刀刃是半徑 RT 的半圓，圓心在 (tz, tx + RT)，刀寬以外不切
    const [i0,i1]=rng(tz-RT,tz+RT);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const q=Math.min(RT,Math.abs(i*dz-tz)),lim=Math.max(0,tx+RT-Math.sqrt(RT*RT-q*q));
      if(r[i]<=lim+1e-4) continue; const thr=lim<=ri[i]+0.05, d=thr?r[i]-ri[i]:r[i]-lim; rem+=d*dz;
      if(!dry){ if(thr){r[i]=0;ri[i]=0;} else r[i]=lim; st.cut[i]=1; st.ra[i]=ra;st.cm[i]=cm; st.th[i]=Math.max(0,st.th[i]-d); st.th2[i]=Math.max(0,st.th2[i]-d); st.kn[i]=0; } }
  }else if(T==='chamfer'){   // 90° V 刀：刀尖兩側各 45°
    const [i0,i1]=rng(tz-6,tz+6);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const lim=Math.max(0,tx+Math.abs(i*dz-tz));
      if(r[i]<=lim+1e-4) continue; const thr=lim<=ri[i]+0.05, d=thr?r[i]-ri[i]:r[i]-lim; rem+=d*dz;
      if(!dry){ if(thr){r[i]=0;ri[i]=0;} else r[i]=lim; st.cut[i]=1; st.ra[i]=ra;st.cm[i]=cm; st.th[i]=Math.max(0,st.th[i]-d); st.th2[i]=Math.max(0,st.th2[i]-d); st.kn[i]=0; } }
  }else if(T==='center'||T==='drill'){   // 尾座鑽孔：tz 是鑽尖，刀具外形由 tailTool().rad 決定
    const t=tailTool(),[i0,i1]=rng(tz,tz+t.len);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const rad=t.rad(i*dz-tz)*hk; if(rad<=ri[i]+1e-4)continue;
      if(rad>=r[i]-0.3){ rem+=(r[i]-ri[i])*dz; if(!dry){r[i]=0;ri[i]=0;} }
      else { rem+=(rad-ri[i])*dz; if(!dry){ri[i]=rad;st.cutIn[i]=1;st.rai[i]=T==='center'?3.2:S.walk||drillPack(tz)>0.75?12.5:6.3;} } }
  }else if(T==='ream'){   // 鉸刀：只有前端 45° 導角切削，切過後孔徑 = 鉸刀直徑 + over
    const t=tailTool(),R=t.D/2*hk,[i0,i1]=rng(tz,tz+t.len),q=dry?null:reamOut();
    for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const rad=t.rad(i*dz-tz)*hk; if(rad<=ri[i]+1e-4)continue;
      if(ri[i]<R-REAM_LEAD-1e-3){crash='鉸刀頂到孔底或實心材料！鉸刀只能切除很少的裕量（直徑 0.1～0.3 mm），不能當鑽頭用。';break;}
      rem+=(rad-ri[i])*dz;
      if(!dry){ const full=rad>=R-1e-6; ri[i]=full?R+q.over/2:rad; st.cutIn[i]=1; st.rai[i]=full?q.ra:6.3; } }
  }else if(T==='bore'){
    const [i0,i1]=rng(tz,n*dz);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0||tx<=ri[i]+1e-4) continue;
      if(ri[i]<=0){crash='搪孔刀撞到實心端面！請先預鑽孔或把刀退出。';break;}
      const thr=tx>=r[i]-0.3; rem+=(thr?r[i]-ri[i]:tx-ri[i])*dz;
      if(!dry){ if(thr){r[i]=0;ri[i]=0;} else {ri[i]=tx;st.cutIn[i]=1;st.rai[i]=ra;} } }
  }else if(T==='thread'){
    if(S.halfNut){ const [i0,i1]=rng(tz-0.5,tz+0.5),h=0.6134*S.pitch;
      const has=st.thPsi!==null&&st.th.some(v=>v>0.01);
      const dpsi=has?psiDiff(S.hnPsi,st.thPsi):0, bad=has&&(Math.abs(dpsi)>0.012||st.pitch!==S.pitch);
      for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const d=Math.min(r[i]-tx,h);
        if(!bad){ if(d>st.th[i]+1e-4){ rem+=(d-st.th[i])*dz*0.5; if(!dry){st.th[i]=d;st.pitch=S.pitch;st.cut[i]=1;if(!has){st.thPsi=S.hnPsi;st.thBad=false;}} } }
        else if(d>st.th2[i]+1e-4&&d>0.02){ rem+=(d-st.th2[i])*dz*0.5; if(!dry){st.th2[i]=d;st.ph2=st.pitch!==S.pitch?0.5:dpsi;st.cut[i]=1;
          if(!st.thBad){st.thBad=true;crossMsg();}} } }
    }else{ const [i0,i1]=rng(tz-4,tz+4);
      for(let i=i0;i<=i1;i++){ if(r[i]<=0)continue; const lim=Math.max(0,tx+1.732*Math.abs(i*dz-tz));
        if(r[i]>lim+1e-4){ rem+=(r[i]-lim)*dz; if(!dry){ if(lim<=ri[i]+0.05){r[i]=0;ri[i]=0;} else r[i]=lim; st.cut[i]=1; st.ra[i]=ra;st.cm[i]=cm; st.th[i]=0; st.th2[i]=0;} } } }
  }else if(T==='polish'){   // 砂布：刀痕逐漸磨平，走過一次約剩三成；直徑只磨掉不到 0.01 mm
    const [i0,i1]=rng(tz-EMERY,tz+EMERY);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0||r[i]<=tx+1e-4)continue;
      if(r[i]-tx>1){crash='砂布頂到肩部或壓得太緊！請退開一點。';break;}
      rem+=1e-3*dz; if(!dry){ r[i]=Math.max(tx,r[i]-1e-5); st.ra[i]=Math.max(EMERY_RA,(st.ra[i]||6.3)*0.997); st.cm[i]*=0.997; st.cut[i]=1; } }
  }else if(T==='knurl'){
    const [i0,i1]=rng(tz-5,tz+5);
    for(let i=i0;i<=i1;i++){ if(r[i]<=0||r[i]<=tx+1e-4)continue; const d=r[i]-tx;
      if(d>0.8){crash='壓花刀壓入過深，工件會被擠壞！請退刀。';break;}
      rem+=d*dz*0.15; if(!dry) st.kn[i]=1; }
  }
  return {rem,crash,def};
}
/* 理論粗糙度 Ra = f²／(32r)；切削速度太低（積屑刃）時表面再粗 1.5 倍（純銅較黏，1.8 倍）；車刀磨耗超過 60 % 時再乘上 wearRaK()；振刀時再加上 chatRa() */
function raNow(T,tx){
  const vc=PI*2*Math.max(tx,1)*S.N/1000,rn=(T==='part'||T==='thread'||T==='chamfer')?0.4:T==='radius'?RT:S.nose;
  let ra=S.f*S.f/(32*rn)*1000;const m=MAT[S.mat];if(vc<0.3*m.vc[S.toolMat])ra*=m.bue||1.5;return (ra*wearRaK()+chatRa())*nestRa()*(ACC.broken?4:1);
}
/* 刀座（寬 60 mm，前緣離中心線 tx + 42）會碰到夾頭的最小刀尖位置 z；碰不到時為 -Infinity。
   夾頭本體半徑 82、端面在 z = -14；夾爪是階梯形，尺寸同 machine.js 的 rebuildJaws */
export function postZ(tx){
  const e=tx+42,off=30-POST_OFF,R=ST.R0,steps=[[82,-14],...(FJ.on?[[R+12,0],[R+22,-5],[R+30,-8]]:[[R+14,0],[R+26,-6]])];
  return Math.max(...steps.map(([r,z])=>e<r?z+off:-Infinity));
}
export const TAIL_HIT='車刀撞到尾座活頂心！';
export function obstacle(tx,tz){
  const T=toolType();
  if(tz<1.2 && (T==='bore' || tx<ST.R0+24)) return '車刀撞到夾爪！縱向移動已停止。';
  if(T==='polish'&&tz-EMERY<1.2&&tx<ST.R0+24) return '砂布碰到夾爪！縱向移動已停止。';
  if(T!=='bore'&&tz<postZ(tx)) return '刀座撞到夾頭！移動已停止。';
  /* 細長型活頂心：60° 尖端、前段 Ø9 長 22 mm，小直徑工件才有空間下刀；後面是 Ø32 本體 */
  if(S.tail && T!=='bore'){ const zr=tz+(T==='turn'?12:T==='chamfer'?6:T==='radius'?RT+1:T==='polish'?EMERY:2); const L0=ST.L0;
    if(zr>L0){ const s=zr-L0,cr=s<8?s*0.57:s<22?4.5:16; if(tx<cr) return TAIL_HIT; } }
  return null;
}
export function spinning(){return S.power&&!S.estop&&S.spindle!==0;}
