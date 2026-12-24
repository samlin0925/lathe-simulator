/**
 * Direct manipulation: picking, dragging handwheels, clicking levers.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {centreOn,centreWheel} from '../sim/centre.js';
import * as THREE from 'three';
import {$} from '../core/dom.js';
import {PI} from '../core/math.js';
import {FEEDS,OPS,PITCHES,SPEEDS} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {toolType} from '../sim/workpiece.js';
import {spinning} from '../sim/cutting.js';
import {alignA,tdRule} from '../sim/thread-dial.js';
import {compAngle} from '../sim/geometry.js';
import {IA} from '../render/three/builders.js';
import {R3} from '../render/three/machine.js';
import {msg} from '../ui/notify.js';
import {estop,gripLoosen,gripTighten,jog,jogC,measure,setOp,setSpindle,syncManualUI,updToolbar} from '../ui/controls.js';
import {updReadouts} from '../ui/readouts.js';
import {DROBTN,droKey} from '../ui/dro.js';
import {clunk,wheelTick} from '../audio/audio.js';
import {TW,isTailOp} from '../sim/tailstock.js';
import {FJ} from '../sim/fourjaw.js';
import {openTrue,trueText} from '../features/truing.js';
import {rearRpm} from '../sim/whirl.js';
import {nestClear} from '../sim/nest.js';
import {accidentMode,feedDead,triggerAccident} from '../sim/accident.js';
/* ---------- 直接操作：滑鼠點擊與拖曳 ---------- */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
let HOVER=null,DRAG=null,LASTHIT=null,MISS=null;
export const PICK={n:0,at:{},intercept:null,onMiss:null,care:false};   // care：收工保養的步驟中，切屑盤、床軌、導螺桿才可以點；最近點到的 3D 零件（教學課程用來判斷「點一下○○」）；intercept(id) 回傳 true 就不執行該零件的動作，onMiss() 點到空白處
function pickIA(e){
  const cv=R3.renderer.domElement,r=cv.getBoundingClientRect();
  ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(ptr,R3.cam);
  const hits=ray.intersectObjects(IA,true);
  for(const h of hits){let o=h.object;while(o&&!o.userData.ia)o=o.parent;if(o&&o.visible!==false&&isVisible(o)&&(PICK.care||!o.userData.ia.care)){LASTHIT=h;return o;}}
  return null;
}
function isVisible(o){while(o){if(o.visible===false)return false;o=o.parent;}return true;}
function setHover(o){
  if(HOVER===o)return;
  if(HOVER)HOVER.traverse(m=>{if(m.isMesh&&m.userData.om){m.material=m.userData.om;delete m.userData.om;}});
  HOVER=o;
  if(o)o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&!(o.userData.ia.id==='work')&&!(o.userData.ia.id==='chuck'&&m.parent===R3.workG)){m.userData.om=m.material;const c=m.material.clone();if(c.emissive){c.emissive=new THREE.Color('#3b7bd1');c.emissiveIntensity=0.35;}m.material=c;}});
}
function wheelCenterScreen(o){const v=new THREE.Vector3();o.getWorldPosition(v);v.project(R3.cam);const r=R3.renderer.domElement.getBoundingClientRect();return [(v.x+1)/2*r.width+r.left,(1-v.y)/2*r.height+r.top];}
function wheelSign(o){const v=new THREE.Vector3();o.getWorldPosition(v);
  if(o.userData.ia&&(o.userData.ia.id==='cmw'||o.userData.ia.id==='tw')){const n=new THREE.Vector3(0,0,1).transformDirection(o.matrixWorld);return R3.cam.position.clone().sub(v).dot(n)>=0?1:-1;}
  return R3.cam.position.z>=v.z?1:-1;}
/* 手輪微調：設定的「手輪微調」開關（localStorage lathe-hw-fine，預設關）。開啟時拖曳手輪的轉動量變成 1/5，
   滑鼠或觸控也能進到 0.01～0.02 mm；滾輪仍是一格一刻度。手輪與刻度環照實際位置轉，所以畫面上手輪也轉得比較少。 */
