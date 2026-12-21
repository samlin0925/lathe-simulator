/**
 * Handwheel backlash and tool movement.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {T} from '../i18n/i18n.js';
import {clamp} from '../core/math.js';
import {S,blOf} from './state.js';
import {ST,endZ,maxRin,toolType} from './workpiece.js';
import {TAIL_HIT,applyTool,obstacle,spinning} from './cutting.js';
import {stopFeeds} from './programs.js';
import {spawnChips} from './particles.js';
import {R3} from '../render/three/machine.js';
import {dropPiece3D} from '../render/three/workpiece-mesh.js';
import {cueTip,log,msg} from '../ui/notify.js';
import {playCrash} from '../audio/audio.js';
import {TASK,taskUI} from '../features/tasks.js';
import {recCut,recPartOff} from '../features/gallery.js';
import {crashBuzz,rumble} from '../input/haptics.js';
import {ACC,accidentMode,triggerAccident} from './accident.js';
import {gripLoad,overhangLD} from './grip.js';
import {wearMark} from './toolwear.js';
import {fjRunout,fjTrue} from './fourjaw.js';
import {MAT,RT} from '../data/catalog.js';
import {HZ,eccCut,hazTip,hazardCut} from './hazard.js';
import {chatterCut} from './chatter.js';
import {fxPuff,fxSparks} from '../render/three/effects.js';
import {centreCut} from './centre.js';
import {heatCut} from './thermal.js';
import {drillK,drillLoad,drillPack,isTailOp,tailBreak,tailCut,tailEnter,tailLimit,tailOut,tailTool} from './tailstock.js';
/* ---------- 背隙：手輪轉動 d（滑台座標）後滑台實際要移動多少 ---------- */
export function blMove(ax,d){const B=blOf(ax),h=S.gap[ax]+d;return {h,mv:clamp(0,h-B,h)};}
export function blSettle(ax,h,moved){S.gap[ax]=clamp(h-moved,0,blOf(ax));}
export function blHint(ax,d,mv){
  if(!S.blk||ax==='z'||!d||Math.abs(mv)>1e-9)return;
  const now=performance.now();if(now-S.blTip<20000)return;S.blTip=now;
  msg(`背隙：手輪換向後，刻度環轉了但${ax==='x'?'橫向滑台':'複式刀座'}還沒動。退刀過頭要多退半圈再進刀，從同一方向對刻度。`,'info');
}
/* 擋下移動：停止自動進給、顯示訊息；危險（撞刀、吃刀過大等）時播放撞擊聲，k = 撞擊強度 0～1 */
function halt(t,lv,k){
  const demo=!!S.demo;stopFeeds();msg(t,lv);   // stopFeeds 會結束 DEMO，先記下
  if(lv==='danger'&&!demo){playCrash(k??0.7);crashBuzz(k??0.7);}
  return false;
}
/* 移動刀具；中途被擋下或出事時，前面已經切掉的部分照樣更新畫面、記進作品紀錄。回傳 true = 走完全程 */
export function moveTool(nx,nz){
  const cut={n:0},ok=moveSteps(nx,nz,cut);
  if(cut.n>0&&(ok||endZ()>0)){ST.dirty=true;recCut();detachCheck();}
  return ok;
}
function moveSteps(nx,nz,cut){
  const x0=S.tx,z0=S.tz,dx=nx-x0,dz=nz-z0,dist=Math.hypot(dx,dz);
  const steps=Math.max(1,Math.ceil(dist/0.05)),tail=isTailOp(),e=tail?endZ():0,acc=accidentMode();
  const pol=toolType()==='polish',bare=pol&&S.pol==='hand';   // bare：徒手拿砂布
  const bad=tail?ACC.dBroken:ACC.broken;   // 刀已經壞了：不再重複演出撞刀
  for(let k=1;k<=steps;k++){
    const x=x0+dx*k/steps,z=z0+dz*k/steps;
    if(tail){const lim=tailLimit(z); if(lim)return acc&&!bad&&lim[1]==='danger'?triggerAccident('drill',lim[0]):halt(lim[0],lim[1]); if(z>=e&&S.dIn)tailOut();}
    else{const ob=obstacle(x,z);
      if(ob&&bare&&acc&&!bad&&Math.abs(S.rpm)>20)return triggerAccident('emery','徒手拿的砂布碰到旋轉的夾爪，一瞬間就被勾住捲進去了！');
      if(ob)return !acc||bad?halt(ob,'danger',1):ob===TAIL_HIT?triggerAccident('tool',ob):chuckHit(ob);
      if(acc&&!bad&&S.tail&&toolType()==='bore'&&z<ST.L0+40)return triggerAccident('tool','搪孔刀撞到尾座活頂心！');}
    const t=applyTool(x,z,true);
    if(t.crash&&pol)return halt(t.crash,'warn');
    if(t.crash)return !acc||bad?halt(t.crash,'danger',0.8):triggerAccident(tail?'drill':S.op==='knurl'?'eject':'tool',t.crash);
    if(t.rem>1e-7){
      if(tail&&ACC.dBroken)return halt('鑽頭已經折斷，不能再鑽。請重新選一次加工種類，換上新的鑽頭。','warn');
      if(pol&&!spinning())return halt('工件沒有旋轉，砂布磨不到整圈。先讓砂布離開工件，啟動主軸後再輕輕靠上。','warn');
      if(bare&&!acc)return halt('不可以徒手拿砂布拋光旋轉的工件！請在「設定」分頁把砂布改成裝在夾具上。','danger');
      if(!spinning()){if(acc&&!bad&&(ACC.push+=dist)>0.3)return triggerAccident(tail?'drill':'static','工件沒有旋轉，還一直把刀往裡推，刀刃壓崩了！');   // 輕碰一下只提醒，繼續推才崩
        return halt(!S.power?'未開電源、主軸沒有轉動，車刀已碰到工件！':'主軸停止中，車刀碰到工件！請先將主軸操作桿扳至「正轉」。','danger',0.35);}
      if(!fjTrue()&&!S.demo&&acc&&!pol)eccCut();
      else if(!fjTrue()&&!S.demo&&!pol)return halt(`四爪夾頭還沒找正（跳動約 ${fjRunout().toFixed(2)} mm）：工件偏擺，車出來會偏心。請停車，用百分表找正後再切削。`,'warn');
      if(ST.bent)return acc?triggerAccident('eject','工件已經彎了還繼續切，從夾頭甩出去了！'):halt('工件已經彎曲，不能再切削。請重新裝夾新料。','warn');
      if(ACC.broken&&!tail&&acc){ACC.rub+=dist/steps;fxSparks([z+1,3,x+1],1,800);if(k%6===0)fxPuff([z+1,5,x],'dark',0.4);
        hazTip('rub','刀尖已經崩了還在切：刀桿磨在工件上，冒出火花和煙。立刻退刀、停車換刀！','danger');
        if(ACC.rub>2)return triggerAccident('rub','用崩損的刀繼續硬切，刀桿燒壞、工件拉傷！');}
      else if(ACC.broken&&!tail)return halt('車刀已崩損，不能再切削！請停車換刀片（數據頁「換刀片」，或重新選一次加工種類）。','warn');
      if(S.spindle<0&&!pol)return acc&&!bad?(tail?triggerAccident('drill','反轉鑽孔，鑽頭刃口磨壞、卡死折斷了！'):triggerAccident('rev','主軸反轉還進刀，刀片被工件掀起來了！')):halt('主軸反轉中，右手車刀無法正常切削，已停止進給。','warn');
      if(tail){ if(!S.dIn){const w=tailEnter(); if(w)msg(w,'warn');}
        const c=tailCut(z); if(c){if(!acc||S.op==='ream')return halt(c[0],c[1]);if(tailBreak(z))return triggerAccident('drill',c[0]);hazTip('jam',c[0]);}
        if(S.op==='drill'&&!S.demo){const q=drillLoad(z);S.cutLoad=Math.max(S.cutLoad,Math.min(1,q));
          if(!c&&(q>0.8||drillPack(z)>0.8))hazTip('pack','鑽頭聲音變沉、扭矩變大：切屑快塞滿了。請把鑽頭整個退出孔外排屑。');}
        if(acc&&S.op==='drill'&&S.f>0.04*S.dd&&S.running)return triggerAccident('drill',`Ø${S.dd} 鑽頭用 ${S.f.toFixed(2)} mm/rev 進給太大，鑽頭扭斷了！`); }
      const [engage,lim,rad]=engagement(x,z);
      if(engage>lim&&!S.demo){
        if(acc){const dep=rad||engage,g=gripCheck(x,z,dep);if(g!==true)return g;   // 抓不住才會飛出；抓得住時先壞的是刀
          return triggerAccident(ACC.broken?'rub':'chip',`一次吃刀約 ${dep.toFixed(1)} mm，太深了！夾頭還抓得住工件，但刀刃承受不住，崩裂了！`);}
        return halt(rad?`吃刀量過大（徑向 ${rad.toFixed(1)} mm、縱向已切入端面 ${engage.toFixed(1)} mm）！車外徑請分多刀車削；車端面時每刀縱向只進 0.5～2 mm，再橫向進給。`:`吃刀量過大（約 ${engage.toFixed(1)} mm）！可能崩刀或工件飛脫，請分多刀車削。`,'danger',Math.min(1,0.6+0.4*(engage/lim-1)));}
      if(!S.demo&&!tail&&lim>0)deepWarn(engage,lim);
      if(S.tail&&!S.demo)centreCut(cutForce(x,z,engage));
      if(!S.demo){const g=gripCheck(x,z,engage);if(g!==true)return g;}
      if(acc&&!tail){if(S.op==='part'&&S.f>=0.25&&(S.autoFeed||S.running)&&!bad)return triggerAccident('chip',`切斷刀又薄又長，${S.f.toFixed(2)} mm/rev 進給太大，刀身折斷了！`);
        if(!hazardCut(x,z,engage))return false;}
      if(!tail&&!ACC.broken)wearMark(x,lim>0?engage/lim:0);
      chatterCut(x,z,engage);
      const res=applyTool(x,z,false);cut.n+=res.rem;S.remAcc+=res.rem;S.lastCut=performance.now();
      if(!pol&&toolType()!=='knurl')heatCut(res.rem,tail?tailTool().D/4:Math.max(x,0),tail?drillK(z):1);
      if(res.def>0.02&&Math.min(...['bend','chat'].map(k=>performance.now()-(HZ.tip[k]||-9e9)))>4000)hazTip('spring',`讓刀：工件被切削力推開約 ${res.def.toFixed(2)} mm，直徑會比刻度大約 ${(2*res.def).toFixed(2)} mm。請用尾座頂住、減少吃刀量或進給量，最後不進刀再走一兩刀，停車量測。`);
      if(tail)spawnChips(res.rem,tailTool().D/2,e); else if(!pol)spawnChips(res.rem,x,z);
    }
    S.tx=x;S.tz=z;
  }
  if(dist>1e-9)ACC.push=0;
  return true;
}
/* 吃刀量接近上限的預警：S.cutLoad（吃刀量／上限，loop.js 逐格衰減）讓切削聲變沉；超過 75 % 時黃色提醒（4 秒一次）並讓手把輕震，
   在擋下或後果模式的事故發生之前，先讓人知道「再深就危險了」 */
