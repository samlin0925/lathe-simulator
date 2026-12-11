/**
 * Consequence mode: unsafe actions are allowed to happen, then the damage to the machine, workpiece or tool is shown.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {$} from '../core/dom.js';
import {S} from './state.js';
import {ST,newStock} from './workpiece.js';
import {stopFeeds} from './programs.js';
import {R3} from '../render/three/machine.js';
import {log,msg} from '../ui/notify.js';
import {playCrash} from '../audio/audio.js';
import {crashBuzz} from '../input/haptics.js';
import {wearReset} from './toolwear.js';
/* ---------- 後果模式（只呈現機器、工件、刀具的損壞，不做人員受傷畫面）---------- */
export const ACC={on:false,broken:false,fx:[],tm:0};   // broken：車刀崩損，換刀前不能切削；fx：飛出的物件
try{ACC.on=localStorage.getItem('lathe-accident')==='1';}catch(e){}
export function setAccident(v){ACC.on=!!v;try{localStorage.setItem('lathe-accident',v?'1':'0');}catch(e){}}
/* 教學課程與 DEMO 進行中一律關閉 */
export function accidentMode(){return ACC.on&&!S.lesson&&!S.demo;}   // S.lesson 由 lessons.js 設定（這裡不能 import lessons.js，會循環）
/* 事故報告內容；cost 是示意金額 */
const REP={
  key:{h:'事故：夾頭扳手被甩飛',what:'夾頭扳手插在夾頭上就啟動主軸，扳手跟著夾頭旋轉，被甩出去撞上床台後落地，主軸立即停止。',
    why:'用完扳手沒有取下。扳手一離手就要拔起來，這是車床最基本的習慣。',
    fix:'鎖緊工件後立刻取下扳手，放回工具架；開車前看一眼夾頭，確認扳手不在上面。',
    cost:'扳手更換、夾頭與護罩檢查：NT$3,000',ok:'繼續'},
  eject:{h:'事故：工件從夾頭飛出',what:'一次吃刀太深，切削力超過夾爪的夾持力，工件從夾頭鬆脫，沿旋轉方向被甩出去，主軸立即停止。',
    why:'吃刀量超過工件夾持與刀具能承受的範圍；工件伸出越長、夾持越短，越容易鬆脫。',
    fix:'粗車分多刀，每刀吃刀量依建議值；工件伸出長時用尾座頂心支撐，夾持長度要足夠。',
    cost:'夾爪修整、工件報廢：NT$5,000；若主軸受損，主軸檢修：NT$30,000',ok:'重新裝料'},
  grip:{h:'事故：夾頭沒鎖緊，工件飛出',what:'夾頭沒有用扳手鎖緊，夾持力抓不住切削力（或主軸起動時工件的慣性），工件在夾爪裡打滑、鬆脫，沿旋轉方向被甩出去，主軸立即停止。',
    why:'裝料後只用手轉緊，或放鬆夾頭後忘了再鎖緊；工件伸出越長、吃刀越重，需要的夾持力越大。',
    fix:'裝料後用夾頭扳手確實鎖緊（讀值區「夾緊程度」100%），鎖完立刻取下扳手；伸出長時用尾座頂心頂住，粗車分多刀。',
    cost:'夾爪修整、工件報廢：NT$5,000；若主軸受損，主軸檢修：NT$30,000',ok:'重新裝料'},
  tool:{h:'事故：車刀撞機，刀尖崩裂',what:'車刀撞上夾爪或尾座頂心，刀尖崩裂、碎片飛出，進給立即停止。崩損的車刀不能再切削。',
    why:'移動前沒看清刀尖和夾爪、頂心的距離，或手輪轉錯方向、自動進給忘了脫開。',
    fix:'接近夾爪或頂心時改用小刻度慢慢進，看 DRO 的 Z 值停刀；自動進給要提早脫開。',
    cost:'換刀片：NT$300；撞到夾爪另需夾爪修整：NT$5,000',ok:'換新刀片'},
  chip:{h:'事故：車刀崩刃',what:'刀尖溫度過高、磨耗到極限或吃刀太重，刀刃承受不住而崩裂，碎片飛出，進給立即停止。崩刃的車刀不能再切削。',
    why:'切削速度高於建議值又沒開切削液，刀尖持續過熱；或磨耗的刀片沒有更換；或每刀吃刀量太接近上限。',
    fix:'依 V = πDN／1000 選轉速，鋼料與不鏽鋼開切削液；讀值區的刀尖溫度變紅就退刀降速；磨耗超過 60% 就換刀片。',
    cost:'換刀片：NT$300；工件表面拉傷可能報廢',ok:'換新刀片'}};
