/**
 * First-run tour: a few cards that point at the main parts of the screen, then offer lesson 1.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {startLesson} from './lessons.js';
import {showTab} from '../ui/cockpit.js';
/* ---------- 首次使用導覽 ----------
   第一次打開（localStorage lathe-tour 沒有記錄）時自動出現；「教學」分頁的「重看畫面導覽」可以再看一次。
   不擋操作：外框與變暗都不吃滑鼠，只有說明卡可以點。目標看不到時（例如手機上收起的面板），說明卡置中、不畫外框。 */
const TOUR_KEY='lathe-tour';
const TOUR=[
  {sel:null,t:'歡迎！先花 30 秒認識畫面',d:'這是一台 3D 傳統車床。接下來用幾個步驟帶你看最常用的地方，隨時可以按「略過」。'},
  {sel:'#stage',t:'3D 車床',d:'拖曳空白處旋轉視角、滾輪縮放。滑鼠移到零件上會顯示名稱，點一下就能操作：扳操作桿、點夾頭扳手、拖曳手輪。'},
  {sel:'#hud',t:'數位顯示器（DRO）',d:'XØ 是刀尖位置的直徑，Z 是車刀離工件端面的距離。進刀多少、車到哪裡，都看這裡。'},
  {sel:'.vw[data-w="cw"]',alt:'.vw[data-w="aw"]',t:'手輪',d:'拖曳轉動手輪移動車刀：縱向手輪移動 Z，橫向手輪進刀（XØ 變小）。滑鼠不好轉準時，到「機台」分頁打開「手輪微調」。'},
  {sel:'#bEstop',t:'緊急停止',d:'出狀況就按這個（鍵盤 Esc），主軸與進給立刻停止。確認安全後再按一次就能解除。'},
  {sel:'#dtabs',t:'右側分頁',d:'「設定」選加工方式與切削條件，「機台」有開關與 DRO 按鍵，「DEMO」看自動示範，「任務」照圖加工並評分。'},
  {sel:'#dtabs [data-tab="lesson"]',t:'從第 1 課開始',d:'沒碰過車床的話，建議從「教學」的第 1 課開始：每一步告訴你點哪裡、為什麼，做對了自動進到下一步。',last:true}
];
let TI=-1,tourEls=null;
function shown(el){if(!el)return null;const r=el.getBoundingClientRect();
  return r.width>4&&r.height>4&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&getComputedStyle(el).visibility!=='hidden'?r:null;}
function tourMark(){
  if(tourEls)return tourEls;
  const dim=document.createElement('div');dim.className='tour-dim';
  const ring=document.createElement('div');ring.className='tour-ring';
  const card=document.createElement('div');card.className='tour-card';card.id='tour';card.setAttribute('role','dialog');
  document.body.append(dim,ring,card);
  card.addEventListener('click',e=>{const b=e.target.closest('[data-tv]');if(!b)return;const v=b.dataset.tv;
    if(v==='next')tourGo(TI+1);else if(v==='back')tourGo(TI-1);else if(v==='l1'){tourEnd();startLesson('l1');}else tourEnd();});
  addEventListener('resize',()=>{if(TI>=0)tourPlace();});
  return tourEls={dim,ring,card};
}
function tourPlace(){
  const {dim,ring,card}=tourEls,st=TOUR[TI];dim.style.display='block';
  const el=st.sel&&($(st.sel)&&shown($(st.sel))?$(st.sel):st.alt?$(st.alt):null),r=shown(el);
  const cw=card.offsetWidth,ch=card.offsetHeight,M=10;
  if(!r){ring.style.display='none';dim.style.clipPath='none';card.style.left=Math.max(M,(innerWidth-cw)/2)+'px';card.style.top=Math.max(M,(innerHeight-ch)/2)+'px';return;}
  const big=r.width>innerWidth*0.5&&r.height>innerHeight*0.4,p=big?-6:4;   // 大面積（3D 畫面）把外框畫在裡面
  const hx=r.left-p,hy=r.top-p,hw=r.width+2*p,hh=r.height+2*p;
  Object.assign(ring.style,{display:'block',left:hx+'px',top:hy+'px',width:hw+'px',height:hh+'px'});
  dim.style.clipPath=`path(evenodd,"M0 0H${innerWidth}V${innerHeight}H0Z M${hx} ${hy}h${hw}v${hh}h${-hw}Z")`;   // 變暗層挖一個洞露出目標
  let x=r.left+r.width/2-cw/2,y;
  if(big)y=r.top+r.height/2-ch/2;
  else if(r.bottom+M+ch<=innerHeight)y=r.bottom+M;
  else if(r.top-M-ch>=0)y=r.top-M-ch;
  else{y=Math.max(M,innerHeight-ch-M);x=r.left-cw-M>=M?r.left-cw-M:r.right+M;}
  card.style.left=Math.min(Math.max(M,x),innerWidth-cw-M)+'px';card.style.top=Math.min(Math.max(M,y),innerHeight-ch-M)+'px';
}
function tourGo(i){
  if(i<0||i>=TOUR.length)return;
  TI=i;const st=TOUR[i],{card}=tourMark(),nx=i?'下一步 →':'開始導覽 →';
  if(st.last)showTab('lesson',false);
  card.innerHTML=`<div class="tour-hd"><b>${st.t}</b><span>${i+1} / ${TOUR.length}</span></div><p>${st.d}</p><div class="tour-btns">`+
    (st.last?`<button class="btn primary" data-tv="l1">開始第 1 課</button><button class="btn" data-tv="end">自己逛逛</button>`
      :`<button class="btn primary" data-tv="next">${nx}</button>`+(i?'<button class="btn" data-tv="back">◀ 上一步</button>':'')+'<button class="btn" data-tv="end">略過</button>')+'</div>';
  card.style.display='block';
  tourPlace();requestAnimationFrame(()=>{if(TI===i)tourPlace();});   // 譯文換上後寬高會變，下一格再對齊一次
}
export function tourStart(){tourGo(0);}
export function tourEnd(){
  TI=-1;try{localStorage.setItem(TOUR_KEY,'1');}catch(e){}
  if(tourEls)for(const k of ['dim','ring','card'])tourEls[k].style.display='none';
}
/* 啟動時呼叫：第一次打開才自動出現；開分享連結（#part=）看作品時不出現 */
export function initTour(){
  document.addEventListener('click',e=>{if(e.target.closest('#tourAgain'))tourStart();});
  let seen=false;try{seen=localStorage.getItem(TOUR_KEY)==='1';}catch(e){}
  if(!seen&&!/^#part=/.test(location.hash))setTimeout(()=>{if(TI<0&&!document.querySelector('.modal.on'))tourStart();},600);
}
