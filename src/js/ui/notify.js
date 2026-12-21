/**
 * Messages, operation log and the next-step bar.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {S} from '../sim/state.js';
import {taskFault} from '../features/tasks.js';
import {nextStep} from './cockpit.js';
/* ---------- UI ---------- */
let msgTimer=null;
export let FLASH=null;
/* acc：事故種類（accident.js 的 REP 鍵），任務中一律計入扣分 */
export function msg(t,lv='info',acc=''){
  log(t,lv,true);
  if(lv==='danger')taskFault(t,acc);
  if(S.demo&&lv==='info')return;            // DEMO 進行中：步驟已顯示在上方提示列，不另外跳訊息
  FLASH={t,lv,until:performance.now()+(lv==='danger'?6000:4200)};NEXTKEY='';
  if(typeof updNext==='function')updNext();
  clearTimeout(msgTimer);msgTimer=setTimeout(()=>{FLASH=null;NEXTKEY='';updNext();},lv==='danger'?6000:4200);
}
/* ---------- 師傅模式：切削中不給文字預警，也不顯示溫度與磨耗，只能看切屑顏色、聽聲音、看表面 ----------
   隱藏的預警先記在 held（同一種只留最後一則），主軸停下來後再寫進操作紀錄，讓人對照剛才漏掉了什麼。教學課程與 DEMO 中不作用 */
export const MASTER={on:false,held:new Map()};
try{MASTER.on=localStorage.getItem('lathe-master')==='1';}catch(e){}
export function setMaster(v){MASTER.on=!!v;MASTER.held.clear();try{localStorage.setItem('lathe-master',v?'1':'0');}catch(e){}}
export function masterOn(){return MASTER.on&&!S.lesson&&!S.demo;}
/* 切削中的預警（還沒出事）都從這裡送出；k 是預警的種類 */
export function cueTip(k,t,lv='warn'){if(masterOn())MASTER.held.set(k,t);else msg(t,lv);}
/* 主軸停止時由 loop.js 呼叫 */
export function masterStep(){
  const H=MASTER.held,n=H.size;if(!n)return;
  for(const t of H.values())log(`徵兆：${t}`,'warn');
  H.clear();msg(`師傅模式回顧：剛才切削時有 ${n} 個徵兆，已寫在操作紀錄。你有看到或聽到嗎？`,'info');
}
let lastLog='';
export function log(t,lv,fromMsg){if(t===lastLog)return;lastLog=t;const li=document.createElement('li');li.textContent=t;li.style.color={danger:'#c62f2a',warn:'#8a5a00',ok:'#2f6b55'}[lv]||'';const L=$('#log');L.prepend(li);while(L.children.length>40)L.lastChild.remove();}
let NEXTKEY='';
export function updNext(){
  let n=nextStep();
  if(FLASH&&performance.now()<FLASH.until)n={t:FLASH.t,cls:{info:'demo',ok:'ok',warn:'',danger:'stop'}[FLASH.lv]||'',btn:'✕',act:()=>{FLASH=null;NEXTKEY='';updNext();},flash:true};
  const key=n.t+'|'+(n.cls||'');if(key===NEXTKEY)return;NEXTKEY=key;
  const bar=$('#nextbar');bar.className='nextbar'+(n.cls?' '+n.cls:'');
  $('#nbText').textContent=n.t;$('#nbGo').textContent=n.btn||'帶我去';$('#nbGo').style.display=(n.act||n.part)?'':'none';
}
export function resetLog(){lastLog='';}
export function clearFlash(){FLASH=null;NEXTKEY='';updNext();}
