/**
 * Machining tasks with drawings and grading.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {accReset} from '../sim/accident.js';
import {$,esc} from '../core/dom.js';
import {T} from '../i18n/i18n.js';
import {PI} from '../core/math.js';
import {MAT} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {ST,endZ,newStock} from '../sim/workpiece.js';
import {spinning} from '../sim/cutting.js';
import {abortProg} from '../sim/programs.js';
import {updReadouts} from '../ui/readouts.js';
import {box} from '../render/three/builders.js';
import {R3} from '../render/three/machine.js';
import {setCam} from '../render/three/camera.js';
import {log,msg} from '../ui/notify.js';
import {opgrid,syncManualUI,updStart,updToolbar} from '../ui/controls.js';
import {confirmBox,openModal,syncCondUI} from '../ui/dialogs.js';
import {demoUI,rAt} from './demo.js';
import {drillTip} from '../sim/tailstock.js';
import {MASTER_FACE,masterKey,masterLine} from '../data/master-lines.js';
import {WEAR} from '../sim/toolwear.js';
import {FJ} from '../sim/fourjaw.js';
import {mmss,plain,printReport,recAdd,recClick,recDate,recHTML,recName} from './records.js';
export let TASK=null;   // 進行中的加工任務
/* ---------- 加工任務與評分 ----------
   尺寸 d 一律從工件自由端（尾座側端面）量起，r 為半徑。od／id 的 lo、hi 是直徑公差（mm），fit 是公差等級（只用來標示），p 是配分。
   depth 的 min：孔徑至少多大才算進孔深（預設 D − 0.3）。
   prof：圖面輪廓 [d, r]；holes：內孔 [d0, d1, r, 鑽尖]（第 4 欄 1 = 畫 118° 鑽尖錐）；thread、knurl 只用來畫圖。
   f.adv：這一項沒拿滿分時的改進建議（取代 TASKADV 的通用說明）。 */
