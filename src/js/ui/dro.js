/**
 * Digital readout (DRO).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {PI,clamp} from '../core/math.js';
import {S} from '../sim/state.js';
import {ST} from '../sim/workpiece.js';
import {R3} from '../render/three/machine.js';
import {msg} from './notify.js';
import {beep} from '../audio/audio.js';
import {isTailOp,tailTool} from '../sim/tailstock.js';
/* ---------- 數位顯示器 DRO ---------- */
export const DROBTN=[['x0','X0'],['z0','Z0'],['abs','ABS/INC'],['rd','R / D'],['unit','mm/in']].map(([k,t],i)=>({k,t,x:30+i*144,y:420,w:132,h:88}));
export function droVals(){
  const d=S.dro,k=d.inch?1/25.4:1,dp=d.inch?4:3,p=carPos();
  const xd=2*p.x-(d.inc?d.x0:0),zv=p.z-(d.inc?d.z0:ST.L0);
  return {x:((d.diam?xd:xd/2)*k).toFixed(dp),z:(zv*k).toFixed(dp),u:d.inch?'inch':'mm'};
}
/* DRO 光學尺讀的是往復台上的刀尖：鑽孔時往復台停在 S.park */
const carPos=()=>isTailOp()?S.park:{z:S.tz,x:S.tx};
export function droKey(k){
  const d=S.dro,p=carPos(),abs=!d.inc;beep();   // 從 ABS 開始歸零時，另一軸維持絕對座標；已經在 INC 時，另一軸的歸零要保留
  if(k==='x0'){d.inc=true;d.x0=2*p.x;d.xset=true;if(abs)d.z0=ST.L0;msg('DRO：X 已歸零（增量座標）。','info');}
  else if(k==='z0'){d.inc=true;d.z0=p.z;d.zset=true;if(abs)d.x0=0;msg('DRO：Z 已歸零（增量座標）。','info');}
  else if(k==='abs'){d.inc=!d.inc;if(!d.inc){d.zset=false;}msg(d.inc?'DRO：增量座標（INC）':'DRO：絕對座標（ABS），X 為刀尖直徑，Z 以原端面為 0。','info');}
  else if(k==='rd'){d.diam=!d.diam;}
  else if(k==='unit'){d.inch=!d.inch;}
  else if(k==='xset'){const v=parseFloat($('#droIn').value);if(!Number.isFinite(v)){msg('請先輸入量得的直徑值。','warn');return;}
    d.inc=true;d.xset=true;if(abs)d.z0=ST.L0;d.x0=2*p.x-(d.diam?v:2*v)*(d.inch?25.4:1);msg(`DRO：已將目前刀尖位置設為 X ${v}（對刀完成）。`,'ok');}
  R3&&(R3.droKey='');
}
export function drawDRO(){
  if(!R3)return;
  const v=droVals(),rpm=Math.round(Math.abs(S.rpm)),i=clamp(Math.round(S.tz/ST.dz),0,ST.n-1),D=isTailOp()?tailTool().D:ST.r[i]>0?2*Math.min(ST.r[i],Math.max(S.tx,0)):0,Vc=PI*D*Math.abs(S.rpm)/1000;
  const key=[v.x,v.z,rpm,Vc.toFixed(0),S.dro.inc,S.dro.diam,S.dro.inch,S.power,S.estop].join('|');
  if(key===R3.droKey)return;R3.droKey=key;
  const g=R3.droCv.getContext('2d'),W=768,H=532;
  g.fillStyle='#24292d';g.fillRect(0,0,W,H);
  g.fillStyle='#0a130e';g.beginPath();g.roundRect(24,20,W-48,380,14);g.fill();
  const on=S.power&&!S.estop;
  g.font='bold 22px IBM Plex Mono,monospace';g.fillStyle='#8a969c';g.textAlign='right';g.fillText('DRO  2-AXIS',W-40,H-8);
  if(on){
    const row=(lab,val,y,col)=>{g.textAlign='left';g.font='bold 64px IBM Plex Mono,monospace';g.fillStyle='#ffb43a';g.fillText(lab,52,y);
      g.font='bold 104px IBM Plex Mono,monospace';g.textAlign='right';g.shadowColor=col;g.shadowBlur=18;g.fillStyle=col;g.fillText(val,W-60,y+6);g.shadowBlur=0;};
    row(S.dro.diam?'XØ':'XR',v.x,150,'#5dff8f');
    row('Z',v.z,285,'#5dff8f');
    g.textAlign='left';g.font='bold 30px IBM Plex Mono,monospace';g.fillStyle='#7fd9ff';
    g.fillText(`S ${String(rpm).padStart(4,' ')} rpm   V ${Vc.toFixed(0).padStart(3,' ')} m/min`,52,362);
    g.textAlign='right';g.fillStyle='#ffb43a';g.fillText(`${S.dro.inc?'INC':'ABS'} ${S.dro.diam?'DIA':'RAD'} ${v.u}`,W-52,362);
  }else{g.textAlign='center';g.font='bold 30px Noto Sans TC,sans-serif';g.fillStyle='#33433a';g.fillText(S.estop?'緊急停止中':'電源關閉',W/2,220);}
  DROBTN.forEach(b=>{const act=(b.k==='abs'&&S.dro.inc)||(b.k==='rd'&&!S.dro.diam)||(b.k==='unit'&&S.dro.inch);
    g.fillStyle=act?'#3f8f62':'#c9cfd3';g.beginPath();g.roundRect(b.x,b.y,b.w,b.h-12,12);g.fill();
    g.fillStyle=act?'#fff':'#1d2328';g.font='bold 30px IBM Plex Mono,monospace';g.textAlign='center';g.fillText(b.t,b.x+b.w/2,b.y+48);});
  R3.droTex.needsUpdate=true;
}
