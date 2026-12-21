/**
 * Consequence mode: any operation is accepted, then the damage to the machine, workpiece or tool is shown in 3D.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {$} from '../core/dom.js';
import {PI,clamp} from '../core/math.js';
import {S} from './state.js';
import {ST,endZ,maxR,newStock} from './workpiece.js';
import {stopFeeds} from './programs.js';
import {R3,rebuildJaws} from '../render/three/machine.js';
import {addMesh,box,cylX,cylZ,std} from '../render/three/builders.js';
import {camBack,camTo} from '../render/three/camera.js';
import {fxClear,fxEmit,fxPuff,fxSparks,stepFx} from '../render/three/effects.js';
import {wake3D} from '../render/three/power.js';
import {log,msg} from '../ui/notify.js';
import {playCrash} from '../audio/audio.js';
import {crashBuzz} from '../input/haptics.js';
import {wearReset} from './toolwear.js';
import {geom} from './geometry.js';
import {updToolbar} from '../ui/controls.js';
import {hazReset} from './hazard.js';
import {WH} from './whirl.js';
import {nestReset} from './nest.js';
import {TC} from './centre.js';
import {chipCoil,clothWrap} from '../render/three/extras.js';
/* ---------- 後果模式（只呈現機器、工件、刀具的損壞，不做人員受傷畫面；對人的危險寫在事故報告）----------
   on：預設開啟；broken：車刀崩損、dBroken：尾座刀具折斷，換刀前不能切削；dam：機台損壞的部位（要維修才能再用）；
   fx：飛出的物件；props：事故期間的道具；busy：事故正在演出（報告出現前不再觸發下一件）；open：報告開著；slow：慢動作剩餘秒數；
   push／rub：推擠不轉的工件、用崩損的刀磨工件的累計距離 mm */
export const ACC={on:true,broken:false,dBroken:false,dam:{},fx:[],props:[],tm:0,busy:false,open:false,slow:0,push:0,rub:0};
try{ACC.on=localStorage.getItem('lathe-accident')!=='0';}catch(e){}
export function setAccident(v){ACC.on=!!v;try{localStorage.setItem('lathe-accident',v?'1':'0');}catch(e){}}
/* 教學課程與 DEMO 進行中一律關閉 */
export function accidentMode(){return ACC.on&&!S.lesson&&!S.demo;}   // S.lesson 由 lessons.js 設定（這裡不能 import lessons.js，會循環）
/* 事故報告內容；cost 是示意金額；man 對人的危險；d 損壞程度 [機台, 工件, 刀具, 人員]，0 無～3 嚴重（教學用的概略分級）；
   stock：要重新裝料；tool：要換刀；dam：要維修的部位 */
