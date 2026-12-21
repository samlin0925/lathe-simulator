/**
 * 2D canvas drawing of the tool, workpiece, chips (Detail A view).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../../core/dom.js';
import {T} from '../../i18n/i18n.js';
import {PI} from '../../core/math.js';
import {EMERY,MAT,RT} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,barLen,endZ,toolType} from '../../sim/workpiece.js';
import {frac} from '../../sim/thread-dial.js';
import {boreBarD} from '../../sim/geometry.js';
import {tailTool} from '../../sim/tailstock.js';
/* ---------- 繪圖 ---------- */
export const cvD=$('#cvD');
export function fit(c,aspect){
  const w=c.clientWidth||600,h=Math.round(w*aspect),d=window.devicePixelRatio||1;
  if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);c.style.height=h+'px';}
  return {w,h,d};
}
export function world(ctx,T){ctx.setTransform(T.d*T.s,0,0,-T.d*T.s,T.d*T.ox,T.d*T.oy);}
export function screen(ctx,T){ctx.setTransform(T.d,0,0,T.d,0,0);}
const SX=(T,z)=>T.ox+z*T.s, SY=(T,y)=>T.oy-y*T.s;
function rect(ctx,z0,y0,z1,y1,fill,stroke,lw){ctx.beginPath();ctx.rect(z0,y0,z1-z0,y1-y0);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function rrect(ctx,z0,y0,z1,y1,rad,fill,stroke,lw){ctx.beginPath();ctx.roundRect(z0,y0,z1-z0,y1-y0,rad);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function circ(ctx,z,y,r,fill,stroke,lw){ctx.beginPath();ctx.arc(z,y,r,0,PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function poly(ctx,pts,fill,stroke,lw){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function cylGrad(ctx,y0,y1,c1,c2){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,c1);g.addColorStop(0.35,c2);g.addColorStop(0.55,c2);g.addColorStop(1,c1);return g;}

const PAINT='#6d8c7c',PAINT2='#56735f',PAINTD='#40594b',STEEL='#b9c0c6',STEEL2='#8d969d',DARK='#2f3a40';

export function drawTool(ctx,T,front){
  const px=T.px,TT=toolType(),ins=S.toolMat==='carb'?'#d3a32d':'#dfe4e8';
  ctx.save();ctx.translate(S.tz,-S.tx);
  if(TT==='turn'){
    if(!front){ctx.restore();return;}
    rect(ctx,1,-75,17,-11,'#5b656b','#20282c',px(1));
    poly(ctx,[[0,0],[11,-2],[13.5,-12],[1.5,-12]],ins,'#5a4510',px(1));
  }else if(TT==='profile'){
    if(!front){ctx.restore();return;}
    rect(ctx,-2,-75,14,-12,'#5b656b','#20282c',px(1));
    poly(ctx,[[0,0],[6,-7.7],[4,-14],[-0.8,-8]],ins,'#5a4510',px(1));
  }else if(TT==='part'){
    if(!front){ctx.restore();return;}
    rect(ctx,-1.5,-40,1.5,0,'#cfd5d9','#3b454b',px(.8));rect(ctx,-1.5,-80,16,-40,'#5b656b','#20282c',px(1));
    if(S.toolMat==='carb') rect(ctx,-1.5,-4,1.5,0,ins);
  }else if(TT==='radius'){   // R 成型刀：半圓刀刃，最低點在 (0, 0)
    if(!front){ctx.restore();return;}
    rect(ctx,-RT-2,-75,RT+2,-12,'#5b656b','#20282c',px(1));
    const arc=[];for(let k=0;k<=16;k++){const t=k/16*PI;arc.push([RT*Math.cos(t),-RT+RT*Math.sin(t)]);}
    poly(ctx,[...arc,[-RT,-12],[RT,-12]],ins,'#5a4510',px(1));
  }else if(TT==='polish'){   // 砂布與夾臂
    if(!front){ctx.restore();return;}
    if(S.pol!=='hand')rect(ctx,-8,-75,8,-2,'#5b656b','#20282c',px(1));
    rect(ctx,-EMERY,-2,EMERY,0,'#8c4a2c','#4a2413',px(1));
  }else if(TT==='chamfer'){
    if(!front){ctx.restore();return;}
    rect(ctx,-8,-75,8,-12,'#5b656b','#20282c',px(1));
    poly(ctx,[[0,0],[6,-6],[6,-12],[-6,-12],[-6,-6]],ins,'#5a4510',px(1));
  }else if(TT==='center'||TT==='drill'||TT==='ream'){   // 尾座：鑽尖在 (tz, 0)，往 +z 是鑽頭本體、柄與鑽夾頭
    const t=tailTool(),up=[];
    if(!front){ctx.globalAlpha=0.55;ctx.setLineDash([px(4),px(3)]);}
    for(let k=0;k<=40;k++){const s=t.len*k/40;up.push([s,t.rad(s)]);}
    poly(ctx,[...up,...up.slice().reverse().map(([s,r])=>[s,-r])],'#dfe4e8','#3b454b',px(1));
    if(TT==='drill'){ctx.strokeStyle='rgba(60,70,78,.55)';ctx.lineWidth=px(.8);ctx.beginPath();   // 排屑槽
      const r=t.D/2,p=Math.max(4,t.D*1.7);for(let s=t.tip;s<t.len-p/2;s+=p/2){ctx.moveTo(s,-r);ctx.lineTo(s+p/2,r);}ctx.stroke();}
    if(TT==='ream'){ctx.strokeStyle='rgba(60,70,78,.55)';ctx.lineWidth=px(.8);ctx.beginPath();   // 直槽
      for(const y of [-0.55,0,0.55]){ctx.moveTo(t.tip+1,y*t.D/2);ctx.lineTo(t.len-1,y*t.D/2);}ctx.stroke();}
    const rs=Math.min(t.D/2,t.rad(t.len)),c0=t.len+t.sk;
    if(t.sk>0)rect(ctx,t.len,-rs,c0,rs,'#cfd5d9','#3b454b',px(.8));
    poly(ctx,[[c0,-12],[c0+12,-18],[t.TL,-18],[t.TL,18],[c0+12,18],[c0,12]],'#5b656b','#20282c',px(1));
    ctx.setLineDash([]);ctx.globalAlpha=1;
  }else if(TT==='thread'){
    if(!front){ctx.restore();return;}
    rect(ctx,-6,-75,10,-12,'#5b656b','#20282c',px(1));
    poly(ctx,[[0,0],[3.2,-5.5],[3.2,-12],[-3.2,-12],[-3.2,-5.5]],ins,'#5a4510',px(1));
  }else if(TT==='knurl'){
    if(!front){ctx.restore();return;}
    rect(ctx,-9,-78,9,-18,'#5b656b','#20282c',px(1));
    rrect(ctx,-5,-20,5,0,2,'#9aa3a9','#3b454b',px(.8));
    ctx.save();ctx.beginPath();ctx.rect(-5,-20,10,20);ctx.clip();ctx.strokeStyle='#4b555b';ctx.lineWidth=px(.8);
    const o=(S.angle*2)%2;for(let k=-14;k<14;k+=2){ctx.beginPath();ctx.moveTo(k+o,-20);ctx.lineTo(k+o+20,0);ctx.moveTo(k-o,0);ctx.lineTo(k-o+20,-20);ctx.stroke();}ctx.restore();
  }else if(TT==='bore'){
    const bd=boreBarD(),bl=barLen(),inside=!front;
    if(inside){ ctx.globalAlpha=0.55;ctx.setLineDash([px(4),px(3)]); }
    rect(ctx,0.5,0.6,bl,0.6+bd,'#5b656b','#20282c',px(1));
    ctx.setLineDash([]);ctx.globalAlpha=1;
    poly(ctx,[[0,0],[3.5,0.6],[3.5,4],[0.5,4]],ins,'#5a4510',px(.8));
  }
  ctx.restore();
}
function dispR(i,phase){
  const r=ST.r[i];if(r<=0)return 0;const th=ST.th[i],t2=ST.th2[i];if(th<=0&&t2<=0)return r;
  const z=i*ST.dz,u=frac(z/ST.pitch+phase);let g=th*(1-Math.abs(2*u-1));
  if(t2>0){const v=frac(z/ST.pitch+phase+ST.ph2);g=Math.max(g,t2*(1-Math.abs(2*v-1)));}return r-g;
}
export function runs(arr,cond){const out=[];let s=-1;for(let i=0;i<arr.length;i++){if(cond(i)){if(s<0)s=i;}else if(s>=0){out.push([s,i-1]);s=-1;}}if(s>=0)out.push([s,arr.length-1]);return out;}
export function drawWork(ctx,T){
  const px=T.px,st=ST,m=MAT[S.mat],dz=st.dz,R0=st.R0,ph=S.angle/(2*PI);
  // 夾持段
  ctx.fillStyle=cylGrad(ctx,-R0,R0,m.c1,m.c2);rect(ctx,-40,-R0,0,R0,ctx.fillStyle);
  const rs=runs(st.r,i=>st.r[i]>0);
  const path=new Path2D();
  for(const [a,b] of rs){
    path.moveTo(a*dz,0);
    for(let i=a;i<=b;i++) path.lineTo(i*dz,dispR(i,ph));
    path.lineTo(b*dz,0);
    for(let i=b;i>=a;i--) path.lineTo(i*dz,-dispR(i,ph+0.5));
    path.closePath();
  }
  ctx.fillStyle=cylGrad(ctx,-R0,R0,m.c1,m.c2);ctx.fill(path);
  ctx.save();ctx.clip(path);
  // 車削面（光亮）
  const g2=ctx.createLinearGradient(0,-R0,0,R0);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(0.4,'rgba(255,255,255,.55)');g2.addColorStop(0.55,'rgba(255,255,255,.75)');g2.addColorStop(1,'rgba(255,255,255,0)');
  for(const [a,b] of runs(st.cut,i=>st.cut[i]&&st.r[i]>0)){ctx.fillStyle=g2;ctx.fillRect(a*dz,-R0-2,(b-a+1)*dz,2*R0+4);}
  // 旋轉紋路
  ctx.lineWidth=px(1);
  for(let k=0;k<6;k++){const p=S.angle+k*PI/3,s=Math.sin(p),c=Math.cos(p);if(c<0.05)continue;
    ctx.strokeStyle=`rgba(255,255,255,${0.10*c})`;ctx.beginPath();
    for(const [a,b] of rs){ctx.moveTo(a*dz,st.r[a]*s);for(let i=a;i<=b;i+=4)ctx.lineTo(i*dz,st.r[i]*s);} ctx.stroke();}
  // 壓花
  ctx.strokeStyle='rgba(40,45,50,.55)';ctx.lineWidth=px(.9);
  for(const [a,b] of runs(st.kn,i=>st.kn[i]&&st.r[i]>0)){
    ctx.save();ctx.beginPath();ctx.rect(a*dz,-R0-2,(b-a+1)*dz,2*R0+4);ctx.clip();
    const o=(S.angle*R0*0.5)%2.4;ctx.beginPath();
    for(let z=a*dz-2*R0;z<b*dz+2*R0;z+=2.4){ctx.moveTo(z+o,-R0);ctx.lineTo(z+o+2*R0,R0);ctx.moveTo(z-o,R0);ctx.lineTo(z-o+2*R0,-R0);}
    ctx.stroke();ctx.restore();}
  // 振紋：斜斜的深淺條紋
  for(const [a,b] of runs(st.cm,i=>st.cm[i]>0.05&&st.r[i]>0)){
    ctx.strokeStyle=`rgba(30,35,40,${(0.45*st.cm[a]).toFixed(2)})`;ctx.lineWidth=px(1.3);ctx.save();ctx.beginPath();ctx.rect(a*dz,-R0,(b-a+1)*dz,2*R0);ctx.clip();
    const o=((ph*3%1)+1)%1*3;ctx.beginPath();for(let z=a*dz-R0-o;z<b*dz+3;z+=3){ctx.moveTo(z,-R0);ctx.lineTo(z+R0*0.6,R0);}ctx.stroke();ctx.restore();}
  // 螺紋陰影
  ctx.strokeStyle='rgba(30,35,40,.35)';ctx.lineWidth=px(.9);
  for(const [a,b] of runs(st.th,i=>st.th[i]>0.05&&st.r[i]>0)){
    const p=st.pitch,r=st.r[a],o=((ph%1)+1)%1*p;ctx.beginPath();
    for(let z=Math.floor(a*dz/p)*p-o;z<b*dz;z+=p){if(z<a*dz)continue;ctx.moveTo(z,r);ctx.lineTo(z+p*0.5,-r);}ctx.stroke();}
  ctx.restore();
  ctx.strokeStyle='rgba(30,35,40,.75)';ctx.lineWidth=px(1.1);ctx.stroke(path);
  // 內孔（隱藏線）
  ctx.setLineDash([px(5),px(3)]);ctx.strokeStyle='rgba(20,30,40,.7)';ctx.lineWidth=px(1);
  for(const [a,b] of runs(st.ri,i=>st.ri[i]>0&&st.r[i]>0)){
    ctx.beginPath();ctx.moveTo(a*dz,st.ri[a]);for(let i=a;i<=b;i++)ctx.lineTo(i*dz,st.ri[i]);
    ctx.moveTo(a*dz,-st.ri[a]);for(let i=a;i<=b;i++)ctx.lineTo(i*dz,-st.ri[i]);ctx.stroke();}
  ctx.setLineDash([]);
  // 中心線
  ctx.setLineDash([px(14),px(4),px(3),px(4)]);ctx.strokeStyle='rgba(180,40,40,.6)';ctx.lineWidth=px(.9);
  ctx.beginPath();ctx.moveTo(-50,0);ctx.lineTo(endZ()+20,0);ctx.stroke();ctx.setLineDash([]);
}
export function drawFalling(ctx,T){
  const f=S.falling,m=MAT[S.mat],dz=ST.dz,t=f.t;
  ctx.save();ctx.globalAlpha=Math.max(0,1-t/1.4);ctx.translate(f.z0+t*25,-t*t*60);
  ctx.beginPath();const n=f.r.length;ctx.moveTo(0,0);
  for(let i=0;i<n;i++)ctx.lineTo(i*dz,f.r[i]);for(let i=n-1;i>=0;i--)ctx.lineTo(i*dz,-f.r[i]);ctx.closePath();
  ctx.fillStyle=cylGrad(ctx,-ST.R0,ST.R0,m.c1,m.c2);ctx.fill();ctx.strokeStyle='#333';ctx.lineWidth=T.px(1);ctx.stroke();ctx.restore();
}
export function drawChips(ctx,T){
  const px=T.px;
  for(const c of S.chips){const a=1-c.life/c.max;ctx.globalAlpha=Math.max(0,a);
    const col=c.col;
    if(c.curl){ctx.strokeStyle=col;ctx.lineWidth=px(1.6);ctx.beginPath();ctx.arc(c.z,c.y,c.s,c.rot,c.rot+4.2);ctx.stroke();}
    else{ctx.fillStyle=col;ctx.fillRect(c.z,c.y,c.s*0.6,c.s*0.6);} }
  ctx.globalAlpha=1;
}
