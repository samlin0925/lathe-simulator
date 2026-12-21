/**
 * Workpiece profile (radius per slice), new stock, pre-drilling, tool homing.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {clamp} from '../core/math.js';
import {MAT,OPS} from '../data/catalog.js';
import {S} from './state.js';
import {abortProg} from './programs.js';
import {R3,rebuildJaws} from '../render/three/machine.js';
import {log} from '../ui/notify.js';
import {syncManualUI} from '../ui/controls.js';
import {TASK} from '../features/tasks.js';
import {isTailOp,tailHome} from './tailstock.js';
import {recReset} from '../features/gallery.js';
import {GRIP_HAND} from './grip.js';
import {FJ,fjLoad} from './fourjaw.js';
import {whirlReset} from './whirl.js';
import {nestReset} from './nest.js';
import {heatReset} from './thermal.js';
import {centreReset} from './centre.js';
export let ST=null;

/* ---------- 工件 ---------- */
export function newStock(silent){
  const dz=0.25,L=S.L,R=S.D/2,n=Math.round(L/dz)+1;
  ST={dz,n,L0:L,R0:R,r:new Float32Array(n).fill(R),ri:new Float32Array(n),th:new Float32Array(n),
      kn:new Uint8Array(n),cut:new Uint8Array(n),cutIn:new Uint8Array(n),pitch:S.pitch,
      th2:new Float32Array(n),ph2:0,thPsi:null,thBad:false,ra:new Float32Array(n),rai:new Float32Array(n),cm:new Float32Array(n),sx:new Float32Array(n).fill(1e9)};   // cm：振紋深淺 0～1（chatter.js，畫面用）；sx：這一格最後一次車削時的刀尖半徑（cutting.js 的讓刀用）；ra／rai：外徑／內孔最後一刀留下的粗糙度（µm），ra 0 = 未車削的黑皮
  if(TASK) TASK.piece=null;
  if(S.op==='bore') predrill(true);
  abortProg();S.autoFeed=0;S.halfNut=S.hnWait=false;S.cutTime=0;S.passes=0;S.falling=null;S.chips=[];S.chipT=20;
  S.grip=(S.demo||TASK)?100:GRIP_HAND;
  if(S.demo||TASK){FJ.on=false;S.rear=0;}whirlReset();nestReset();heatReset();centreReset();if(FJ.on)fjLoad();   // 四爪夾頭：新料偏心，要用百分表找正（DEMO 與任務用三爪）   // 新料只用手轉緊，要用扳手鎖緊；DEMO 與任務視為已鎖緊
  homeTool();syncManualUI();ST.dirty=true;recReset();S.dro.x0=0;S.dro.z0=ST.L0;S.dro.inc=false;
  if(typeof R3!=='undefined'&&R3){rebuildJaws();R3.chips=[];R3.pieces.forEach(p=>R3.pieceGroup.remove(p.mesh));R3.pieces=[];R3.toolKey='';}
  if(!silent) log(`重新裝夾：${MAT[S.mat].name}，Ø${S.D} × 伸出 ${S.L} mm${FJ.on?'（四爪夾頭）':''}`,'info');
}
export function predrill(silent){
  const hr=Math.max(4,Math.round(ST.R0*0.4));let did=false;
  for(let i=0;i<ST.n;i++) if(ST.r[i]>hr+2 && ST.ri[i]<=0){ST.ri[i]=hr;ST.rai[i]=6.3;did=true;}
  if(did) ST.dirty=true;
  if(did&&!silent) log(`已先以鑽頭預鑽 Ø${hr*2} mm 貫穿孔（尾座鑽孔）`,'info');
  return did;
}
export function endZ(){for(let i=ST.n-1;i>=0;i--) if(ST.r[i]>0) return i*ST.dz;return 0;}
export function maxR(){let m=0;for(let i=0;i<ST.n;i++) if(ST.r[i]>m)m=ST.r[i];return m;}
export function maxRin(z0,z1){let m=0;const a=Math.max(0,Math.floor(z0/ST.dz)),b=Math.min(ST.n-1,Math.ceil(z1/ST.dz));for(let i=a;i<=b;i++) if(ST.r[i]>m)m=ST.r[i];return m;}
export function maxRiIn(z0,z1){let m=0;const a=Math.max(0,Math.floor(z0/ST.dz)),b=Math.min(ST.n-1,Math.ceil(z1/ST.dz));for(let i=a;i<=b;i++) if(ST.r[i]>0&&ST.ri[i]>m)m=ST.ri[i];return m;}
export function minRiIn(z0,z1){let m=1e9;const a=Math.max(0,Math.floor(z0/ST.dz)),b=Math.min(ST.n-1,Math.ceil(z1/ST.dz));for(let i=a;i<=b;i++) if(ST.r[i]>0)m=Math.min(m,ST.ri[i]);return m===1e9?0:m;}
export function minRin(z0,z1){let m=1e9;const a=Math.max(0,Math.floor(z0/ST.dz)),b=Math.min(ST.n-1,Math.ceil(z1/ST.dz));for(let i=a;i<=b;i++) if(ST.r[i]>0)m=Math.min(m,ST.r[i]);return m===1e9?0:m;}
export const toolType=()=>OPS[S.op].tool;
export function barLen(){return clamp(0.65*ST.L0+25,45,190);}
export function homeTool(){
  if(isTailOp()){tailHome();return;}
  const e=endZ(),R=maxR()||S.D/2;S.cu=0;S.gap.c=0;
  if(toolType()==='bore'){S.tz=e+12;S.tx=Math.max(0.6,(minRiIn(0,e)||4)-1.5);}
  else{S.tz=e+12;S.tx=Math.max(R+10,S.tail?30:0);}
}