let deepTip=0;
function deepWarn(engage,lim){
  const q=engage/lim;if(q>S.cutLoad)S.cutLoad=q;
  if(q<=0.75)return;
  const now=performance.now();if(now-deepTip<4000)return;deepTip=now;
  cueTip('deep',`吃刀量約 ${engage.toFixed(1)} mm，已到上限的 ${Math.round(q*100)}%：再深就可能崩刀或工件飛脫，剩下的分下一刀車。`,'warn');
  rumble(0.2+0.4*q,0.5,140);
}
/* 車刀崩刃（toolwear.js 的 wearStep 判定）：一般模式停止進給並標記車刀損壞，後果模式演出崩刀 */
export function toolChip(why){
  const t=`車刀崩刃！${why}`;
  if(accidentMode())return triggerAccident('chip',t);
  ACC.broken=true;halt(t,'danger',0.6);log('車刀已崩刃，換刀片（數據頁「換刀片」或重新選一次加工種類）後才能繼續切削。','danger');
  return false;
}
/* 刀具或刀座撞上夾頭（後果模式）。夾頭停著或慢轉：崩刀；轉速 JAW_RPM 以上：夾爪連續敲擊，工件被撞飛；
   自動進給：進刀桿的安全銷先剪斷；半螺帽：導螺桿硬拉，最嚴重。JAW_RPM 是教學用的概略分界 */
