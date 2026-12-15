/**
 * Part labels and the lathe parts guide.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {$,$$} from '../core/dom.js';
import {S} from '../sim/state.js';
import {ST,endZ,maxR} from '../sim/workpiece.js';
import {geom} from '../sim/geometry.js';
import {R3} from '../render/three/machine.js';
import {setCam} from '../render/three/camera.js';
import {FJ} from '../sim/fourjaw.js';
/* ---------- 標示 ---------- */
export function parts3D(){
  const g=geom(),e=endZ(),R=maxR(),pz=-g.ay,mid=Math.min(600,Math.max(g.az+150,(g.az+g.tsZ)/2+60)),lsx=Math.min(620,g.az+170);
  return [
    {id:'hs',name:'頭座（主軸頭）',p:[-205,148,0],d:'內有主軸、軸承與變速齒輪，由馬達經皮帶帶動，使夾頭與工件旋轉。'},
    {id:'sl',name:'主軸變速桿',p:[-270,-30,167],d:'依頭座上的轉速表組合兩支變速桿位置選擇轉速。<b>必須等主軸完全停止後才能變速</b>，否則會打壞齒輪。'},
    {id:'ch',name:FJ.on?'四爪夾頭':'三爪夾頭',p:[-42,0,86],d:'三爪同動，用夾頭扳手轉動一個孔即可同時移動三爪，適合夾持圓棒與六角料。不規則工件或要偏心車削時改用四爪單動夾頭：四支爪各自調整，裝料後要用百分表找正（裝夾新料時可選）。夾持力要抓得住切削力：裝料後用扳手<b>鎖緊到 100%</b>，夾持長度要足夠。'},
    {id:'ck',name:'夾頭扳手',p:(R3&&R3.keyG.children[0])?R3.keyG.children[0].localToWorld(new THREE.Vector3(0,118,0)).toArray():[-42,92,92],d:'鎖緊或放鬆夾爪用：點一下可以鎖緊（每次 +35%）、放鬆或取下。<b>用完一定要立刻取下</b>，插著就開車，扳手會高速飛出造成嚴重傷害。'},
    {id:'gd',name:'夾頭護罩',p:S.guard?[-40,115,0]:[-20,-105,25],d:'防止切屑、切削液與工具飛出。設有安全連鎖開關，護罩未關時主軸無法啟動。'},
    {id:'wk',name:'工件',p:[Math.max(10,e*0.55),R+2,0],d:'被夾持旋轉並切削的材料。伸出長度超過直徑 3 倍時，應以尾座頂心支撐；超過 4 倍沒頂住，切削力很容易把工件從夾頭扳出來。'},
    {id:'tl',name:'車刀',p:[S.tz+3,0,S.tx+8],d:'依加工選用外徑車刀、搪孔刀、螺紋車刀、切斷刀、壓花刀等。刀尖須與工件中心等高。'},
    {id:'tp',name:'四方刀座（刀架）',p:[g.az,38,pz],d:'可同時夾裝四支車刀，鬆開手柄即可轉位換刀。車刀伸出長度宜短，以免振刀。'},
    {id:'cp',name:'複式刀座（俗稱小刀台）',p:[g.az+95,-86,pz],d:'可旋轉任意角度，用於車削短錐度、倒角；車 60° 螺紋時偏轉 29.5° 以單側進刀。用畫面下方的複式刀座手輪或鍵盤 [ ] 操作，每格 0.025 mm。'},
    {id:'cs',name:'橫向進刀台（橫向滑座）',p:[g.az+58,-125,pz-120],d:'裝在床鞍上，帶動刀具做垂直於主軸方向的橫向移動，控制切削深度與車端面。'},
    {id:'cw',name:'橫向進給手輪（刻度環）',p:[g.az,-125,pz+190],d:'轉動以進刀或退刀，刻度環可讀出進刀量。本模擬每格為直徑 0.05 mm。退刀過頭要多退半圈再進，以消除背隙。'},
    {id:'sd',name:'床鞍',p:[g.az+95,-150,-110],d:'跨在床軌上的 H 形鑄件，承載橫向進刀台與刀座，與護板合稱<b>往復台</b>（又稱刀具溜座）。'},
    {id:'ap',name:'護板（溜板箱）',p:[g.az-120,-180,196],d:'位於床鞍前方，內有自動進給離合機構、半螺帽與齒輪，前面裝有縱向手輪與各操作桿。'},
    {id:'aw',name:'縱向進給手輪',p:[g.az-70,-245,215],d:'手動使往復台左右移動（Z 軸方向），用於對刀、車短距離或退刀。'},
    {id:'fl',name:'自動進給桿',p:[g.az+25,-200,260],d:'接合後由進刀桿帶動往復台縱向或橫向自動進給，進給量由進給箱決定。<b>不可與半螺帽同時接合</b>。'},
    {id:'hn',name:'半螺帽把手',p:[g.az+60,-290,256],d:'車螺紋時將半螺帽閉合於導螺桿上，往復台即依螺距同步移動。'},
    {id:'sp',name:'主軸操作桿',p:[g.az+118,-228,178],d:'控制主軸啟動、停止與正反轉。本機操作桿裝在護板右側，隨往復台移動，站在刀具前即可操作。'},
    {id:'td',name:'牙標（螺紋指示器）',p:[g.az+110,-178,200],d:'與導螺桿嚙合的刻度盤，指示半螺帽閉合時機，確保每一刀都車在同一條螺紋槽內。在錯誤的刻線合上會車出第二條錯位的槽（亂牙）。'},
    {id:'ts',name:'尾座',p:[g.tsZ+110,50,0],d:'可沿床軌移動並固定，尾座心軸可裝頂心支撐長工件，或裝鑽頭夾頭鑽孔、鉸孔、攻牙。'},
    {id:'ct',name:'活頂心',p:[S.tail?ST.L0+8:g.tsZ-10,14,0],d:'頂住工件中心孔支撐長工件；活頂心內有軸承隨工件轉動，死頂心則須加潤滑油。'},
    {id:'bd',name:'床台',p:[mid,-260,150],d:'鑄鐵製的機台主體，承載頭座、往復台與尾座，剛性與減振性決定車床精度。'},
    {id:'wy',name:'床軌（導軌）',p:[mid,-166,118],d:'經淬火研磨的精密滑軌，往復台與尾座在上面滑動。應保持清潔並定期上油，不可放置工具量具。'},
    {id:'ls',name:'導螺桿',p:[lsx,-240,190],d:'表面有梯形螺紋，<b>專供車螺紋使用</b>，與半螺帽嚙合帶動往復台。平常車削不使用，以保持精度。'},
    {id:'fr',name:'進刀桿',p:[lsx+30,-275,188],d:'光桿（有鍵槽），用於一般縱向與橫向的自動進給。'},
    {id:'gb',name:'進給箱（齒輪箱）',p:[-165,-190,212],d:'變換手柄位置以選擇進給量（mm/rev）或螺距，傳動至導螺桿與進刀桿；面板貼有進給／螺距對照表。'},
    {id:'es',name:'緊急停止按鈕',p:[-112,100,190],d:'紅色蕈狀按鈕，遇危險立即拍下停止所有動作。解除後須確認安全才可重新啟動。'},
    {id:'el',name:'電氣箱（總電源、切削液、工作燈開關）',p:[-260,-470,200],d:'機台總電源與切削液幫浦、工作燈開關。下班或離開機台時應關閉總電源。'},
    {id:'lt',name:'工作燈',p:[-60,320,-95],d:'照亮切削區，方便觀察刀尖與切屑狀況。'},
    {id:'nz',name:'切削液噴嘴',p:null,d:'切削液由床腳內的幫浦經軟管送到刀尖，用於冷卻、潤滑與排屑。'},
    {id:'pan',name:'切屑盤',p:[300,-405,180],d:'承接切屑與切削液，切削液回流到床腳內的水箱循環使用。'},
    {id:'sg',name:'防濺擋板',p:[300,-120,-181],d:'機台後方的擋板，防止切屑與切削液噴濺到後方。'},
    {id:'ft',name:'床腳（櫃式）',p:[-190,-750,176],d:'支撐整台車床，左床腳內通常裝主馬達與電氣設備，右床腳內為切削液水箱與幫浦。'},
    {id:'dr',name:'數位顯示器（DRO）',p:[215,335,-100],d:'光學尺數位顯示器，直接顯示刀具 X（直徑）與 Z 位置，精度 0.001～0.005 mm。可歸零、對刀輸入、直徑／半徑及 mm／inch 切換，不必再靠刻度環計算格數，也不受螺桿背隙影響。'},
    {id:'cg',name:'掛輪箱',p:[-353,60,0],d:'頭座左端的蓋子內有變換齒輪（掛輪），車削特殊螺距（如英制、模數螺紋）時須更換掛輪。開蓋前必須關總電源。'},
    {id:'ow',name:'油窗',p:[-125,-150,162],d:'觀察頭座齒輪箱內潤滑油量與流動情形；每天開機前應檢查油位。'},
    {id:'fd',name:'進給方向變換手柄',p:[-120,-60,170],d:'改變進刀桿與導螺桿的旋轉方向，使往復台往左或往右自動進給。'},
    {id:'bk',name:'煞車踏板',p:[200,-880,214],d:'踩下可使主軸迅速剎停（部分機型同時切斷馬達）。'}
  ];
}
let PSEL=null;
export function updLabels(){
  const inParts=S.view==='parts',host=inParts?$('#labelsP'):$('#labels');
  const other=inParts?$('#labels'):$('#labelsP');if(other.firstChild)other.innerHTML='';
  if(!inParts&&!S.labels){if(host.firstChild)host.innerHTML='';return;}
  const all=parts3D();
  const list=inParts?all:all.filter(p=>SIM_LBL.has(p.id)&&(p.id!=='ck'||S.keyIn));
  const cv=R3.renderer.domElement,w=cv.clientWidth,h=cv.clientHeight,v=_v;
  const key=list.map(p=>p.id).join();
  if(host.children.length!==list.length||host._key!==key){host._key=key;
    host.innerHTML=list.map(p=>inParts?`<div class="lbl num" data-id="${p.id}"><b>${all.indexOf(p)+1}</b></div>`:`<div class="lbl"><i></i><span>${p.name}</span></div>`).join('');
  }
  list.forEach((p,i)=>{const el=host.children[i];
    if(p.id==='nz'){if(!R3.nozzleLocal){showLbl(el,false);return;}R3.crossG.localToWorld(v.copy(R3.nozzleLocal));}else v.fromArray(p.p);
    v.project(R3.cam);const x=Math.round((v.x+1)/2*w),y=Math.round((1-v.y)/2*h);
    if(v.z>1||x<-20||y<-20||x>w+20||y>h+20){showLbl(el,false);return;}
    showLbl(el,true);
    if(el._x!==x||el._y!==y){el._x=x;el._y=y;el.style.left=x+'px';el.style.top=y+'px';}   // 位置沒變就不寫 DOM
    if(inParts)el.classList.toggle('on',p.id===PSEL);});
}
const SIM_LBL=new Set(['hs','ch','wk','tl','tp','cp','cs','cw','sd','ap','aw','fl','hn','sp','ts','ls','fr','gb','es','el','ck','bd']),_v=new THREE.Vector3();
function showLbl(el,on){if(el._on!==on){el._on=on;el.style.display=on?'':'none';}}
function selPart(id){PSEL=id;const all=parts3D(),i=all.findIndex(x=>x.id===id)+1,p=all[i-1];
  $('#pName').textContent=`${i}. ${p.name}`;$('#pDesc').innerHTML=p.d;
  $$('#plist button').forEach(b=>b.classList.toggle('on',b.dataset.id===id));}
export function initParts(){
  $('#plist').innerHTML=parts3D().map((p,i)=>`<button data-id="${p.id}">${i+1}. ${p.name}</button>`).join('');
  $('#plist').onclick=e=>{const b=e.target.closest('button');if(b)selPart(b.dataset.id);};
  $('#labelsP').addEventListener('click',e=>{const l=e.target.closest('.lbl');if(l)selPart(l.dataset.id);});
}
export function moveRenderer(toParts){
  if(!R3)return;const cv=R3.renderer.domElement;const host=toParts?$('#stageP'):$('#stage');
  if(cv.parentElement!==host){host.prepend(cv);cv._w=0;}
  if(toParts){R3.cam.position.set(700,380,1500);R3.ctl.target.set(150,-250,0);R3.follow=false;R3.ctl.update();}
  else setCam(R3.camMode==='tool'?'tool':R3.camMode||'op');
}