const REP={
  key:{h:'事故：夾頭扳手被甩飛',what:'夾頭扳手插在夾頭上，扳手跟著夾頭旋轉，被甩出去撞上床台後落地，主軸立即停止。',
    why:'用完扳手沒有取下，或夾頭還在轉就把扳手插上去。扳手一離手就要拔起來，這是車床最基本的習慣。',
    fix:'鎖緊工件後立刻取下扳手，放回工具架；開車前看一眼夾頭，確認扳手不在上面。主軸完全停止才能碰夾頭。',
    man:'扳手是實心鋼，高速飛出時打到頭或身體，會造成重傷甚至死亡。',d:[1,0,0,3],
    cost:'扳手更換、夾頭與護罩檢查：NT$3,000',ok:'繼續'},
  eject:{h:'事故：工件從夾頭飛出',what:'切削力超過夾爪的夾持力，工件從夾頭鬆脫，沿旋轉方向被甩出去，主軸立即停止。',
    why:'吃刀量超過工件夾持與刀具能承受的範圍；工件伸出越長、夾持越短，越容易鬆脫。',
    fix:'粗車分多刀，每刀吃刀量依建議值；工件伸出長時用尾座頂心支撐，夾持長度要足夠。',
    man:'飛出的工件又重又快，站在夾頭正前方的人最危險。開車時要站在側邊，不要正對夾頭。',d:[2,3,2,3],stock:1,
    cost:'夾爪修整、工件報廢：NT$5,000；若主軸受損，主軸檢修：NT$30,000',ok:'重新裝料'},
  grip:{h:'事故：夾頭沒鎖緊，工件飛出',what:'夾頭沒有用扳手鎖緊，夾持力抓不住切削力（或主軸起動時工件的慣性），工件在夾爪裡打滑、鬆脫，沿旋轉方向被甩出去，主軸立即停止。',
    why:'裝料後只用手轉緊，或放鬆夾頭後忘了再鎖緊；工件伸出越長、吃刀越重，需要的夾持力越大。',
    fix:'裝料後用夾頭扳手確實鎖緊（讀值區「夾緊程度」100%），鎖完立刻取下扳手；伸出長時用尾座頂心頂住，粗車分多刀。',
    man:'飛出的工件又重又快，站在夾頭正前方的人最危險。開車時要站在側邊，不要正對夾頭。',d:[2,3,1,3],stock:1,
    cost:'夾爪修整、工件報廢：NT$5,000；若主軸受損，主軸檢修：NT$30,000',ok:'重新裝料'},
  tool:{h:'事故：車刀撞機，刀尖崩裂',what:'車刀（或刀座）撞上夾頭、尾座頂心或工件的實心部分，刀尖崩裂、碎片飛出，進給立即停止。崩損的車刀不能再切削。',
    why:'移動前沒看清刀尖和夾爪、頂心的距離，或手輪轉錯方向、自動進給忘了脫開。',
    fix:'接近夾爪或頂心時改用小刻度慢慢進，看 DRO 的 Z 值停刀；自動進給要提早脫開。',
    man:'碳化鎢碎片又硬又利，可能射進眼睛。護目鏡一定要戴。',d:[1,1,3,2],tool:1,
    cost:'換刀片：NT$300；撞到夾爪另需夾爪修整：NT$5,000',ok:'換新刀片'},
  chip:{h:'事故：車刀崩刃',what:'刀尖溫度過高、磨耗到極限或受力太大，刀刃承受不住而崩裂，碎片飛出，進給立即停止。崩刃的車刀不能再切削。',
    why:'切削速度高於建議值又沒開切削液，刀尖持續過熱；或磨耗的刀片沒有更換；或每刀吃刀量、進給量太接近上限。',
    fix:'依 V = πDN／1000 選轉速，鋼料與不鏽鋼開切削液；讀值區的刀尖溫度變紅就退刀降速；磨耗超過 60% 就換刀片。',
    man:'高溫的碎片和切屑會燙傷皮膚、射進眼睛。護目鏡一定要戴。',d:[0,1,3,2],tool:1,
    cost:'換刀片：NT$300；工件表面拉傷可能報廢',ok:'換新刀片'},
  ram:{h:'事故：半螺帽沒脫開，撞進夾頭',what:'半螺帽沒有脫開，導螺桿把往復台一路拉進旋轉中的夾頭。刀具和夾爪硬碰硬，夾爪被打斷、工件飛出，護板裡的半螺帽和齒輪也損壞。',
    why:'半螺帽不會自己脫開。分心，或轉速太高來不及反應，往復台就會一直往夾頭走；導螺桿的力量比自動進給大得多。',
    fix:'車螺紋用低轉速，手一直放在半螺帽把手上，離夾爪 10 mm 以上就脫開；有退刀槽時在槽裡脫開。',
    man:'斷掉的夾爪和工件會往操作者的方向飛。這是車床最嚴重的事故之一。',d:[3,3,3,3],stock:1,tool:1,dam:'apron',
    cost:'夾爪更換、護板檢修、主軸精度校正：約 NT$80,000',ok:'維修並重新裝料'},
  pin:{h:'事故：自動進給頂到夾頭，安全銷剪斷',what:'自動進給沒有脫開，刀具（或刀座）頂到旋轉中的夾頭，刀尖崩裂。進刀桿上的安全銷先被剪斷，往復台停下來，沒有繼續往夾頭裡推。',
    why:'自動進給不會自己停。人離開或分心，往復台就會一直往夾頭走。安全銷是故意做得最弱的零件，用來保護齒輪；有的車床改用安全離合器，也有的兩者都沒有。',
    fix:'離夾爪 10 mm 以上就脫開自動進給，最後一段用手輪。安全銷斷了要換原廠規格的，不可以用鐵釘或鋼棒代替。',
    man:'崩裂的碎片可能射向眼睛。安全銷不保證一定來得及斷，不能靠它停車。',d:[2,1,3,2],tool:1,dam:'pin',
    cost:'安全銷與刀片：NT$800；夾爪修整：NT$5,000',ok:'換安全銷與刀片'},
  jaw:{h:'事故：撞進高速旋轉的夾爪',what:'刀具（或刀座）撞進高速旋轉的夾爪。夾爪每轉一圈就敲擊好幾次，刀桿打斷、夾爪受損，工件被撞鬆，從夾頭飛出。',
    why:'靠近夾頭時手輪搖太快，或自動進給忘了脫開。轉速越高，撞擊的能量越大，也越來不及反應。',
    fix:'開車前，主軸停著時把刀具移到最靠近夾頭的位置，再用手轉夾頭一圈，確認碰不到；靠近夾頭時放慢手輪，看 DRO 的 Z 值停刀。',
    man:'刀具碎片和工件會高速飛出。站在側邊，護罩要關上，護目鏡一定要戴。',d:[3,3,3,3],stock:1,tool:1,
    cost:'夾爪更換、主軸精度檢查：約 NT$30,000；工件報廢、刀桿更換：NT$3,000',ok:'換刀並重新裝料'},
  rev:{h:'事故：反轉切削，刀片被掀起',what:'主軸反轉時，工件從刀片下方往上推，刀片被掀離刀座而崩裂，碎片飛出。',
    why:'右手車刀的刀刃朝上，只能在正轉時切削。反轉時切削力的方向相反，刀座壓不住刀片。',
    fix:'切削前確認主軸操作桿在「正轉」。反轉只用在退螺紋刀等特殊情況。',
    man:'刀片被掀起時會往上彈，可能射向臉部。螺紋鎖上的舊式夾頭，反轉時還可能整個鬆脫掉下來。',d:[1,1,3,2],tool:1,
    cost:'換刀片：NT$300；刀座檢查',ok:'換新刀片'},
  static:{h:'事故：把刀壓進沒在轉的工件',what:'工件沒有旋轉，車刀卻繼續往裡推。刀刃不是在切，而是被硬壓在金屬上，刀尖當場崩裂。',
    why:'忘了啟動主軸，或主軸停了才發現刀還在工件上又繼續進刀。',
    fix:'先讓主軸轉到設定轉速，再慢慢進刀；停主軸前先退刀，讓刀離開工件。',
    man:'崩裂的碎片可能射向眼睛。護目鏡一定要戴。',d:[0,1,3,1],tool:1,
    cost:'換刀片：NT$300；工件表面留下壓痕',ok:'換新刀片'},
  rub:{h:'事故：用崩損的刀硬切',what:'刀尖已經崩掉還繼續進給，刀桿直接磨在工件上，冒出火花和濃煙，刀桿燒壞，工件表面嚴重拉傷。',
    why:'聽到異音、看到火花時沒有停下來檢查刀具。',
    fix:'聲音變尖、出現火花或表面突然變粗，立刻退刀停車，換新刀片再切。',
    man:'火花和高溫切屑會燙傷，油霧遇到火花可能起火。機台旁要有滅火器。',d:[1,3,3,2],stock:1,tool:1,
    cost:'刀桿更換：NT$2,500；工件報廢',ok:'換刀並重新裝料'},
  drill:{h:'事故：鑽頭（鉸刀）折斷',what:'尾座上的刀具承受不住受力而折斷，前段卡在孔裡，碎片飛出。',
    why:'切屑塞住排屑槽還繼續鑽、進給太大、鑽到夾頭、主軸沒轉就硬推，或在孔內反轉。',
    fix:'每鑽 2～3 倍直徑就把鑽頭退出孔外排屑；小鑽頭用小進給；開車前確認是正轉，並先量好能鑽的深度。',
    man:'折斷的鑽頭可能彈出來。清切屑要用鉤子或刷子，不可以用手。',d:[1,3,3,2],stock:1,tool:1,
    cost:'鑽頭或鉸刀：NT$200～1,500；斷在孔裡取不出來，工件報廢',ok:'換刀並重新裝料'},
  gear:{h:'事故：旋轉中變速，齒輪打壞',what:'主軸還在轉就扳變速桿，頭座裡兩個轉速不同的齒輪硬碰硬，齒被打斷，碎齒掉進齒輪箱，主軸不能再轉。',
    why:'這種車床靠齒輪互相嚙合來變速，兩個齒輪都停下來才能順利滑進去。',
    fix:'主軸完全停止後才扳變速桿；扳不進去時用手轉一下夾頭，讓齒對齊。',
    man:'齒輪在頭座裡面，通常傷不到人；但變速桿可能猛然彈回，打到手。',d:[3,0,0,1],dam:'gear',
    cost:'拆頭座、更換齒輪與潤滑油：約 NT$50,000，停機數天',ok:'維修齒輪箱'},
  apron:{h:'事故：兩種進給同時接合',what:'自動進給和半螺帽同時接合，進刀桿和導螺桿用不同的速度拉同一個往復台，護板裡的齒輪和半螺帽被扯壞。',
    why:'兩者不能同時使用。多數車床有互鎖，互鎖損壞或舊機台沒有互鎖時就擋不住。',
    fix:'一般車削只用自動進給桿；車螺紋只用半螺帽。換用另一種之前，先把原本的脫開。',
    man:'往復台可能突然卡住或暴衝，手放在手輪上會被打到。',d:[3,1,1,1],dam:'apron',
    cost:'更換半螺帽與護板齒輪：約 NT$35,000',ok:'維修護板'},
  motor:{h:'事故：馬達燒毀',what:'切削需要的功率長時間超過馬達能力，或在高速時一直正反轉切換。馬達電流過大、線圈過熱，絕緣燒焦冒煙，主軸停止。',
    why:'吃刀量、進給量、轉速同時開太大；聽到馬達變沉、轉速變慢時沒有退刀。真的機台有過載保護器，會先跳脫；這裡演出保護器失效的情況。',
    fix:'看「數據」分頁的所需馬達功率，不要超過 5.5 kW。轉速被拖慢時立刻退刀；主軸停下來再反轉。',
    man:'電氣火災會產生有毒濃煙，還有觸電危險。先按緊急停止、切斷總電源，用二氧化碳或乾粉滅火器，不可以潑水。',d:[3,1,1,2],dam:'motor',
    cost:'更換 5.5 kW 馬達與電磁接觸器：約 NT$25,000',ok:'更換馬達'},
  bend:{h:'事故：工件被推彎',what:'工件太細、伸出太長又沒有支撐，切削力把它推彎，爬到車刀上。彎掉的工件跟著主軸甩動，刀尖也崩了。',
    why:'彎曲量和伸出長度的三次方成正比：長度變成 2 倍，彎曲量是 8 倍；直徑減半，彎曲量是 16 倍。',
    fix:'伸出長度超過直徑 3 倍就用尾座頂心頂住，更細長的要用跟刀架；細工件用小吃刀量、小進給量。',
    man:'彎掉的棒料會甩動，範圍比原來的工件大得多，會打到靠近的人。',d:[2,3,2,3],stock:1,tool:1,
    cost:'工件報廢、換刀片：NT$1,500；主軸軸承檢查',ok:'重新裝料'},
  whip:{h:'事故：細長棒料高速甩彎',what:'轉速太接近棒料的臨界轉速，棒料越甩越彎，一瞬間折成彎角，像鞭子一樣繞著主軸打轉，主軸立即停止。',
    why:'棒料稍微有一點彎，旋轉時的離心力就會把它甩得更彎。伸出長度變成 2 倍，臨界轉速只剩 1/4；直徑減半，臨界轉速也減半。棒料從主軸後方伸出又沒有支撐時最容易發生，而且操作者常常沒注意後面。',
    fix:'棒料鋸短到不伸出主軸後方；一定要伸出時，用支撐架或導料管托住，並用低轉速。夾頭前方的細長工件用尾座頂心頂住。',
    man:'甩彎的棒料會掃過機台後方和旁邊很大的範圍，國外有路過的人被打死的案例。開車前要確認主軸後方沒有人。',d:[2,3,0,3],stock:1,
    cost:'棒料報廢：NT$500；主軸軸承與掛輪箱檢查：約 NT$15,000',ok:'鋸短棒料並重新裝料'},
  centre:{h:'事故：頂心壓太緊，軸承燒壞',what:'頂心一直用很大的力頂著旋轉的工件，活頂心的軸承過熱冒煙、卡死，頂心尖端和工件的中心孔也磨壞，主軸立即停止。',
    why:'尾座手輪轉得太緊；或頂上時剛好，切削後工件受熱伸長，越頂越緊，又沒有再調整。轉速越高，發熱越快。',
    fix:'頂到工件不會晃動就好，不要用力鎖死。粗車幾刀後停車檢查頂心：發燙就放鬆一點再輕輕頂上；用切削液降低工件溫度。用死頂心時要加潤滑油，並用更低的轉速。',
    man:'頂心和工件端面很燙，不要用手摸。頂心一旦卡死、斷掉，細長的工件會失去支撐甩出來。',d:[2,2,0,2],
    cost:'活頂心更換：NT$3,000；中心孔要重新修整',ok:'換頂心'},
  bow:{h:'事故：頂心壓太緊，工件被頂彎',what:'頂心的推力太大，細長工件承受不住，中間往旁邊彎出去，跟著主軸甩動，主軸立即停止。',
    why:'細長的桿件兩端受壓會突然彎曲（挫曲）。長度變成 2 倍，能承受的推力只剩 1/4；直徑減半，只剩 1/16。工件受熱伸長時，推力還會再增加。',
    fix:'細長工件輕輕頂住就好，車細之後推力要再減小；車削中多檢查幾次。更細長的工件要用跟刀架或中心架。',
    man:'彎掉的工件甩動範圍比原來大得多，還可能從頂心脫出，打到靠近的人。',d:[2,3,0,3],stock:1,
    cost:'工件報廢：NT$500；頂心與主軸軸承檢查',ok:'重新裝料'},
  unbal:{h:'事故：偏心工件高速甩出',what:'工件的重心不在主軸中心，高速旋轉時離心力把夾爪扳鬆，工件從夾頭甩出去，主軸立即停止。',
    why:'離心力和轉速的平方成正比：轉速變成 2 倍，離心力是 4 倍。四爪夾頭沒有找正，或工件形狀不對稱又沒加配重，低速時看起來沒事，高速時就抓不住。',
    fix:'四爪夾頭先用百分表找正；形狀不對稱的工件要加配重，並從最低轉速開始試，機台一震動就停車。',
    man:'飛出的工件又重又快，站在夾頭正前方的人最危險。機台劇烈震動時不要靠近，直接按緊急停止。',d:[3,3,0,3],stock:1,
    cost:'夾爪修整、工件報廢：NT$5,000；主軸軸承更換：約 NT$40,000',ok:'重新裝料'},
  pinch:{h:'事故：頂著尾座切斷，工件夾死切刀',what:'快切斷時，尾座頂心還頂著工件。切縫被擠閉，夾住切斷刀，刀身折斷，工件從夾頭和頂心之間彈出去。',
    why:'工件兩端都被固定，最後一點材料撐不住就會往切縫倒，把刀夾死。',
    fix:'切斷前一定要退開尾座；切斷位置盡量靠近夾頭，進給要小而穩定。',
    man:'切斷刀又薄又脆，折斷時碎片噴得很快；彈出的工件也會打到人。',d:[1,3,3,3],stock:1,tool:1,
    cost:'切斷刀：NT$800；工件報廢',ok:'換刀並重新裝料'},
  caliper:{h:'事故：旋轉中量測，卡尺被捲走',what:'主軸還在轉就把游標卡尺靠上工件，卡尺被工件咬住、扯走，甩出去後落地，已經報廢。',
    why:'為了省時間沒等主軸停。旋轉中也量不準。',
    fix:'先退刀、停主軸，等工件完全停下來再量。',
    man:'手就在卡尺旁邊，會一起被帶向旋轉的工件和夾頭，手指可能骨折甚至截斷。',d:[0,1,0,3],
    cost:'游標卡尺：NT$2,500；工件表面刮傷',ok:'繼續'},
  snarl:{h:'事故：拉長切屑，被捲進旋轉的工件',what:'長切屑的一端還連在旋轉的工件上。一去拉它，切屑立刻繞緊，把拉的東西一起扯進去，纏在工件上跟著轉。畫面上只演出空手套或鉤子。',
    why:'想省時間，沒停主軸就清切屑。長切屑又韌又利，像鋼索一樣會勾住手套和袖口，人的力量拉不回來。',
    fix:'先退刀、停主軸，等工件完全停下來，再用鉤子或鉗子清切屑，不可以用手。平時把進給量加大到 0.2 mm/rev 以上，或用有斷屑槽的刀片，讓切屑自己折斷。',
    man:'切屑會割斷肌腱，勾住手套時整隻手臂會被捲進去。國內有手臂被扯斷的案例。',d:[1,2,1,3],
    cost:'工件表面刮傷、鉤子報廢：NT$500；人受的傷無法用錢修復',ok:'繼續'},
  emery:{h:'事故：徒手拿砂布拋光，被捲進工件',what:'砂布包在旋轉的工件上，突然咬緊，一瞬間繞著工件捲起來，把拿著砂布的手一起扯進去。畫面上只演出空手套。',
    why:'徒手拿砂布，手就在旋轉的工件旁邊。砂布繞過工件、纏在手指上，或碰到夾爪，都會突然咬住；轉速再低也來不及放手。',
    fix:'砂布裝在夾具上，或墊在木塊、銼刀後面，讓手離開工件；絕對不要把砂布繞在手指或整圈包住工件。不戴手套、袖口扣好。能用精車達到的粗糙度，就不要用砂布。',
    man:'手指、手臂會被捲進去絞斷，衣袖被捲住時整個人會被拉向夾頭。國內有用砂紙拋光時被捲入致死的案例。',d:[1,1,0,3],
    cost:'機台幾乎沒有損壞，但人受的傷無法用錢修復',ok:'繼續'},
  wrap:{h:'事故：手套被捲進旋轉的機台',what:'手套碰到旋轉中的部位，一瞬間就被捲進去，纏在上面跟著轉。畫面上只演出空手套。',
    why:'沒有先完成個人防護檢查、護罩又開著，或主軸還在轉就把手伸進去。布料被勾住後，人的力量拉不回來。',
    fix:'操作車床不戴手套，袖口扣好、長髮盤起；護罩關上再開車；要伸手進去之前，先停主軸。',
    man:'捲入是車床最常見的致命事故之一。450 rpm 時，這個夾頭每秒可以捲進約 4 公尺的布料，根本來不及放手。',d:[1,0,0,3],
    cost:'機台幾乎沒有損壞，但人受的傷無法用錢修復',ok:'繼續'}};