const JAW_RPM=600;
function chuckHit(ob){
  const rpm=Math.abs(S.rpm);
  if(rpm>20){
    if(S.halfNut)return triggerAccident('ram','半螺帽沒有脫開，往復台衝進旋轉中的夾頭！');
    if(rpm>=JAW_RPM&&toolType()!=='bore')return triggerAccident('jaw',`夾頭以 ${Math.round(rpm)} rpm 旋轉，刀具撞進夾爪，工件被撞飛！`);
    if(S.autoFeed)return triggerAccident('pin','自動進給沒有脫開，刀具頂到旋轉中的夾頭，安全銷剪斷了！');
  }
  return triggerAccident('tool',ob);
}
/* 這一步的切削負載：[切削力 N, 切削半徑 mm, 離夾頭端面 mm]，夾持力檢查用。
   鑽孔的力對稱，不會把工件扳歪，只剩扭矩：回傳 [扭矩 N·mm, 1, 0]。
   壓花、中心鑽、鉸刀的扭矩很小，不計（null） */
function cutForce(x,z,engage){
  const T=toolType(),m=MAT[S.mat],f=S.f,X=Math.max(x,0),i=clamp(Math.round(z/ST.dz),0,ST.n-1);
  const cut=(w,r)=>w>0?[m.kc*w*f,r,z]:null;
  switch(T){
    case 'turn':case 'profile':return cut(engage,X+engage/2);
    case 'part':return cut(ST.r[i]>X?3:0,X);
    case 'radius':return cut(engage>0?2*RT:0,X);
    case 'chamfer':return cut(engage*1.41,X+engage/2);
    case 'bore':{const k=clamp(Math.ceil(z/ST.dz-1e-6),0,ST.n-1);return cut(ST.r[k]>0?x-ST.ri[k]:0,X);}
    case 'thread':{if(!S.halfNut)return cut(2.3*(ST.r[i]-X),X);
      const d=Math.min(ST.r[i]-X,0.6134*S.pitch),p=ST.th[i];return d>p?[m.kc*0.577*(d*d-p*p),X,z]:null;}   // 60° 牙形這一刀切掉的截面積
    case 'drill':{const d0=2*ST.ri[clamp(Math.floor((z-0.5)/ST.dz),0,ST.n-1)],q=S.dd*S.dd-d0*d0;return q>0?[m.kc*f*q/8*drillK(z),1,0]:null;}
  }
  return null;
}
/* 夾持力檢查（各種切削）：負載超過 80 % 黃色警告，超過 100 % 一般模式擋下，後果模式工件鬆脫飛出。
   伸出長度超過直徑 4 倍又沒用尾座頂住時，每支料提醒一次。回傳 true = 可以繼續 */