/* 觸發事故：type = key（扳手飛出）、eject（吃刀過大，工件飛出）、grip（夾持不足，工件飛出）、tool（撞刀崩刀）、chip（過熱、磨耗崩刃）；t 覆寫訊息 */
export function triggerAccident(type,t){
  stopFeeds();S.spindle=0;S.autoFeed=0;S.halfNut=S.hnWait=false;S.rpm*=0.2;
  if(type==='key'){S.keyIn=false;fly(R3&&R3.keyG,{v:[60,900,650],w:[9,2,14]});
    msg('危險！夾頭扳手還插在夾頭上就開車，扳手被甩飛了！','danger');}
  else if(type==='eject'||type==='grip'){fly(R3&&R3.workG,{v:[120,520,980],w:[14,1,4],geo:true});
    ST.r.fill(0);ST.ri.fill(0);ST.cut.fill(0);ST.cutIn.fill(0);ST.kn.fill(0);ST.th.fill(0);ST.th2.fill(0);ST.dirty=true;S.falling=null;
    msg(t||'吃刀量過大，工件從夾頭鬆脫飛出！','danger');}
  else{ACC.broken=true;shards();msg(t||'車刀撞到夾爪！','danger');log('刀尖崩裂，車刀已損壞，換刀後才能繼續切削。','danger');}
  playCrash(1);crashBuzz(1);shake();
  clearTimeout(ACC.tm);ACC.tm=setTimeout(()=>report(type),1100);
  return false;
}
/* 換刀（換加工種類、換刀具材質、按「換刀片」）：修好崩損的車刀，刀況歸零；fresh = 使用者主動換刀片 */
export function repairTool(fresh){const b=ACC.broken;ACC.broken=false;wearReset();if(b||fresh)log('換上新刀片','info');}
function report(type){
  const r=REP[type];
  $('#accT').textContent=r.h;$('#accWhat').textContent=r.what;$('#accWhy').textContent=r.why;$('#accFix').textContent=r.fix;$('#accCost').textContent=r.cost;
  const ok=$('#accOk');ok.textContent=r.ok;
  ok.onclick=()=>{$('#mAcc').classList.remove('on');
    if(type==='eject'||type==='grip'){newStock();msg('已重新裝夾新料。','ok');}
    else if(type==='tool'||type==='chip'){repairTool();msg('已換上新刀片，可以繼續切削。','ok');}};
  $('#mAcc').classList.add('on');
}
function shake(){const el=$('#stage');if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),500);}
/* 把 src（3D 群組）複製一份，從目前的世界座標拋出去 */
function fly(src,o){
  if(!src)return;
  src.updateWorldMatrix(true,true);
  const m=src.clone(true);m.matrixWorld.copy(src.matrixWorld);src.matrixWorld.decompose(m.position,m.quaternion,m.scale);
  m.traverse(c=>{c.userData={};if(c.isMesh){if(o.geo)c.geometry=c.geometry.clone();c.material=c.material.clone();c.material.transparent=true;c.castShadow=true;}});
  m.visible=true;add(m,o.v,o.w,o.geo);
}
function shards(){
  if(!R3)return;
  const mat=new THREE.MeshStandardMaterial({color:'#3a3d42',metalness:0.8,roughness:0.4,transparent:true}),g=new THREE.TetrahedronGeometry(1.6);
  for(let k=0;k<10;k++){const m=new THREE.Mesh(g,mat);m.position.set(S.tz+1,3,S.tx+1);m.scale.setScalar(0.6+Math.random()*0.8);
    add(m,[(Math.random()-.5)*300,200+Math.random()*350,150+Math.random()*350],[Math.random()*20,Math.random()*20,Math.random()*20],k===0);}
}
function add(m,v,w,own){R3.pieceGroup.add(m);ACC.fx.push({m,v:new THREE.Vector3(...v),w:new THREE.Vector3(...w),t:0,own});}
/* 每幀更新：拋物線＋地面碰撞＋旋轉，約 2.4 秒後淡出移除 */
export function stepAccident(dt){
  if(!ACC.fx.length)return;
  for(const f of ACC.fx){f.t+=dt;const p=f.m.position;
    if(!f.rest){f.v.y-=9800*dt;p.addScaledVector(f.v,dt);f.m.rotation.x+=f.w.x*dt;f.m.rotation.y+=f.w.y*dt;f.m.rotation.z+=f.w.z*dt;
      const pan=p.x>-35&&p.x<465&&p.z>-195&&p.z<235,fl=pan?-400:-985;
      if(p.y<fl&&f.v.y<0){p.y=fl;f.v.y*=-0.3;f.v.x*=0.5;f.v.z*=0.5;f.w.multiplyScalar(0.5);if(Math.abs(f.v.y)<120)f.rest=true;}}
    if(f.t>2.4){const a=Math.max(0,1-(f.t-2.4)/0.6);f.m.traverse(c=>{if(c.isMesh)c.material.opacity=a;});}
  }
  for(const f of ACC.fx.filter(f=>f.t>3)){R3.pieceGroup.remove(f.m);
    f.m.traverse(c=>{if(c.isMesh){c.material.dispose();if(f.own)c.geometry.dispose();}});}
  ACC.fx=ACC.fx.filter(f=>f.t<=3);
}
