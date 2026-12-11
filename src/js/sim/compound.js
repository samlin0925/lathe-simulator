/**
 * Compound rest direction and handwheel positions.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {S} from './state.js';
/* ---------- 複式刀座方向 ----------
   u = 複式刀座手輪順時針（進）時刀尖的移動方向 (dz, dx)；rot = 3D 模型偏轉角（弧度） */
export function compDir(){
  if(S.op==='taper'){const a=S.taper*PI/180;return {uz:-Math.cos(a),ux:Math.sin(a),rot:a};}
  if(S.op==='thread'){const a=29.5*PI/180;return {uz:-Math.sin(a),ux:-Math.cos(a),rot:a-PI/2};}
  return {uz:-1,ux:0,rot:0};
}
export function carZ(){return S.tz-S.cu*compDir().uz;}   // 往復台位置（不含複式刀座）
export function crossX(){return S.tx-S.cu*compDir().ux;} // 橫向滑台位置（不含複式刀座）
/* 手輪位置 = 滑台位置 + 背隙間隙（刻度環讀的是手輪，DRO 光學尺讀的是滑台） */
export function hwPos(ax){return (ax==='z'?carZ():ax==='x'?crossX():S.cu)+S.gap[ax];}
