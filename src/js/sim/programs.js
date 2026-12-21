/**
 * Automatic cutting programs (one pass per operation).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {T} from '../i18n/i18n.js';
import {PI} from '../core/math.js';
import {EMERY,OPS,RT} from '../data/catalog.js';
import {S} from './state.js';
import {ST,endZ,maxR,maxRiIn,maxRin,minRiIn,minRin,predrill,toolType} from './workpiece.js';
import {compDir} from './compound.js';
import {autoNut,frac} from './thread-dial.js';
import {moveTool} from './motion.js';
import {postZ} from './cutting.js';
import {log,msg} from '../ui/notify.js';
import {syncManualUI,updStart} from '../ui/controls.js';
import {demoNext,demoUI} from '../features/demo.js';
import {accidentMode,triggerAccident} from './accident.js';
import {QUILL,ctrDepth,drillTip,isTailOp,peckPath,REAM_LEAD,reamAllow,tailTool} from './tailstock.js';
/* ---------- 自動切削程序 ---------- */
export function abortProg(){S.prog=null;S.running=false;S.halfNut=S.hnWait=false;updStart();if(S.demo){S.demo=null;demoUI();}}
export function stopFeeds(){S.autoFeed=0;abortProg();syncManualUI();}
function buildProgram(){
  const T=toolType(),e=endZ();
  if(e<3) return '工件已用盡，請重新裝夾新料。';
  const Rall=maxR(),segs=[];
  const fv=()=>S.f*S.N/60, fast=()=>Math.max(3,S.f*S.N/60*4), rap=()=>30;
  const F=(x,z,v=fv,feed=true,comp=false)=>segs.push({x,z,v,feed,comp});
  const RP=(x,z,comp=false)=>segs.push({x,z,v:rap,feed:false,comp});
  const A=fn=>segs.push({act:fn});
  const acc=accidentMode();   // 後果模式：會出事的設定也照做
  if((S.op==='face'||S.op==='part'||S.op==='bore')&&S.tail&&!acc) return `${OPS[S.op].name}前請先退開尾座（關閉「尾座頂心」）。`;
  if(isTailOp()){
    if(S.tz<e+3) RP(0,e+3);   // 鑽頭在孔內：先退出孔外
  }else if(T!=='bore'){
    if(S.tz<e+1 && S.tx<Rall+3) RP(Math.max(S.tx,Rall+3),S.tz);
  }else if(S.tz<e+1){ RP(Math.min(S.tx,minRiIn(S.tz,e)-0.6),S.tz); RP(Math.min(S.tx,minRiIn(S.tz,e)-0.6),e+5); }
  let info={};
  switch(S.op){
    case 'profile':
    case 'turn':{
      const len=Math.min(0.6*ST.L0,e-4); if(len<2) return '剩餘長度不足，無法再車外徑。';
      const zS=e+1,zE=e-len,cr=maxRin(zE+ST.dz+1e-3,e),tx=cr-S.a;   // 不含 zE 那一格：它是上一刀留下的肩部，算進去會整刀走在空中
      if(tx<Math.max(1.5,minRiIn(zE,e)+1.5)) return '直徑已太小（或壁厚不足），請減少切削深度或重新裝夾。';
      RP(cr+3,zS);F(tx,zS,fast,false);F(tx,zE);RP(cr+3,zE);RP(cr+3,zS);
      info={D:2*cr,a:S.a,len};break;}
    case 'face':{
      const a=Math.min(S.a,5),zf=e-a,cr=maxRin(zf-1,e);
      if(zf<6) return '工件太短，無法再車端面。';
      RP(cr+3,e+3);RP(cr+3,zf);F(minRiIn(zf,e)>0?minRiIn(zf,e)-0.5:-0.2,zf);RP(S.tx<0?0:0,e+3);
      segs[segs.length-1].x=Math.max(0,minRiIn(zf,e)-0.5);RP(cr+3,e+3);
      info={D:2*cr,a,len:cr};break;}
    case 'center':{
      const dep=ctrDepth(5);RP(0,e+3);F(0,e-dep);RP(0,S.qh);   // 中心孔口徑 Ø5
      info={D:tailTool().D,a:tailTool().D/2,len:dep};break;}
    case 'drill':{
      const tip=drillTip(S.dd),zt=e-S.dp-tip,t=tailTool();
      if(zt<2&&!acc) return `鑽孔深度 ${S.dp} mm（加鑽尖 ${tip.toFixed(1)} mm）超過工件伸出長度，鑽頭會撞到夾頭。`;
      if(S.dp+tip>t.len-2&&!acc) return `Ø${S.dd} 鑽頭的排屑槽長約 ${t.len.toFixed(0)} mm，鑽不到 ${S.dp} mm 深。`;
      if(S.qh-zt>QUILL) return `鑽孔深度超過尾座套筒行程（${QUILL} mm）。`;
      peckPath(F,RP,e,zt,2*S.dd,S.qh);   // 每次鑽 2D 就退出孔外排屑
      info={D:S.dd,a:S.dd/2,len:S.dp+tip};break;}
    case 'ream':{
      const zt=e-S.dp-REAM_LEAD,t=tailTool(),al=reamAllow();   // 鉸孔深度是全徑深度，前端導角再深 REAM_LEAD
      if(Number.isNaN(al)) return '端面還沒有孔：請先鑽中心孔，再鑽出比鉸刀小 0.1～0.3 mm 的底孔，才能鉸孔。';
      if(al<=0) return `孔徑已經不小於 Ø${S.rd} 鉸刀，鉸刀切不到孔壁（鉸孔不能修正鑽大的孔）。`;
      if(zt<2&&!acc) return `鉸孔深度 ${S.dp} mm 超過工件伸出長度，鉸刀會撞到夾頭。`;
      if(S.dp+REAM_LEAD>t.len-2) return `Ø${S.rd} 鉸刀的刃長約 ${t.len.toFixed(0)} mm，鉸不到 ${S.dp} mm 深。`;
      if(S.qh-zt>QUILL) return `鉸孔深度超過尾座套筒行程（${QUILL} mm）。`;
      RP(0,e+3);F(0,zt);F(0,e+3,fast);RP(0,S.qh);   // 鉸到深度後，主軸保持正轉，把鉸刀退出孔外
      info={D:S.rd,a:al,len:2*S.dp};break;}
    case 'chamfer':{
      const R=maxRin(e-6,e),C=S.ch;
      if(C>R-minRiIn(e-6,e)-1) return '倒角太大，端面剩下的壁厚不夠。';
      RP(R+3,e+3);RP(R+3,e);F(R-C,e);RP(R+3,e);RP(R+3,e+3);
      info={D:2*R,a:C,len:C};break;}
    case 'bore':{
      if(!(ST.ri[Math.round(e/ST.dz)]>0)){predrill(false);}   // 端面還沒有孔才預鑽
      const len=Math.min(0.6*ST.L0,e-4),zE=e-len,cri=maxRiIn(zE,e),tx=cri+S.a;
      if(tx>minRin(zE,e)-2) return '孔壁太薄（壁厚小於 2 mm），請減少切削深度或重新裝夾。';
      RP(Math.max(0.6,cri-1),e+4);F(tx,e+4,fast,false);F(tx,zE);RP(tx-0.8,zE);RP(tx-0.8,e+5);RP(Math.max(0.6,tx-1.5),e+12);
      info={D:2*(cri+S.a),a:S.a,len};break;}
    case 'thread':{
      const len=Math.min(0.5*ST.L0,e-6); if(len<4) return '剩餘長度不足以車螺紋。';
      const zS=e+4,zE=e-len,R=maxRin(zE,e),h=0.6134*S.pitch,n=Math.max(5,Math.ceil(h/0.12));
      if(R-h<minRiIn(zE,e)+1.5) return '壁厚不足，無法車此螺距的螺紋。';
      for(let k=1;k<=n;k++){const d=h*Math.sqrt(k/n);
        RP(R+2,zS);F(R-d,zS,fast,false);A(autoNut);F(R-d,zE,()=>S.pitch*S.N/60);A(()=>{S.halfNut=S.hnWait=false;});RP(R+2,zE);RP(R+2,zS);}
      info={D:2*R,a:h,len,n};break;}
    case 'taper':{
      const Lt=Math.min(0.5*ST.L0,e-4); if(Lt<3) return '剩餘長度不足。';
      const ta=Math.tan(S.taper*PI/180),zB=e-Lt;let c=1e9;
      for(let i=Math.floor(zB/ST.dz);i<=Math.round(e/ST.dz);i++){ if(ST.r[i]<=0)continue; c=Math.min(c,ST.r[i]-(e-i*ST.dz)*ta);}
      const cn=c-S.a, R=maxRin(zB,e);
      if(cn<Math.max(1.5,minRiIn(zB,e)+1.5)) return '小端直徑已太小，錐度車削完成或請重新裝夾。';
      // 橫向進到起點 → 複式刀座進給車錐度 → 橫向退 3 mm → 複式刀座搖回 → 橫向退出
      const x0=cn-2*ta,x1=cn+Lt*ta;
      RP(R+3,e+2);F(x0,e+2,fast,false);F(x1,zB,fv,true,true);RP(x1+3,zB);RP(x0+3,e+2,true);RP(R+3,e+2);
      info={D:2*R,a:S.a,len:Lt/Math.cos(S.taper*PI/180),d:2*cn,Db:2*(cn+Lt*ta)};break;}
    case 'knurl':{
      const Lk=Math.min(0.4*ST.L0,30,e-8); if(Lk<4) return '剩餘長度不足以壓花。';
      const z0=e-6,zE=z0-Lk,R=maxRin(zE-5,e);
      RP(R+3,z0);F(R-0.35,z0,fast,false);F(R-0.35,zE);RP(R+3,zE);RP(R+3,e+8);
      info={D:2*R,a:0.35,len:Lk};break;}
    case 'radius':{   // 在離端面約 1/3 處（同切斷位置）切入一個 R 溝槽：深度 = RT（半圓）
      const pl=Math.min(0.3*ST.L0,25,e-8),zg=e-pl; if(zg<RT+4) return '工件太短，無法再車圓弧溝槽。';
      const R=maxRin(zg-RT,zg+RT),xb=R-RT;
      if(xb<Math.max(1.5,minRiIn(zg-RT,zg+RT)+1.5)) return '直徑已太小（或壁厚不足），無法再車 R 溝槽。';
      RP(R+3,e+8);RP(R+3,zg);F(xb,zg);RP(R+3,zg);RP(R+3,e+8);
      info={D:2*R,a:RT,len:2*RT};break;}
    case 'polish':{   // 只拋靠端面、直徑相同的一段
      const R=maxRin(e-12,e);let i=Math.round((e-12)/ST.dz);while(i>0&&Math.abs(ST.r[i]-R)<0.3)i--;
      const zE=Math.max(i>0?i*ST.dz+EMERY+1:0,EMERY+4,e-0.6*ST.L0),zS=e-2;
      if(zE>zS-4) return '端面旁直徑相同的一段太短，放不下砂布。';
      RP(R+3,zS);F(R-0.1,zS,fast,false);F(R-0.1,zE);RP(R+3,zE);RP(R+3,e+EMERY+6);
      info={D:2*R,a:0,len:zS-zE};break;}
    case 'part':{
      const pl=Math.min(0.3*ST.L0,25,e-8),zp=e-pl-1.5; if(zp<4) return '工件太短，無法再切斷。';
      const R=maxRin(zp-2,zp+2);
      RP(R+3,e+8);RP(R+3,zp);F(Math.max(-0.3,minRiIn(zp-2,zp+2)-0.3),zp);RP(R+3,zp);RP(R+3,zp+12);
      info={D:2*R,a:3,len:R};break;}
  }
  if(!isTailOp()&&T!=='bore'&&segs.some(s=>!s.act&&s.z<postZ(s.x))) return '離夾頭太近，刀座會先撞到夾頭。請把工件伸出長一點再重新裝夾。';
  return {segs,i:0,info};
}
export function runProgram(dt){
  let t=dt;
  while(t>1e-9&&S.prog&&S.running){
    const p=S.prog,seg=p.segs[p.i];
    if(!seg){finishProgram();break;}
    if(seg.act){seg.act();p.i++;continue;}
    const dx=seg.x-S.tx,dz=seg.z-S.tz,dist=Math.hypot(dx,dz);
    if(dist<1e-6){p.i++;continue;}
    const v=seg.v(),can=v*t,frac=Math.min(1,can/dist),used=Math.min(dist,can)/v;
    const ox=S.tx,oz=S.tz,ok=moveTool(S.tx+dx*frac,S.tz+dz*frac);
    if(seg.comp){const cd=compDir();S.cu+=(S.tz-oz)*cd.uz+(S.tx-ox)*cd.ux;}
    if(!ok) return;
    if(seg.feed) S.cutTime+=used;
    t-=used;if(frac>=1)p.i++;
  }
}
function finishProgram(){
  if(S.demo){S.running=false;S.prog=null;S.halfNut=S.hnWait=false;S.passes++;demoNext();return;}
  S.running=false;S.prog=null;S.halfNut=S.hnWait=false;S.passes++;updStart();
  const e=endZ(),R=maxR();
  const tail={turn:`外徑現為 Ø${(2*maxRin(e-5,e)).toFixed(2)} mm`,face:`全長現為 ${e.toFixed(2)} mm`,bore:`內徑現為 Ø${(2*maxRiIn(e-5,e)).toFixed(2)} mm`,
    thread:`M${(S.info?S.info.D:2*R).toFixed(0)}×${S.pitch} 螺紋完成`,taper:`錐度小端 Ø${(2*minRin(e-1,e)).toFixed(2)} mm`,knurl:'壓花完成',part:'切斷完成',
    center:'中心孔完成',radius:`圓弧溝槽 R${RT} 完成`,polish:`表面粗糙度約 Ra ${ST.ra[Math.max(0,Math.round((e-12)/ST.dz))].toFixed(1)} µm`,drill:`Ø${S.dd} 孔深 ${S.dp} mm（全徑）`,ream:`內徑現為 Ø${(2*maxRiIn(e-S.dp+1,e-1)).toFixed(3)} mm`,chamfer:`倒角 C${S.ch} 完成`}[S.op];
  log(`第 ${S.passes} 刀完成（${OPS[S.op].name}）：${tail}`,'ok');
  msg(`${OPS[S.op].name}完成：${tail}。可再按「開始切削」車下一刀，或停車後量測。`,'ok');
}
function preflight(){
  if(S.estop) return '緊急停止按鈕已按下，請先解除。';
  if(!S.power) return '請先開啟電源（總開關）。';
  if(endZ()<=0) return '夾頭上沒有工件：先裝夾新料。';
  if(S.keyIn) return '夾頭扳手還插在夾頭上！開車前務必取下。';
  if(!S.guard&&!accidentMode()) return '請先關上夾頭護罩（安全連鎖）。';
  if(S.spindle===0) return '主軸尚未旋轉，請將主軸操作桿扳至「正轉」。';
  if(S.spindle<0&&!accidentMode()) return '主軸目前為反轉，請改為「正轉」再切削。';
  return null;
}
export function startPause(){
  if(S.running){S.running=false;updStart();msg('已暫停進給（主軸仍在旋轉）。','info');return;}
  const err=preflight(); if(err){msg(err,'danger');return;}
  if(S.prog){S.running=true;updStart();return;}
  S.autoFeed=0;S.halfNut=S.hnWait=false;syncManualUI();
  const p=buildProgram(); if(typeof p==='string'){msg(p,'warn');return;}
  S.prog=p;S.info=p.info;S.running=true;S.cutTime=0;updStart();
  msg(`開始${OPS[S.op].name}……`,'info');
}