/* 圓弧輪廓點：圓心在離端面 c、半徑 rc 處，圓弧半徑 R；cv = +1 凸（圓頭）、−1 凹（溝槽），取 d0～d1 */
function arcProf(c,rc,R,cv,d0,d1){const o=[];for(let d=d0;d<=d1+1e-9;d+=0.25){const q=Math.min(R,Math.abs(d-c));o.push([+d.toFixed(2),rc+cv*Math.sqrt(R*R-q*q)]);}return o;}
const TASKS=[
  {id:'t1',lv:1,name:'外徑車削入門',sub:'鋁合金 Ø30 × 70：車一段外徑',mat:'al6061',D:30,L:70,
    prof:[[0,13],[40,13],[40,15],[60,15]],
    feats:[{t:'od',a:0,b:40,D:26,lo:-0.1,hi:0.1,p:40},{t:'len',L:40,d1:26,d2:30,tol:0.3,p:30},{t:'ra',a:0,b:40,max:1.6,p:30}],
    tips:['DRO 用 ABS（絕對座標）時，X 就是刀尖直徑；Z 以原端面為 0，車到 Z −40.00 就是長 40 mm。','粗車每刀 1～2 mm，留 0.2～0.3 mm 再精車。','接近肩部時脫開自動進給，改搖縱向手輪，看 DRO 的 Z 停刀。','精車用較小的進給量，表面才會光滑。']},
  {id:'t2',lv:2,name:'階級軸',sub:'中碳鋼 S45C Ø40 × 100：兩段外徑',mat:'s45c',D:40,L:100,
    prof:[[0,17],[30,17],[30,18.5],[60,18.5],[60,20],[75,20]],
    feats:[{t:'od',a:0,b:30,D:34,lo:-0.05,hi:0.05,p:20},{t:'od',a:30,b:60,D:37,lo:-0.05,hi:0.05,p:20},
      {t:'len',L:30,d1:34,d2:37,tol:0.3,p:15},{t:'len',L:60,d1:37,d2:40,tol:0.3,p:15},{t:'ra',a:0,b:60,max:1.6,p:30}],
    tips:['先把 Ø37 車到 60 mm，再把 Ø34 車到 30 mm。','公差 ±0.05：最後一刀前停車量測，再用橫向手輪刻度補足。','手輪換向有背隙，退刀過頭要多退半圈再進刀。','鋼料用碳化鎢車刀時，轉速依 V = πDN／1000 選檔，太慢表面會粗。']},
  {id:'t3',lv:2,name:'端面與切斷',sub:'鋁合金 Ø35 × 80：外徑、切斷定長',mat:'al6061',D:35,L:80,part:true,
    prof:[[0,16],[40,16]],
    feats:[{t:'od',a:0,b:40,D:32,lo:-0.05,hi:0.05,p:30},{t:'total',L:40,tol:0.3,p:40},{t:'ra',a:0,b:40,max:1.6,p:30}],
    tips:['先車端面，再用車刀輕碰端面按「Z 歸零」。','外徑要車得比 40 mm 長一些，切斷後整段才都是 Ø32。','切斷刀寬 3 mm，DRO 的 Z 讀的是刀寬中心：要留 40 mm，刀中心要停在端面再往內 41.5 mm。','切斷前退開尾座，進給量用 0.05～0.12 mm/rev。評分量的是切下來的成品。']},
  {id:'t4',lv:2,name:'錐度銷',sub:'中碳鋼 S45C Ø30 × 70：複式刀座車錐度',mat:'s45c',D:30,L:70,
    prof:[[0,13.25],[20,15],[50,15]],
    feats:[{t:'od',nm:'錐度小端',a:0,b:0,m:0,D:26.5,lo:-0.1,hi:0.1,p:30},{t:'taper',a:2,b:18,ang:5,tol:0.25,p:40},{t:'ra',a:1,b:19,max:1.6,p:30}],
    tips:['「加工方式」選錐度車削，複式刀座偏轉角 α 設 5°。','用橫向手輪定吃刀深度，再搖複式刀座手輪（[ ]）沿錐角進給。','小端 Ø26.50 在端面量；大端會接到 Ø30 外徑，錐長約 20 mm。','tan α = (D − d)／(2ℓ) = (30 − 26.5)／40，α ≈ 5°。']},
  {id:'t8',lv:2,name:'鑽孔與倒角',sub:'鋁合金 Ø30 × 60：中心孔、鑽孔、倒角',mat:'al6061',D:30,L:60,
    prof:[[0,14],[1,15],[45,15]],holes:[[0,25,5,1]],
    feats:[{t:'id',a:0,b:25,D:10,lo:0,hi:0.15,p:35,lx:14,adv:'內徑：先用中心鑽鑽中心孔，鑽頭才不會在端面上滑動偏擺、把孔鑽大。'},
      {t:'depth',L:25,D:10,tol:0.5,p:30},{t:'chamfer',C:1,tol:0.3,p:35}],
    tips:['先在尾座換中心鑽（點尾座，或「加工方式」選中心孔），在端面鑽出中心孔，鑽頭才不會偏擺。','換 Ø10 鑽頭，鑽孔深度設 25 mm 再按「自動車一刀」，會自動啄鑽排屑；手動時轉尾座手輪，每鑽 2～3 倍直徑就把鑽頭退出孔外排屑。','深 25 mm 是全徑深度，不含 118° 鑽尖（約 0.3D）。鋁合金用 HSS 鑽頭，轉速約 V = 80 m/min。','最後換 90° 倒角車刀，倒角選 C1，在端面外緣車出 1 × 45° 倒角。']},
  {id:'t9',lv:3,name:'鉸孔',sub:'中碳鋼 S45C Ø30 × 60：鑽孔後鉸 Ø10 H7',mat:'s45c',D:30,L:60,
    prof:[[0,15],[45,15]],holes:[[0,20,5],[20,25,4.9,1]],
    feats:[{t:'id',a:0,b:20,D:10,lo:0,hi:0.015,fit:'H7',p:40,lx:14,adv:'內徑：鉸孔前的底孔要比鉸刀小 0.1～0.3 mm（Ø10 先鑽 Ø9.8），先鑽中心孔免得鑽歪；鉸孔轉速不要太高。'},
      {t:'depth',nm:'鉸孔深度',L:20,D:10,min:9.99,tol:0.5,p:25,adv:'鉸孔深度：鉸孔深度設 20 mm 再自動鉸孔；手動時看放大圖 A 的「鉸孔深度」。底孔要比鉸孔深，鉸刀才不會頂到孔底。'},
      {t:'rai',a:0,b:20,max:1.6,p:35}],
    tips:['先在尾座鑽中心孔，再用 Ø9.8 鑽頭鑽深 25 mm：底孔留直徑 0.2 mm 的鉸削裕量，而且比鉸孔深。','在尾座換 Ø10 H7 機械鉸刀（點尾座，或「加工方式」選鉸孔），鉸孔深度設 20 mm，按「自動車一刀」。','鉸孔轉速約鑽孔的 1/3（S45C 約 V = 10 m/min，Ø10 用 280 rpm），進給量約 0.2 mm/rev，並開切削液（切削油）。','鉸刀在孔內不可反轉，鉸完在主軸正轉中退出。鉸孔只能修整孔徑與孔壁，不能修正鑽歪、鑽大的孔。']},
  {id:'t10',lv:2,name:'R 溝槽（成型刀）',sub:'鋁合金 Ø30 × 80：外徑＋R3 圓弧溝槽',mat:'al6061',D:30,L:80,
    prof:[[0,14],...arcProf(25,14,3,-1,22,28),[45,14],[45,15],[60,15]],
    feats:[{t:'od',a:0,b:20,D:28,lo:-0.1,hi:0.1,p:20,lx:10},{t:'od',nm:'溝槽底徑',a:25,b:25,m:0,D:22,lo:-0.1,hi:0.1,p:20},
      {t:'grpos',L:25,tol:0.2,p:15},{t:'arc',nm:'溝槽圓弧（形狀）',c:25,R:3,cv:-1,rel:true,a:-2.4,b:2.4,tol:0.1,p:25},
      {t:'len',L:45,d1:28,d2:30,tol:0.3,p:10},{t:'ra',a:0,b:20,max:1.6,p:10}],
    tips:['先用外徑車刀把 Ø28 車到 45 mm，端面車平後輕碰端面按「Z 歸零」。','「加工方式」換「圓弧成型」（R3 圓弧成型刀）：DRO 的 Z 是刀寬中心，XØ 是圓弧最低點。',
      '縱向移到 Z −25.00 後就不要再動縱向手輪，只轉橫向手輪慢慢切入到 XØ 22.00：刀刃的半圓會直接印在工件上。','成型刀整段刀刃同時切削，進給要小、轉速比車外徑低一點，切到底停一下再退刀，圓弧才完整。']},
  {id:'t11',lv:3,name:'圓頭銷（分段車削）',sub:'鋁合金 Ø25 × 70：外徑＋R5 圓頭',mat:'al6061',D:25,L:70,
    prof:[[0,0],[0,5],...arcProf(5,5,5,1,0.25,5),[35,10],[35,12.5],[50,12.5]],
    feats:[{t:'od',a:8,b:35,D:20,lo:-0.1,hi:0.1,p:20,lx:20},{t:'len',L:35,d1:20,d2:25,tol:0.3,p:15},
      {t:'arc',nm:'R5 圓頭（輪廓）',c:5,rc:5,R:5,cv:1,a:1,b:5,tol:0.25,p:45,adv:'圓頭：階梯要分得細（每 0.5 mm 一段），車完再兩手同時轉縱向、橫向手輪，沿著放大圖 A 的藍色虛線修掉每個階梯的尖角。可以開「手輪微調」。'},
      {t:'ra',a:8,b:35,max:3.2,p:20}],
    tips:['手動車床沒有兩軸聯動，車大圓弧的傳統作法是：先照座標表車出一階一階的階梯，再用兩個手輪修掉稜角。',
      '先車外徑 Ø20、長 35 mm，端面車平後 Z 歸零。',
      '從內往外分段車（每段先橫向進到 XØ，再縱向車到 Z，退刀換下一段）：Z −4.0 → Ø19.80、Z −3.0 → Ø19.17、Z −2.0 → Ø18.00、Z −1.5 → Ø17.14、Z −1.0 → Ø16.00、Z −0.5 → Ø14.36。',
      '座標怎麼算：圓心在 Z −5、半徑 5 處，XØ = 2 ×（5 + √(25 − (5 − |Z|)²)）。',
      '階梯車完後，兩手同時慢慢轉縱向與橫向手輪，沿放大圖 A 的藍色虛線修掉尖角；開「手輪微調」比較好控制。']},
  {id:'t5',lv:3,name:'螺桿 M20×2.5',sub:'中碳鋼 S45C Ø25 × 90：外徑＋外螺紋',mat:'s45c',D:25,L:90,
    prof:[[0,10],[40,10],[40,12.5],[60,12.5]],thread:{a:0,b:30,D:20,P:2.5},
    feats:[{t:'od',nm:'螺紋外徑',a:0,b:30,D:20,lo:-0.3,hi:-0.05,p:20,nolab:true},{t:'len',L:40,d1:20,d2:25,tol:0.3,p:15},{t:'thread',a:0,b:30,D:20,P:2.5,p:45},{t:'ra',a:34,b:40,max:3.2,p:20}],
    tips:['先車外徑 Ø20、長 40 mm（螺紋外徑通常比公稱小 0.1～0.2 mm）。','「加工方式」選車外螺紋，螺距 2.5，轉速 110 rpm 以下。','每刀用複式刀座（[ ]）沿 29.5° 進刀；合半螺帽時對準牙標刻線，不要亂牙。','牙深 0.6134P ≈ 1.53 mm。螺紋車到約 30 mm 就脫開半螺帽，別撞到肩部。']},
  {id:'t6',lv:3,name:'軸套',sub:'鋁合金 Ø40 × 60：外徑＋搪孔',mat:'al6061',D:40,L:60,
    prof:[[0,19],[45,19],[45,20],[55,20]],holes:[[0,40,12],[40,55,8]],
    feats:[{t:'id',a:0,b:40,D:24,lo:0,hi:0.1,p:35,lx:12},{t:'od',a:0,b:45,D:38,lo:-0.05,hi:0.05,p:25,lx:32},{t:'len',L:45,d1:38,d2:40,tol:0.3,p:15},{t:'ra',a:0,b:45,max:0.8,p:25}],
    tips:['先車外徑 Ø38、長 45 mm。外徑要求 Ra 0.8：精車用 0.1 mm/rev 以下或加大刀鼻半徑。','換搪孔刀時，若端面還沒有孔，會先自動預鑽 Ø16 貫穿孔；也可以先用尾座中心鑽、鑽頭自己鑽孔。','搪孔深 40 mm；內徑公差 0～+0.1，寧可小一點再慢慢擴。','搪孔時刀具往外退是「進刀」，方向和車外徑相反。']},
  {id:'t7',lv:3,name:'壓花手柄',sub:'鋁合金 Ø30 × 90：外徑、壓花、溝槽',mat:'al6061',D:30,L:90,
    prof:[[0,14],[46,14],[46,11],[52,11],[52,14],[60,14],[60,15],[75,15]],knurl:[15,40,14],
    feats:[{t:'od',a:0,b:46,D:28,lo:-0.1,hi:0.1,p:20,lx:8},{t:'od',nm:'溝槽底徑',a:46,b:52,D:22,lo:-0.2,hi:0.2,p:20},{t:'knurl',a:15,b:40,p:30},
      {t:'len',L:60,d1:28,d2:30,tol:0.3,p:10},{t:'ra',a:0,b:12,max:1.6,p:20}],
    tips:['先車外徑 Ø28、長 60 mm。','壓花輪寬 10 mm，DRO 的 Z 在壓花輪中心：從 Z −20 縱向進給到 Z −35，可壓出 15～40 mm。','壓花用低轉速（45～110 rpm）、大進給，壓入深度不超過 0.8 mm。','溝槽用切斷刀（寬 3 mm）切兩刀，刀中心在 Z −47.5 與 Z −50.5。']}
];
const TASKLV=['','入門','基礎','進階'];
const TASKFN={arc:'圓弧輪廓',grpos:'溝槽位置（自端面）',od:'外徑',id:'內徑',rai:'內孔粗糙度',len:'肩部位置（自端面）',total:'全長',taper:'錐角 α',thread:'螺紋',knurl:'壓花範圍',ra:'表面粗糙度',depth:'鑽孔深度（全徑）',chamfer:'倒角'};
const TASKADV={arc:'圓弧：成型刀要對準位置、慢慢切入，切到底停一下再退刀；分段車削的階梯要分得夠細，再兩手同時轉手輪修掉稜角（可開「手輪微調」）。',
  grpos:'溝槽位置：DRO 的 Z 是成型刀的刀寬中心。端面 Z 歸零後移到圖面位置，切入時不要再動縱向手輪。',od:'外徑：用 DRO 的 X 對尺寸，最後一刀前先停車量測，再用刻度補足。',id:'內徑：搪孔每刀少量擴孔，接近尺寸時停車量測。',
  len:'長度：接近肩部時改用手輪，看 DRO 的 Z 停刀。',total:'全長：切斷刀寬 3 mm，DRO 的 Z 是刀寬中心，要把半個刀寬算進去。',
  taper:'錐角：複式刀座偏轉角要設對，並且只用複式刀座手輪進給。',thread:'螺紋：每刀都在牙標同一組刻線合半螺帽，進刀到牙深 0.6134P。',
  knurl:'壓花：縱向進給要走完整段範圍，壓入深度要夠。',
  depth:'鑽孔深度：設好鑽孔深度再自動鑽孔；手動時看放大圖 A 的「全徑深度」，鑽尖深度要再加上鑽尖長（約 0.3D）。',
  chamfer:'倒角：換 90° 倒角車刀、選好 C 值，在端面自動車一刀；手動時刀尖對準端面，從外徑往內進 C 值。',ra:'表面粗糙度：精車時降低進給量、加大刀鼻半徑，轉速不要太低。',
  rai:'內孔粗糙度：鑽出來的孔壁很粗（約 Ra 6.3），要用鉸刀鉸過；鉸削裕量、轉速、進給量要適當，並加切削油。'};