let gripTip=0;
function gripCheck(x,z,engage){
  const T=toolType();
  if((T==='turn'||T==='profile')&&!ST.ldTip&&!S.tail&&S.op!=='face'&&overhangLD()>4){ST.ldTip=true;cueTip('ld',`伸出過長（伸出 ${endZ().toFixed(0)} mm，約直徑的 ${overhangLD().toFixed(1)} 倍）：請用尾座活頂心頂住工件，否則切削時工件會彎曲、振動，甚至從夾頭被扳出來。`,'warn');}
  const c=cutForce(x,z,engage);if(!c)return true;
  const ld=gripLoad(...c);
  if(ld>1){
    const t=S.grip>=100?`切削力超過夾頭能抓住的範圍（夾持負載約 ${Math.round(ld*100)}%），工件會從夾頭鬆脫！請減少吃刀量、進給量，伸出長時用尾座頂住。`:`夾持力不足（夾緊 ${S.grip}%，夾持負載約 ${Number.isFinite(ld)?Math.round(ld*100):'∞'}%）！切削力會把工件從夾頭扳出來。請停車、用夾頭扳手鎖緊夾頭，或減少吃刀量、進給量。`;
    if(accidentMode())return triggerAccident(S.grip>=100?'eject':'grip',t);
    return halt(t,'danger',0.8);
  }
  if(ld>0.8){const now=performance.now();if(now-gripTip>5000){gripTip=now;cueTip('grip',`夾持負載 ${Math.round(ld*100)}%，快要抓不住工件了：${S.grip<100?'請停車把夾頭鎖緊，':''}或減少吃刀量、進給量。`,'warn');}}
  return true;
}
/* 本步的吃刀量與上限 [mm, mm]。外徑車刀分三種情形：
   1. 橫向往中心進給、刀前方材料一路連到端面（車端面）：吃刀量是軸向寬度（端面車削深度），
      切屑斷面和外徑車削同樣是「深度 × 進給」，所以沿用外徑的徑向上限。
   2. 縱向移動：吃刀量是徑向深度（外徑車削）。但若刀尖右側連續的材料很短（刀尖在端面或段差面上只切入一點點），
      實際上是整段刀刃貼著端面軸向切入：徑向寬度不限制，只限制軸向切入量 max(2, R0×0.1) mm，
      避免「X 在外徑內、縱向碰端面再車端面」被誤判為吃刀過大，又能擋下一次縱向切入好幾 mm 的情形。
   3. 其他橫向移動（工件中段）：不檢查（行為與先前相同）。 */
