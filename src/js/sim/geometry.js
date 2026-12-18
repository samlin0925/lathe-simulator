/**
 * Tool geometry helpers.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {T} from '../i18n/i18n.js';
import {clamp} from '../core/math.js';
import {S} from './state.js';
import {ST,barLen,endZ,minRiIn,toolType} from './workpiece.js';
import {carZ,crossX} from './compound.js';
import {isTailOp} from './tailstock.js';
/* ---------- 幾何 ---------- */
export function geom(){
  const tl=isTailOp(),T=tl?'turn':toolType(),bz=tl?S.park.z:carZ(),bx=tl?S.park.x:crossX();let az,ay;   // 鑽孔時往復台（外徑車刀）停在 S.park
  if(T==='bore'){const bd=boreBarD();az=bz+barLen()+25;ay=-bx+0.6+bd/2;}
  else if(T==='turn'||T==='profile'||T==='chamfer'){az=bz+9;ay=-bx-72;}
  else if(T==='part'||T==='radius'){az=bz+7;ay=-bx-72;}
  else if(T==='thread'){az=bz+2;ay=-bx-72;}
  else {az=bz;ay=-bx-76;}
  const tsZ=tl?S.tsz:S.tail?ST.L0+42:Math.max(420,az+150);
  return {az,ay,tsZ,nz:S.tz+34,ny:-S.tx-30,tipZ:tl?S.park.z:S.tz,tipX:tl?S.park.x:S.tx};   // tipZ／tipX：刀座上車刀的刀尖
}
export function boreBarD(){return clamp((minRiIn(0,endZ())||5)*1.1,5,18);}
export function compAngle(){return S.op==='taper'?S.taper:S.op==='thread'?29.5:0;}
