/**
 * End-of-day care: clearing chips, wiping down, oiling the ways and lead screw, unloading
 * the work, and remembering whether the last session ended with it.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {S} from '../sim/state.js';
import {ST} from '../sim/workpiece.js';
import {nestReset} from '../sim/nest.js';
import {R3} from '../render/three/machine.js';
import {wake3D} from '../render/three/power.js';
import {log,msg} from '../ui/notify.js';
import {updToolbar} from '../ui/controls.js';
/* ---------- 收工保養：第 7 課的動作與「上次有沒有保養」的紀錄 ---------- */
export const CARE={chips:false,wipe:false,oilW:false,oilS:false,chuck:false};   // 本次收工已完成的項目
const CARE_KEY='lathe-care';   // {due: 用過機台還沒收工保養, date: 上次完成收工的日期}
function careRead(){try{return JSON.parse(localStorage.getItem(CARE_KEY)||'{}')||{};}catch(e){return {};}}
function careWrite(o){try{localStorage.setItem(CARE_KEY,JSON.stringify(o));}catch(e){}}
let careWarn=!!careRead().due;   // 上次使用後沒有收工保養：開機前提醒一次（按「知道了」或開電源後不再提醒）
let careUsed=false;              // 這次已經記下「用過機台」
export const careDue=()=>careWarn&&!S.power;
export function careAck(){careWarn=false;}
/* 切削過就記下「還沒保養」；DEMO 不算 */
setInterval(()=>{if(S.power)careWarn=false;if(!careUsed&&S.cutTime>0&&!S.demo){careUsed=true;careWrite({...careRead(),due:true});}},1000);
export function careReset(){Object.assign(CARE,{chips:false,wipe:false,oilW:false,oilS:false,chuck:false});}
export function careDone(){
  careUsed=false;careWarn=false;
  const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  careWrite({due:false,date:day});log('今日收工完成','ok');
}
/* 課程從列表開始時機台可能是乾淨的：在切屑盤和床軌上撒一些切屑，讓「清切屑」有東西可清 */
export function scatterChips(){
  if(!R3||R3.chips.length>=30)return;
  for(let k=0;k<140;k++){
    const onWays=k%4===0,x=onWays?40+Math.random()*300:-25+Math.random()*480;
    const p=onWays?new THREE.Vector3(x,-164,(Math.random()<0.5?-1:1)*(100+Math.random()*36)):new THREE.Vector3(x,-408,-185+Math.random()*410);
    R3.chips.push({p,v:new THREE.Vector3(),r:new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6),w:new THREE.Vector3(),rest:true,curl:k%3!==0,s:0.7+Math.random()*0.9});
  }
  wake3D();
}
export function clearChips(){
  nestReset();S.chips=[];if(R3)R3.chips=[];wake3D();CARE.chips=true;
  msg('切屑清乾淨了。用刷子把床軌上的切屑掃進切屑盤，再用鉤子把長切屑撈起來。','ok');
}
export function wipeDown(){CARE.wipe=true;msg('床軌、往復台和橫向滑座都擦乾淨了。','ok');}
/* 上油：滑動面閃一下油光（材質短暫變亮、變滑），只在動畫期間喚醒 3D 重繪 */
const OILC=new THREE.Color('#ffe7a3');
function shine(obj){
  const mats=new Set();obj.traverse(m=>{if(m.isMesh){mats.add(m.material);if(m.userData.om)mats.add(m.userData.om);}});   // 滑鼠停在上面時是反白用的複製材質，兩個都要改
  const t0=performance.now();
  for(const m of mats){if(!m.userData.oil)m.userData.oil={r:m.roughness,c:m.color.clone()};}
  const f=()=>{
    const k=Math.min(1,(performance.now()-t0)/2600),a=k<0.15?k/0.15:1-(k-0.15)/0.85;
    for(const m of mats){const o=m.userData.oil;m.roughness=o.r*(1-0.8*a);m.color.copy(o.c).lerp(OILC,0.4*a);}
    wake3D(200);if(k<1)requestAnimationFrame(f);
  };
  f();
}
export function oilOn(id){
  if(!R3)return;
  if(id==='ways'){CARE.oilW=true;R3.scene.traverse(o=>{if(o.userData.ia&&o.userData.ia.id==='ways')shine(o);});}
  else{CARE.oilS=true;shine(R3.lscrew);shine(R3.frod);}
  msg(CARE.oilW&&CARE.oilS?'床軌和導螺桿都上好油了。':CARE.oilW?'床軌上好油了，再點導螺桿或進刀桿。':'導螺桿和進刀桿上好油了，再點床軌。','ok');
}
/* 取下工件：輪廓清空（endZ() = 0 就是夾頭上沒有工件），扳手放回工具架。之後按「裝夾新料」重新裝料 */
export function unloadWork(){
  ST.r.fill(0);ST.ri.fill(0);ST.cut.fill(0);ST.cutIn.fill(0);ST.kn.fill(0);ST.dirty=true;
  S.falling=null;S.keyIn=false;CARE.chuck=true;updToolbar();wake3D();
  msg('工件取下了，夾爪和夾頭也擦乾淨了；扳手放回工具架。','ok');
}
