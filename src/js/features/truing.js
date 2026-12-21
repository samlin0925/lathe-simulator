/**
 * Four-jaw chuck truing with a dial indicator: turn the chuck by hand, read the dial, adjust the jaws.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {PI} from '../core/math.js';
import {S} from '../sim/state.js';
import {ST} from '../sim/workpiece.js';
import {spinning} from '../sim/cutting.js';
import {FJ,FJ_TOL,fjAdjust,fjAng,fjJawOff,fjRead,fjRunout} from '../sim/fourjaw.js';
import {R3,rebuildJaws} from '../render/three/machine.js';
import {wake3D} from '../render/three/power.js';
import {log,msg,updNext} from '../ui/notify.js';
import {openModal} from '../ui/dialogs.js';
/* ---------- 四爪夾頭找正（百分表）----------
   百分表測頭壓在工件外徑正上方；用滑桿或按鈕用手轉動夾頭，看讀值。轉到某一爪朝上時讀值最大，表示工件偏向那一爪：
   鎖緊那一爪（對面放鬆）調整讀值差的一半。seen：歸零或調整後已轉過的 8 個扇區（要轉滿一圈才算量過跳動）。 */
let seen=0;
const tjX=()=>Math.min(25,30/Math.max(0.01,Math.hypot(...FJ.e)));   // 示意圖的偏心放大倍數（偏心很大時縮小，工件才不會畫到夾頭外）
export function openTrue(){
  if(!FJ.on){msg('目前裝的是三爪自動定心夾頭，不需要找正。','info');return;}
  if(S.running||spinning()||Math.abs(S.rpm)>1){msg('找正要停車、用手轉動夾頭：請先停止主軸（等主軸完全停止）。','warn');return;}
  trueReset();trueDraw();openModal('#mTrue');
}
function trueReset(){const r=fjRead(S.angle);FJ.lo=FJ.hi=r;seen=0;mark();}
function mark(){const a=((S.angle%(2*PI))+2*PI)%(2*PI);seen|=1<<Math.floor(a/(PI/4));const r=fjRead(S.angle);FJ.lo=Math.min(FJ.lo,r);FJ.hi=Math.max(FJ.hi,r);}
function turn(rad){S.angle=rad;mark();wake3D();trueDraw();}
function trueDraw(){
  const phi=S.angle,r=fjRead(phi),deg=Math.round(((phi*180/PI)%360+360)%360);
  $('#tjAng').value=deg;
  // 夾頭正視圖（從尾座看），百分表在上方
  const P=(ang,R)=>[Math.sin(ang-phi)*R,-Math.cos(ang-phi)*R];
  const ey=FJ.e[0]*Math.cos(phi)+FJ.e[1]*Math.sin(phi),ez=-FJ.e[0]*Math.sin(phi)+FJ.e[1]*Math.cos(phi);
  const TJ_X=tjX(),cx=ez*TJ_X,cy=-ey*TJ_X,Rw=42;
  let s=`<circle r="98" fill="#c9ced2" stroke="#8d969c"/><circle r="12" fill="#8d969c"/>`;
  for(let k=0;k<4;k++){const a=fjAng(k),[x,y]=P(a,Rw+fjJawOff(k)*TJ_X+14),rot=(a-phi)*180/PI,on=k===FJ.sel;
    s+=`<g data-k="${k}" style="cursor:pointer" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})"><rect x="-11" y="-14" width="22" height="34" rx="3" fill="${on?'#e0a43a':'#6c757b'}" stroke="${on?'#a8720f':'#3c454b'}" stroke-width="2"/>`
      +`<text y="9" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" transform="rotate(${(-rot).toFixed(1)})">${k+1}</text></g>`;}
  s+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Rw}" fill="#d9dde0" stroke="#5b646a" stroke-width="2"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.5" fill="#c0392b"/><path d="M-5 0h10M0 -5v10" stroke="#1d6fb8" stroke-width="1.5"/>`;
  const ty=cy-Math.sqrt(Math.max(0,Rw*Rw-cx*cx));
  s+=`<rect x="-4" y="-108" width="8" height="${(ty+108).toFixed(1)}" fill="#1d6fb8"/><rect x="-14" y="-110" width="28" height="8" rx="2" fill="#1d6fb8"/>`;
  $('#tjChuck').innerHTML=s;
  // 百分表：一圈 100 格、每格 0.01 mm
  let d=`<circle r="92" fill="#fff" stroke="#1d6fb8" stroke-width="6"/>`;
  for(let i=0;i<100;i++){const a=i*PI/50,l=i%10?6:12;d+=`<line x1="${(Math.sin(a)*84).toFixed(1)}" y1="${(-Math.cos(a)*84).toFixed(1)}" x2="${(Math.sin(a)*(84-l)).toFixed(1)}" y2="${(-Math.cos(a)*(84-l)).toFixed(1)}" stroke="#333" stroke-width="${i%10?1:2}"/>`;}
  for(let i=0;i<10;i++){const a=i*PI/5;d+=`<text x="${(Math.sin(a)*62).toFixed(1)}" y="${(-Math.cos(a)*62+5).toFixed(1)}" text-anchor="middle" font-size="13" fill="#333">${i*10}</text>`;}
  const na=r/1*2*PI;
  d+=`<line x1="0" y1="0" x2="${(Math.sin(na)*76).toFixed(1)}" y2="${(-Math.cos(na)*76).toFixed(1)}" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><circle r="6" fill="#c0392b"/><text y="34" text-anchor="middle" font-size="11" fill="#777">0.01 mm</text>`;
  $('#tjDial').innerHTML=d;
  const full=seen===255,sw=FJ.hi-FJ.lo;
  $('#tjRead').innerHTML=`轉角 ${deg}°｜讀值 <b>${r>=0?'+':''}${r.toFixed(2)}</b> mm｜歸零後最大 ${FJ.hi.toFixed(2)}、最小 ${FJ.lo.toFixed(2)}｜擺動 <b>${sw.toFixed(2)}</b> mm${full?'（已轉滿一圈）':'（還沒轉滿一圈）'}`;
  $('#tjSel').textContent=`第 ${FJ.sel+1} 爪`;
}
export function trueBind(){
  $('#tjAng').oninput=e=>turn(+e.target.value*PI/180);
  $('#tjChuck').onclick=e=>{const g=e.target.closest('[data-k]');if(!g)return;FJ.sel=+g.dataset.k;trueDraw();};
  $('#mTrue').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.j!=null)turn(fjAng(+b.dataset.j));
    else if(b.id==='tjZero'){FJ.z0+=fjRead(S.angle);trueReset();trueDraw();}
    else if(b.id==='tjIn'||b.id==='tjOut'){
      const st=+$('#tjStep').value;fjAdjust(FJ.sel,b.id==='tjIn'?st:-st);
      if(R3)rebuildJaws();wake3D();trueReset();trueDraw();
      log(`第 ${FJ.sel+1} 爪${b.id==='tjIn'?'鎖緊':'放鬆'} ${st} mm（對面的爪${b.id==='tjIn'?'先放鬆':'跟著鎖緊'}）`,'info');}
    else if(b.id==='tjDone'){
      const tir=fjRunout();
      if(seen!==255){msg('先把夾頭轉滿一圈，看百分表擺動多少，才知道找正了沒有。','warn');return;}
      if(tir>=FJ_TOL){msg(`還沒找正：轉一圈指針擺動約 ${(FJ.hi-FJ.lo).toFixed(2)} mm，要小於 ${FJ_TOL} mm（2 格）。`,'warn');return;}
      FJ.done=true;S.grip=100;$('#mTrue').classList.remove('on');updNext();
      log(`四爪夾頭找正完成：跳動 ${tir.toFixed(3)} mm，四爪已均勻鎖緊`,'ok');
      msg(`找正完成！跳動 ${tir.toFixed(3)} mm（小於 ${FJ_TOL} mm），四支爪已均勻鎖緊。記得取下夾頭扳手再開車。`,'ok');}
  });
}
/* 夾頭選單、下一步提示用的說明 */
export function trueText(){return FJ.done||fjRunout()<FJ_TOL?'百分表找正｜已找正':`百分表找正（跳動約 ${fjRunout().toFixed(2)} mm）`;}
export function trueNeeded(){return FJ.on&&fjRunout()>=FJ_TOL&&endZ0();}
function endZ0(){return ST&&ST.r.some(v=>v>0);}
