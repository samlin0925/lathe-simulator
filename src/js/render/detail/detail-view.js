/**
 * Detail A (magnified 2D view).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {T} from '../../i18n/i18n.js';
import {PI,clamp} from '../../core/math.js';
import {OPS} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,endZ,toolType} from '../../sim/workpiece.js';
import {geom} from '../../sim/geometry.js';
import {cvD,drawChips,drawFalling,drawTool,drawWork,fit,screen,world} from './canvas2d.js';
import {TASK,drawTarget} from '../../features/tasks.js';
import {CTR,REAM_LEAD,drillTip,isTailOp,tailTool} from '../../sim/tailstock.js';
/* ---------- 放大圖 ---------- */
export function drawDetail(){
  const {w,h,d}=fit(cvD,0.78),ctx=cvD.getContext('2d');
  const s=w/34, T={s,d,w,h,ox:w*0.42-S.tz*s,oy:h*0.36-(S.tx)*s};
  T.px=n=>n/T.s;
  // 對齊：刀尖位於畫面中
  T.oy=h*0.62+(-S.tx)*s; T.ox=w*0.45-S.tz*s;
  world(ctx,T);
  ctx.fillStyle='#e9edf0';ctx.fillRect(-1000,-1000,3000,3000);
  drawTool(ctx,T,true);drawWork(ctx,T);
  if(TASK&&!(TASK.t.part&&TASK.piece))drawTarget(ctx,T);
  if(toolType()==='bore'||isTailOp())drawTool(ctx,T,false);
  if(S.coolant){ctx.fillStyle='rgba(70,150,230,.5)';const g=geom();for(const p of S.cool){const t=Math.min(1,p.t);const z=g.nz-8+(p.tz-g.nz+8)*t,y=g.ny+6+(p.ty-g.ny-6)*t+p.j*t;ctx.beginPath();ctx.arc(z,y,0.5,0,PI*2);ctx.fill();}}
  drawChips(ctx,T);
  if(S.falling)drawFalling(ctx,T);
  screen(ctx,T);
  ctx.font='600 11.5px "IBM Plex Mono","Noto Sans TC",monospace';ctx.textAlign='left';ctx.textBaseline='top';
  const tag=(t,x,y,bg='rgba(255,255,255,.92)',fg='#13212a')=>{const w=ctx.measureText(t).width+10;ctx.fillStyle=bg;ctx.fillRect(x-4,y-3,w,18);ctx.fillStyle=fg;ctx.fillText(t,x+1,y);};
  const e=endZ(),i=clamp(Math.round(S.tz/ST.dz),0,ST.n-1);
  const Dhere=ST.r[i]>0?2*ST.r[i]:NaN;
  if(isTailOp()){const dep=e-S.tz;
    if(S.op==='ream')tag(`鉸刀前端 Z ${(S.tz-ST.L0).toFixed(2)}  深度 ${Math.max(0,dep).toFixed(2)}`,8,8);
    else tag(`鑽尖 Z ${(S.tz-ST.L0).toFixed(2)}  深度 ${Math.max(0,dep).toFixed(2)}`,8,8);
    if(dep<=0)tag(S.op==='ream'?'鉸刀在工件外':'鑽尖在工件外',8,28);
    else if(S.op==='ream')tag(`鉸孔深度 ${Math.max(0,dep-REAM_LEAD).toFixed(2)} mm（Ø${S.rd} H7）`,8,28);
    else if(S.op==='drill')tag(`全徑深度 ${Math.max(0,dep-drillTip(S.dd)).toFixed(2)} mm（Ø${S.dd}）`,8,28);
    else tag(`中心孔口徑 Ø${(2*tailTool().rad(dep)).toFixed(2)} mm（建議 Ø${(CTR.D*0.8).toFixed(1)} 以內）`,8,28);}
  else{tag(`刀尖 X Ø${(2*S.tx).toFixed(2)}  Z ${(S.tz-ST.L0).toFixed(2)}`,8,8);
    tag(Number.isFinite(Dhere)?`此處工件 Ø${Dhere.toFixed(2)} mm`:'刀尖不在工件上',8,28);}
  if(S.prog&&S.running)tag(`${OPS[S.op].name}中…`,8,48,'#1d2a30','#fff');
  const cutting=performance.now()-S.lastCut<150;
  if(cutting){tag('● 切削中',w-84,8,'#c62f2a','#fff');}
  ctx.strokeStyle='#9fb0ba';ctx.lineWidth=1;ctx.strokeRect(0.5,0.5,w-1,h-1);
}