function engagement(x,z){
  const T=toolType();if(T==='bore'||T==='thread'||T==='knurl'||T==='center'||T==='drill'||T==='ream'||T==='polish') return [0,1];
  if(T==='chamfer') return [Math.max(0,maxRin(z-6,z+6)-Math.max(x,0)),6.5];   // V 刀成形切削：橫向切入也算
  const i=clamp(Math.round(z/ST.dz),0,ST.n-1);
  if(T==='part') return [Math.max(0,ST.r[i]-x),ST.R0+1];
  if(T==='radius') return [Math.max(0,maxRin(z-RT,z+RT)-Math.max(x,0)),RT+2];   // 成型刀一次切入的深度（整段刀刃都在切）
  const radLim=Math.max(6,ST.R0*0.35),faceLim=Math.max(2,ST.R0*0.1),nx=Math.max(x,0);
  const run=(gt)=>{let k=Math.max(0,Math.ceil(z/ST.dz-1e-6));const kz=Math.floor((z+12)/ST.dz+1e-6),k1=Math.min(ST.n-1,kz),a=k;
    while(k<=k1&&(gt?ST.r[k]>nx+1e-4:ST.r[k]>=nx-1e-3)){k++;} return {len:(k-a)*ST.dz,face:k<=kz&&(k>=ST.n||ST.r[k]<=0)};};
  if(S.tx>x+0.01){const q=run(true);return [q.face?q.len:0,radLim];}
  const rad=Math.max(0,maxRin(z,z+12)-nx);
  if(rad<=radLim) return [rad,radLim];
  const q=run(false);return q.len<12-ST.dz?[q.len,faceLim,rad]:[rad,radLim];
}
function detachCheck(){
  const r=ST.r;let gap=-1;
  for(let i=0;i<ST.n;i++){ if(r[i]<=0){gap=i;break;} }
  if(gap<0) return;
  let any=false;for(let i=gap;i<ST.n;i++) if(r[i]>0){any=true;break;}
  if(!any) return;
  if(S.tail&&accidentMode()){triggerAccident('pinch','尾座頂心還頂著就切斷，切縫夾死切斷刀！');return;}
  let s=gap;while(s<ST.n&&r[s]<=0)s++;
  const piece={z0:s*ST.dz,r:Array.from(r.slice(s)),ri:Array.from(ST.ri.slice(s)),th:Array.from(ST.th.slice(s)),th2:Array.from(ST.th2.slice(s)),cutIn:Array.from(ST.cutIn.slice(s)),kn:Array.from(ST.kn.slice(s)),cut:Array.from(ST.cut.slice(s)),
    ra:Array.from(ST.ra.slice(s)),rai:Array.from(ST.rai.slice(s)),pitch:ST.pitch,thBad:ST.thBad,t:0};
  for(let i=s;i<ST.n;i++){r[i]=0;ST.ri[i]=0;ST.th[i]=0;ST.th2[i]=0;ST.kn[i]=0;ST.ra[i]=0;ST.rai[i]=0;ST.cm[i]=0;}
  S.falling=piece;if(R3)dropPiece3D(piece);recPartOff(piece);
  if(TASK){TASK.piece=piece;taskUI();}
  let e=0;for(let i=0;i<piece.r.length;i++) if(piece.r[i]>0) e=i;
  log(`工件已切斷落下，切下長度約 ${(e*ST.dz).toFixed(1)} mm`,'ok');msg('工件已切斷！切下的工件落入切屑盤。','ok');
}
