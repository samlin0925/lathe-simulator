/**
 * Toolbar, operation selection, panel bindings, jogging, E-stop, measuring.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$,$$} from '../core/dom.js';
import {LANG,T} from '../i18n/i18n.js';
import {clamp} from '../core/math.js';
import {CHAMS,FEEDS,MAT,NOSES,OPS,PITCHES,SPEEDS} from '../data/catalog.js';
import {S,blOf} from '../sim/state.js';
import {ST,endZ,homeTool,maxR,maxRiIn,maxRin,minRiIn,minRin,newStock,predrill,toolType} from '../sim/workpiece.js';
import {spinning} from '../sim/cutting.js';
import {compDir} from '../sim/compound.js';
import {nutCheck} from '../sim/thread-dial.js';
import {blHint,blMove,blSettle,moveTool} from '../sim/motion.js';
import {abortProg,startPause} from '../sim/programs.js';
import {updReadouts} from './readouts.js';
import {R3,applyPaint} from '../render/three/machine.js';
import {CAMORDER,nextCam,setCam} from '../render/three/camera.js';
import {HW,hidePop,setAutoFeed,setHalfNut,setHwFine} from '../input/pointer.js';
import {moveRenderer} from './labels.js';
import {MASTER,log,masterOn,msg,resetLog,setMaster,updNext} from './notify.js';
import {droKey} from './dro.js';
import {AU,audioStart,clunk} from '../audio/audio.js';
import {closeModal,confirmBox,openModal,openStock,restartAll} from './dialogs.js';
import {DEMOS,demoStart,demoUI} from '../features/demo.js';
import {recInput} from '../features/records.js';
import {TASK,taskClick,taskSkip,taskStart} from '../features/tasks.js';
import {setHdr} from './cockpit.js';
import {PR,nextProb} from '../features/practice.js';
import {QZ,newQuiz} from '../features/quiz.js';
import {DRILLS,REAMERS,isTailOp,tailHome} from '../sim/tailstock.js';
import {HAP,rumble,setHaptics} from '../input/haptics.js';
import {GFX,setLowGfx} from '../render/three/quality.js';
import {ACC,accidentMode,repairTool,setAccident,spindleDead,triggerAccident} from '../sim/accident.js';
import {clothOn,plugging} from '../sim/hazard.js';
import {GRIP_STEP,spinLoad} from '../sim/grip.js';
import {WEAR} from '../sim/toolwear.js';
import {FJ,fjRunout,fjTrue} from '../sim/fourjaw.js';
import {nestClear,nestOn} from '../sim/nest.js';
import {TH,coolMinutes,heatK,heatReset} from '../sim/thermal.js';
import {TC,centreOn,centreReset,centreTurn} from '../sim/centre.js';
import {BORE,rearRpm,spinRisk} from '../sim/whirl.js';
export function updStart(){const b=$('#bStart');if(S.running){b.innerHTML='❚❚ 暫停進給 <kbd>Space</kbd>';b.classList.add('pause');}else{b.innerHTML=(S.prog?'▶ 繼續自動切削':'▶ 自動車一刀（示範）')+' <kbd>Space</kbd>';b.classList.remove('pause');}}
export function updToolbar(){
  $('#bPower').classList.toggle('on',S.power);
  $('#bKey').classList.toggle('warn',S.keyIn);$('#bKey').classList.toggle('on',!S.keyIn);$('#tKey').textContent=S.keyIn?'夾頭扳手：插著':'夾頭扳手：已取下';
  $('#bGrip').classList.toggle('warn',S.grip<100);$('#bGrip').classList.toggle('on',S.grip>=100);$('#tGrip').textContent=S.grip>=100?'夾頭：已鎖緊':`夾頭：夾緊 ${S.grip}%`;
  $('#bGuard').classList.toggle('on',S.guard);$('#tGuard').textContent=S.guard?'護罩：關':'護罩：開';
  $('#bCool').classList.toggle('on',S.coolant);$('#bLight').classList.toggle('on',S.light);$('#bTail').classList.toggle('on',S.tail);
  $$('[data-sp]').forEach(b=>b.classList.toggle('on',+b.dataset.sp===S.spindle));
  $('#bEstop').classList.toggle('on',S.estop);$('#bEstop').textContent=S.estop?'解除急停':'緊急停止';
  $('#bLabels').classList.toggle('on',S.labels);
  for(const id of ['#bHook','#bPull'])$(id).classList.toggle('hide',!nestOn());   // 有長切屑才出現
  for(const id of ['#bTpUp','#bTpDn'])$(id).classList.toggle('hide',!centreOn());
  $('#tTail').textContent=centreOn()&&!masterOn()?`尾座頂心：約 ${(TC.F/1000).toFixed(1)} kN`:'尾座頂心';$('#bTail').classList.toggle('warn',centreOn()&&!masterOn()&&(TC.heat>0.6||TC.rho>0.4));
  $('#bCoolWk').classList.toggle('hide',!(TH.dT>3));
  $('#bCare').disabled=S.power||S.spindle!==0;   // 收工：主軸停止、電源關閉後才能按
  const items=[[S.power&&!S.estop,'開啟電源，急停未按下'],[S.grip>=100,'用夾頭扳手鎖緊工件'],[!S.keyIn,'取下夾頭扳手'],[S.guard,'關上夾頭護罩'],[spinning()&&S.spindle>0,'主軸操作桿扳至「正轉」'],[S.coolant||S.mat==='fc250','開啟切削液（鑄鐵乾切免）'],[S.passes>0||S.cutTime>0||ST.cut.some(v=>v)||ST.cutIn.some(v=>v),'切削工件（轉手輪或按自動車一刀）']];
  updNext();
  $('#checklist').innerHTML=items.map(([ok,t],i)=>`<li class="${ok?'ok':''}"><span class="bx">${ok?'✓':''}</span>${i+1}. ${t}</li>`).join('');
}
export function syncManualUI(){
  $$('#segFeed button').forEach(b=>b.classList.toggle('on',+b.dataset.af===S.autoFeed));
  $$('#segNut button').forEach(b=>{b.classList.toggle('on',+b.dataset.hn===(S.halfNut||S.hnWait?1:0));b.classList.toggle('wait',+b.dataset.hn===1&&S.hnWait);});
}
export function setSpindle(v){
  hidePop&&0;
  if(v!==0){
    if(ACC.busy)return;
    if(spindleDead()){msg(spindleDead(),'danger');return;}
    if(S.estop){msg('緊急停止中，請先解除急停。','danger');return;}
    if(!S.power){msg('請先開啟電源。','warn');return;}
    const acc=accidentMode();   // 後果模式：扳手忘了取下也讓它開車，演出扳手飛出
    if(S.keyIn&&!acc){msg('危險！夾頭扳手還插在夾頭上，取下後才能開車。','danger');return;}
    if(!S.guard&&!acc){msg('夾頭護罩未關，安全連鎖使主軸無法啟動。','warn');return;}
    if(S.keyIn){triggerAccident('key','危險！夾頭扳手還插在夾頭上就開車，扳手被甩飛了！');updToolbar();syncManualUI();return;}
    if(!S.demo&&spinLoad()>1){   // 夾頭放鬆了（夾緊 0%）：主軸一起動工件就打滑
      if(acc){triggerAccident('grip','夾頭沒有鎖緊，主軸一起動，工件就在夾爪裡打滑、飛出！');updToolbar();syncManualUI();return;}
      msg('夾頭沒有鎖緊，主軸起動時工件會打滑飛出！請用夾頭扳手鎖緊夾頭（點夾頭上的扳手或「夾頭」按鈕）。','danger');return;}
    if(!acc&&S.pol==='hand'&&clothOn()){msg('不可以徒手拿砂布拋光旋轉的工件！請在「設定」分頁把砂布改成裝在夾具上。','danger');return;}
    if(!acc&&!S.demo){const w=spinRisk(S.N);if(w){msg(w,'danger');return;}}
    if(v<0&&S.op==='ream'&&ST&&S.tz<endZ()){if(acc&&!ACC.dBroken){triggerAccident('drill','鉸刀在孔內反轉，刃口崩斷、卡死在孔裡！');return;}msg('鉸刀在孔內不可反轉！反轉會使刃口崩損、孔壁刮傷。請在正轉中把鉸刀退出孔外。','danger');return;}
  }
  if(v&&v*S.rpm<0&&Math.abs(S.rpm)>200&&accidentMode()&&!plugging())return;
  if(v&&!S.guard)msg('護罩開著就開車！模擬器假設安全連鎖被拆掉：切屑、切削液和鬆脫的東西都會往你這邊飛。','danger');
  if(v>0&&!fjTrue()&&accidentMode())msg(`四爪夾頭還沒找正，工件偏擺（跳動約 ${fjRunout().toFixed(2)} mm）就開車。請停車，用百分表找正。`,'warn');
  else if(v>0&&!S.demo&&!fjTrue())msg(`四爪夾頭還沒找正，工件偏擺（跳動約 ${fjRunout().toFixed(2)} mm），車刀不會讓你切削。停車後用百分表找正。`,'warn');
  if(v===0&&S.running){S.running=false;updStart();}
  if(v===0){S.autoFeed=0;syncManualUI();}
  S.spindle=v;log(v>0?`主軸正轉 ${S.N} rpm`:v<0?`主軸反轉 ${S.N} rpm`:'主軸停止','info');updToolbar();
}
export function opgrid(){
  $('#opgrid').innerHTML=Object.entries(OPS).map(([k,o])=>`<button data-op="${k}" class="${k===S.op?'on':''}">${o.name}<small>${o.tn}</small></button>`).join('');
  $('#opDesc').textContent=OPS[S.op].desc;
  $('#wrapPitch').style.display=S.op==='thread'?'':'none';
  $('#wrapTaper').style.display=S.op==='taper'?'':'none';
  $('#wrapA').style.display=['thread','knurl','part','center','drill','ream','chamfer','radius','polish'].includes(S.op)?'none':'';
  $('#wrapDrill').style.display=S.op==='drill'?'':'none';
  $('#wrapRm').style.display=$('#lDpR').style.display=S.op==='ream'?'':'none';
  $('#wrapDp').style.display=S.op==='drill'||S.op==='ream'?'':'none';
  $('#lDpD').style.display=S.op==='drill'?'':'none';
  $('#wrapCh').style.display=S.op==='chamfer'?'':'none';
  $('#wrapPol').style.display=S.op==='polish'?'':'none';$('#selPol').value=S.pol;
  $('#lF').style.display=$('#selF').style.display=S.op==='thread'?'none':'';
}
export function setOp(k){
  if(S.running||S.prog){msg('請先暫停並完成目前的加工再換刀。','warn');if(S.running)return;abortProg();}
  if(isTailOp()&&ST&&S.tz<endZ()){msg(S.op==='ream'?'鉸刀還在孔內！請先在主軸正轉中轉尾座手輪把鉸刀退出孔外，再換刀。':'鑽頭還在孔內！請先轉尾座手輪把鑽頭退出孔外，再換刀。','warn');return;}
  S.op=k;S.autoFeed=0;S.halfNut=S.hnWait=false;repairTool();
  if(isTailOp()&&S.tail){S.tail=false;updToolbar();log(`退開尾座活頂心，改裝${OPS[k].tn}`,'info');}
  if(k==='bore'&&ST&&!(ST.ri[Math.round(endZ()/ST.dz)]>0)) predrill(false);   // 端面還沒有孔才預鑽
  homeTool();opgrid();syncManualUI();updReadouts();
  log(`換刀：${OPS[k].tn}（${OPS[k].name}）`,'info');
}
function fillSel(id,arr,val,lab){$(id).innerHTML=arr.map(v=>`<option value="${v}" ${v==val?'selected':''}>${lab(v)}</option>`).join('');}
export function initUI(){
  fillSel('#selN',SPEEDS,S.N,v=>`${v} rpm`);fillSel('#selF',FEEDS,S.f,v=>`${v.toFixed(2)} mm/rev`);
  fillSel('#selP',PITCHES,S.pitch,v=>`P ${v} mm`);fillSel('#selR',NOSES,S.nose,v=>`r = ${v} mm`);
  fillSel('#selDD',DRILLS,S.dd,v=>`Ø${v} mm`);fillSel('#selCh',CHAMS,S.ch,v=>`C${v}`);fillSel('#selRD',REAMERS,S.rd,v=>`Ø${v} H7`);
  opgrid();updVals();
}
export function updVals(){
  $('#vN').textContent=S.N+' rpm';$('#vF').textContent=S.f.toFixed(2)+' mm/rev';$('#vP').textContent=S.pitch+' mm';
  $('#vA').textContent=S.a.toFixed(1)+' mm';$('#vT').textContent=S.taper.toFixed(1)+'°';$('#stockInfo').innerHTML=`${MAT[S.mat].name}　<b>Ø${S.D} × ${S.L}</b> mm`;$('#vR').textContent=S.nose+' mm';
  $('#vDD').textContent='Ø'+S.dd+' mm';$('#vDp').textContent=S.dp+' mm';$('#vCh').textContent='C'+S.ch;$('#vRD').textContent='Ø'+S.rd+' H7';
}
export function bind(){
  $('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#tabs button').forEach(x=>x.classList.toggle('on',x===b));
    S.view=b.dataset.v;$$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+S.view));document.body.classList.toggle('cockpit-on',S.view==='sim');setHdr();if(S.view==='sim'||S.view==='parts')moveRenderer(S.view==='parts');if(S.view==='practice'&&!PR.q)nextProb();if(S.view==='quiz'&&!QZ.list)newQuiz();};
  $('#bPower').onclick=()=>{if(S.power){S.power=false;S.spindle=0;S.autoFeed=0;abortProg();log('關閉電源','info');}else{if(S.estop){msg('請先解除緊急停止。','warn');return;}S.power=true;log('開啟電源','info');
    if(accidentMode()&&!S.ppe)msg('未完成開機前個人防護檢查就開啟電源！手套、袖口、長髮都可能被旋轉的夾頭捲入。','danger');}updToolbar();syncManualUI();};
  $('#bGrip').onclick=gripTighten;
  $('#bKey').onclick=()=>{if(Math.abs(S.rpm)>20&&!S.keyIn&&accidentMode()){triggerAccident('key','夾頭還在轉就把扳手插上去，扳手被甩飛了！');return;}if(spinning()){msg('主軸旋轉中不可操作夾頭扳手！','danger');return;}S.keyIn=!S.keyIn;log(S.keyIn?'插上夾頭扳手':'取下夾頭扳手','info');updToolbar();};
  $('#bGuard').onclick=()=>{S.guard=!S.guard;if(!S.guard&&spinning()&&accidentMode())msg('主軸還在轉就打開護罩！模擬器假設安全連鎖被拆掉，夾頭不會停：手千萬不要靠近。','danger');
    else if(!S.guard&&spinning()){S.spindle=0;S.autoFeed=0;abortProg();msg('護罩被打開，安全連鎖使主軸緊急停止。','warn');}updToolbar();syncManualUI();};
  $$('[data-sp]').forEach(b=>b.onclick=()=>setSpindle(+b.dataset.sp));
  $('#bCool').onclick=()=>{S.coolant=!S.coolant;updToolbar();updReadouts();};
  $('#bLight').onclick=()=>{S.light=!S.light;updToolbar();};
  $('#bTail').onclick=()=>{if(S.running){msg('加工中不可移動尾座。','warn');return;}
    if(isTailOp()){msg(`尾座目前裝著${OPS[S.op].tn}。要頂活頂心，請先換回刀座上的車刀。`,'info');return;}
    if(!S.tail&&S.op==='bore'&&accidentMode()&&!ACC.broken){triggerAccident('tool','尾座頂心撞上搪孔刀！');return;}
    if(!S.tail&&['face','part','bore'].includes(S.op)&&!accidentMode()){msg(`${OPS[S.op].name}時不能使用尾座頂心。`,'warn');return;}
    S.tail=!S.tail;if(S.tail)centreReset();if(S.tail&&toolType()!=='bore'&&S.tx<30&&S.tz>ST.L0-14){S.tx=Math.max(S.tx,30);}log(S.tail?'尾座活頂心頂上工件':'退開尾座','info');updToolbar();updReadouts();};
  $('#bTpUp').onclick=()=>{centreTurn(1);updToolbar();updReadouts();};$('#bTpDn').onclick=()=>{centreTurn(-1);updToolbar();updReadouts();};
  $('#bCoolWk').onclick=coolWork;
  $('#bEstop').onclick=estop;
  $('#bStart').onclick=startPause;
  $('#bHome').onclick=()=>{if(S.running){msg('請先暫停。','warn');return;}abortProg();S.autoFeed=0;
    if(isTailOp()){moveTool(0,S.qh);syncManualUI();msg('鑽頭已退回（套筒縮回）。','info');return;}
    const e=endZ(),R=maxR();
    if(toolType()==='bore'){ if(S.tz<e+1) moveTool(Math.min(S.tx,minRiIn(S.tz,e)-0.6),S.tz); moveTool(S.tx,e+12); }
    else { if(S.tz<e+1) moveTool(Math.max(S.tx,R+5),S.tz); }
    const tx0=S.tx,tz0=S.tz;homeTool();const hx=S.tx,hz=S.tz;S.tx=tx0;S.tz=tz0;
    if(toolType()==='bore'){moveTool(S.tx,hz);moveTool(hx,hz);}else{moveTool(Math.max(hx,S.tx),S.tz);moveTool(Math.max(hx,S.tx),hz);moveTool(hx,hz);}
    syncManualUI();msg('刀具已退回原點。','info');};
  $('#bNew').onclick=openStock;$('#bStock').onclick=openStock;
  $('#bMeasure').onclick=measure;
  $('#bHook').onclick=()=>nestClear('hook');$('#bPull').onclick=()=>nestClear('hand');
  $('#bLabels').onclick=()=>{S.labels=!S.labels;updToolbar();};
  $('#bPrep').onclick=()=>{S.estop=false;S.power=true;if(!spinning()&&endZ()>0)S.grip=100;if(S.keyIn){S.keyIn=false;}S.guard=true;if(S.mat!=='fc250')S.coolant=true;setSpindle(1);updToolbar();msg('已完成開機準備：電源開、夾頭鎖緊、扳手取下、護罩關、主軸正轉。','ok');};
  $('#selSim').onchange=e=>S.sim=+e.target.value;
  $('#selLang').value=LANG;
  $('#selLang').onchange=e=>{const v=e.target.value;try{localStorage.setItem('lathe-lang',v);}catch(_){}location.hash='lang-'+v;location.reload();};
  $('#bAbout').onclick=()=>openModal('#mAbout');
  $('#bRestart').onclick=()=>confirmBox('重新開始？','機台會回到關機狀態（電源關、扳手插著、護罩打開），換上新料，並清除操作紀錄與 DEMO。',restartAll);
  $('#bLogClr').onclick=()=>{$('#log').innerHTML='';resetLog();};
  $('#demoGrid').innerHTML=DEMOS.map(d=>`<button data-demo="${d.id}">${d.name}<small>${d.sub}</small>${d.curve?'<small class="dcurve">示範：兩軸聯動</small>':''}</button>`).join('');
  $('#demoGrid').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(S.demo&&S.demo.d.id===b.dataset.demo)return;
    confirmBox(`DEMO：${DEMOS.find(x=>x.id===b.dataset.demo).name}`,'會換上這個成品需要的材料，並自動完成開機與全部加工步驟（約 30～60 秒）。開始嗎？',()=>demoStart(b.dataset.demo));};
  $('#taskBox').onclick=taskClick;$('#taskBox').oninput=recInput;
  $('#mTask').onclick=e=>{if(e.target.closest('[data-close]'))$('#mTask').classList.remove('on');else if(e.target.closest('#tgAgain')){$('#mTask').classList.remove('on');if(TASK)taskStart(TASK.t.id);}};
  $('#demoStop').onclick=()=>{S.demo=null;abortProg();S.autoFeed=0;syncManualUI();demoUI();msg('已停止 DEMO。','info');};
  $$('.modal [data-close]').forEach(b=>b.onclick=()=>closeModal(b));
  $$('.modal').forEach(m=>m.addEventListener('pointerdown',e=>{if(e.target===m)m.classList.remove('on');}));
  $('#mPre').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#mD').value=b.dataset.d;$('#mL').value=b.dataset.l;};
  $('#mStockOk').onclick=()=>{const D=clamp(Math.round(+$('#mD').value||50),10,100),L=clamp(Math.round(+$('#mL').value||100),20,250);
    S.mat=$('#mMat').value;S.D=D;S.L=L;FJ.on=$('#mChuck').value[0]==='4';FJ.rough=$('#mChuck').value==='4r';S.rear=D<BORE?+$('#mRear').value:0;$('#mStock').classList.remove('on');newStock();updVals();updReadouts();if(R3&&R3.camMode==='pan')setCam('op');
    msg(`已裝夾新料：${MAT[S.mat].name} Ø${D} × ${L} mm。`,'ok');
    if(FJ.on)msg(`四爪夾頭：工件裝上後偏心，轉一圈跳動約 ${fjRunout().toFixed(2)} mm。開車前先用百分表找正（點夾頭選「百分表找正」）。`,'warn');
    if(S.rear)msg(`棒料從主軸後方伸出 ${S.rear} mm，後端沒有支撐：臨界轉速約 ${Math.round(rearRpm())} rpm，開車前先看清楚後方，轉速要低很多。`,'warn');
    else if(+$('#mRear').value)msg(`Ø${D} 的棒料穿不過主軸孔（Ø${BORE}），不能從後方伸出。`,'info');
    if(MAT[S.mat].hard)msg('熱處理鋼需用 CBN 刀片，傳統車床不建議車削。高速鋼車刀一切就會崩刃；碳化鎢車刀只能低轉速（V 約 40 m/min）、小吃刀量輕切。','warn');};
  $('#bSound').onclick=()=>{AU.on=!AU.on;if(AU.on){audioStart();AU.ctx&&AU.ctx.resume();}$('#bSound').classList.toggle('on',AU.on);};
  $('#bInsert').onclick=()=>{
    if(S.running||S.prog){msg('請先暫停並完成目前的加工再換刀片。','warn');return;}
    if(Math.abs(S.rpm)>20&&accidentMode()){triggerAccident('wrap','主軸還在轉就伸手換刀片，手套被旋轉的工件捲進去了！',{at:'work'});return;}
    if(spinning()||Math.abs(S.rpm)>1){msg('換刀片前請先停止主軸（等主軸完全停止）。','warn');return;}
    if(!ACC.broken&&!ACC.dBroken&&WEAR.wear<0.005){msg('車刀還是新的，不必換。','info');return;}
    repairTool(true);updReadouts();msg('已換上新刀片，刀況歸零。','ok');};
  $('#bAcc').classList.toggle('on',ACC.on);$('#bAcc').onclick=()=>{setAccident(!ACC.on);$('#bAcc').classList.toggle('on',ACC.on);
    msg(ACC.on?'後果模式已開啟：危險操作不會被擋下，會用 3D 演出機台、工件或刀具的損壞（教學課程中不會發生）。':'後果模式已關閉：安全連鎖會擋下錯誤操作。',ACC.on?'warn':'info');};
  $('#bMaster').classList.toggle('on',MASTER.on);$('#bMaster').onclick=()=>{setMaster(!MASTER.on);$('#bMaster').classList.toggle('on',MASTER.on);updReadouts();
    msg(MASTER.on?(AU.on?'師傅模式已開啟：切削中不再提醒，溫度與磨耗也不顯示，請靠眼睛和耳朵判斷。':'師傅模式已開啟，但音效關著：顫振和崩刃前兆主要靠聽，請打開「音效」。'):'師傅模式已關閉：恢復溫度、磨耗與切削中的提醒。',MASTER.on&&!AU.on?'warn':'info');};
  $('#bHap').classList.toggle('on',HAP.on);$('#bHap').onclick=()=>{setHaptics(!HAP.on);$('#bHap').classList.toggle('on',HAP.on);if(HAP.on)rumble(0.3,0.3,120);};
  $('#bLowGfx').classList.toggle('on',GFX.low);$('#bLowGfx').onclick=()=>{setLowGfx(!GFX.low);$('#bLowGfx').classList.toggle('on',GFX.low);
    msg(GFX.low?'低畫質（省電）已開啟：降低解析度、關閉陰影、每秒最多 30 格。邊緣鋸齒要重新整理頁面後才會改變。':'低畫質已關閉，恢復標準畫質。邊緣平滑（反鋸齒）要重新整理頁面後才會恢復。','info');};
  $('#bFine').classList.toggle('on',HW.fine);$('#bFine').onclick=()=>{setHwFine(!HW.fine);$('#bFine').classList.toggle('on',HW.fine);
    msg(HW.fine?'手輪微調已開啟：拖曳手輪的轉動量變成 1/5，適合最後幾刀進到尺寸。':'手輪微調已關閉：拖曳手輪恢復一比一。','info');};
  $('#droBtns').onclick=e=>{const b=e.target.closest('[data-d]');if(b)droKey(b.dataset.d);};
  $('#droSet').onclick=()=>droKey('xset');
  $$('.toolbar .tb,.toolbar .seg button,.toolbar .estop').forEach(b=>b.addEventListener('click',()=>clunk()));
  $('#selPaint').onchange=e=>{if(R3)applyPaint(e.target.value);};
  $('#camsel').onclick=e=>{const b=e.target.closest('button');if(b&&R3)setCam(b.dataset.cam);};
  $('#opgrid').onclick=e=>{const b=e.target.closest('button');if(b)setOp(b.dataset.op);};
  $('#selTool').onchange=e=>{S.toolMat=e.target.value;repairTool();updReadouts();log(`改用${e.target.selectedOptions[0].text}`,'info');};
  $('#selN').onchange=e=>{if(Math.abs(S.rpm)>20&&+e.target.value!==S.N&&accidentMode()){e.target.value=S.N;triggerAccident('gear','主軸還在轉就扳變速桿，齒輪硬碰硬打壞了！');return;}if(spinning()||Math.abs(S.rpm)>1){msg('主軸旋轉中不可變速！請先停車再扳變速桿。','danger');e.target.value=S.N;return;}S.N=+e.target.value;updVals();updReadouts();};
  $('#selF').onchange=e=>{S.f=+e.target.value;updVals();updReadouts();};
  $('#selP').onchange=e=>{S.pitch=+e.target.value;updVals();updReadouts();};
  $('#selR').onchange=e=>{S.nose=+e.target.value;updVals();updReadouts();};
  $('#selDD').onchange=e=>{const v=+e.target.value;
    if(S.op==='drill'&&(S.running||S.tz<endZ())){msg('鑽頭還在孔內！請先退出孔外，再換鑽頭。','warn');e.target.value=S.dd;return;}
    S.dd=v;if(S.op==='drill'){abortProg();tailHome();log(`換鑽頭：Ø${v} mm`,'info');}updVals();updReadouts();};
  $('#selRD').onchange=e=>{const v=+e.target.value;
    if(S.op==='ream'&&(S.running||S.tz<endZ())){msg('鉸刀還在孔內！請先退出孔外，再換鉸刀。','warn');e.target.value=S.rd;return;}
    S.rd=v;if(S.op==='ream'){abortProg();tailHome();log(`換鉸刀：Ø${v} H7`,'info');}updVals();updReadouts();};
  $('#rgDp').oninput=e=>{S.dp=+e.target.value;updVals();updReadouts();};
  $('#selCh').onchange=e=>{S.ch=+e.target.value;updVals();updReadouts();};
  $('#selPol').onchange=e=>{if(S.running||spinning()){msg('請先停主軸，再更換砂布的拿法。','warn');e.target.value=S.pol;return;}S.pol=e.target.value;updReadouts();log(`砂布：${e.target.selectedOptions[0].text}`,'info');};
  $('#rgA').oninput=e=>{S.a=+e.target.value;updVals();updReadouts();};
  $('#rgT').oninput=e=>{if(S.running){e.target.value=S.taper;return;}S.taper=+e.target.value;S.cu=0;S.gap.c=0;updVals();updReadouts();};
  $('#jogZ').onclick=e=>{const b=e.target.closest('button');if(b)jog(0,+b.dataset.z);};
  $('#jogX').onclick=e=>{const b=e.target.closest('button');if(b)jog(+b.dataset.x/2*(toolType()==='bore'?-1:1),0);};
  $('#jogC').onclick=e=>{const b=e.target.closest('button');if(b)jogC(+b.dataset.c);};
  $('#selBL').onchange=e=>{S.blk=+e.target.value;for(const ax of ['z','x','c'])S.gap[ax]=clamp(S.gap[ax],0,blOf(ax));log(`背隙設定：${e.target.selectedOptions[0].text}`,'info');};
  $('#segFeed').onclick=e=>{const b=e.target.closest('button');if(b)setAutoFeed(+b.dataset.af);};
  $('#segNut').onclick=e=>{const b=e.target.closest('button');if(b)setHalfNut(+b.dataset.hn===1);};
  let tabbed=false;   // 用 Tab 移動焦點時，空白鍵是按下那個按鈕；用滑鼠點過按鈕後，空白鍵仍是自動車一刀
  document.addEventListener('pointerdown',()=>{tabbed=false;},true);
  document.addEventListener('keydown',e=>{
    const k=e.key,dlg=[...$$('.modal.on')].pop();if(k==='Tab')tabbed=true;
    if(dlg){   // 視窗開著：Esc 關閉視窗，其他按鍵不會動到後面的機台
      if(k==='Escape'){if(!e.repeat&&!e.isComposing)dlg.classList.remove('on');}
      else if((k===' '||k==='Enter')&&!dlg.contains(e.target))e.preventDefault();
      return;}
    if(S.view!=='sim')return; if(e.target.matches('input,select,textarea'))return;
    if(e.ctrlKey||e.metaKey||e.altKey)return;   // 瀏覽器的組合鍵（重新整理、網址列、切換分頁等）
    if(k===' '&&tabbed&&e.target.closest('button,a'))return;
    if(k===' '){e.preventDefault();startPause();}
    else if(k==='r'||k==='R'){$('#bNew').click();}
    else if(k==='l'||k==='L'){S.labels=!S.labels;updToolbar();}
    else if(k==='m'||k==='M'){measure();}
    else if(k==='Escape'){if(!e.repeat)estop();}
    else if((k==='v'||k==='V')&&!e.repeat){nextCam(e.shiftKey?-1:1);}
    else if(k>='1'&&k<='6'&&k.length===1&&R3){setCam(CAMORDER[k-1]);}
    else if(k==='ArrowLeft'){e.preventDefault();jog(0,e.shiftKey?-0.1:-1);}
    else if(k==='ArrowRight'){e.preventDefault();jog(0,e.shiftKey?0.1:1);}
    else if(k==='ArrowUp'){e.preventDefault();jog((e.shiftKey?-1:-0.1)/2*(toolType()==='bore'?-1:1),0);}
    else if(k==='ArrowDown'){e.preventDefault();jog((e.shiftKey?1:0.1)/2*(toolType()==='bore'?-1:1),0);}
    else if(k===']'||k==='}'){e.preventDefault();jogC(e.shiftKey?0.25:0.025);}
    else if(k==='['||k==='{'){e.preventDefault();jogC(e.shiftKey?-0.25:-0.025);}
  });
}
export function jog(dx,dz){
  if(S.running){msg('自動加工中，請先暫停才能轉動手輪。','warn');return;}
  if(dz&&S.halfNut){msg('半螺帽嚙合中，縱向手輪轉不動。請先脫開半螺帽。','warn');dz=0;if(!dx)return;}
  if(S.prog){abortProg();}
  if(isTailOp()){   // 鑽孔：只有尾座套筒（Z）能動，鑽尖不超過縮回位置 S.qh
    if(dx&&!dz){msg('鑽孔時鑽頭在主軸中心線上，橫向不能動；請轉尾座手輪進給。','info');return;}
    if(dz)moveTool(0,Math.min(S.qh,Math.max(-5,S.tz+dz)));return;}
  if(dx){const d=Math.sign(dx);if(S.xDir&&d!==S.xDir)S.xFlips++;S.xDir=d;}   // 每次轉動都記錄，不會漏掉快速的換向
  const bx=blMove('x',dx),bz=blMove('z',dz);
  let nx=S.tx+bx.mv,nz=S.tz+bz.mv;
  nz=clamp(nz,-5,ST.L0+150);nx=clamp(nx,toolType()==='bore'?0.4:-1,ST.R0+70);
  const ox=S.tx,oz=S.tz;moveTool(nx,nz);
  if(dx){blSettle('x',bx.h,S.tx-ox);blHint('x',dx,bx.mv);}
  if(dz){blSettle('z',bz.h,S.tz-oz);if(S.hnWait)nutCheck();}
}
/* 複式刀座手輪：d>0 為進刀（順時針），單位 mm（沿複式刀座方向） */
export function jogC(d){
  if(S.running){msg('自動加工中，請先暫停才能轉動手輪。','warn');return;}
  if(isTailOp()){msg('鑽孔時用尾座手輪進給，複式刀座不動。','info');return;}
  if(S.prog){abortProg();}
  const cd=compDir(),b=blMove('c',d),mv=clamp(S.cu+b.mv,-60,90)-S.cu;
  const ox=S.tx,oz=S.tz;
  const nx=clamp(S.tx+mv*cd.ux,toolType()==='bore'?0.4:-1,ST.R0+70),nz=clamp(S.tz+mv*cd.uz,-5,ST.L0+150);
  moveTool(nx,nz);
  const moved=(S.tz-oz)*cd.uz+(S.tx-ox)*cd.ux;S.cu+=moved;
  blSettle('c',b.h,moved);blHint('c',d,b.mv);
  if(Math.abs(mv)>1e-9&&Math.abs(moved)<1e-9&&S.cu+b.mv!==clamp(S.cu+b.mv,-60,90))msg('複式刀座已到行程極限。','warn');
}
export function estop(){
  if(S.estop){S.estop=false;msg('已解除緊急停止。請確認安全後重新啟動主軸。','info');updToolbar();return;}
  S.estop=true;S.spindle=0;S.autoFeed=0;S.halfNut=S.hnWait=false;abortProg();syncManualUI();updToolbar();msg('緊急停止！所有動作已停止。','danger');
}
/* 夾頭扳手：每鎖一次夾緊程度 +35 %（手轉緊 30 % → 65 % → 100 %；放鬆後 35 → 70 → 100），放鬆 = 0 %。扳手沒插著會先插上 */
export function gripTighten(){
  if(Math.abs(S.rpm)>20&&accidentMode()){triggerAccident('key','夾頭還在轉就把扳手插上去，扳手被甩飛了！');return;}
  if(spinning()||Math.abs(S.rpm)>1){msg('主軸旋轉中不可操作夾頭扳手！','danger');return;}
  if(endZ()<=0){msg('夾頭上沒有工件：先裝夾新料。','info');return;}
  if(!S.keyIn){S.keyIn=true;log('插上夾頭扳手','info');}
  if(S.grip>=100){msg('夾頭已經鎖緊了（100%）。記得取下扳手再開車。','info');updToolbar();return;}
  S.grip=Math.min(100,S.grip+GRIP_STEP);log(`用夾頭扳手鎖緊：夾緊程度 ${S.grip}%`,'info');
  msg(S.grip>=100?'夾頭已鎖緊（100%）。扳手不離手：現在立刻取下扳手！':`夾緊程度 ${S.grip}%：再鎖一次才會鎖緊。`,S.grip>=100?'ok':'info');
  updToolbar();updReadouts();
}
export function gripLoosen(){
  if(Math.abs(S.rpm)>20&&accidentMode()){triggerAccident('key','夾頭還在轉就把扳手插上去，扳手被甩飛了！');return;}
  if(spinning()||Math.abs(S.rpm)>1){msg('主軸旋轉中不可操作夾頭扳手！','danger');return;}
  if(!S.keyIn){S.keyIn=true;log('插上夾頭扳手','info');}
  S.grip=0;log('放鬆夾頭：夾緊程度 0%','info');
  msg('夾頭已放鬆（0%）：工件可以取下或調整伸出長度。開車前一定要再鎖緊！','warn');
  updToolbar();updReadouts();
}
/* 停車等工件放涼：直接跳過等待的時間（任務進行中會算進用時） */
export function coolWork(){
  if(spinning()||Math.abs(S.rpm)>1){msg('先停止主軸，再等工件放涼。','warn');return;}
  const m=Math.max(1,Math.round(coolMinutes()));heatReset();taskSkip(m);log(`等工件放涼約 ${m} 分鐘`,'info');
  msg(`已等約 ${m} 分鐘（直接跳過），工件回到室溫 20 °C，現在量到的才是最後的尺寸。`,'ok');updToolbar();updReadouts();
}
export function measure(){
  if(Math.abs(S.rpm)>20&&endZ()>0&&accidentMode()){triggerAccident('caliper','主軸還在轉就拿卡尺去量，卡尺被工件捲走甩飛了！');return;}
  if(spinning()||S.spindle!==0||Math.abs(S.rpm)>1){msg('量測前必須先停止主軸（等主軸完全停止）！旋轉中量測非常危險。','danger');return;}
  const e=endZ();if(e<=0){msg('夾頭上沒有工件。','info');return;}
  const hk=heatK(),od=2*maxRin(e-3,e)*hk,odMin=2*minRin(0,e)*hk,odMax=2*maxR()*hk,id=2*maxRiIn(e-3,e)*hk;   // 熱的工件量起來比較大
  let t=T(`游標卡尺量測：全長 ${e.toFixed(2)} mm，端部外徑 Ø${od.toFixed(2)}`);
  if(odMin<odMax-0.01) t+=T(`（最小 Ø${odMin.toFixed(2)}、最大 Ø${odMax.toFixed(2)}）`);
  if(id>0) t+=T(`，內徑 Ø${id.toFixed(2)}`);
  if(ST.th.some(v=>v>0)){let tr=0;for(let i=0;i<ST.n;i++) if(ST.th[i]>0&&ST.r[i]>tr) tr=ST.r[i]; t+=T(`，螺紋 M${(2*tr).toFixed(0)}×${ST.pitch}`);if(ST.thBad)t+=T('（已亂牙，不合格）');}
  t+=' mm';const sh=od*(1-1/hk);if(sh>=0.005&&!masterOn())t+=T(`。工件還溫熱（約 ${Math.round(20+TH.dT)} °C），放涼後外徑會小約 ${sh.toFixed(3)} mm`);
  msg(t,'ok');S.meas++;   // 教學課程用來判斷「已量測」
}
