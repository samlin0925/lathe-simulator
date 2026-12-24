/**
 * Gamepad control (standard mapping) with rumble feedback.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {S} from '../sim/state.js';
import {toolType} from '../sim/workpiece.js';
import {isTailOp} from '../sim/tailstock.js';
import {CHT} from '../sim/chatter.js';
import {startPause} from '../sim/programs.js';
import {log,msg} from '../ui/notify.js';
import {estop,jog,jogC,measure,updToolbar} from '../ui/controls.js';
import {nextCam} from '../render/three/camera.js';
import {wake3D} from '../render/three/power.js';
import {HAP,rumble} from './haptics.js';
/* ---------- 遊戲手把 ----------
   每幀由 loop.js 呼叫 padPoll(dt)。手輪一律走 jog／jogC（含背隙、刻度環、DRO），不直接改 S.tx、S.tz。
   倍率 ×1／×10／×100：十字鍵一格 0.01／0.1／1 mm（橫向是直徑），搖桿推到底每秒 0.5／5／50 mm。 */
const PAD={idx:null,mult:1,prev:[],hold:{},act:{},tick:{z:0,x:0,c:0},tickAt:0,cutAt:0,told:false};
const PAD_DZ=0.15,PAD_MULTS=[1,10,100];
function padAxis(v){const a=Math.abs(v);if(a<PAD_DZ)return 0;const u=(a-PAD_DZ)/(1-PAD_DZ);return Math.sign(v)*u*u;}   // 死區 0.15，平方曲線方便微調
function padFind(){
  const L=navigator.getGamepads?navigator.getGamepads():[];
  if(PAD.idx!=null&&L[PAD.idx]&&L[PAD.idx].connected)return L[PAD.idx];
  for(const g of L)if(g&&g.connected&&g.mapping==='standard'){padUse(g);return g;}
  for(const g of L)if(g&&g.connected){padUse(g);return g;}
  PAD.idx=HAP.pad=null;return null;
}
function padUse(g){
  PAD.idx=HAP.pad=g.index;PAD.prev=g.buttons.map(b=>b.pressed);
  if(PAD.told)return;PAD.told=true;
  msg('偵測到遊戲手把：左搖桿＝縱向手輪、右搖桿＝橫向手輪、十字鍵微調一格、LB／RB＝複式刀座、LT／RT＝倍率、A＝自動車一刀、B＝緊急停止、X＝量測、Y＝零件標示、按下右搖桿＝換視角。','info');
  log(`手把：${g.id}`,'info');
}
/* 手輪不能轉的情況（自動加工中、半螺帽嚙合、鑽孔時的橫向與複式刀座）：只在剛推動時呼叫一次，讓 jog 顯示原因，不要每幀洗訊息 */
function padBlocked(ax){
  if(S.running)return true;
  if(ax==='z')return S.halfNut;
  return isTailOp();
}
function padMove(ax,d){
  if(!d)return;
  if(ax==='z')jog(0,d);
  else if(ax==='x')jog(d/2*(toolType()==='bore'?-1:1),0);   // d 是直徑，往中心（進刀）為負；搪孔刀方向相反
  else jogC(d);
}
function padTick(ax,d,unit){   // 刻度轉過一格：極短輕震
  const t=PAD.tick,n=Math.floor((t[ax]+Math.abs(d))/unit);t[ax]=(t[ax]+Math.abs(d))%unit;
  const now=performance.now();if(n>0&&now>PAD.tickAt&&now>HAP.busy){PAD.tickAt=now+45;rumble(0,0.12,22);}
}
function padAnalog(ax,v,dt){
  const on=v!==0,was=PAD.act[ax];PAD.act[ax]=on;
  if(!on)return;
  if(padBlocked(ax)){if(!was)padMove(ax,Math.sign(v)*0.01);return;}
  const d=v*0.5*PAD.mult*dt;padMove(ax,d);padTick(ax,d,ax==='z'?1:0.1);
}
function padRepeat(key,pressed,fire){   // 按一下走一格；按住 0.3 秒後每 0.08 秒重複
  const now=performance.now(),h=PAD.hold;
  if(!pressed){delete h[key];return;}
  if(h[key]==null){h[key]=now+300;fire(true);return;}
  if(now>=h[key]){h[key]=now+80;fire(false);}
}
function padStep(ax,sgn,first){
  const st=0.01*PAD.mult;
  if(padBlocked(ax)&&!first)return;   // 擋住時只在第一下顯示原因
  padMove(ax,sgn*st);if(HAP.on&&performance.now()>HAP.busy)rumble(0,0.15,25);
}
function padMult(dir){
  const i=Math.max(0,Math.min(PAD_MULTS.length-1,PAD_MULTS.indexOf(PAD.mult)+dir));PAD.mult=PAD_MULTS[i];
  const st=(0.01*PAD.mult).toFixed(2),sp=0.5*PAD.mult;
  msg(`手把倍率 ×${PAD.mult}：十字鍵一格 ${st} mm，搖桿最快 ${sp} mm/s`,'info');
}
export function padPoll(dt){
  if(!navigator.getGamepads)return;
  const gp=padFind();if(!gp)return;
  const B=gp.buttons.map(b=>b.pressed||b.value>0.5),P=PAD.prev,down=i=>B[i]&&!P[i];PAD.prev=B;
  if(S.view!=='sim'||document.querySelector('.modal.on'))return;
  const ax=gp.axes;
  if(B.some(b=>b)||ax.some(v=>Math.abs(v)>=PAD_DZ))wake3D(300);   // 手把沒有 DOM 事件，不會自動喚醒省電繪圖：有操作就重繪，否則模型約 1 秒才跳一次
  padAnalog('z',padAxis(ax[0]||0),dt);
  padAnalog('x',padAxis(ax[3]||0),dt);   // 右搖桿往上（負值）＝進刀
  padRepeat('z-',B[14],f=>padStep('z',-1,f));padRepeat('z+',B[15],f=>padStep('z',1,f));
  padRepeat('x-',B[12],f=>padStep('x',-1,f));padRepeat('x+',B[13],f=>padStep('x',1,f));
  padRepeat('c-',B[4],f=>padStep('c',-1,f));padRepeat('c+',B[5],f=>padStep('c',1,f));
  if(down(6))padMult(-1);if(down(7))padMult(1);
  if(down(0))startPause();
  if(down(1))estop();
  if(down(2))measure();
  if(down(11))nextCam();
  if(down(3)){S.labels=!S.labels;updToolbar();}
  /* 切削中依切削量輕震（weak 0.05～0.4） */
  const now=performance.now();
  if(HAP.on&&S.cutRate>0.3&&now>=PAD.cutAt&&now>HAP.busy){PAD.cutAt=now+100;
    const cr=Math.min(1,Math.sqrt(S.cutRate/25));rumble(0.6*CHT.amp,Math.max(0.05+0.35*cr,0.9*CHT.amp),120);}   // 顫振：兩顆馬達一起震
}
addEventListener('gamepadconnected',e=>{if(PAD.idx==null)padUse(e.gamepad);});
addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===PAD.idx){PAD.idx=HAP.pad=null;msg('遊戲手把已中斷連線。','info');}});
