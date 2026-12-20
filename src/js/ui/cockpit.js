/**
 * Cockpit layout: drawer, tabs, next-step logic, part focus.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {$,$$} from '../core/dom.js';
import {OPS} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {startPause} from '../sim/programs.js';
import {R3} from '../render/three/machine.js';
import {setCam} from '../render/three/camera.js';
import {hidePop,popMenu} from '../input/pointer.js';
import {parts3D} from './labels.js';
import {FLASH,clearFlash,updNext} from './notify.js';
import {estop} from './controls.js';
import {isTailOp} from '../sim/tailstock.js';
import {lessonStep} from '../features/lessons.js';
import {openPPE} from './dialogs.js';
import {careAck,careDue} from '../features/care.js';
import {ST,endZ} from '../sim/workpiece.js';
import {openTrue,trueNeeded} from '../features/truing.js';
import {fjRunout} from '../sim/fourjaw.js';
import {feedDead,repairMachine,spindleDead} from '../sim/accident.js';
/* ---------- 操作台：面板、下一步提示、零件定位 ---------- */
const PHONE_MQ=matchMedia('(max-width:760px) and (min-height:561px),(max-width:760px) and (orientation:portrait)');   // 與 CSS「手機直立」版面一致：面板為底部抽屜
const isPhone=()=>PHONE_MQ.matches;
function drawerIsOpen(){return isPhone()?$('#drawer').classList.contains('open'):!$('#cockpit').classList.contains('dclosed');}
export function setDrawer(open){
  if(isPhone()){$('#drawer').classList.toggle('open',open);$('#cockpit').classList.remove('dclosed');}
  else $('#cockpit').classList.toggle('dclosed',!open);
  $('#bDrawer').classList.toggle('on',open);$('#bDrawer').textContent=open?'✕ 面板':'☰ 面板';
  if(R3)R3.renderer.domElement._w=0;
}
export function showTab(t,open=true){
  $$('#dtabs [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  $$('.dpane').forEach(p=>p.classList.toggle('on',p.dataset.pane===t));
  if(open)setDrawer(true);
}
/* 依實際內容寬度（含語言差異）精簡標題列與操作台，讓操作畫面一頁放得下、不必捲動 */
function fitCockpit(){
  const h=$('header'),d=$('#dock');
  h.classList.remove('hc1','hc2','hc3');d.classList.remove('stack');
  if(S.view!=='sim')return;
  const oneRow=()=>{const t=$('#tabs').getBoundingClientRect(),r=$('.hdr-r').getBoundingClientRect(),a=h.querySelector('h1').getBoundingClientRect();
    return Math.abs(t.top-r.top)<8&&(!a.height||Math.abs(a.top-t.top)<16);};
  if(!oneRow()){h.classList.add('hc1');if(!oneRow())h.classList.add('hc2');}
  const tb=$('#tabs');if(tb.scrollWidth>tb.clientWidth+1)h.classList.add('hc3');   // 分頁標籤仍放不下 → 再縮小
  const w=d.querySelector('.vw'),m=d.querySelector('.dmid');
  if(w&&m&&m.offsetHeight>w.offsetHeight+8)d.classList.add('stack');      // 中間按鈕被擠到比手輪還高 → 改成兩排
}
export function setHdr(){fitCockpit();document.documentElement.style.setProperty('--hdr',$('header').offsetHeight+'px');}
export function initCockpit(){
  document.body.classList.add('cockpit-on');setHdr();
  if(document.fonts)document.fonts.ready.then(()=>{setHdr();if(R3)R3.renderer.domElement._w=0;});   // 字型載入後寬度會變，重新檢查
  window.addEventListener('resize',()=>{setHdr();if(R3)R3.renderer.domElement._w=0;});
  PHONE_MQ.addEventListener('change',()=>{$('#drawer').classList.remove('open');setDrawer(false);});   // 轉向切換版面時先收起面板，避免遮住操作台
  $('#dtabs').addEventListener('click',e=>{
    const b=e.target.closest('[data-tab]');
    if(b){const cur=b.classList.contains('on');if(isPhone()&&cur&&drawerIsOpen()){setDrawer(false);return;}showTab(b.dataset.tab);return;}
    if(e.target.closest('#dClose'))setDrawer(false);
    else if(e.target.closest('#dHandle'))setDrawer(!drawerIsOpen());
  });
  $('#bDrawer').onclick=()=>setDrawer(!drawerIsOpen());
  const CAMN={op:'操作者',work:'工件特寫',tool:'刀尖特寫',top:'俯視',front:'正面',all:'全機'};
  $('#bCam').onclick=e=>{e.stopPropagation();popMenu(e,'切換視角',Object.entries(CAMN).map(([k,t])=>({t,on:R3&&R3.camMode===k,f:()=>{setCam(k);}})));};
  setInterval(()=>{if(R3){const t=CAMN[R3.camMode]||'自由';const b=$('#bCam');const v=`視角：${t} ▾`;if(b.textContent!==v)b.textContent=v;}},400);
  $('#hud').onclick=()=>showTab('mach');
  $('#bPip').onclick=()=>{const h=$('#pip').classList.toggle('hide');$('#bPip').classList.toggle('on',!h);};
  if(isPhone()||window.innerHeight<560){$('#pip').classList.add('hide');}else $('#bPip').classList.add('on');
  setDrawer(window.innerWidth>=1280);
  $('#nbGo').onclick=()=>{if(FLASH&&performance.now()<FLASH.until){clearFlash();return;}const n=nextStep();if(n.act)n.act();else if(n.part)focusPart(n.part,n.mark);};
  // 直立手機提示轉橫向
  if(isPhone()&&window.innerHeight>window.innerWidth){const h=$('#rotHint');h.classList.add('on');setTimeout(()=>h.classList.remove('on'),6000);}
}
export function nextStep(){
  const D=S.demo;
  if(D)return {cls:'demo',t:`DEMO「${D.d.name}」步驟 ${D.i}/${D.steps.length}：${D.steps[D.i-1]?D.steps[D.i-1].t:''}`,btn:'停止',act:()=>$('#demoStop').click()};
  if(S.estop)return {cls:'stop',t:'緊急停止中：確認安全後，再按一次「解除急停」',btn:'解除',act:()=>estop()};
  const ls=lessonStep();if(ls)return ls;
  const dead=spindleDead()||feedDead();if(dead)return {cls:'stop',t:dead,btn:'維修',act:()=>repairMachine()};
  if(endZ()<=0)return {t:'夾頭上沒有工件：先裝夾新料（按 R）',btn:'裝料',act:()=>$('#bNew').click()};
  if(careDue())return {t:'上次使用後沒有收工保養：先檢查床軌有沒有切屑、生鏽，油窗的油位夠不夠',btn:'知道了',act:()=>{careAck();updNext();}};
  if(trueNeeded()&&S.spindle===0&&Math.abs(S.rpm)<1)return {t:`下一步：四爪夾頭要用百分表找正（目前跳動約 ${fjRunout().toFixed(2)} mm）`,part:'ch',btn:'找正',act:()=>openTrue()};
  if(!S.power&&!S.ppe)return {t:'下一步：開機前個人防護檢查（手套、袖口、頭髮、護目鏡）',btn:'檢查',act:()=>openPPE()};
  if(!S.power)return {t:'下一步：開啟總電源（床腳電氣箱的紅色旋鈕）',part:'el'};
  if(S.grip<100&&S.spindle===0)return {t:`下一步：用夾頭扳手鎖緊夾頭（目前夾緊 ${S.grip}%，點夾頭上的扳手選「鎖緊」）`,part:S.keyIn?'ck':'ch',btn:'鎖緊',act:()=>$('#bGrip').click()};
  if(S.keyIn)return {t:'下一步：取下夾頭扳手（點夾頭上的紅色扳手）',part:'ck'};
  if(!S.guard)return {t:'下一步：關上夾頭護罩（點橘色透明護罩）',part:'gd'};
  if(S.spindle===0)return {t:'下一步：主軸操作桿扳到「正轉」（下方 ▲ 正轉）',part:'sp'};
  if(S.spindle<0)return {t:'主軸反轉中：一般車削請改為「正轉」',part:'sp'};
  const cut=ST.cut.some(v=>v)||ST.cutIn.some(v=>v);
  if(!S.coolant&&S.mat!=='fc250'&&!cut)return {t:'建議：開啟切削液（電氣箱的切削液開關）',part:'el'};
  if(!cut&&isTailOp())return {cls:'ok',t:S.op==='ream'?'可以鉸孔了：主軸正轉，轉尾座手輪進給鉸刀，或按「▶ 自動車一刀」':'可以鑽孔了：轉尾座手輪進給鑽頭，或按「▶ 自動車一刀」',part:'ts'};
  if(!cut)return {cls:'ok',t:'可以切削了：轉橫向手輪進刀、縱向手輪走刀，或按「▶ 自動車一刀」',part:'cw'};
  if(S.running)return {cls:'ok',t:`自動切削中｜${OPS[S.op].name}｜${S.N} rpm｜f ${S.op==='thread'?S.pitch:S.f}`,btn:'暫停',act:()=>startPause()};
  return {cls:'ok',t:`就緒｜${OPS[S.op].tn}｜${S.N} rpm｜f ${S.op==='thread'?S.pitch:S.f}｜已切削 ${S.cutTime.toFixed(1)} 秒`,btn:'看數據',act:()=>showTab('data')};
}
export let FOCUS=null;
export function focusPart(id,name){   // name：標記上顯示的名稱，預設用零件名稱（課程可用整組的名稱，例如「往復台」）
  if(!R3)return;const p=parts3D().find(x=>x.id===id);if(!p)return;
  let v;if(id==='nz'){if(!R3.nozzleLocal)return;v=R3.crossG.localToWorld(R3.nozzleLocal.clone());}else v=new THREE.Vector3(...p.p);
  R3.follow=false;R3.camMode='free';$$('#camsel button').forEach(b=>b.classList.remove('on'));
  const dist=(['el','bd','wy','hs'].includes(id)?620:430)*(isPhone()?1:1.5);R3.cam.position.set(v.x+dist*0.35,v.y+dist*0.42,v.z+dist*0.84);R3.ctl.target.copy(v);
  /* 平板、手機橫向時面板浮在 3D 畫面右側：把視角往右平移，讓零件落在沒被面板蓋住的區域中央 */
  const cv=R3.renderer.domElement.getBoundingClientRect(),dr=$('#drawer').getBoundingClientRect();
  const cover=!isPhone()&&drawerIsOpen()&&dr.width&&dr.left<cv.right&&dr.right>cv.left?Math.max(0,cv.right-Math.max(dr.left,cv.left)):0;
  if(cover&&cover<cv.width*0.8){
    const px=2*R3.cam.position.distanceTo(v)*Math.tan(R3.cam.fov*Math.PI/360)/cv.height;   // 目標處每像素多少 mm
    const right=new THREE.Vector3().subVectors(R3.cam.position,v).cross(R3.cam.up).normalize().multiplyScalar(-cover/2*px);
    R3.cam.position.add(right);R3.ctl.target.add(right);
  }
  R3.ctl.update();
  FOCUS={v,until:performance.now()+4000};$('#fmarkT').textContent=name||p.name;$('#fmark').style.display='block';
  $('#banner').className='banner';$('#tip').style.display='none';hidePop();
  if(isPhone())setDrawer(false);
}
export function updFocus(){
  if(performance.now()>FOCUS.until){FOCUS=null;$('#fmark').style.display='none';return;}
  const v=FOCUS.v.clone().project(R3.cam),cv=R3.renderer.domElement;
  $('#fmark').style.left=((v.x+1)/2*cv.clientWidth)+'px';$('#fmark').style.top=((1-v.y)/2*cv.clientHeight)+'px';
}