const LEVELS=['無','輕微','中等','嚴重'];
/* 觸發事故：type 是 REP 的鍵；t 是畫面上的訊息（也顯示在報告最上面）；o.at = 'work' 手套捲在工件上（預設捲在夾頭上）。一律回傳 false */
export function triggerAccident(type,t,o={}){
  stopFeeds();S.halfNut=S.hnWait=false;S.spindle=0;
  if(ACC.busy)return false;
  const r=REP[type],rpm=Math.abs(S.rpm);t=t||r.h;
  ACC.busy=true;ACC.slow=2;$('#stage').classList.add('acc');ACC.push=ACC.rub=0;ST.dirty=true;clearProps();hazReset();
  const tip=[S.tz+1,3,S.tx+1],chuck=()=>camTo([560,330,1250],[90,-90,110]),near=()=>camTo([endZ()*0.5+230,300,470],[endZ()*0.5,10,20]);
  /* 工件飛出：離開夾頭的速度 = 工件表面的圓周速度 */
  const work=()=>{const v=clamp(rpm*PI/30*(maxR()||ST.R0),350,3200);fly(R3&&R3.workG,{v:[120,300+v*0.35,350+v],w:[Math.min(30,8+rpm/60),1,4],geo:true});emptyChuck();};
  let keep=0.2;
  msg(t,'danger',type);
  switch(type){
    case 'key':S.keyIn=false;fly(R3&&R3.keyG,{v:[60,1000,650],w:[7,2,9],rx:1.7});chuck();break;
    case 'eject':case 'grip':work();chuck();break;
    case 'ram':ACC.broken=true;shards(tip);fxSparks(tip,90,1500);
      if(R3){fly(R3.jaws[0],{v:[90,1100,700],w:[13,5,9]});R3.jaws[0].visible=false;}work();chuck();break;
    case 'jaw':ACC.broken=true;shards(tip);fxSparks(tip,90,1500);work();chuck();break;
    case 'pin':{const z=geom().az;ACC.broken=true;shards(tip);fxSparks(tip,40,1000);shards([z+40,-270,200],'#c08a3a');camTo([z+300,40,950],[z,-120,150]);break;}
    case 'drill':ACC.dBroken=true;shards([S.tz+8,2,3],'#c9cdd2');if(rpm>20)fxSparks([endZ()||S.tz,0,4],25,700);camTo([S.tz+170,200,330],[S.tz+10,0,0]);break;
    case 'gear':gearXray();fxSparks([-200,20,60],60,700);fxSparks([-190,-60,150],40,500,'#7a4a12',[0,-0.2,0.8]);fxEmit([-200,90,120],'smoke',2.5,9,1.1);camTo([-640,330,640],[-190,0,20]);break;
    case 'apron':{const z=geom().az;shards([z+40,-270,200],'#c08a3a');fxSparks([z+40,-260,200],50,700,'#e0a94a');fxEmit([z+20,-240,200],'smoke',1.5,7,0.8);camTo([z+260,-60,900],[z,-220,180]);break;}
    case 'motor':fxEmit([-190,-600,192],'dark',5,40,2.2);fxEmit([-190,-690,186],'fire',2.6,60,2.4);fxSparks([-190,-640,190],70,900);scorch();camTo([160,-250,1250],[-170,-520,120]);break;
    case 'bend':ACC.broken=true;ST.bent=Math.min(0.4,38/endZ())/endZ();shards(tip);fxSparks(tip,25);keep=0.6;camTo([endZ()+330,260,560],[endZ()*0.6,0,0]);break;
    case 'whip':keep=0.6;if(o.rear){WH.bend=1.2;camTo([-1150,420,1450],[-640,-40,40]);}
      else{ST.bent=Math.min(0.5,60/endZ())/endZ();camTo([endZ()+330,260,560],[endZ()*0.6,0,0]);}break;
    case 'centre':{const e=endZ();S.tail=false;TC.heat=0;fxEmit([e+12,8,2],'dark',2.5,14,0.8);fxSparks([e+8,3,3],30,700);camTo([e+220,220,420],[e+20,0,0]);break;}
    case 'bow':ST.bent=Math.min(0.5,60/endZ())/endZ();keep=0.6;camTo([endZ()+330,260,560],[endZ()*0.6,0,0]);break;
    case 'unbal':work();chuck();break;
    case 'pinch':ACC.broken=true;shards(tip);fxSparks(tip,40,1000);work();chuck();break;
    case 'caliper':{const c=caliper();fly(c,{v:[160,850,900],w:[6,11,8],own:true});fxSparks([endZ()*0.6,maxR(),6],18,700);chuck();break;}
    case 'snarl':{const R=Math.max(8,maxR()),x=clamp(endZ()*0.45,15,90);prop(R3&&R3.chuckG,chipCoil(R,x,60));nestReset();keep=0.45;
      if(o.how==='hand')glove(true);else fly(hook(),{v:[220,900,800],w:[9,4,11],own:true});near();break;}
    case 'emery':prop(R3&&R3.chuckG,clothWrap(Math.max(8,maxR()),clamp(S.tz,15,Math.max(15,endZ()-10))));glove(true);keep=0.45;near();break;
    case 'wrap':glove(o.at==='work');keep=0.45;chuck();break;
    default:ACC.broken=true;shards(tip);fxSparks(tip,type==='rub'?70:type==='static'?0:30);
      if(type==='rub')fxEmit(tip,'dark',1.6,14,0.7);else if(type==='chip')fxEmit(tip,'smoke',1,9,0.5);
      log('刀尖崩裂，車刀已損壞，換刀後才能繼續切削。','danger');camTo([S.tz+170,230,S.tx+360],[S.tz,0,S.tx*0.5]);
  }
  if(r.dam)ACC.dam[r.dam]=true;
  S.rpm*=keep;
  playCrash(type==='wrap'?0.3:1);crashBuzz(1);shake();updToolbar();
  clearTimeout(ACC.tm);ACC.tm=setTimeout(()=>report(type,t),2500);   // 先讓人看完 3D 演出，再跳出報告
  return false;
}
function emptyChuck(){ST.r.fill(0);ST.ri.fill(0);ST.cut.fill(0);ST.cutIn.fill(0);ST.kn.fill(0);ST.th.fill(0);ST.th2.fill(0);ST.bent=0;ST.dirty=true;S.falling=null;}
/* 換刀（換加工種類、換刀具材質、按「換刀片」）：修好崩損的車刀與鑽頭，刀況歸零；fresh = 使用者主動換刀片 */
export function repairTool(fresh){const b=ACC.broken||ACC.dBroken;ACC.broken=ACC.dBroken=false;ACC.rub=ACC.push=0;wearReset();if(b||fresh)log('換上新刀片','info');}
/* 機台損壞：主軸不能轉、進給不能用時的原因（空字串 = 正常）；repairMachine 全部修好 */
export const spindleDead=()=>ACC.dam.motor?'馬達已經燒毀，主軸不會轉。請先更換馬達。':ACC.dam.gear?'頭座的齒輪已經打壞，主軸不會轉。請先維修齒輪箱。':'';
/* nut = 問的是半螺帽：安全銷在進刀桿上，斷了不影響半螺帽 */
export const feedDead=nut=>ACC.dam.apron?'護板裡的傳動零件已經損壞，自動進給和半螺帽都不能用。請先維修護板。':ACC.dam.pin&&!nut?'進刀桿的安全銷已經剪斷，自動進給不會動。請先更換安全銷。':'';
export function repairMachine(quiet){
  const any=Object.keys(ACC.dam).length>0;ACC.dam={};hazReset();clearProps();fxClear();if(R3&&R3.scorch)R3.scorch.visible=false;
  if(any&&R3)rebuildJaws();
  if(any&&!quiet){log('機台維修完成','info');msg('機台已經修好，可以重新開車。','ok');}
  updToolbar();wake3D();
}
/* 重新開始、開始 DEMO 或任務：取消還沒跳出的報告，全部恢復正常 */
export function accReset(){clearTimeout(ACC.tm);ACC.busy=ACC.open=false;ACC.slow=0;$('#mAcc').classList.remove('on');$('#stage').classList.remove('acc');repairMachine(true);repairTool();camBack();}
function report(type,t){
  const r=REP[type];ACC.busy=false;ACC.open=true;
  $('#accT').textContent=r.h;$('#accMsg').textContent=t===r.h?'':t;$('#accWhat').textContent=r.what;$('#accWhy').textContent=r.why;$('#accFix').textContent=r.fix;$('#accMan').textContent=r.man;$('#accCost').textContent=r.cost;
  r.d.forEach((v,i)=>{const el=$('#accD'+i);el.className='lv'+v;el.textContent=LEVELS[v];});
  const ok=$('#accOk');ok.textContent=r.ok;
  ok.onclick=()=>{$('#mAcc').classList.remove('on');
    if(r.tool)repairTool();
    if(r.dam)repairMachine();
    if(type==='whip')S.rear=0;   // 棒料鋸短，不再伸出主軸後方
    if(r.stock){newStock();msg('已重新裝夾新料。記得先用夾頭扳手鎖緊，取下扳手再開車。','ok');}
    else if(r.tool)msg('已換上新刀片，可以繼續切削。','ok');
    updToolbar();};
  $('#mAcc').classList.add('on');
}
function shake(){const el=$('#stage');if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),500);}
/* ---------- 3D 道具 ---------- */
/* 把 src（3D 群組）複製一份，從目前的世界座標拋出去；o.own = src 是臨時做的，直接拋出；o.geo = 幾何也要複製（工件會重建） */
function fly(src,o){
  if(!src)return;
  src.updateWorldMatrix(true,true);
  const m=o.own?src:src.clone(true);
  if(!o.own)src.matrixWorld.decompose(m.position,m.quaternion,m.scale);
  m.traverse(c=>{c.userData={};if(c.isMesh){if(o.geo)c.geometry=c.geometry.clone();c.material=c.material.clone();c.material.transparent=true;c.castShadow=true;}});
  if(o.rx)m.rotateX(o.rx);   // 扳手從夾頭前上方飛出，才不會被夾頭擋住
  m.visible=true;add(m,o.v,o.w,o.geo||o.own);
}
function shards(p,color='#3a3d42'){
  if(!R3)return;
  const mat=new THREE.MeshStandardMaterial({color,metalness:0.8,roughness:0.4,transparent:true}),g=new THREE.TetrahedronGeometry(2);
  for(let k=0;k<14;k++){const m=new THREE.Mesh(g,mat);m.position.set(...p);m.scale.setScalar(0.6+Math.random()*0.9);
    add(m,[(Math.random()-.5)*400,250+Math.random()*450,150+Math.random()*450],[Math.random()*20,Math.random()*20,Math.random()*20],k===0);}
}
function add(m,v,w,own){R3.pieceGroup.add(m);ACC.fx.push({m,v:new THREE.Vector3(...v),w:new THREE.Vector3(...w),t:0,own});}
/* 事故期間的道具（透視齒輪、手套）：關閉報告或維修後移除 */
function prop(parent,g,step){if(!parent||!g)return;parent.add(g);ACC.props.push({g,step});}
function clearProps(){for(const {g} of ACC.props){g.removeFromParent();g.traverse(c=>{if(c.isMesh)c.geometry.dispose();});}ACC.props=[];}
/* 頭座透視：兩個嚙合的齒輪，畫在外殼前面；缺的齒就是被打斷的 */
function gearXray(){
  if(!R3)return;
  const mk=(R,n,bad,c)=>{const s=new THREE.Shape(),h=9,q=2*PI/n;
    for(let k=0;k<n;k++){const o=k<bad?R-h+2+(k%2)*3:R;
      [[0,R-h],[.2,o],[.5,o],[.7,R-h]].forEach(([u,r],i)=>{const a=(k+u)*q,x=r*Math.cos(a),y=r*Math.sin(a);if(k||i)s.lineTo(x,y);else s.moveTo(x,y);});}
    const hole=new THREE.Path();hole.absarc(0,0,14,0,2*PI);s.holes.push(hole);
    const g=new THREE.ExtrudeGeometry(s,{depth:16,bevelEnabled:false,curveSegments:8});g.rotateY(PI/2);
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,metalness:0.6,roughness:0.4,emissive:c,emissiveIntensity:0.35,transparent:true,opacity:0.96,depthTest:false}));m.renderOrder=10;return m;};
  const G=new THREE.Group(),a=mk(62,26,6,'#d8a24a'),b=mk(40,17,4,'#9fb4c4');a.position.z=38;b.position.z=-57;G.add(a,b);G.position.set(-200,15,0);
  let v=3;prop(R3.scene,G,dt=>{v=Math.max(0,v-dt*2.2);const j=v>0?Math.random()*.06:0;a.rotation.x+=v*dt+j*.3;b.rotation.x-=v*dt*1.5-j*.3;a.position.y=j*25;});
  for(let k=0;k<9;k++){const m=new THREE.Mesh(new THREE.BoxGeometry(14,8,6),new THREE.MeshStandardMaterial({color:'#d8a24a',metalness:0.6,roughness:0.4,transparent:true,depthTest:false}));m.renderOrder=11;m.position.set(-200,15,-12);
    add(m,[(Math.random()-.5)*260,200+Math.random()*420,(Math.random()-.3)*420],[Math.random()*20,Math.random()*20,0],true);}
}
/* 左床腳門上的燒焦痕跡：換馬達後消失 */
function scorch(){
  if(!R3)return;
  if(!R3.scorch){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),g=c.createRadialGradient(64,74,4,64,64,62);
    g.addColorStop(0,'rgba(12,10,9,.95)');g.addColorStop(0.55,'rgba(25,20,16,.7)');g.addColorStop(1,'rgba(30,25,20,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(260,330),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));m.position.set(-190,-700,187);R3.scene.add(m);R3.scorch=m;}
  R3.scorch.visible=true;
}
function caliper(){
  if(!R3)return null;const g=new THREE.Group(),M=R3.M,D=2*maxR();
  box(g,M.steel,-8,8,-10,150,-2,2);box(g,M.steel,-8,8,-12,-2,-48,2);box(g,M.steel,-8,8,D,D+9,-48,2);box(g,M.black,-11,11,D+8,D+48,-4,5,1);
  g.position.set(Math.max(15,endZ()*0.6),4-maxR(),maxR()+10);return g;
}
/* 清切屑的鉤子：長桿、前端彎鉤、紅色握把 */
function hook(){
  if(!R3)return null;const g=new THREE.Group(),M=R3.M;
  cylZ(g,M.steel,0,230,2.6,0,0,10);cylZ(g,M.red,230,320,9,0,0,16);addMesh(g,new THREE.TorusGeometry(9,2.6,8,16,PI*1.2),M.steel,0,-9,0).rotation.y=PI/2;
  g.position.set(clamp(endZ()*0.45,15,90),maxR()+6,20);return g;
}
/* 空手套捲在夾頭（或工件）上跟著轉 */
function glove(onWork){
  if(!R3)return;
  const R=onWork?Math.max(8,maxR()):84,x=onWork?clamp(endZ()*0.45,15,90):-42,cloth=std('#ece4cf',0,0.95),cuff=std('#3f7fb5',0,0.9),G=new THREE.Group();
  for(let k=0;k<3;k++){const t=cylX(G,cloth,x-16+k*9,x-2+k*9,R+2+k*1.5,0,0,40);t.rotation.x=k;}   // 纏了幾圈的布
  const h=new THREE.Group();h.position.set(x,R+4,0);h.rotation.x=0.5;G.add(h);
  box(h,cloth,-22,22,0,14,-4,50,6);
  for(let k=0;k<4;k++){const f=addMesh(h,new THREE.CapsuleGeometry(5.2,34-Math.abs(k-1.5)*6,4,10),cloth,-16+k*10.8,9+k%2*5,66);f.rotation.x=PI/2-0.25-k*0.12;f.rotation.z=(k-1.5)*0.12;}
  const th=addMesh(h,new THREE.CapsuleGeometry(5.6,24,4,10),cloth,28,8,26);th.rotation.x=PI/2;th.rotation.z=-0.7;
  cylZ(h,cuff,-24,-2,15,0,7,20);
  prop(R3.chuckG,G);
}
/* 每幀更新：拋物線＋地面碰撞＋旋轉，約 3.4 秒後淡出移除；剛發生時慢動作播放 */
export function stepAccident(dt){
  if(ACC.open&&!$('#mAcc').classList.contains('on')){ACC.open=false;$('#stage').classList.remove('acc');clearProps();camBack();}   // 報告關掉了（任何方式）：回到原本的視角
  if(ACC.slow>0)ACC.slow-=dt;
  const q=ACC.slow>0?dt*0.22:dt;
  stepFx(q);
  for(const p of ACC.props)if(p.step)p.step(dt);
  if(ACC.props.length)wake3D(200);
  if(!ACC.fx.length)return;
  for(const f of ACC.fx){f.t+=dt;const p=f.m.position;
    if(!f.rest){f.v.y-=9800*q;p.addScaledVector(f.v,q);f.m.rotation.x+=f.w.x*q;f.m.rotation.y+=f.w.y*q;f.m.rotation.z+=f.w.z*q;
      const pan=p.x>-35&&p.x<465&&p.z>-195&&p.z<235&&p.y>-460,fl=pan?-400:-985;
      if(p.y<fl&&f.v.y<0){if(f.v.y<-2000&&f.own)fxPuff([p.x,fl+6,p.z],'smoke',0.5);p.y=fl;f.v.y*=-0.3;f.v.x*=0.5;f.v.z*=0.5;f.w.multiplyScalar(0.5);if(Math.abs(f.v.y)<120)f.rest=true;}}
    if(f.t>3.4){const a=Math.max(0,1-(f.t-3.4)/0.6);f.m.traverse(c=>{if(c.isMesh)c.material.opacity=a;});}
  }
  for(const f of ACC.fx.filter(f=>f.t>4)){R3.pieceGroup.remove(f.m);
    f.m.traverse(c=>{if(c.isMesh){c.material.dispose();if(f.own)c.geometry.dispose();}});}
  ACC.fx=ACC.fx.filter(f=>f.t<=4);
}