/* 扣分分兩類，評分報告分開列出：
   操作失誤 op：操作機台的步驟、位置或安全沒做好（撞刀、扳手沒取下、旋轉中量測…）。
   加工錯誤 mc：切削條件或裝夾支撐不當（吃刀太深、過載、細長工件沒頂住…），和尺寸、粗糙度沒達到要求放在一起。
   安全連鎖擋下的危險訊息用 TASK_FAULT 辨認（緊急停止本身不算）；後果模式的事故一律計入，種類由 accident.js 傳來。 */
const TASK_FAULT=/^(車刀撞到|搪孔刀撞到|鑽頭撞到|鉸刀撞到|鉸刀頂到|鉸刀在孔內不可反轉|中心鑽鑽太深|壓花刀壓入過深|未開電源、主軸沒有轉動|主軸停止中，車刀碰到|吃刀量過大|亂牙！|危險！夾頭扳手|夾頭扳手還插在|主軸旋轉中不可|量測前必須先停止|接近夾爪|未完成開機前個人防護檢查|夾持力不足|夾頭沒有鎖緊|刀座撞到夾頭|砂布碰到夾爪|不可以徒手拿砂布|主軸還在轉，不可以清切屑|車刀崩刃|切削力超過夾頭|鑽頭的扭矩已經到極限|頂心壓得太緊，已停止主軸)/;
const FAULT_MC=/^(吃刀量過大|中心鑽鑽太深|壓花刀壓入過深|鉸刀頂到|車刀崩刃|切削力超過夾頭|鑽頭的扭矩已經到極限|頂心壓得太緊)/,ACC_MC=['eject','chip','rub','drill','motor','bend','whip','centre','bow','unbal'];
const sameFault=(a,b)=>a.replace(/[\d.]+/g,'')===b.replace(/[\d.]+/g,'');   // 只有數字不同（例如負載 %）算同一種
export function taskFault(t,acc){
  if(!TASK||!(acc||TASK_FAULT.test(t)))return;
  const now=performance.now(),L=TASK.faults[TASK.faults.length-1];
  if(L&&sameFault(L.t,t)&&now-L.at<3000)return;
  TASK.faults.push({t,at:now,acc,s:Math.round((now-TASK.t0)/1000),k:(acc?ACC_MC.includes(acc):FAULT_MC.test(t))?'mc':'op'});taskState();
}
function taskBest(){try{return JSON.parse(localStorage.getItem('lathe-task-best'))||{};}catch(e){return {};}}
/* 每個任務在本機保留前 5 名成績（含日期） */
function taskTop(){try{return JSON.parse(localStorage.getItem('lathe-task-top'))||{};}catch(e){return {};}}
function taskTopAdd(id,score,tm){
  const A=taskTop(),L=A[id]||[],d=new Date(),it={s:score,d:`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`,tm};
  L.push(it);L.sort((a,b)=>b.s-a.s);A[id]=L.slice(0,5);try{localStorage.setItem('lathe-task-top',JSON.stringify(A));}catch(e){}
  return {L:A[id],me:A[id].indexOf(it)};
}
function tolStr(lo,hi){return Math.abs(lo+hi)<1e-9?`±${hi}`:`${hi>0?'+':''}${hi} / ${lo>0?'+':''}${lo}`;}
function featName(f){return f.nm||TASKFN[f.t];}
function featReq(f){
  switch(f.t){
    case 'od':case 'id':return `<span class="mono">Ø${f.D}${f.fit||''} ${tolStr(f.lo,f.hi)}</span>`+(f.b>f.a?`<small>${f.a}～${f.b} mm</small>`:'');
    case 'len':case 'total':return `<span class="mono">${f.L} ±${f.tol}</span>`;
    case 'taper':return `<span class="mono">${f.ang}° ±${f.tol}°</span>`;
    case 'thread':{const need=(0.9*0.6134*f.P).toFixed(2);return `<span class="mono">M${f.D}×${f.P}</span><small>牙深 ≥ ${need} mm，不可亂牙</small>`;}
    case 'knurl':return `<span class="mono">${f.a}～${f.b} mm</span>`;
    case 'depth':return `<span class="mono">${f.L} ±${f.tol}</span><small>Ø${f.D} 全徑部分</small>`;
    case 'chamfer':return `<span class="mono">C${f.C} ±${f.tol}</span>`;
    case 'arc':return `<span class="mono">R${f.R}</span><small>輪廓偏差 ≤ ${f.tol} mm</small>`;
    case 'grpos':return `<span class="mono">${f.L} ±${f.tol}</span><small>溝槽中心</small>`;
    case 'ra':case 'rai':return `<span class="mono">Ra ≤ ${f.max} µm</span><small>${f.a}～${f.b} mm</small>`;
  }
}
/* 工程圖（SVG）：左邊接夾頭、右邊是自由端；長度尺寸都從端面標起 */
function taskSVG(t){
  const R=t.D/2,Ls=t.prof[t.prof.length-1][0],W=360,mx=20,s=Math.min((W-2*mx)/Ls,150/t.D),xr=(W+Ls*s)/2;
  const dims=t.feats.filter(f=>f.t==='len'||f.t==='total'||f.t==='depth'||f.t==='grpos').sort((a,b)=>a.L-b.L);
  const top=34,cy=top+R*s,bot=cy+R*s,H=Math.round(bot+16+dims.length*20);
  const X=d=>(xr-d*s).toFixed(1),Y=r=>(cy-r*s).toFixed(1),Yb=r=>(cy+r*s).toFixed(1);
  const rAtD=d=>{let r=t.prof[0][1];for(const [pd,pr] of t.prof){if(pd<=d+1e-9)r=pr;}return r;};
  const INK='#1d2a30',TX=`font-family="IBM Plex Mono,monospace" font-size="11" fill="${INK}"`;
  let g=`<defs><marker id="tkA" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1L10,5L0,9z" fill="${INK}"/></marker>
    <pattern id="tkKn" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0,0L5,5M5,0L0,5" stroke="#5b6870" stroke-width=".6"/></pattern></defs>`;
  // 原料外形（假想線）
  if(!t.part) g+=`<rect x="${X(Ls)}" y="${Y(R)}" width="${(Ls*s).toFixed(1)}" height="${(2*R*s).toFixed(1)}" fill="none" stroke="#9aa6ad" stroke-width=".8" stroke-dasharray="9 3 2 3"/>`;
  // 輪廓
  const P=t.prof,up=P.map(([d,r])=>`${X(d)},${Y(r)}`),dn=P.slice().reverse().map(([d,r])=>`${X(d)},${Yb(r)}`);
  g+=`<polygon points="${up.join(' ')} ${dn.join(' ')}" fill="#e8eef2" stroke="none"/>`;
  g+=`<polyline points="${up.join(' ')}" fill="none" stroke="${INK}" stroke-width="1.5"/><polyline points="${dn.join(' ')}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
  g+=`<line x1="${X(0)}" y1="${Y(P[0][1])}" x2="${X(0)}" y2="${Yb(P[0][1])}" stroke="${INK}" stroke-width="1.5"/>`;
  const rL=P[P.length-1][1];
  if(t.part) g+=`<line x1="${X(Ls)}" y1="${Y(rL)}" x2="${X(Ls)}" y2="${Yb(rL)}" stroke="${INK}" stroke-width="1.5"/>`;
  else{const x=+X(Ls),y0=+Y(rL),y1=+Yb(rL),h=(y1-y0)/4;   // 斷裂線：左邊接到夾頭
    g+=`<path d="M${x},${y0} C${x-6},${y0+h} ${x+6},${y0+h} ${x},${y0+2*h} C${x-6},${y0+3*h} ${x+6},${y0+3*h} ${x},${y1}" fill="none" stroke="${INK}" stroke-width=".9"/>`;}
  // 壓花、螺紋、內孔
  if(t.knurl){const [a,b,r]=t.knurl;g+=`<rect x="${X(b)}" y="${Y(r)}" width="${((b-a)*s).toFixed(1)}" height="${(2*r*s).toFixed(1)}" fill="url(#tkKn)"/>`;}
  if(t.thread){const th=t.thread,rm=th.D/2-0.6134*th.P;
    g+=`<g stroke="${INK}" stroke-width=".7"><line x1="${X(th.a)}" y1="${Y(rm)}" x2="${X(th.b)}" y2="${Y(rm)}"/><line x1="${X(th.a)}" y1="${Yb(rm)}" x2="${X(th.b)}" y2="${Yb(rm)}"/></g>`;
    g+=`<line x1="${X(th.b)}" y1="${Y(th.D/2)}" x2="${X(th.b)}" y2="${Yb(th.D/2)}" stroke="${INK}" stroke-width="1.3"/>`;}
  if(t.holes)for(const [a,b,r,cone] of t.holes){
    g+=`<g stroke="${INK}" stroke-width=".8" stroke-dasharray="4 2.5"><line x1="${X(a)}" y1="${Y(r)}" x2="${X(b)}" y2="${Y(r)}"/><line x1="${X(a)}" y1="${Yb(r)}" x2="${X(b)}" y2="${Yb(r)}"/><line x1="${X(b)}" y1="${Y(r)}" x2="${X(b)}" y2="${Yb(r)}"/>`;
    if(cone){const c=X(b+drillTip(2*r));g+=`<line x1="${X(b)}" y1="${Y(r)}" x2="${c}" y2="${cy.toFixed(1)}"/><line x1="${X(b)}" y1="${Yb(r)}" x2="${c}" y2="${cy.toFixed(1)}"/>`;}
    g+=`</g>`;}
  // 中心線
  g+=`<line x1="${(xr-Ls*s-10).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(xr+10).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#c0392b" stroke-width=".7" stroke-dasharray="12 3 2 3"/>`;
  // 直徑尺寸（標在上方）
  const lab=(d,r,text)=>{const x=X(d),anc=d<=0.01?'end':'middle',tx=d<=0.01?(+x-3).toFixed(1):x;
    g+=`<line x1="${x}" y1="${(top-10).toFixed(1)}" x2="${x}" y2="${Y(r)}" stroke="${INK}" stroke-width=".6"/>`;
    g+=`<line x1="${x}" y1="${Y(r)}" x2="${x}" y2="${Yb(r)}" stroke="${INK}" stroke-width=".7" marker-start="url(#tkA)" marker-end="url(#tkA)"/>`;
    g+=`<text x="${tx}" y="${top-14}" text-anchor="${anc}" ${TX}>${text}</text>`;};
  for(const f of t.feats){
    if((f.t==='od'||f.t==='id')&&!f.nolab){const d=f.lx??(f.a+f.b)/2;lab(d,f.D/2,`Ø${f.D}${f.fit||''}`);}
    if(f.t==='thread'){lab((f.a+f.b)/2,f.D/2,`M${f.D}×${f.P}`);}
    if(f.t==='chamfer'){const r=t.prof[1][1];g+=`<text x="${(+X(0)+3).toFixed(1)}" y="${(+Y(r)-3).toFixed(1)}" ${TX}>C${f.C}</text>`;}
    if(f.t==='arc'){   // 凹弧（溝槽）標在溝槽右下方，凸弧（圓頭）標在圓弧內側
      const x=f.rel?+X(f.c)+f.R*s+2:+X(f.c)-4,y=f.rel?+Y(rAtD(f.c))+12:+Y(f.rc+f.R)+16;
      g+=`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${f.rel?'start':'end'}" ${TX}>R${f.R}</text>`;}
    if(f.t==='taper'){const d=(f.a+f.b)/2;g+=`<text x="${X(d)}" y="${(+Y(rAtD(d))-5).toFixed(1)}" text-anchor="middle" ${TX}>${f.ang}°</text>`;}
  }
  // 長度尺寸（標在下方，從端面起算）
  dims.forEach((f,k)=>{const y=bot+16+k*20,x0=X(0),x1=X(f.L);
    g+=`<g stroke="${INK}" stroke-width=".6"><line x1="${x0}" y1="${Yb(P[0][1])}" x2="${x0}" y2="${y+4}"/><line x1="${x1}" y1="${Yb(f.t==='depth'?f.D/2:rAtD(f.L))}" x2="${x1}" y2="${y+4}"/></g>`;
    g+=`<line x1="${x1}" y1="${y}" x2="${x0}" y2="${y}" stroke="${INK}" stroke-width=".7" marker-start="url(#tkA)" marker-end="url(#tkA)"/>`;
    g+=`<text x="${((+x0+ +x1)/2).toFixed(1)}" y="${y-3}" text-anchor="middle" ${TX}>${f.L}</text>`;});
  return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
