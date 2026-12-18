/**
 * Interactive lessons: step-by-step guided practice for complete beginners.
 * Each step says what to do and why, points the camera at the part, and moves on by
 * itself when the machine state shows the step is done.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {S} from '../sim/state.js';
import {setCam} from '../render/three/camera.js';
import {PICK} from '../input/pointer.js';
import {clearFlash,log,msg,updNext} from '../ui/notify.js';
import {syncManualUI,updToolbar} from '../ui/controls.js';
import {confirmBox,openPPE,restartAll,syncCondUI} from '../ui/dialogs.js';
import {focusPart,showTab} from '../ui/cockpit.js';
import {calc,updReadouts} from '../ui/readouts.js';
import {ST,endZ,maxRin} from '../sim/workpiece.js';
import {PI} from '../core/math.js';
import {MAT,SPEEDS} from '../data/catalog.js';
import {abortProg} from '../sim/programs.js';
import {TASK,setTask,taskUI} from './tasks.js';
import {isTailOp} from '../sim/tailstock.js';
import {CARE,careDone,careReset,clearChips,oilOn,scatterChips,unloadWork,wipeDown} from './care.js';
/* ---------- 互動式教學課程 ----------
   步驟欄位：t 要做什麼（也顯示在上方提示列）、d 說明、why 為什麼、part 聚焦的零件（labels.js 的 id）、cam 視角、
   btn／act 上方提示列的按鈕、pick 點到這個 3D 零件（pointer.js 的 ia id）就完成、done(b) 依機台狀態判斷完成（b 是進入步驟時記下的基準）、
   bad(b) 回傳提醒文字、how 補充的操作說明、fix {ia, f, tip} 點到 ia 裡的 3D 零件就執行 f(id)（收工保養：清切屑、上油……），點到別的零件提醒 tip、on() 進入步驟時先調整機台（例如把扳手插回去）、live() 回傳即時數據（HTML，每 0.25 秒更新）。沒有 pick／done 的步驟是「看完按下一步」。 */
const zNow=()=>S.tz-(S.dro.inc?S.dro.z0:ST.L0);   // 與 DRO 的 Z 相同（課程中用直徑模式、往復台車刀）
const xNow=()=>2*S.tx-(S.dro.inc?S.dro.x0:0);      // 與 DRO 的 XØ 相同
const odEnd=()=>{const e=endZ();return 2*maxRin(e-3,e);};   // 端部外徑（游標卡尺量的值）
/* 即時數據：切削速度與建議轉速、理論粗糙度 */
function liveV(){
  const c=calc(),Nr=1000*c.vrec/(PI*c.D);let best=SPEEDS[0];for(const s of SPEEDS) if(s<=Nr*1.05) best=s;
  return `<div>V = π × ${c.D.toFixed(0)} × ${S.N} ÷ 1000 = <b>${c.Vc.toFixed(1)}</b> m/min</div>`+
    `<div>建議 V ≈ ${c.vrec.toFixed(0)} m/min → N ≈ ${Nr.toFixed(0)} rpm → 檔位 <b>${best}</b> rpm</div>`;
}
function liveF(){
  const c=calc();
  return `<div>f = <b>${S.f.toFixed(2)}</b> mm/rev　r = ${S.nose} mm</div><div>Ra ≈ f² ÷ (32r) × 1000 = <b>${c.Ra.toFixed(2)}</b> µm</div>`;
}
/* 主軸為什麼轉不起來：開車的步驟卡住時告訴新手要先做什麼 */
const spinWhy=()=>S.estop?'緊急停止還按著：先按畫面下方的「解除急停」。':!S.power?'電源沒開：先開電氣箱的總電源。':
  S.keyIn?'夾頭扳手還插著：先點紅色扳手把它取下，主軸才轉得起來。':!S.guard?'夾頭護罩沒關：先點橘色護罩把它放下來。':'';
/* 課程的零件 id（labels.js）對應可以點的 3D 物件（pointer.js 的 ia id）：「看說明」的步驟點到圈起來的零件就算看過了 */
const PART_IA={hs:['speed'],sl:['speed'],ch:['chuck'],ck:['key'],gd:['guard'],wk:['work'],tl:['post'],tp:['post'],cp:['comp','cmw'],cs:['cw'],cw:['cw'],
  ap:['af','hn','aw'],aw:['aw'],fl:['af'],hn:['hn'],sp:['sp'],td:['td'],ts:['tail','tw'],es:['estop'],el:['elec','power','coolSw','lampSw'],dr:['dro'],gb:['feed'],lt:['lamp','lampSw'],nz:['nozzle'],pan:['pan'],wy:['ways'],ls:['screw'],fr:['screw']};
const READ_HINT='這一步只要看說明，不用操作機台。看完按「下一步 →」繼續。';
/* 第 6 課重複的動作：縱向車到 Z −40、退刀、進刀到某個直徑 */
const cutTo40=fin=>({t:'縱向車到 Z −40.00',part:'fl',done:()=>!S.autoFeed&&zNow()<=-39.85&&zNow()>=-40.3,
  d:fin?'精車的進給量小，自動進給走得比較慢，耐心等。到 Z −36 左右把自動進給桿扳回「停」，再搖縱向手輪慢慢停在 −40.00。':
    '點往復台上的自動進給桿選「縱向進給」，或按畫面下方的「縱向 ←」。車到 Z −36 左右就扳回「停」，改搖縱向手輪，看 DRO 停在 −40.00。',
  why:'自動進給走得均勻，表面比較漂亮；但快到尺寸時要改用手輪，才停得準，也不會撞到夾頭。',
  bad:()=>zNow()<-40.3?'車過頭了，長度已超過 40 mm。實際工作中這樣就不合格，下一刀要早一點脫開自動進給。':S.autoFeed===1&&zNow()<-36?'快到了！把自動進給桿扳回「停」，改搖縱向手輪。':''});
const backOut=()=>({t:'退刀：先退 X，再把車刀搖回端面外',part:'cw',done:()=>zNow()>=0.5,
  d:'橫向手輪先往外退 1～2 mm，讓刀尖離開工件表面；再轉縱向手輪，讓 Z 回到 +0.5 以上。',
  why:'先退 X，刀尖才不會在剛車好的表面上拖出一條刮痕。',
  bad:b=>S.tz>b.tz+1&&S.tx<b.tx+0.2?'要先退 X 再退 Z：刀尖貼著工件往回拖，會刮傷表面。':''});
