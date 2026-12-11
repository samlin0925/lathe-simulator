/**
 * Power-saving rendering: redraw only on change, adaptive resolution.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {S} from '../../sim/state.js';
import {ST} from '../../sim/workpiece.js';
import {R3} from './machine.js';
import {sync3D} from './workpiece-mesh.js';
import {resize3D} from './camera.js';
import {updLabels} from '../../ui/labels.js';
import {FOCUS} from '../../ui/cockpit.js';
import {ACC} from '../../sim/accident.js';
/* ---------- 省電繪圖：畫面沒有變化時不重繪 3D，並依效能調整解析度 ---------- */
const PX_MAX=2.4e6;          // 3D 畫布最多約 240 萬像素（避免平板、高解析螢幕負擔過重）
let R3q=1,R3wake=0,R3last=0,R3ema=16,R3slow=0;
export function pixRatio(w,h){const d=window.devicePixelRatio||1;
  return Math.round(Math.max(Math.min(d,1)*0.7,Math.min(2,d,Math.sqrt(PX_MAX/(w*h)))*R3q)*100)/100;}
export function wake3D(ms=1500){R3wake=Math.max(R3wake,performance.now()+ms);}
['pointerdown','pointerup','wheel','keydown','keyup','touchstart','resize','orientationchange'].forEach(e=>addEventListener(e,()=>wake3D(),{passive:true,capture:true}));
addEventListener('pointermove',e=>{if(e.buttons||e.target.closest?.('#stage'))wake3D();},{passive:true,capture:true});   // 只在 3D 畫面上移動或拖曳時才喚醒
export function need3D(now){
  if(now-R3last<15)return false;                       // 高更新率螢幕最多約 60 fps
  if(!R3){R3last=now;return true;}                     // 無 WebGL：仍需更新 2D 放大圖
  const moved=R3.follow||R3.ctl.update();              // 跟隨刀尖時由 render3D 更新控制器
  return moved||now<R3wake||now-R3last>1000||Math.abs(S.rpm)>0.01||S.running||S.halfNut||S.hnWait||S.autoFeed||ST.dirty||FOCUS||
    (S.coolant&&S.power&&!S.estop)||R3.cool.length>0||R3.chips.some(c=>!c.rest)||R3.pieces.some(p=>!p.rest)||ACC.fx.length>0;
}
export function perf3D(now){                                  // 連續繪圖時偵測過慢 → 降低解析度
  const gap=now-R3last;R3last=now;if(!R3)return;
  if(gap>100)return;
  R3ema+=(gap-R3ema)*0.05;                             // 平均每格時間（ms）
  if(R3ema>25&&R3q>0.55){if((R3slow+=gap)>2000){R3q*=0.8;R3slow=0;R3ema=20;}}else R3slow=0;
}
export function render3D(){
  if(!R3)return;
  resize3D();sync3D();
  if(R3.follow) R3.ctl.update();
  {const t=performance.now();if(t-(R3.shT||0)>66){R3.shT=t;R3.renderer.shadowMap.needsUpdate=true;}}  // 陰影最多每秒更新約 15 次
  R3.renderer.render(R3.scene,R3.cam);
  updLabels();
}
