/**
 * Task records: every graded task is kept in this browser and can be exported as CSV or printed.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$,download,esc} from '../core/dom.js';
import {LANG,T,fw} from '../i18n/i18n.js';
import {confirmBox} from '../ui/dialogs.js';
import {msg} from '../ui/notify.js';
/* ---------- 成績紀錄 ----------
   每次交件存一筆（最多 TREC_MAX 筆，太舊的先刪），只存在這個瀏覽器，不會上傳。
   一筆：{n 姓名, at 交件時間(ms), id, task, s 分數, g 評等, sec 用時, pen 扣分, rows:[[項目,要求,實測,得分,配分]], op／mc:[[秒,內容]]}
   文字存繁體中文原文，匯出時才翻成目前的語言。 */
const TREC_MAX=300;
function recAll(){try{const L=JSON.parse(localStorage.getItem('lathe-task-log'));return Array.isArray(L)?L:[];}catch(e){return [];}}
export function recAdd(r){
  const L=recAll();L.push(r);
  try{localStorage.setItem('lathe-task-log',JSON.stringify(L.slice(-TREC_MAX)));}
  catch(e){msg('瀏覽器的儲存空間不足，這次成績沒有存進成績紀錄。','warn');}
}
export function recName(){try{return localStorage.getItem('lathe-student')||'';}catch(e){return '';}}
function setRecName(v){try{localStorage.setItem('lathe-student',v.trim().slice(0,40));}catch(e){}}
export function mmss(s){return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
export function recDate(ms){const d=new Date(ms),p=v=>String(v).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;}
/* HTML 片段 → 純文字（標籤換成空白） */
export function plain(h){return h.split(/<[^>]+>/).map(x=>x.trim()).filter(Boolean);}
const recTx=v=>{const t=T(v);return LANG==='en'?fw(t):t;};
/* CSV 欄位：一律加引號；開頭是 = + - @ 的文字前面加 '，避免試算表當成公式執行 */
function csvCell(v){if(typeof v==='number')return String(v);v=String(v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
export function recCSV(){
  const head=['姓名／學號','交件時間','任務','分數','評等','用時（秒）','操作失誤次數','加工錯誤次數','扣分','各項目結果','操作失誤內容','加工錯誤內容'].map(recTx);
  const list=L=>L.map(([s,t])=>mmss(s)+' '+recTx(t)).join(' | ');
  const rows=recAll().map(r=>[r.n,recDate(r.at),recTx(r.task),r.s,recTx(r.g),r.sec,r.op.length,r.mc.length,r.pen,
    r.rows.map(([n,q,m,a,b])=>recTx(n)+' ['+q.map(recTx).join(' ')+'] '+recTx(m)+' ('+a+'/'+b+')').join(' | '),list(r.op),list(r.mc)]);
  return '\ufeff'+[head,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';   // BOM：Excel 才會用 UTF-8 開啟
}
/* 任務清單下方的區塊 */
export function recHTML(){
  const n=recAll().length,off=n?'':' disabled',v=esc(recName());
  return `<h3>成績紀錄</h3><label class="f" for="recName">姓名／學號（可不填，會寫在成績上）</label><input id="recName" class="full recname" maxlength="40" autocomplete="off" value="${v}">
    <div class="hint">已記錄 ${n} 次交件，只存在這個瀏覽器，不會上傳。公用電腦用完請清除。</div>
    <div class="row2 recbtns"><button class="btn" id="recCsv"${off}>匯出成績 CSV</button><button class="btn danger" id="recClr"${off}>清除紀錄與姓名</button></div>`;
}
export function recInput(e){if(e.target.id==='recName')setRecName(e.target.value);}
/* 按了成績區的按鈕就處理並回傳 true；redraw 重畫任務分頁 */
export function recClick(id,redraw){
  if(id==='recCsv'){download(new Blob([recCSV()],{type:'text/csv;charset=utf-8'}),'lathe-scores-'+recDate(Date.now()).slice(0,10)+'.csv');return true;}
  if(id==='recClr'){confirmBox('清除成績紀錄？','會刪除這個瀏覽器裡的交件紀錄與姓名，無法復原。各任務的最佳成績與前 5 名會保留。',
    ()=>{try{localStorage.removeItem('lathe-task-log');localStorage.removeItem('lathe-student');}catch(e){}redraw();});return true;}
  return false;
}
/* 列印成績單（在列印視窗可選「另存為 PDF」）：版面見 tasks.css 的 @media print；標題會成為 PDF 的檔名 */
export function printReport(name){
  const old=document.title,b=document.body;
  document.title=name;b.classList.add('printrep');
  addEventListener('afterprint',()=>{document.title=old;b.classList.remove('printrep');},{once:true});
  window.print();
}