const spinOn=d=>({t:'主軸正轉',part:'sp',done:()=>S.spindle===1&&Math.abs(S.rpm)>50,bad:spinWhy,d,how:'點主軸操作桿選「▲ 正轉」，或按畫面下方的「▲ 正轉」。'});
const measureStep=(t,d)=>({t,part:'wk',done:b=>S.meas>b.meas,d,why:'量測前一定要停車，而且要等主軸完全停止。'});
const LESSONS=[
  {id:'l1',no:1,name:'認識車床',sub:'找到每個部位在哪裡、做什麼用',
    steps:[
      {t:'車床是做什麼的？',cam:'all',d:'車床讓工件旋轉，再用固定的車刀把多餘的材料切掉，做出圓柱、階級、錐度、螺紋、孔這類圓形的零件。',
        why:'機台現在是關機狀態，很安全。拖曳畫面空白處可以轉動視角，滾輪可以縮放；滑鼠移到零件上會顯示名稱。每一步看完說明按「下一步」；要你動手的步驟，做對了會自動往下走。'},
      {t:'頭座：讓工件轉起來',part:'hs',d:'左邊的大箱子是頭座，裡面有主軸和變速齒輪。馬達帶動主軸，主軸再帶動夾頭和工件旋轉。'},
      {t:'點一下三爪夾頭',part:'ch',pick:'chuck',d:'夾頭裝在主軸前端，三支夾爪會同時收緊，把圓棒夾在正中心。點它會跳出選單，看看就好，點旁邊空白處就會關閉。'},
      {t:'夾頭扳手：用完一定要取下',part:'ck',on:()=>{if(!S.keyIn){S.keyIn=true;updToolbar();}},   // 前面步驟可能點過扳手把它取下了，插回去才看得到
        d:'夾頭上插著的紅色 T 形把手就是夾頭扳手。用扳手轉夾頭上的方孔，就能鎖緊或放鬆夾爪。看完按「下一步」。',
        why:'扳手插著就開車，扳手會被高速甩出去，這是車床最常見的重大事故之一。下一課會練習正確的順序。'},
      {t:'點一下工件',part:'wk',pick:'work',d:'工件就是被夾住、要被切削的材料。點工件會用游標卡尺量測，上方提示列會顯示全長與外徑。'},
      {t:'車刀與四方刀座',part:'tp',d:'四方刀座可以同時裝四支車刀，轉一下就能換刀。車刀伸出要短，刀尖要和工件中心一樣高。',
        why:'刀座上的鎖緊手柄鎖緊後，要停在朝操作者、與中心線約 45° 的位置；如果朝向夾頭，手去扳手柄時容易被旋轉的夾爪打到。'},
      {t:'往復台：帶著車刀走',part:'ap',mark:'往復台',d:'床鞍跨在床軌上，上面依序裝著橫向滑座、複式刀座（俗稱小刀台）和刀座；床鞍前面掛著護板，縱向手輪和各操作桿都在護板上。床鞍和護板合起來叫往復台，沿著床軌左右移動，車刀就跟著走。'},
      {t:'轉動縱向手輪，讓車刀左右移動',part:'aw',done:b=>Math.abs(S.tz-b.tz)>=5,
        d:'拖曳 3D 機台上的大手輪轉圈，或用畫面下方的「縱向手輪 Z」，也可以把滑鼠移到手輪上滾動滾輪。',
        why:'往復台左右移動的方向叫 Z 軸，和主軸平行，決定車多長。'},
      {t:'轉動橫向手輪，讓車刀前後移動',part:'cw',done:b=>Math.abs(S.tx-b.tx)>=0.5,
        d:'轉動往復台上的小手輪，或用畫面下方的「橫向手輪 X」。車刀會靠近或離開工件中心。',
        why:'前後移動的方向叫 X 軸，和主軸垂直，決定切多深、車出多大的直徑。'},
      {t:'點一下主軸操作桿',part:'sp',pick:'sp',d:'主軸操作桿控制主軸正轉、停止與反轉。現在沒有開電源，選了也不會轉，下一課才會開車。'},
      {t:'點一下尾座',part:'ts',pick:'tail',d:'尾座在床台右邊，可以裝頂心撐住長工件，或裝鑽頭在工件中心鑽孔。點它會跳出選單，看看就好。'},
      {t:'電氣箱：總電源在這裡',part:'el',d:'左邊床腳上的電氣箱有紅色的總電源旋鈕，旁邊是切削液和工作燈開關。開機、關機都從這裡開始。'},
      {t:'緊急停止按鈕',part:'es',d:'緊急停止按鈕在頭座正面，是黃色底座上的紅色蘑菇頭。',
        why:'發生任何意外，第一個動作就是拍下緊急停止按鈕，所以每次開機前都要先確認它在哪裡。'},
      {t:'床台與床軌',part:'wy',mark:'床台與床軌',d:'最下面的床台承載整台機器，上面的床軌是經過研磨的精密滑軌，往復台和尾座都在上面滑動。',
        why:'床軌決定車床的精度，不可以把工具、量具放在床軌上。'},
    ],
    end:'你已經認識車床的主要部位。下一課學怎麼安全地開機、停機。'},
  {id:'l2',no:2,name:'安全與開機',sub:'正確的開機、停機與緊急停止',
    setup:()=>{S.ppe=false;S.grip=30;},   // 上課要親手做一次個人防護檢查、用扳手鎖緊夾頭
    steps:[
      {t:'先穿對、戴對',cam:'op',done:()=>S.ppe,on:()=>{if(!S.ppe)openPPE();},btn:'檢查',act:()=>openPPE(),
        d:'開機前做個人防護檢查：不戴手套（也不戴手錶、戒指）、袖口扣好或穿短袖、長髮盤起並戴帽、戴護目鏡。在檢查表上逐項打勾，按「完成檢查」。',
        why:'旋轉的工件會把手套、袖口、頭髮捲進去，這類事故往往一瞬間就發生。'},
      {t:'先找到緊急停止按鈕',part:'es',d:'開機前，先確認紅色緊急停止按鈕的位置。',why:'出事的時候沒有時間找，手要能直接拍到。'},
      {t:'開機前檢查',part:'ow',d:'看頭座正面的油窗，確認潤滑油有油；主軸操作桿要在「停止」；床軌和刀座上不可以放工具、量具或抹布。',
        why:'沒有潤滑油就開車會燒壞軸承和齒輪；操作桿不在停止位置，一開電源主軸就可能突然轉起來。'},
      {t:'用扳手鎖緊夾頭',part:'ck',done:()=>S.grip>=100,live:()=>`夾緊程度：<b>${S.grip}%</b>`,
        bad:()=>!S.keyIn&&S.grip<100?'扳手先不要取下：工件還沒鎖緊。點夾頭，選「夾頭扳手｜鎖緊」會把扳手插回去。':'',
        d:'新料裝上去時只用手轉緊（夾緊 30%）。點夾頭上的紅色扳手，選「鎖緊夾頭｜轉一下」，鎖到 100%（也可以按「開關」區的「夾頭」按鈕）。',
        why:'夾頭沒鎖緊，切削力或主軸起動的慣性會讓工件在夾爪裡打滑，甚至整支飛出去。工件伸出越長、吃刀越重，需要的夾持力越大。'},
      {t:'取下夾頭扳手',part:'ck',done:()=>!S.keyIn,d:'工件已經鎖緊，但扳手還插在夾頭上。點夾頭上的紅色扳手，選「取下扳手」。',
        why:'規矩是「扳手不離手」：夾完立刻取下，手上沒拿著扳手，才可以開車。本機有安全連鎖，扳手插著主軸不會轉，但真的車床不一定有。'},
      {t:'關上夾頭護罩',part:'gd',done:()=>S.guard,d:'點橘色透明護罩，把它放下來。',
        why:'護罩擋住飛出的切屑與切削液。它有安全連鎖：護罩沒關，主軸不能啟動；轉動中打開，主軸會立刻停止。'},
      {t:'開啟總電源',part:'el',done:()=>S.power&&!S.estop,bad:()=>S.estop?'緊急停止按鈕被按下了，電源開不了：先按畫面下方的「解除急停」，再開總電源。':'',d:'點床腳電氣箱上的紅色總電源旋鈕。數位顯示器（DRO）會亮起來。'},
      {t:'確認轉速',part:'sl',d:'轉速由頭座的變速桿決定，這一課已經設成 450 rpm。',
        why:'變速一定要在主軸完全停止時做，旋轉中扳變速桿會打壞齒輪。'},
      {t:'站對位置，手不碰旋轉的東西',d:'站在車刀前方操作手輪，不要站在夾頭旋轉面的正前方。不要伸手去摸旋轉中的工件，也不要用手拉切屑。',
        why:'工件或夾爪如果飛出，會沿著旋轉面甩出去；切屑又燙又利，要停車後用鉤子或刷子清理。'},
      {t:'主軸操作桿扳到「正轉」',part:'sp',done:()=>S.spindle===1&&Math.abs(S.rpm)>50,bad:spinWhy,
        d:'點護板右側的主軸操作桿選「▲ 正轉」，或按畫面下方的「▲ 正轉」。工件會慢慢加速到設定轉速。',
        why:'一般車削都用正轉，車刀的刀面朝上才切得到材料；反轉只在特殊加工時使用。'},
      {t:'把主軸停下來',part:'sp',done:()=>S.spindle===0&&Math.abs(S.rpm)<1,d:'把主軸操作桿扳回「■ 停止」，等工件完全停下來。',
        why:'量測、換刀、清切屑、變速之前都要先停車，而且要等它完全停止，不可以用手去煞。'},
      {t:'練習按下緊急停止',part:'es',done:()=>S.estop,d:'按下紅色緊急停止按鈕，或按畫面下方的「緊急停止」。所有動作會立即停止。'},
      {t:'解除緊急停止',part:'es',done:()=>!S.estop,d:'確認狀況安全後，再按一次「解除急停」。',
        why:'解除後主軸不會自己轉起來，要重新扳到正轉，這是為了避免機器突然啟動。'},
      {t:'關機：關閉總電源',part:'el',done:()=>!S.power,d:'再點一次電氣箱的總電源旋鈕把電源關掉。',
        why:'離開機台前一定要停機、斷電，別人才不會誤觸啟動。下課前還要清掉切屑、擦乾淨機台。'},
      {t:'把順序記起來',d:'開機：穿戴檢查 → 鎖緊夾頭 → 取下扳手 → 關護罩 → 開電源 → 主軸正轉。停機：停主軸 → 等它完全停止 → 關電源。'},
    ],
    end:'你已經會安全地開機、停機和使用緊急停止。下一課學手輪的刻度和數位顯示器。'},
  {id:'l3',no:3,name:'手輪與刻度',sub:'一格多少、直徑與半徑、背隙、DRO 歸零',
    setup:()=>{Object.assign(S,{power:true,keyIn:false,guard:true});S.dro={x0:0,z0:0,inc:false,diam:true,inch:false};},
    steps:[
      {t:'這一課不用開主軸',cam:'op',d:'電源已經開了、扳手已取下、護罩已關。這一課只轉手輪，學會看刻度和 DRO。主軸停著，車刀不會切到東西。'},
      {t:'認識數位顯示器（DRO）',part:'dr',d:'DRO 用光學尺量出車刀的實際位置。XØ 是刀尖所在位置的直徑；Z 是車刀離工件端面的距離，往夾頭方向是負的。',
        why:'畫面下方和「機台」分頁也有一樣的 DRO 讀值，看哪個都可以。'},
      {t:'縱向手輪往夾頭方向轉，讓 Z 減少 10 mm 以上',part:'aw',done:b=>S.tz<=b.tz-10,
        d:'看著 DRO 的 Z 值變小。縱向手輪轉一圈，往復台移動 25 mm。',
        bad:b=>S.tz>b.tz+5?'方向反了：Z 要變小，車刀要往左（夾頭方向）移動。':''},
      {t:'按 DRO 的「Z0」把 Z 歸零',done:()=>S.dro.inc&&Math.abs(S.dro.z0-S.tz)<0.01,
        d:'點 3D 數位顯示器螢幕下方的「Z0」鍵，或「機台」分頁的「Z 歸零」。Z 會變成 0.000。',
        why:'歸零就是「從這裡開始算」。要量移動了多少時，先在起點歸零，就不用自己相減。'},
      {t:'把車刀往夾頭方向移動到 Z −15.00',part:'aw',done:()=>S.dro.inc&&Math.abs(zNow()+15)<=0.2,
        d:'轉縱向手輪，看著 DRO 停在 −15.00 附近（誤差 0.2 mm 內）。快到的時候轉慢一點，或用滾輪一格一格轉。',
        why:'用滑鼠或手指很難轉得準時，可以到「機台」分頁的「開關」打開「手輪微調」：拖曳手輪的轉動量變成 1/5。',
        bad:()=>zNow()<-15.5?'超過了：往回轉一點，回到 −15.00。':''},
      {t:'橫向手輪的刻度環',part:'cw',d:'橫向手輪上有刻度環，一圈 100 格。本機每格是直徑 0.05 mm：進 1 格，車刀只往中心移動 0.025 mm，但工件兩邊都被切，直徑就少了 0.05 mm。',
        why:'車床圖面標的都是直徑，所以刻度直接用直徑標示，進刀時不用再乘 2。'},
      {t:'橫向進刀 20 格，讓 XØ 減少 1.00 mm',part:'cw',done:b=>Math.abs(2*(b.tx-S.tx)-1)<=0.03,
        d:'順時針轉橫向手輪（或按「機台」分頁的「進.05」），看 DRO 的 XØ 和畫面下方的刻度格數。20 格 × 0.05 = 1.00 mm。',
        bad:b=>2*(b.tx-S.tx)>1.1?'進過頭了：把手輪往回轉一點再試。注意往回轉時刀會先停住不動，下一步就會講到原因。':2*(S.tx-b.tx)>0.5?'方向反了：順時針轉是進刀，XØ 會變小。':''},
      {t:'把 DRO 切換成半徑顯示',done:()=>!S.dro.diam,d:'點 DRO 的「R / D」鍵，或「機台」分頁的「直徑／半徑」。XØ 會變成 XR，數字剛好減半。',
        why:'切換成半徑就能看出：車刀實際移動的距離只有直徑變化的一半。'},
      {t:'切回直徑顯示',done:()=>S.dro.diam,d:'再按一次「R / D」，回到 XØ。之後的課都用直徑顯示。'},
      {t:'手輪換方向：先退 5 格，再進 5 格',part:'cw',done:b=>S.xFlips>b.flips&&S.xDir<0,
        d:'先逆時針退刀，再順時針進刀，同時看 DRO 的 XØ。換方向的時候，刻度環會先空轉約 2 格，XØ 卻不動。',
        why:'這就是背隙：螺桿和螺帽之間有一點間隙，手輪換方向時要先把間隙轉完，滑台才會動。'},
      {t:'消除背隙的方法',d:'退刀退過頭時，不要只倒轉幾格回來：要多退半圈，再從進刀方向轉回刻度。永遠從同一個方向對刻度，讀數才準。',
        why:'DRO 量的是滑台的實際位置，不受背隙影響；刻度環量的是手輪，會受背隙影響。'},
    ],
    end:'你已經會轉手輪、看刻度和用 DRO 量距離。下一課學怎麼選轉速和進給量。'},
  {id:'l4',no:4,name:'轉速與進給',sub:'切削速度 V = πDN／1000、選檔位、進給量與表面粗糙度',
    setup:()=>Object.assign(S,{power:true,keyIn:false,guard:true}),
    steps:[
      {t:'轉速為什麼要選？',cam:'op',d:'電源已經開了、扳手已取下、護罩已關。車削快不快，要看的不是轉速，而是「切削速度 V」：工件表面每分鐘經過刀尖幾公尺。同樣 450 rpm，粗的工件表面跑得比細的快很多。',
        why:'V 太高，刀尖過熱很快就磨損、燒掉；V 太低，切削不順、表面粗糙，還容易在刀尖黏上一層材料（積屑刃）。'},
      {t:'切削速度公式：V = πDN／1000',live:liveV,d:'D 是工件直徑（mm），N 是主軸轉速（rpm），除以 1000 是把 mm 換成 m。下面是現在的數值：Ø50 的工件用 450 rpm，V 約 70.7 m/min。',
        why:'工件轉一圈，表面走過的長度就是圓周長 πD；再乘上每分鐘轉幾圈，就是每分鐘走幾公尺。'},
      {t:'建議的切削速度由材料和刀具決定',d:'材料越硬，V 要越低；刀具越耐熱，V 可以越高。本機用的參考值（m/min）：S45C 中碳鋼用高速鋼車刀 25、碳化鎢車刀 120；鋁合金 6061 用高速鋼 90、碳化鎢 400。這一課用碳化鎢車刀車 S45C，建議 V 約 120 m/min。',
        why:'實際的建議值要查刀具廠商的型錄，這些數字是入門用的參考。'},
      {t:'反過來算轉速：N = 1000V／(πD)',live:liveV,d:'1000 × 120 ÷ (π × 50) ≈ 764 rpm。變速箱只有固定的幾個檔位，所以選不超過計算值、最接近的檔位：710 rpm。',
        why:'寧可慢一檔，不要快一檔：轉速太高，刀具壽命會掉得很快。'},
      {t:'把轉速設成 710 rpm',part:'sl',live:liveV,done:()=>S.N===710,
        d:'點頭座上的主軸變速桿選 710 rpm，或用「設定」分頁的「主軸轉速」。主軸現在是停的，可以直接變速。看下面的 V 變成多少。',
        why:'變速一定要在主軸完全停止時做。'},
      {t:'進給量 f：每轉一圈，車刀走多少',d:'進給量的單位是 mm/rev：主軸轉一圈，車刀沿著 Z 前進幾 mm。f = 0.2 就是每轉一圈前進 0.2 mm；在 710 rpm 時，每分鐘前進 0.2 × 710 = 142 mm。',
        why:'刀尖在工件表面留下螺旋狀的刀痕，相鄰兩條刀痕的間距就是 f。'},
      {t:'把進給量調到 0.30 mm/rev',part:'gb',live:liveF,done:()=>S.f===0.3,
        d:'點床頭下方的進給箱選 0.30 mm/rev，或用「設定」分頁的「進給量」。看下面的理論粗糙度 Ra 變大了。'},
      {t:'再把進給量調到 0.10 mm/rev',part:'gb',live:liveF,done:()=>S.f===0.1,
        d:'進給量變成三分之一，Ra 大約變成九分之一：粗糙度和 f 的平方成正比。',
        why:'Ra ≈ f²／(32r)，r 是車刀的刀鼻半徑（本機預設 0.8 mm）。刀鼻半徑越大，表面也越光滑。'},
      {t:'粗車與精車',d:'粗車是為了快速去除材料：切削深度大（每刀 1～2 mm）、進給量大（0.2～0.3 mm/rev）。精車是為了尺寸和表面：切削深度小（0.1～0.3 mm）、進給量小（0.05～0.1 mm/rev）。',
        why:'進給量和切削深度越大，切削力和需要的馬達功率越大。超過機台的能力，主軸會悶住、車刀會崩。'},
      {t:'試車用粗車條件：進給量調回 0.20',part:'gb',live:liveF,done:()=>S.f===0.2,
        d:'等一下試車的切削深度是 2 mm，屬於粗車，所以進給量也要用粗車的 0.20 mm/rev。點進給箱或「設定」分頁的「進給量」選 0.20。',
        why:'切削深度和進給量要配成一組：深切配大進給去料快；淺切配小進給表面好。深切又用很小的進給，刀尖只在磨擦，容易振刀。'},
      spinOn('主軸會轉到 710 rpm。轉速越高，越要注意手和衣袖不要靠近夾頭。'),
      {t:'按「自動車一刀」試車',done:b=>S.passes>b.passes,live:liveF,
        d:'按畫面下方的「▶ 自動車一刀」，機台會用現在的轉速 710 rpm、進給量 0.20 和切削深度 2 mm，自動車一刀外徑。看看切屑和車出來的表面。',
        why:'自動車一刀是示範用。下一課開始，要自己搖手輪車削。'},
      {t:'「數據」分頁',d:'「數據」分頁會算出切削速度、進給量、切削深度、材料移除率、所需功率、理論粗糙度和預估加工時間，下面還有轉速建議和警告。以後選切削條件時，可以打開來對照。'},
    ],
    end:'你已經會依材料和直徑算出轉速、依粗車或精車選進給量。下一課學對刀和車端面。'},
  {id:'l5',no:5,name:'對刀與端面車削',sub:'碰端面設 Z0、車端面、試車外徑後設定 X',
    setup:()=>{Object.assign(S,{power:true,keyIn:false,guard:true,N:710});Object.assign(S.dro,{xset:false,zset:false,diam:true,inch:false});},
    steps:[
      {t:'為什麼要對刀？',cam:'op',d:'DRO 只知道車刀走了多少，不知道工件在哪裡。對刀就是用車刀輕輕碰一下工件，告訴 DRO：「刀尖在這裡時，Z 是 0」、「刀尖在這裡時，直徑是多少」。',
        why:'每次換刀、換工件都要重新對刀，DRO 上的數字才代表工件真正的尺寸。'},
      {t:'加工方式選「端面車削」',part:'tp',done:()=>S.op==='face',
        d:'到「設定」分頁的「加工方式」選「端面車削」，或點四方刀座從選單選。用的是同一支外徑車刀，只是改成從外往中心橫向車。',
        why:'鋸下來的材料端面不平，長度也不準。先把端面車平，當作量長度的基準面。'},
      {t:'刀尖要和工件中心一樣高',part:'tl',d:'車端面最能看出刀尖高度對不對：刀尖太高或太低，車到中心會留下一個小凸台，車刀還可能崩掉。本機的車刀已經裝好在中心高度。',
        why:'實際裝刀時，用尾座頂心的尖端比對，在刀把下面墊薄墊片調整高度。'},
      spinOn('轉速已經設成 710 rpm（上一課算的 S45C Ø50 用碳化鎢車刀的檔位）。'),
      {t:'讓刀尖輕輕碰到端面',part:'aw',done:()=>S.tx<ST.R0-0.2&&S.tz<=ST.L0+0.02&&S.tz>=ST.L0-0.5,
        d:'先轉橫向手輪，讓刀尖移到外徑內側一點（XØ 約 46～49）。再慢慢轉縱向手輪往夾頭方向，碰到端面、一出現切屑就停。',
        why:'不要用力撞上去，接近時改用滾輪一格一格轉。',
        bad:()=>S.tz<ST.L0-0.5?'碰太深了。沒關係，下一步一樣在這裡歸零。':''},
      {t:'按 DRO 的「Z0」',part:'dr',done:()=>S.dro.zset&&Math.abs(S.dro.z0-S.tz)<0.01,
        d:'刀尖停在端面上，按 DRO 的「Z0」（或「機台」分頁的「Z 歸零」），Z 變成 0.000。',
        why:'這就是 Z 方向的對刀：從現在起，Z 讀數就是刀尖離端面多遠。'},
      {t:'橫向退刀到外徑外面',part:'cw',done:()=>S.tx>ST.R0+0.5,
        d:'逆時針轉橫向手輪，讓 XØ 大於 51，刀尖離開工件外徑。縱向手輪不要動。'},
      {t:'縱向進刀到 Z −0.50',part:'aw',done:()=>Math.abs(zNow()+0.5)<=0.05,
        d:'往夾頭方向轉縱向手輪，看 DRO 停在 −0.50。這 0.5 mm 就是這一刀端面要車掉的量。',
        bad:()=>zNow()<-0.6?'超過了：往回多退一點，再從右往左轉到 −0.50（消除背隙）。':''},
      {t:'橫向進給，車到中心',part:'fl',done:()=>endZ()<=ST.L0-0.3,
        d:'點自動進給桿選「橫向進給」，或按畫面下方的「橫向 ↑」，車刀會從外往中心車，到中心自動停止。也可以自己轉橫向手輪。',
        why:'車端面時，越接近中心切削速度越低，表面會稍微粗一點，這是正常的。真的車床車端面前要鎖緊床鞍固定螺絲，往復台才不會被切削力推開，端面才會平。'},
      {t:'在新的端面重新按「Z0」',part:'dr',done:()=>S.dro.zset&&Math.abs(S.dro.z0-S.tz)<0.01&&S.dro.z0<ST.L0-0.2,
        d:'刀尖現在就在車好的端面上，再按一次「Z0」。以後量長度都從這個新端面算起。'},
      {t:'X 對刀：先試車一小段外徑',part:'aw',done:()=>zNow()<=-5&&odEnd()<2*ST.R0-0.2,
        d:'先往右退出端面，再把刀尖移到 XØ 49 左右（比外徑小 1 mm）。然後往夾頭方向搖縱向手輪，車出約 5 mm 長的一段外徑。',
        why:'X 對刀要用車出來、量得到的直徑，所以先車一小段。'},
      {t:'只退 Z，X 不要動',part:'aw',done:()=>S.tz>endZ()+1&&Math.abs(2*S.tx-odEnd())<0.01,
        d:'只轉縱向手輪，讓車刀往右離開工件。橫向手輪千萬不要動，刀尖的 X 位置要停在剛剛車出的直徑上。',
        bad:()=>S.tz>endZ()+1&&Math.abs(2*S.tx-odEnd())>=0.01?'X 動到了：刀尖已經不在剛才車的直徑上。請再車一小段外徑，然後只退 Z。':''},
      measureStep('停車，量剛才車的外徑','把主軸停下來，等它完全停止後點工件（或「機台」分頁的「游標卡尺量測」）。上方提示列會顯示「端部外徑」，把數字記下來。'),
      {t:'輸入量得的直徑，按「對刀設定 X」',done:()=>S.dro.xset&&S.dro.diam&&Math.abs(xNow()-odEnd())<0.02&&Math.abs(2*S.tx-odEnd())<0.01,
        bad:()=>Math.abs(2*S.tx-odEnd())>=0.01?'X 動到了：刀尖已經不在量測的直徑上，這樣設定 X 會不準。請再車一小段外徑、只退 Z、停車量測，再輸入。':'',
        d:'到「機台」分頁的 DRO，在輸入框填入剛才量到的端部外徑，再按「對刀設定 X」。XØ 會變成你輸入的數字。',
        why:'模擬器的 X 讀數其實本來就是準的；但真的車床換刀、換工件後，X 要這樣重新對刀才會準。'},
      {t:'對刀完成',d:'現在 Z 是從新端面算起的距離，XØ 是刀尖會車出來的直徑。下一課就用這兩個數字照圖面車外徑。'},
    ],
    end:'你已經會車端面，也會用試車、量測來對刀。下一課照圖面把外徑車到尺寸。'},
  {id:'l6',no:6,name:'外徑車削',sub:'粗車兩刀、量測、精車到 Ø46 ±0.1、長 40',
    setup:()=>Object.assign(S,{power:true,keyIn:false,guard:true,N:710,f:0.2,sim:1}),   // 實際速度：5× 時自動進給每秒近 12 mm，來不及在 Z −40 前脫開
    steps:[
      {t:'看懂圖面',cam:'op',d:'S45C Ø50 的圓棒，要從端面起車出一段 Ø46 ±0.1、長 40 mm 的外徑。±0.1 表示車出 Ø45.90～Ø46.10 都合格。',
        why:'直徑要車掉 4 mm，一刀車完太多，所以分成粗車和精車。'},
      {t:'加工計畫',d:'粗車第 1 刀：Ø50 → Ø48。粗車第 2 刀：Ø48 → Ø46.40，留 0.4 mm 給精車。量測後，精車到 Ø46.00。',
        why:'粗車的尺寸不會剛好。先留一點，量過再精車，才不會車小。外徑車小了就補不回來。'},
      {t:'DRO 已經對好',part:'dr',d:'這一課的 DRO 用 ABS（絕對座標）：XØ 就是刀尖的直徑，Z 以端面為 0，往夾頭方向是負的。上一課學過對刀，這一課專心練車削。'},
      spinOn('轉速 710 rpm、進給量 0.20 mm/rev，是 S45C Ø50 粗車用的條件。這一課的模擬速度是 1×（實際速度），自動進給才來得及在尺寸前停下。'),
      {t:'把車刀移到端面前方，Z 在 +1～+5 之間',part:'aw',done:()=>zNow()>=1&&zNow()<=5,
        d:'轉縱向手輪，讓車刀在端面右邊、還沒碰到工件的位置。'},
      {t:'粗車第 1 刀：橫向進刀到 XØ 48.00',part:'cw',done:()=>Math.abs(xNow()-48)<=0.05&&zNow()>0.3,
        d:'從外往內轉橫向手輪，看 DRO 的 XØ 停在 48.00（誤差 0.05 內）。快到時用滾輪一格一格轉。',
        bad:()=>xNow()<47.9?'進過頭了：多退半圈，再慢慢進到 48.00（消除背隙）。':''},
      cutTo40(false),
      backOut(),
      {t:'粗車第 2 刀：橫向進刀到 XØ 46.40',part:'cw',done:()=>Math.abs(xNow()-46.4)<=0.05&&zNow()>0.3,
        d:'一樣從外往內，讓 XØ 停在 46.40。用刻度環的話：從進刀方向轉回 48.00 時的刻度，再進 32 格（1.6 ÷ 0.05）。',
        bad:()=>xNow()<46.3?'進過頭了：多退半圈，再慢慢進到 46.40。':''},
      cutTo40(false),
      backOut(),
      measureStep('停車量測','把主軸停下來，等它完全停止後點工件（或按 M）。上方提示列會顯示端部外徑，應該是 Ø46.40 左右。'),
      {t:'算出精車要進多少',d:'量得 Ø46.40，比目標 Ø46.00 大 0.40 mm。橫向刻度每格是直徑 0.05 mm，0.40 ÷ 0.05 = 8 格。如果你量到的數字不一樣，就用量到的數字算。',
        why:'精車量要用量測值來算，不是只看 DRO：真的車床上，車刀受力會稍微被推開（讓刀），車出來的直徑可能比 DRO 大一點。'},
      {t:'精車條件：進給量調到 0.10 以下',part:'gb',live:liveF,done:()=>S.f<=0.1,
        d:'點進給箱（或「設定」分頁的「進給量」）選 0.10 或 0.08 mm/rev。看下面的 Ra 變小了。',
        why:'精車的切削深度只有 0.2 mm，進給量小，表面才會光滑。'},
      spinOn('重新開車。'),
      {t:'精車：橫向進刀到 XØ 46.00',part:'cw',done:()=>Math.abs(xNow()-46)<=0.03&&zNow()>0.3,
        d:'從外往內轉到 XØ 46.00；用刻度環的話，是從 46.40 時的刻度再進 8 格。精車要更小心，誤差 0.03 以內。',
        bad:()=>xNow()<45.95?'進過頭了：多退半圈，再慢慢進到 46.00。':''},
      cutTo40(true),
      backOut(),
      measureStep('停車量測成品','停車後點工件量測，看端部外徑是不是在 Ø45.90～Ø46.10 之間。'),
      {t:'對照圖面檢查',d:'直徑在 Ø45.90～Ø46.10 就合格。長度看肩部的位置：Z 停在 −40.00，肩部就在離端面 40 mm 的地方。最後別忘了清切屑、關電源。',
        why:'實際工作中，每一刀都要確認尺寸，才不會一路錯下去。'},
    ],
    end:'你已經能照圖面車出一段有公差的外徑。到「任務」分頁做「外徑車削入門」，系統會依圖面評分。下一課學收工與日常保養。'},
  {id:'l7',no:7,name:'收工與日常保養',sub:'停機斷電、清切屑、擦拭、上油、刀具歸位、取下工件',keep:true,   // keep：不重新開始，接著剛才用過的機台做
    setup:()=>{careReset();scatterChips();},
    steps:[
      {t:'停止主軸、關閉總電源',part:'el',done:()=>!S.power&&S.spindle===0&&Math.abs(S.rpm)<1,
        d:'主軸操作桿扳回「■ 停止」，等工件完全停下來，再點電氣箱的總電源旋鈕把電源關掉。已經關好了，這一步會自動完成。',
        why:'保養時手會伸到夾頭和床軌附近，一定要先停機、斷電，別人也不會誤觸開車。',
        bad:()=>S.spindle!==0?'先把主軸操作桿扳回「停止」，等它完全停下來。':''},
      {t:'清除切屑',part:'pan',fix:{ia:['pan','ways'],f:clearChips,tip:'點切屑盤或床軌，把切屑清掉。'},done:()=>CARE.chips,
        d:'點切屑盤或床軌：用刷子把床軌、往復台上的切屑掃進切屑盤，長的捲屑用切屑鉤撈起來，倒進切屑桶。',
        why:'切屑又燙又利，邊緣像刀片一樣，<b>不可以用手抓</b>；也不要用壓縮空氣吹，會把細屑吹進床軌縫和眼睛。'},
      {t:'擦拭床面與滑台',part:'wy',fix:{ia:['ways'],f:wipeDown,tip:'點床軌，把床面擦乾淨。'},done:()=>CARE.wipe,
        d:'點床軌：用抹布把床軌、往復台、橫向滑座上的切削液和細屑擦乾淨。',
        why:'切削液留在床軌上會生鏽，細屑夾在滑動面之間會把精密研磨的床軌刮傷。'},
      {t:'床軌、導螺桿與進刀桿上油',part:'ls',fix:{ia:['ways','screw'],f:oilOn,tip:'點床軌，再點導螺桿或進刀桿上油。'},done:()=>CARE.oilW&&CARE.oilS,
        d:'用油槍在滑動面薄薄上一層機油：點床軌，再點導螺桿或進刀桿。上過油的地方會閃一下油光。',
        why:'薄薄一層油可以防鏽，明天往復台也滑得順。油不用多，多了反而會黏住切屑。'},
      {t:'刀具退回、尾座退到床尾',part:'ts',done:()=>!S.tail&&(isTailOp()?S.tz>=S.qh-0.1:S.tz>=endZ()+8),
        d:'按「機台」分頁的「刀具回原點」，把車刀退離工件；尾座如果頂著工件，按「尾座頂心」把它退回床尾。',
        why:'車刀退開，取工件時手才不會碰到刀尖；尾座退到床尾，床軌中段空出來，下次裝料不會撞到。',
        bad:()=>S.tail?'尾座頂心還頂著工件：按「機台」分頁的「尾座頂心」把它退回。':''},
      {t:'取下工件、擦拭夾頭',part:'ch',fix:{ia:['chuck','work','key'],f:unloadWork,tip:'點夾頭，把工件取下來。'},done:()=>CARE.chuck,
        d:'點夾頭：用扳手放鬆夾爪取下工件，再把夾爪和夾頭表面擦乾淨，扳手放回工具架。',
        why:'工件留在夾頭上過夜，夾爪一直受力；夾爪縫裡的切屑不清掉，下次就夾不正。'},
      {t:'今日收工完成',cam:'all',on:careDone,
        d:'機台已經停機斷電、清潔、上油，工件也取下了。明天開機前，記得先看油窗的油位、床軌有沒有生鏽。',
        why:'每天花五分鐘保養，車床可以用幾十年；精度跑掉的車床，再會車也做不出好零件。'},
    ],
    end:'你已經會收工保養。之後每次用完機台，在「機台」分頁按「收工保養」就會帶你做一遍。'},
];
const COMING=['階級軸','尾座作業','錐度、螺紋、切斷','結業任務'];   // 第 8 課起，製作中
const KEY='lathe-lessons';
export let LESSON=null;   // {L, i, b: 進入步驟時的基準, ok: 本步已完成, fin: 整課完成, warned}
function doneIds(){try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch(e){return new Set();}}
function markDone(id){const s=doneIds();s.add(id);try{localStorage.setItem(KEY,JSON.stringify([...s]));}catch(e){}}
const nextBtn=nx=>`<button class="btn primary big" id="lsNext">下一課：${nx.name} →</button>`;
const step=()=>LESSON&&!LESSON.fin?LESSON.L.steps[LESSON.i]:null;
function enter(i){
  const L=LESSON;L.i=i;L.ok=false;L.warned='';
  L.b={tz:S.tz,tx:S.tx,pick:PICK.n,flips:S.xFlips,passes:S.passes,meas:S.meas};L.live='';
  L.act=performance.now();L.sig='';L.nudged=false;
  const st=step();PICK.care=!!st.fix;if(st.on)st.on();
  if(st.part)focusPart(st.part,st.mark);else if(st.cam)setCam(st.cam);
  lessonUI();updNext();
}
function go(d){
  if(!LESSON)return;
  if(LESSON.fin){if(d<0){LESSON.fin=false;enter(LESSON.L.steps.length-1);}return;}
  const n=LESSON.i+d;
  if(n<0)return;
  if(n>=LESSON.L.steps.length){LESSON.fin=true;PICK.care=false;markDone(LESSON.L.id);log(`完成第 ${LESSON.L.no} 課「${LESSON.L.name}」`,'ok');lessonUI();updNext();return;}
  enter(n);
}
export function startLesson(id){
  const L=LESSONS.find(x=>x.id===id);if(!L)return;
  if(L.keep){   // 收工保養：接著剛才的機台狀態做，只結束 DEMO 與任務
    const keep=()=>{
      S.demo=null;abortProg();if(TASK){setTask(null);taskUI();}
      if(L.setup)L.setup();
      updToolbar();syncManualUI();clearFlash();
      LESSON={L,i:0};S.lesson=true;enter(0);showTab('lesson',false);
      log(`開始第 ${L.no} 課「${L.name}」`,'info');
    };
    if(TASK)confirmBox(`第 ${L.no} 課：${L.name}`,'收工保養會結束目前的任務（不交件）。開始嗎？',keep);else keep();
    return;
  }
  const run=()=>{
    restartAll();S.N=450;S.grip=100;   // 上課的料已經鎖緊；第 2 課 setup 會改回手轉緊，練習用扳手鎖緊
    if(L.setup)L.setup();
    syncCondUI();updReadouts();updToolbar();syncManualUI();clearFlash();
    LESSON={L,i:0};S.lesson=true;enter(0);showTab('lesson',false);
    log(`開始第 ${L.no} 課「${L.name}」`,'info');
  };
  if(S.demo||S.power||S.cutTime>0)confirmBox(`第 ${L.no} 課：${L.name}`,'機台會回到上課需要的狀態（換上新料、清除操作紀錄）。開始嗎？',run);
  else run();
}
export function stopLesson(){LESSON=null;S.lesson=false;PICK.care=false;lessonUI();updNext();}
/* 上方提示列：上課中顯示目前步驟 */
export function lessonStep(){
  const st=step();if(!st)return null;
  const n=LESSON.L.steps.length,t=`第 ${LESSON.L.no} 課 ${LESSON.i+1}/${n}：${st.t}`;
  if(LESSON.ok)return {cls:'ok',t:`✓ ${st.t}`};
  if(!st.pick&&!st.done)return {cls:'lesson',t,btn:'下一步',act:()=>go(1)};
  return {cls:'lesson',t,part:st.part,mark:st.mark,btn:st.btn,act:st.act};
}
/* 每 0.25 秒檢查目前步驟是否完成 */
function tick(){
  const st=step();if(!st||LESSON.ok)return;const b=LESSON.b;
  const ok=st.pick?(PICK.at[st.pick]||0)>b.pick:st.done?st.done(b):false;
  if(ok){LESSON.ok=true;lessonUI();updNext();setTimeout(()=>{if(LESSON&&LESSON.ok&&step()===st)go(1);},900);return;}
  if(st.live){const h=st.live(),el=$('#lsLive');if(el&&h!==LESSON.live){LESSON.live=h;el.innerHTML=h;}}
  if(st.bad){const w=st.bad(b);if(w&&w!==LESSON.warned){LESSON.warned=w;msg(w,'warn');}else if(!w)LESSON.warned='';}
  /* 要操作的步驟：機台 25 秒都沒有變化，提醒一次可以怎麼做 */
  if(st.pick||st.done){
    const sig=[PICK.n,S.tz.toFixed(2),S.tx.toFixed(3),S.spindle,S.power,S.estop,S.keyIn,S.guard,S.autoFeed,S.N,S.f,S.op,S.meas,S.dro.inc,S.dro.diam].join();
    if(sig!==LESSON.sig){LESSON.sig=sig;LESSON.act=performance.now();}
    else if(!LESSON.nudged&&performance.now()-LESSON.act>25000){LESSON.nudged=true;
      const how=st.part?'照面板的說明操作，按「📍 帶我去」可以看要操作哪裡':'照面板的說明操作';
      msg(`還在「${st.t}」這一步嗎？${how}；真的不會，可以按「跳過這一步」。`,'info');}
  }
}
/* 「看說明」的步驟：點到圈起來的零件就算看過、進到下一步；點到別的東西不動作，只提醒按「下一步」 */
const readStep=()=>{const st=step();return st&&!LESSON.ok&&!st.pick&&!st.done?st:null;};
PICK.intercept=id=>{
  const fx=step();
  if(fx&&fx.fix&&!LESSON.ok){if(fx.fix.ia.includes(id)){fx.fix.f(id);updNext();}else msg(fx.fix.tip,'info');return true;}   // 保養步驟：點對零件就做保養動作，點到別的零件不執行原本的動作
  const st=readStep();if(!st)return false;
  if(st.part&&(PART_IA[st.part]||[]).includes(id)){LESSON.ok=true;lessonUI();updNext();setTimeout(()=>{if(LESSON&&LESSON.ok&&step()===st)go(1);},900);}
  else msg(READ_HINT,'info');
  return true;
};
PICK.onMiss=()=>{if(readStep())msg(READ_HINT,'info');};
$('#bCare').onclick=()=>startLesson('l7');   // 「機台」分頁的「收工保養」：帶做第 7 課
setInterval(tick,250);
/* 面板 */
const card=(L,ok)=>`<button class="lsn-card${ok?' done':''}" data-l="${L.id}"><span class="lsn-no">${ok?'✓':L.no}</span><span class="lsn-tx"><b>第 ${L.no} 課　${L.name}</b><small>${L.sub}</small></span><span class="lsn-n">${L.steps.length} 步</span></button>`;
const soon=(t,i)=>`<div class="lsn-card soon"><span class="lsn-no">${i+LESSONS.length+1}</span><span class="lsn-tx"><b>第 ${i+LESSONS.length+1} 課　${t}</b><small>製作中</small></span></div>`;
export function lessonUI(){
  const box=$('#lessonBox');if(!box)return;
  if(!LESSON){
    const done=doneIds();
    box.innerHTML=`<div class="lsn-intro"><b>從零學車床</b><p>沒碰過車床也沒關係。每一課都會一步一步帶你做：告訴你要點哪裡、為什麼這樣做，做對了會自動進到下一步。</p><button class="btn sm" id="tourAgain">重看畫面導覽</button></div>`+
      '<div class="lsn-list">'+LESSONS.map(L=>card(L,done.has(L.id))).join('')+COMING.map(soon).join('')+'</div>';
    box.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>startLesson(b.dataset.l));
    return;
  }
  const L=LESSON.L,n=L.steps.length;
  if(LESSON.fin){
    const nx=LESSONS[LESSONS.indexOf(L)+1];
    box.innerHTML=`<div class="lsn-hd"><span>第 ${L.no} 課　${L.name}</span></div><div class="lsn-bar"><i style="width:100%"></i></div>`+
      `<div class="lsn-fin"><div class="lsn-big">✓</div><b>第 ${L.no} 課完成！</b><p>${L.end}</p></div>`+
      `<div class="lsn-btns">${nx?nextBtn(nx):''}<button class="btn" id="lsBack">◀ 上一步</button><button class="btn" id="lsList">回課程列表</button></div>`;
    if(nx)$('#lsNext').onclick=()=>startLesson(nx.id);
    $('#lsBack').onclick=()=>go(-1);$('#lsList').onclick=stopLesson;
    return;
  }
  const st=step(),act=!!(st.pick||st.done);
  const stTx=LESSON.ok?(act?'✓ 做得好！':'✓ 看過了'):act?'⏳ 換你操作，做對了會自動進到下一步':'👉 看完說明，按下面的「下一步 →」繼續',nxTx=act?'跳過這一步':'下一步 →';
  const why=st.why?`<div class="lsn-why"><b>為什麼？</b><p>${st.why}</p></div>`:'',show=st.part?'<button class="btn" id="lsShow">📍 帶我去</button>':'';
  if(st.live)LESSON.live=st.live();
  const live=st.live?`<div class="lsn-live" id="lsLive">${LESSON.live}</div>`:'';
  box.innerHTML=`<div class="lsn-hd"><span>第 ${L.no} 課　${L.name}</span><span class="lsn-cnt">${LESSON.i+1} / ${n}</span></div>`+
    `<div class="lsn-bar"><i style="width:${(LESSON.i+(LESSON.ok?1:0))/n*100}%"></i></div>`+
    `<div class="lsn-step${LESSON.ok?' ok':''}"><div class="lsn-t">${st.t}</div><p>${st.d}</p>${st.how?`<p>${st.how}</p>`:''}${live}${why}`+
    `<div class="lsn-st">${stTx}</div></div>`+
    `<div class="lsn-btns">${show}`+
    `<button class="btn${act?'':' primary'}" id="lsNext">${nxTx}</button>`+
    `<button class="btn" id="lsBack"${LESSON.i?'':' disabled'}>◀ 上一步</button><button class="btn" id="lsQuit">離開課程</button></div>`;
  if(st.part)$('#lsShow').onclick=()=>focusPart(st.part,st.mark);
  $('#lsNext').onclick=()=>go(1);$('#lsBack').onclick=()=>go(-1);
  $('#lsQuit').onclick=()=>confirmBox('離開課程？','機台會維持現在的狀態，之後可以從課程列表重新開始。',stopLesson);
}