/* 放大圖 A 上的目標輪廓（虛線），對齊目前的端面 */
export function drawTarget(ctx,T){
  const t=TASK.t,E=endZ(),px=T.px;
  ctx.save();ctx.setLineDash([px(6),px(3)]);ctx.strokeStyle='rgba(35,95,156,.9)';ctx.lineWidth=px(1.4);
  for(const sg of [1,-1]){ctx.beginPath();t.prof.forEach(([d,r],k)=>{k?ctx.lineTo(E-d,sg*r):ctx.moveTo(E-d,sg*r);});
    if(t.part){const [d,r]=t.prof[t.prof.length-1];ctx.lineTo(E-d,0);}ctx.stroke();}
  if(t.holes)for(const [a,b,r,cone] of t.holes)for(const sg of [1,-1]){ctx.beginPath();ctx.moveTo(E-a,sg*r);ctx.lineTo(E-b,sg*r);if(cone)ctx.lineTo(E-b-drillTip(2*r),0);ctx.stroke();}
  ctx.restore();
}
/* 量測用的工件資料：要切斷的任務量切下來的成品，其餘量夾頭上的工件 */
function taskProfile(){
  const p=TASK.t.part&&TASK.piece,dz=ST.dz;
  if(p){let f=-1,e=-1;for(let i=0;i<p.r.length;i++)if(p.r[i]>0){if(f<0)f=i;e=i;}
    return {r:p.r,ri:p.ri,th:p.th,kn:p.kn,ra:p.ra,rai:p.rai,dz,E:e*dz,S0:f*dz,pitch:p.pitch,thBad:p.thBad,piece:true};}
  return {r:ST.r,ri:ST.ri,th:ST.th,kn:ST.kn,ra:ST.ra,rai:ST.rai,dz,E:endZ(),S0:0,pitch:ST.pitch,thBad:ST.thBad,piece:false};
}
function bandIdx(P,a,b,m=0.5){   // 量測範圍（兩端各留 m，避開肩部與倒角）
  const d0=a+m,d1=b-m,out=[];
  if(d1<d0){out.push(Math.round((P.E-(a+b)/2)/P.dz));return out;}
  for(let i=Math.round((P.E-d1)/P.dz);i<=Math.round((P.E-d0)/P.dz);i++)out.push(i);
  return out;
}
function measureFeat(f,P){
  const rAt=i=>i>=0&&i<P.r.length?P.r[i]:0,fx=v=>v.toFixed(f.fit?3:2);   // 公差等級（H7）的尺寸量到 0.001
  const near=(v,nom,tol)=>{const e=Math.abs(v-nom);return e<=tol+1e-6?2:e<=2*tol+1e-6?1:0;};
  switch(f.t){
    case 'od':case 'id':{
      let mn=1e9,mxv=-1e9;
      for(const i of bandIdx(P,f.a,f.b,f.m)){const r=rAt(i);if(r<=0)return {m:'該段沒有材料',v:0};
        const v=2*(f.t==='od'?r:P.ri[i]);if(v<=0)return {m:'沒有孔',v:0};mn=Math.min(mn,v);mxv=Math.max(mxv,v);}
      const w=(f.hi-f.lo)/2,lo=f.D+f.lo,hi=f.D+f.hi,e=1e-6;
      const v=(mn>=lo-e&&mxv<=hi+e)?2:(mn>=lo-w-e&&mxv<=hi+w+e)?1:0;
      return {m:mxv-mn<0.005?`Ø${fx(mn)}`:`Ø${fx(mn)}～Ø${fx(mxv)}`,v};}
    case 'len':{const thr=(f.d1+f.d2)/2;let small=false;   // 要先量到小徑段，才算找到肩部
      for(let i=Math.round(P.E/P.dz);i>=0;i--){const r=rAt(i);if(r<=0)break;
        if(2*r<thr-1e-6){small=true;continue;}
        if(!small)break;
        const L=P.E-(i+0.5)*P.dz;return {m:fx(L),v:near(L,f.L,f.tol)};}
      return {m:'找不到肩部',v:0};}
    case 'total':{if(!P.piece)return {m:'尚未切斷',v:0};const L=P.E-P.S0;return {m:fx(L),v:near(L,f.L,f.tol)};}
    case 'taper':{let n=0,sx=0,sy=0,sxx=0,sxy=0;
      for(const i of bandIdx(P,f.a,f.b,0)){const r=rAt(i);if(r<=0)return {m:'該段沒有材料',v:0};const d=P.E-i*P.dz;n++;sx+=d;sy+=r;sxx+=d*d;sxy+=d*r;}
      const ang=Math.atan((n*sxy-sx*sy)/(n*sxx-sx*sx))*180/PI;return {m:`${ang.toFixed(2)}°`,v:near(ang,f.ang,f.tol)};}
    case 'thread':{const I=bandIdx(P,f.a,f.b),h=0.6134*f.P;let any=false,ok=0,half=0,sum=0;
      for(const i of I){const th=rAt(i)>0?P.th[i]:0;if(th>0.01)any=true;sum+=th;if(th>=0.9*h)ok++;if(th>=0.5*h)half++;}
      if(!any)return {m:'沒有螺紋',v:0};
      if(P.thBad)return {m:'已亂牙',v:0};
      if(Math.abs(P.pitch-f.P)>1e-6){const pp=P.pitch;return {m:`螺距不符（P ${pp}）`,v:0};}
      const dep=(sum/I.length).toFixed(2),pct=Math.round(100*ok/I.length);
      return {m:`牙深 ${dep} mm，完整 ${pct}%`,v:ok>=0.9*I.length?2:half>=0.9*I.length?1:0};}
    case 'knurl':{const I=bandIdx(P,f.a,f.b);let c=0;for(const i of I)if(rAt(i)>0&&P.kn[i])c++;const pct=Math.round(100*c/I.length);
      return {m:`覆蓋 ${pct}%`,v:pct>=90?2:pct>=50?1:0};}
    case 'depth':{let i=Math.round(P.E/P.dz);   // 從端面往內，孔徑仍達 D − 0.3 的長度
      while(i>=0&&rAt(i)>0&&2*P.ri[i]>=(f.min??f.D-0.3)-1e-6)i--;
      const L=P.E-(i+0.5)*P.dz;if(L<0.3)return {m:'沒有孔',v:0};return {m:fx(L),v:near(L,f.L,f.tol)};}
    case 'chamfer':{const ie=Math.round(P.E/P.dz),re=rAt(ie),rb=rAt(Math.round((P.E-f.C-2)/P.dz)),C=rb-re;   // 端面外徑比後面小多少
      if(re<=0||rb<=0)return {m:'該段沒有材料',v:0};if(C<0.05)return {m:'沒有倒角',v:0};return {m:`C${fx(C)}`,v:near(C,f.C,f.tol)};}
    case 'grpos':{let mn=1e9,mxv=0;const I=bandIdx(P,f.L-8,f.L+8,0);   // 溝槽中心 = 最小半徑那一段的中點
      for(const i of I){const r=rAt(i);if(r<=0)return {m:'該段沒有材料',v:0};mn=Math.min(mn,r);mxv=Math.max(mxv,r);}
      if(mxv-mn<0.3)return {m:'沒有溝槽',v:0};
      const lo=I.filter(i=>rAt(i)<=mn+0.02),L=P.E-(lo[0]+lo[lo.length-1])/2*P.dz;return {m:fx(L),v:near(L,f.L,f.tol)};}
    case 'arc':{let c=f.c,rc=f.rc;
      if(f.rel){let mn=1e9;const I=bandIdx(P,f.c-8,f.c+8,0);   // 只量形狀：以實測的溝槽最低點為圓弧基準
        for(const i of I){const r=rAt(i);if(r>0&&r<mn)mn=r;}
        if(mn===1e9)return {m:'該段沒有材料',v:0};
        const lo=I.filter(i=>rAt(i)>0&&rAt(i)<=mn+0.02);c=P.E-(lo[0]+lo[lo.length-1])/2*P.dz;rc=mn+f.R;}
      let mx=0;
      for(const i of bandIdx(P,f.rel?c+f.a:f.a,f.rel?c+f.b:f.b,0)){const r=rAt(i);if(r<=0)return {m:'該段沒有材料',v:0};
        const q=Math.min(f.R,Math.abs(P.E-i*P.dz-c));mx=Math.max(mx,Math.abs(r-(rc+f.cv*Math.sqrt(f.R*f.R-q*q))));}
      return {m:`最大偏差 ${mx.toFixed(2)} mm`,v:mx<=f.tol+1e-6?2:mx<=2*f.tol+1e-6?1:0};}
    case 'ra':{let mxv=0;
      for(const i of bandIdx(P,f.a,f.b)){if(rAt(i)<=0)return {m:'該段沒有材料',v:0};const v=P.ra[i];if(v<=0)return {m:'有未車削的黑皮',v:0};mxv=Math.max(mxv,v);}
      return {m:`Ra ${mxv.toFixed(2)} µm`,v:mxv<=f.max+1e-9?2:mxv<=2*f.max?1:0};}
    case 'rai':{let mxv=0;
      for(const i of bandIdx(P,f.a,f.b)){if(rAt(i)<=0)return {m:'該段沒有材料',v:0};if(P.ri[i]<=0)return {m:'沒有孔',v:0};mxv=Math.max(mxv,P.rai[i]||6.3);}
      return {m:`Ra ${mxv.toFixed(2)} µm`,v:mxv<=f.max+1e-9?2:mxv<=2*f.max?1:0};}
  }
}
function taskReqTable(t){
  return `<table class="t tasktb"><tr><th>項目</th><th>要求</th><th>配分</th></tr>${t.feats.map(f=>`<tr><td>${featName(f)}</td><td>${featReq(f)}</td><td class="mono">${f.p}</td></tr>`).join('')}</table>`;
}
export function taskUI(){
  const box=$('#taskBox');if(!box)return;
  if(!TASK){const B=taskBest();
    box.innerHTML=`<div class="hint" style="margin:0 0 8px">選一個任務：機台會換上指定的材料，照圖面自己操作車床加工。完成後停車按「交件評分」，依尺寸公差、表面粗糙度與操作給分。</div>
      <div class="demogrid taskgrid">${TASKS.map(t=>`<button data-task="${t.id}"><span class="lv lv${t.lv}">${TASKLV[t.lv]}</span>${B[t.id]!=null?`<em title="${topTitle(t.id)}">★ ${B[t.id]}</em>`:''}<b>${t.name}</b><small>${t.sub}</small></button>`).join('')}</div>`+recHTML();
    return;}
  const t=TASK.t;
  box.innerHTML=`<div class="taskhd"><span class="lv lv${t.lv}">${TASKLV[t.lv]}</span>${t.name}</div><div class="sub">${t.sub}</div>
    <div class="tdraw" data-draw title="點一下放大">${taskSVG(t)}</div>
    ${taskReqTable(t)}
    <div class="hint" id="tkState"></div>
    <div class="tkbtns"><button class="big" id="tkGrade">交件評分</button><button class="btn" id="tkRe">重新領料</button><button class="btn danger" id="tkQuit">放棄任務</button></div>
    <h3>提示</h3><ul class="tips">${t.tips.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  taskState();
}
function topRec(x){return `${x.s} 分（${x.d}）`;}
function topTitle(id){const L=taskTop()[id];if(!L||!L.length)return '最佳成績';const s=L.map(x=>T(topRec(x))).join(' / ');return `前 5 名：${s}`;}
function taskState(){
  const el=$('#tkState');if(!el||!TASK)return;const n=TASK.faults.length,no=TASK.faults.filter(x=>x.k==='op').length,nm=n-no;
  el.textContent=TASK.t.part&&TASK.piece?'已切斷：評分會量測切下來的成品。':n?`扣分紀錄：操作失誤 ${no} 次、加工錯誤 ${nm} 次`:'放大圖 A 上的藍色虛線是目標輪廓。';
}
export function taskClick(e){
  const b=e.target.closest('button,[data-draw]');if(!b)return;
  if(recClick(b.id,taskUI))return;
  if(b.dataset.task){const t=TASKS.find(x=>x.id===b.dataset.task);
    confirmBox(`任務：${t.name}`,'會拆下目前的工件，換上任務指定的材料（不會自動開機）。照圖面加工，完成後停車按「交件評分」。開始嗎？',()=>taskStart(t.id));return;}
  if(b.id==='tkGrade')taskGrade();
  else if(b.id==='tkRe')confirmBox('重新領料？','換上一支新料，重新計時並清除扣分。',()=>taskStart(TASK.t.id));
  else if(b.id==='tkQuit')confirmBox('放棄任務？','這次的加工不會評分。',()=>{TASK=null;taskUI();msg('已放棄任務。','info');});
  else if(b.hasAttribute('data-draw')){const t=TASK.t;
    $('#mTaskBox').innerHTML=`<h2>${t.name}</h2><div class="sub">${t.sub}</div><div class="tdraw big">${taskSVG(t)}</div>${taskReqTable(t)}
      <div class="mact"><button class="big" data-close>關閉</button></div>`;openModal('#mTask');}
}
export function taskStart(id){
  const t=TASKS.find(x=>x.id===id);if(!t)return;
  if(spinning()||Math.abs(S.rpm)>1){msg('請先停止主軸（等主軸完全停止），才能換料開始任務。','warn');return;}
  S.demo=null;abortProg();accReset();
  Object.assign(S,{mat:t.mat,D:t.D,L:t.L,spindle:0,autoFeed:0,halfNut:false,hnWait:false,keyIn:true});
  FJ.on=false;S.rear=0;newStock(true);S.grip=100;   // 任務用三爪夾頭；領到的料已經鎖緊（扳手還插著）
  TASK={t,t0:performance.now(),faults:[],piece:null};WEAR.peak=WEAR.wear;   // 任務期間的最高刀具磨耗
  syncCondUI();opgrid();updToolbar();syncManualUI();updStart();updReadouts();demoUI();taskUI();
  if(R3&&R3.camMode==='pan')setCam('op');
  log(`任務開始：${t.name}（${MAT[t.mat].name} Ø${t.D} × ${t.L}）`,'info');
  msg(`任務「${t.name}」：已裝夾新料，夾頭扳手還插著。照圖面加工，完成後停車按「交件評分」。`,'info');
}
function taskGrade(){
  if(!TASK)return;
  if(spinning()||S.spindle!==0||Math.abs(S.rpm)>1){msg('交件前請先停止主軸（等主軸完全停止）。','warn');return;}
  const t=TASK.t;
  if(S.mat!==t.mat||S.D!==t.D||S.L!==t.L){msg('目前的材料不是任務指定的材料，請按「重新領料」。','warn');return;}
  const P=taskProfile(),VK=['✗','△','✓'];
  const rows=t.feats.map(f=>{const r=measureFeat(f,P);return {f,...r,got:r.v===2?f.p:r.v===1?Math.round(f.p/2):0};});
  const sum=rows.reduce((a,r)=>a+r.got,0),nf=TASK.faults.length,pen=Math.min(30,nf*5),score=Math.max(0,sum-pen);
  const sec=Math.round((performance.now()-TASK.t0)/1000),tm=mmss(sec);
  const B=taskBest();if(B[t.id]==null||score>B[t.id]){B[t.id]=score;try{localStorage.setItem('lathe-task-best',JSON.stringify(B));}catch(e){}}
  const top=taskTopAdd(t.id,score,tm),say=masterLine(masterKey(score,TASK.faults,rows));
  const topList=top.L.map((x,i)=>'<li'+(i===top.me?' class="me"':'')+'>'+topRec(x)+'<small>'+(x.tm||'')+'</small></li>').join('');
  const best=B[t.id],cls=score>=60?'ok':'no',grade=score>=90?'優良':score>=60?'合格':'不合格';
  const op=TASK.faults.filter(x=>x.k==='op'),mc=TASK.faults.filter(x=>x.k==='mc'),nop=op.length,nmc=mc.length,lost=100-sum,at=Date.now(),who=recName();
  const li=L=>L.map(x=>'<li>'+x+'</li>').join(''),fl=L=>L.length?'<ul class="tips flt">'+L.map(x=>'<li><span class="ft">'+mmss(x.s)+'</span>'+x.t+'</li>').join('')+'</ul>':'';
  const adv=[...new Set(rows.filter(r=>r.v<2).map(r=>r.f.adv||TASKADV[r.f.t]))];
  if(WEAR.peak>0.6)adv.push(`刀具磨耗過大（最高約 ${Math.round(WEAR.peak*100)}%），表面會越車越粗：精車前請停車換刀片，轉速依建議切削速度選檔、鋼料開切削液。`);
  if(nmc)adv.push('切削條件：吃刀量分多刀，轉速、進給量與功率看「數據」分頁的建議值；細長工件用尾座頂住，鑽孔要常退刀排屑。');
  const bad=rows.filter(r=>r.v<2).map(r=>featName(r.f)).filter((x,i,A)=>A.indexOf(x)===i);
  const opHTML=nop?fl(op)+'<ul class="tips"><li>開車前取下扳手、鎖緊夾頭；移動刀具前先看清楚和夾爪、尾座的距離；主軸完全停止後才量測、變速或清切屑。</li></ul>':'<div class="hint good">沒有操作失誤。</div>';
  const mcHTML=(bad.length?'<div class="badf">'+bad.map(x=>'<span>'+x+'</span>').join('')+'</div>':'')+fl(mc)+(adv.length?'<ul class="tips">'+li(adv)+'</ul>':'')||'<div class="hint good">沒有加工錯誤。</div>';
  const penHTML=nf?`<div class="hint">扣分：操作失誤與切削不當每次扣 5 分，合計最多扣 30 分，這次共扣 ${pen} 分。</div>`:'';
  recAdd({n:who,at,id:t.id,task:t.name,s:score,g:grade,sec,pen,rows:rows.map(r=>[featName(r.f),plain(featReq(r.f)),r.m,r.got,r.f.p]),op:op.map(x=>[x.s,x.t]),mc:mc.map(x=>[x.s,x.t])});
  $('#mTaskBox').innerHTML=`<h2>評分結果</h2><div class="sub"><span>${t.name}</span> · <span class="mono">${recDate(at)}</span><b class="who" data-noi18n>${esc(who)}</b></div>
    <div class="master"><div class="mface">${MASTER_FACE}</div><div class="msay"><b>老師傅講評</b><p>${say}</p></div></div>
    <div class="gwrap"><span class="gscore ${cls}">${score}</span><span class="gof">/ 100</span><span class="glab ${cls}">${grade}</span></div>
    <div class="gsum"><div class="${nop?'no':'ok'}"><b>操作失誤</b><span>${nop} 次</span></div><div class="${lost||nmc?'no':'ok'}"><b>加工錯誤</b><span>尺寸與表面失 ${lost} 分</span><span>切削不當 ${nmc} 次</span></div></div>
    <table class="t gtb"><tr><th>項目</th><th>要求</th><th>實測</th><th>得分</th></tr>
    ${rows.map(r=>`<tr><td>${featName(r.f)}</td><td>${featReq(r.f)}</td><td class="mono">${r.m}</td><td class="vk v${r.v}">${VK[r.v]} ${r.got}/${r.f.p}</td></tr>`).join('')}</table>
    <h3>操作失誤</h3><div class="hint">操作步驟、刀具位置或安全沒做好。在真的機台上可能受傷或撞壞機器，優先改正。</div>${opHTML}
    <h3>加工錯誤</h3><div class="hint">尺寸、表面沒達到要求，或切削條件、裝夾支撐不當。</div>${mcHTML}
    ${penHTML}
    <div class="gmeta"><span>用時 ${tm}</span><span>最佳成績 ${best} 分</span></div>
    <div class="gtopbox"><h3>本機前 5 名</h3><ol class="gtop">${topList}</ol></div>
    <div class="hint">這是模擬練習的成績，不代表實際操作車床的能力。</div>
    <div class="mact"><button class="btn" id="tgPrint">列印／存成 PDF</button><button class="btn" data-close>關閉</button><button class="big" id="tgAgain">重新領料再做一次</button></div>`;
  $('#tgPrint').onclick=()=>printReport([who,T(t.name),recDate(at).slice(0,10)].filter(Boolean).join(' '));
  openModal('#mTask');
  log(`交件評分：${t.name} ${score} 分（${grade}）`,score>=60?'ok':'warn');
  taskUI();
}
export function setTask(t){TASK=t;}
/* 放涼跳過的時間算進任務用時 */
export function taskSkip(min){if(TASK)TASK.t0-=min*60000;}
