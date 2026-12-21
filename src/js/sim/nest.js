/**
 * Long stringy chips: they grow when a ductile material is cut with a small power feed, and must be cleared with a hook.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {PI} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from './state.js';
import {toolType} from './workpiece.js';
import {WEAR} from './toolwear.js';
import {ACC,accidentMode,triggerAccident} from './accident.js';
import {hazTip} from './hazard.js';
import {log,msg} from '../ui/notify.js';
/* ---------- 長切屑（簡化模型）----------
   鋼、鋁、純銅等延性材料，進給量小時切屑又薄又軟，不會自己斷，連成一長條。0.2 mm/rev 以上視為會斷屑（教學用的概略分界）。
   len：纏在刀座和工件旁的長切屑長度 m；切屑比切削路徑短，約 0.4 倍 */
export const NEST={len:0};
const F_LONG=0.15,NEST_TIP=15,NEST_BAD=40,NEST_MAX=120;
export function nestReset(){NEST.len=0;}
export const nestOn=()=>NEST.len>=NEST_TIP;
/* 切屑團刮傷工件：表面粗糙度乘上的倍數 */
export const nestRa=()=>NEST.len>=NEST_BAD?1.5:1;
/* 每幀更新；只算自動進給（手搖進給忽大忽小，切屑容易斷） */
export function nestStep(sdt){
  if(S.lesson||S.demo||ACC.busy||WEAR.cut<=0||!(S.running||S.autoFeed)||!MAT[S.mat].curl||S.f>F_LONG||ACC.broken)return;
  if(!['turn','profile','bore'].includes(toolType()))return;
  NEST.len=Math.min(NEST_MAX,NEST.len+2*PI*Math.max(WEAR.x,1)/1000*Math.abs(S.rpm)/60*sdt*0.4);
  if(NEST.len>=NEST_BAD)hazTip('nest',`長切屑已經纏成一團（約 ${Math.round(NEST.len)} m），會刮傷工件，也會勾住手套和袖口。退刀、停主軸，再用鉤子清掉，絕對不要用手拉！`,'danger');
  else if(nestOn())hazTip('nest','切屑沒有斷，越積越長。把進給量加大到 0.2 mm/rev 以上，切屑比較容易折斷；要清除時先停主軸，用鉤子勾。');
}
/* 清長切屑：how = 'hook' 用鉤子、'hand' 用手拉 */
export function nestClear(how){
  if(!nestOn()){msg('目前沒有纏在一起的長切屑。','info');return;}
  if(Math.abs(S.rpm)>20){
    if(accidentMode()){triggerAccident('snarl',how==='hand'?'主軸還在轉就用手拉切屑，切屑勾住手套，連手套一起捲進去了！':'主軸還在轉就用鉤子勾切屑，鉤子被切屑扯走甩飛了！',{how});return;}
    msg('主軸還在轉，不可以清切屑！先停主軸，等工件完全停下來。','danger');return;}
  if(how==='hand'){msg('停了車也不能徒手抓：長切屑的邊緣像刀片，又燙又利，戴手套也會被割穿。請用鉤子。','danger');return;}
  nestReset();log('用鉤子清掉長切屑','ok');msg('長切屑清乾淨了。加大進給量，切屑比較容易自己折斷。','ok');
}
