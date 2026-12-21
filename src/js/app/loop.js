/**
 * Main animation loop.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$,$$} from '../core/dom.js';
import {PI} from '../core/math.js';
import {S} from '../sim/state.js';
import {ST,toolType} from '../sim/workpiece.js';
import {spinning} from '../sim/cutting.js';
import {hwPos} from '../sim/compound.js';
import {nutCheck} from '../sim/thread-dial.js';
import {moveTool,toolChip} from '../sim/motion.js';
import {runProgram} from '../sim/programs.js';
import {stepParticles} from '../sim/particles.js';
import {drawDetail} from '../render/detail/detail-view.js';
import {updReadouts} from '../ui/readouts.js';
import {step3D} from '../render/three/workpiece-mesh.js';
import {need3D,perf3D,render3D} from '../render/three/power.js';
import {masterStep,msg} from '../ui/notify.js';
import {syncManualUI,updToolbar} from '../ui/controls.js';
import {droVals} from '../ui/dro.js';
import {updAudio} from '../audio/audio.js';
import {FOCUS,updFocus} from '../ui/cockpit.js';
import {updTouchWheels} from '../ui/dock.js';
import {recTick} from '../features/gallery.js';
import {padPoll} from '../input/gamepad.js';
import {ACC,accidentMode,stepAccident} from '../sim/accident.js';
import {HZ,stepHazard} from '../sim/hazard.js';
import {stepChatter} from '../sim/chatter.js';
import {stepHeat} from '../sim/thermal.js';
import {stepCentre} from '../sim/centre.js';
import {stepWhirl} from '../sim/whirl.js';
import {nestStep} from '../sim/nest.js';
import {stepCam} from '../render/three/camera.js';
import {wearStep} from '../sim/toolwear.js';
/* ---------- 主迴圈 ---------- */
let last=performance.now(),acc=0;
export function frame(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  {const tgt=spinning()?S.spindle*S.N*(1-HZ.droop):0,rate=S.estop?4000:(tgt===0?1300:1000),dr=tgt-S.rpm;
   S.rpm+=Math.sign(dr)*Math.min(Math.abs(dr),rate*dt);
   S.angle+=Math.sign(S.rpm)*Math.min(Math.abs(S.rpm),150)/60*2*PI*dt;}
  const sdt=dt*S.sim,dRev=S.rpm/60*sdt;
  S.rev+=dRev;S.ls+=S.pitch*dRev;
  padPoll(dt);
  const zEnd=accidentMode()?-4.9:1.5;   // 後果模式：進給不會自己停，會一路撞進夾頭
  if(S.running) runProgram(sdt);
  else if(S.halfNut){
    if(Math.abs(dRev)>0){const v=S.pitch*dRev;
      if(v>0&&S.tz-v<zEnd){S.halfNut=S.hnWait=false;syncManualUI();msg('接近夾爪！請及時脫開半螺帽。','danger');}
      else if(v<0&&S.tz-v>ST.L0+150){S.halfNut=S.hnWait=false;syncManualUI();msg('往復台已退到尾端，半螺帽已脫開。','warn');}
      else moveTool(S.tx,S.tz-v);}
  }
  else if(spinning()&&S.spindle>0){
    if(S.autoFeed===1){const v=S.f*S.N/60*sdt;if(S.tz-v<zEnd){S.autoFeed=0;syncManualUI();msg('接近夾爪，縱向自動進給已脫開。','warn');}else moveTool(S.tx,S.tz-v);}
    else if(S.autoFeed===2){const v=S.f*S.N/60*sdt,dir=toolType()==='bore'?1:-1;const nx=S.tx+dir*v;
      if(dir<0&&nx<-0.5){moveTool(-0.5,S.tz);S.autoFeed=0;syncManualUI();msg('已到中心，橫向自動進給已脫開。','info');}else if(dir>0&&nx>ST.R0){S.autoFeed=0;syncManualUI();}else moveTool(nx,S.tz);}
  }
  {const ch=wearStep(dt,sdt);if(ch)toolChip(ch);}
  stepHazard(dt);stepHeat(sdt);stepCentre(dt,sdt);stepChatter(dt);stepWhirl(dt);nestStep(sdt);
  if(S.hnWait&&!S.running) nutCheck();
  S.cutRate+=(S.remAcc/Math.max(dt,1e-3)-S.cutRate)*Math.min(1,dt*8);S.remAcc=0;S.cutLoad*=Math.exp(-dt*6);   // 吃刀負載：沒在切就很快歸零
  updAudio();
  if(Math.abs(S.rpm)<1&&!ACC.busy&&!ACC.open)masterStep();
  stepParticles(dt);
  step3D(dt);stepAccident(dt);stepCam(dt);
  const redraw=(S.view==='sim'||S.view==='parts')&&need3D(now);
  if(redraw){perf3D(now);render3D();}
  if(S.view==='sim') updTouchWheels();
  if(S.view==='sim'){
    if(redraw&&!$('#pip').classList.contains('hide'))drawDetail();
    if(FOCUS)updFocus();
    acc+=dt;if(acc>0.25){acc=0;updReadouts();updToolbar();
      const dv=droVals();$('#droZ').textContent=dv.z;$('#droX').textContent=dv.x;$('#droXn').textContent=S.dro.diam?'XØ':'XR';
      $('#droS').textContent=Math.round(Math.abs(S.rpm))+' rpm';
      $$('#droBtns [data-d]').forEach(b=>b.classList.toggle('on',(b.dataset.d==='abs'&&S.dro.inc)||(b.dataset.d==='rd'&&!S.dro.diam)||(b.dataset.d==='unit'&&S.dro.inch)));
      $('#droDial').textContent=`${(((Math.round(2*hwPos('x')/0.05))%100)+100)%100} 格`;}
  }
  recTick(now);
  requestAnimationFrame(frame);
}