export const HW={fine:(()=>{try{return localStorage.getItem('lathe-hw-fine')==='1';}catch(e){return false;}})(),k:0.2};
export function setHwFine(on){HW.fine=on;try{localStorage.setItem('lathe-hw-fine',on?'1':'0');}catch(e){}}
export function turnWheel(id,dAng){ // dAng>0：順時針（由操作者看）；拖曳手輪（3D 與觸控手輪）都經過這裡
  if(HW.fine)dAng*=HW.k;
  setTimeout(wheelTick,0);
  if(id==='aw') jog(0,dAng/(2*PI)*25);
  else if(id==='cw') jog(-dAng/(2*PI)*2.5*(toolType()==='bore'?-1:1),0);
  else if(id==='cmw') jogC(dAng/(2*PI)*2.5);
  else if(id==='tw') twJog(-dAng/(2*PI)*TW);
}
const WHEELS=['aw','cw','cmw','tw'];
const tailHint=()=>msg('鑽孔時往復台停在一旁：請轉尾座手輪（或操作台的「尾座手輪」）進給鑽頭。','info');
/* 尾座手輪：中心孔／鑽孔時帶動鑽頭；頂心頂上時調頂心鬆緊（順時針頂緊）。dz < 0 = 順時針（套筒往夾頭） */
let twTold=0;
function twJog(dz){
  if(isTailOp()){jog(0,dz);return;}
  if(S.tail){if(centreWheel(-dz/TW)){updToolbar();updReadouts();}return;}
  const now=performance.now();if(now-twTold<3000)return;twTold=now;   // 拖曳時每次移動都會呼叫，不要洗訊息
  msg('尾座手輪：頂心頂上工件後（工具列「尾座頂心」），順時針轉頂緊、逆時針放鬆；選了中心鑽、鑽頭或鉸刀時，轉它進給鑽頭。','info');
}
export function bindPointer(cv){
  const tip=$('#tip');
  cv.addEventListener('pointerdown',e=>{
    hidePop();
    const o=pickIA(e);
    if(!o){R3.ctl&&(R3.ctl.enabled=!S.viewLock);MISS={x:e.clientX,y:e.clientY};return;}
    R3.ctl.enabled=false;
    const id=o.userData.ia.id;PICK.at[id]=++PICK.n;
    if(WHEELS.includes(id)&&PICK.intercept&&PICK.intercept(id))return;   // 教學「看說明」的步驟：手輪不轉
    if(id==='aw'&&isTailOp()){tailHint();return;}
    if(WHEELS.includes(id)){const [cx,cy]=wheelCenterScreen(o);DRAG={id,o,cx,cy,a:Math.atan2(e.clientY-cy,e.clientX-cx),sign:wheelSign(o)};cv.setPointerCapture(e.pointerId);}
    else {DRAG={id,click:true,x:e.clientX,y:e.clientY,o,uv:LASTHIT&&LASTHIT.uv?LASTHIT.uv.clone():null};}
  });
  cv.addEventListener('pointermove',e=>{
    if(DRAG&&!DRAG.click){const a=Math.atan2(e.clientY-DRAG.cy,e.clientX-DRAG.cx);let d=a-DRAG.a;if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;DRAG.a=a;turnWheel(DRAG.id,d*DRAG.sign);tip.style.display='none';return;}
    if(DRAG)return;
    const o=pickIA(e);setHover(o);
    if(R3.ctl)R3.ctl.enabled=!o&&!S.viewLock;
    if(o){cv.style.cursor=WHEELS.includes(o.userData.ia.id)?'grab':'pointer';const r=R3.stage.getBoundingClientRect();
      tip.innerHTML=`<b>${o.userData.ia.name}</b><br>${o.userData.ia.hint}`;tip.style.display='block';
      tip.style.left=Math.min(e.clientX-r.left+14,r.width-270)+'px';tip.style.top=(e.clientY-r.top+16)+'px';}
    else{cv.style.cursor='default';tip.style.display='none';}
  });
  const up=e=>{
    if(MISS&&Math.hypot(e.clientX-MISS.x,e.clientY-MISS.y)<(e.pointerType==='mouse'?6:14)&&PICK.onMiss)PICK.onMiss();   // 點空白處（不是拖曳視角）
    MISS=null;
    if(DRAG&&DRAG.click&&Math.hypot(e.clientX-DRAG.x,e.clientY-DRAG.y)<(e.pointerType==='mouse'?6:14)){
      if(e.pointerType!=='mouse'&&DRAG.o){const tip=$('#tip'),r=R3.stage.getBoundingClientRect();tip.innerHTML=`<b>${DRAG.o.userData.ia.name}</b>`;tip.style.display='block';
        tip.style.left=Math.min(e.clientX-r.left+14,r.width-200)+'px';tip.style.top=Math.max(8,e.clientY-r.top-44)+'px';clearTimeout(tip._t);tip._t=setTimeout(()=>tip.style.display='none',1500);}
      clickPart(DRAG.id,e,DRAG.uv);}
    DRAG=null;setTimeout(()=>{if(R3.ctl&&!HOVER)R3.ctl.enabled=!S.viewLock;},0);
  };
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{DRAG=null;MISS=null;});
  cv.addEventListener('pointerleave',()=>{setHover(null);tip.style.display='none';});
  cv.addEventListener('wheel',e=>{
    if(!HOVER)return;const id=HOVER.userData.ia.id;
    if(!WHEELS.includes(id))return;
    e.preventDefault();e.stopPropagation();
    const step=(e.shiftKey?10:1)*(e.deltaY>0?1:-1)*wheelSign(HOVER);
    if(id==='aw'&&isTailOp()) tailHint();
    else if(id==='tw') twJog(-step*0.25);
    else if(id==='aw') jog(0,step*0.5); else if(id==='cmw') jogC(step*0.025); else jog(-step*0.025*(toolType()==='bore'?-1:1),0);
  },{passive:false,capture:true});
}
export function popMenu(e,title,items){
  const p=$('#pop'),r=R3.stage.getBoundingClientRect();
  p.innerHTML=`<div class="pt">${title}</div>`+items.map((it,i)=>`<button data-i="${i}" class="${it.on?'on':''}">${it.t}</button>`).join('');
  p.style.display='block';
  const x=Math.min(e.clientX-r.left+8,r.width-190),y=Math.min(e.clientY-r.top+8,r.height-p.offsetHeight-8);
  p.style.left=x+'px';p.style.top=Math.max(8,y)+'px';
  p.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;hidePop();items[+b.dataset.i].f();};
}
export function hidePop(){$('#pop').style.display='none';}
function clickPart(id,e,uv){
  if(PICK.intercept&&PICK.intercept(id))return;
  if(id!=='dro'&&id!=='elec'&&id!=='td'&&id!=='comp'&&id!=='fdir')clunk();
  switch(id){
    case 'dro':{if(!uv)break;const px=uv.x*768,py=(1-uv.y)*532;const b=DROBTN.find(b=>px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h);if(b)droKey(b.k);else msg('數位顯示器：點螢幕下方的按鍵操作。','info');break;}
    case 'fdir':msg('進給方向變換手柄：可改變自動進給方向。本模擬固定為向主軸頭（左）進給。','info');break;
    case 'power':$('#bPower').click();break;
    case 'estop':estop();break;
    case 'key':popMenu(e,`夾頭扳手（夾緊 ${S.grip}%）`,[
      {t:S.grip>=100?'鎖緊夾頭｜已鎖緊':'鎖緊夾頭｜轉一下',on:S.grip>=100,f:gripTighten},
      {t:'放鬆夾頭',f:gripLoosen},
      {t:'取下扳手',f:()=>$('#bKey').click()}]);break;
    case 'guard':$('#bGuard').click();break;
    case 'coolSw':case 'nozzle':$('#bCool').click();break;
    case 'lamp':case 'lampSw':$('#bLight').click();break;
    case 'elec':msg('電氣箱：點上面的旋鈕操作總電源、切削液與工作燈。','info');break;
    case 'tail':popMenu(e,'尾座',[
      {t:S.tail?'活頂心｜退開':'活頂心｜頂上工件',on:S.tail,f:()=>$('#bTail').click()},
      ...(centreOn()?[{t:'頂心頂緊一點',f:()=>$('#bTpUp').click()},{t:'頂心放鬆一點',f:()=>$('#bTpDn').click()}]:[]),
      {t:'中心鑽｜鑽中心孔',on:S.op==='center',f:()=>setOp('center')},
      {t:'鑽頭｜鑽孔',on:S.op==='drill',f:()=>setOp('drill')},
      {t:'鉸刀｜鉸孔',on:S.op==='ream',f:()=>setOp('ream')}]);break;
    case 'sp':popMenu(e,'主軸操作桿',[{t:'▲ 正轉',on:S.spindle===1,f:()=>setSpindle(1)},{t:'■ 停止',on:S.spindle===0,f:()=>setSpindle(0)},{t:'▼ 反轉',on:S.spindle===-1,f:()=>setSpindle(-1)}]);break;
    case 'af':popMenu(e,'自動進給桿',[{t:'停（空檔）',on:S.autoFeed===0,f:()=>setAutoFeed(0)},{t:'縱向進給 ← 往主軸頭',on:S.autoFeed===1,f:()=>setAutoFeed(1)},{t:'橫向進給 往中心',on:S.autoFeed===2,f:()=>setAutoFeed(2)}]);break;
    case 'hn':setHalfNut(!S.halfNut);break;
    case 'speed':popMenu(e,'主軸轉速（變速桿）',SPEEDS.map(v=>({t:`${v} rpm`,on:v===S.N,f:()=>{const sel=$('#selN');sel.value=v;sel.dispatchEvent(new Event('change'));}})));break;
    case 'feed':popMenu(e,S.op==='thread'?'螺距（進給箱）':'進給量（進給箱）',S.op==='thread'?PITCHES.map(v=>({t:`P ${v} mm`,on:v===S.pitch,f:()=>{const s=$('#selP');s.value=v;s.dispatchEvent(new Event('change'));}})):FEEDS.map(v=>({t:`${v.toFixed(2)} mm/rev`,on:v===S.f,f:()=>{const s=$('#selF');s.value=v;s.dispatchEvent(new Event('change'));}})));break;
    case 'post':popMenu(e,'換刀（四方刀座）',Object.entries(OPS).filter(([k,o])=>!['center','drill','ream'].includes(o.tool)).map(([k,o])=>({t:`${o.tn}｜${o.name}`,on:k===S.op,f:()=>setOp(k)})));break;
    case 'comp':msg(`複式刀座目前偏轉 ${compAngle()}°${S.op==='thread'?'（單側進刀）':S.op==='taper'?'':'（平行床軌）'}。轉動複式刀座手輪可讓刀尖沿此方向移動。${S.op==='taper'?'可在右側調整偏轉角 α。':''}`,'info');break;
    case 'chuck':popMenu(e,FJ.on?'四爪夾頭':'三爪夾頭',[{t:'重新裝夾新料',f:()=>$('#bNew').click()},...(FJ.on?[{t:trueText(),on:FJ.done,f:openTrue}]:[]),{t:S.grip>=100?'夾頭扳手｜已鎖緊':`夾頭扳手｜鎖緊（目前 ${S.grip}%）`,on:S.grip>=100,f:gripTighten},{t:'游標卡尺量測工件',f:measure}]);break;
    case 'work':measure();break;
    case 'bar':msg(`棒料從主軸後方伸出 ${S.rear} mm，臨界轉速約 ${Math.round(rearRpm())} rpm。實際工作時要鋸短，或用支撐架、導料管托住。`,'warn');break;
    case 'nest':popMenu(e,'長切屑',[{t:'用鉤子清掉',f:()=>nestClear('hook')},{t:'用手拉掉',f:()=>nestClear('hand')}]);break;
    case 'td':msg(`牙標：${tdRule()}「自動車一刀」會自動對準。`,'info');break;
  }
}
export function setAutoFeed(v){
  clunk();
  if(v&&S.running){msg('自動加工中。','warn');return;}
  if(v&&isTailOp()){msg('鑽孔時用尾座手輪進給，自動進給不帶動尾座。','warn');return;}
  if(v&&feedDead()){msg(feedDead(),'danger');return;}
  if(v&&S.halfNut&&spinning()&&accidentMode()){triggerAccident('apron','半螺帽還嚙合就接上自動進給，兩個傳動互相拉扯，護板齒輪打壞了！');return;}
  if(v&&(S.halfNut||S.hnWait)){msg('半螺帽嚙合中，不可同時接合自動進給（互鎖）。','danger');return;}
  if(v&&!spinning()){msg('主軸沒有旋轉，自動進給不會動作。請先啟動主軸。','warn');}
  S.autoFeed=v;syncManualUI();
}
export function setHalfNut(v){
  clunk();
  if(S.running){msg('自動加工中。','warn');return;}
  if(v&&isTailOp()){msg('鑽孔時不使用半螺帽。','warn');return;}
  if(v&&feedDead(true)){msg(feedDead(true),'danger');return;}
  if(v&&S.autoFeed&&spinning()&&accidentMode()){triggerAccident('apron','自動進給還接合就壓下半螺帽，兩個傳動互相拉扯，半螺帽被扯壞了！');return;}
  if(v&&S.autoFeed){msg('自動進給接合中，不可同時嚙合半螺帽（互鎖）。','danger');return;}
  if(!v){S.halfNut=S.hnWait=false;syncManualUI();return;}
  if(S.halfNut)return;
  S.hnWait=true;S.hnA=alignA();syncManualUI();
  msg(spinning()?'半螺帽把手已壓下，等導螺桿螺紋對齊時才會落下嚙合——看牙標刻線。':'半螺帽把手已壓下；主軸旋轉、導螺桿螺紋對齊後才會嚙合。','info');
}
