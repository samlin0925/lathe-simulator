/**
 * Master machinist's remarks shown above the task grading result.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
/* ---------- 老師傅講評台詞 ----------
   交件時依「主要問題」挑一組，再隨機抽一句。語氣可以嚴厲、幽默，但不罵髒話、不人身攻擊。
   作者可以直接在這裡補充老師傅的口頭禪：每組加一句字串就好（改完跑 tools/build.py 補英文）。
   扣分的分組用 re 比對扣分訊息的開頭，或用 a 比對事故種類（accident.js 的 REP 鍵）；順序就是優先順序（越危險越前面）。 */
export const MASTER_FAULT=[
  {re:/^(危險！夾頭扳手|夾頭扳手還插在)/,a:['key'],k:'key'},
  {re:/^(車刀撞到|搪孔刀撞到|鑽頭撞到|鉸刀撞到|接近夾爪|主軸停止中，車刀碰到)/,a:['tool','jaw','ram','pin','static'],k:'crash'},
  {re:/^亂牙！/,k:'xthread'},
  {re:/^(主軸旋轉中不可|量測前必須先停止)/,a:['gear','caliper','snarl','emery','wrap'],k:'running'},
  {re:/^(夾持力不足|夾頭沒有鎖緊)/,a:['grip','eject'],k:'grip'},
  {re:/^吃刀量過大/,a:['chip','motor','bend'],k:'deep'},
  {re:/^(鉸刀在孔內不可反轉|鉸刀頂到)/,k:'ream'},
  {re:/^(中心鑽鑽太深|壓花刀壓入過深)/,k:'plunge'},
  {re:/^未開電源、主軸沒有轉動/,k:'nopower'}
];
/* 尺寸、表面等項目沒拿滿分時的分組（評分項目 f.t → 台詞組） */
export const MASTER_FEAT={od:'size',id:'size',len:'size',total:'size',taper:'taper',depth:'size',chamfer:'size',ra:'rough',rai:'rough',thread:'thread',knurl:'knurl'};
export const MASTER_LINES={
  top:['不錯喔，這支可以交貨了。','嗯，有在用心。這支我收了。','手很穩喔，下次換難一點的給你做。','這個尺寸做得漂亮，客人不會挑。'],
  good:['尺寸差一點點，精車前再量一次。','大致上可以，細節再顧一下。','差一點就滿分了，最後一刀不要急。'],
  pass:['勉強可以啦，要再練。','能用，但是我不敢拿去給客人。','及格是及格，問題還不少，看一下下面寫的。'],
  fail:['這樣不行，從粗車重來。','這支只能拿去當廢料了，再領一支。','圖面再看清楚，一步一步來。'],
  key:['扳手沒拔就開車？會出人命的！','夾頭扳手飛出去打到人怎麼辦？開車前手先摸一下扳手！','扳手拔掉才可以開車，這個一輩子都要記住。'],
  crash:['刀子不是這樣撞的，車刀很貴欸。','撞到夾爪了！機器是你家的喔？','進刀前先看刀子跟夾爪、尾座還有多遠。'],
  xthread:['牙亂掉了！半螺帽要對牙標刻線再合。','亂牙了，這支螺紋沒救了。牙標看清楚再合。'],
  running:['主軸還在轉就伸手？手不要了喔！','要量、要變速，都先停車等它停好。'],
  grip:['夾頭沒鎖緊就車？工件飛出去可不是開玩笑的。','裝完料扳手要鎖到底，鎖完馬上拔起來。','伸出那麼長又吃那麼重，夾爪抓得住才怪。'],
  deep:['一口吃那麼多，車床會叫、刀子會斷。分幾刀車。','吃刀量太大了，粗車也要看機器吃不吃得下。'],
  ream:['鉸刀不能倒轉，刃口會崩掉！','鉸刀頂到底了，深度先算好再鉸。'],
  plunge:['不要一直往裡面鑽，深度要看刻度。','壓那麼深，壓花輪跟工件都會壞。'],
  nopower:['沒開電源、主軸沒轉，刀子就往上靠？先開車再進刀。'],
  size:['尺寸差一點點，精車前再量一次。','刻度要會看，最後一刀前停車量一下。','尺寸跑掉了，背隙要記得消掉。'],
  taper:['錐度不對，複式刀座的角度再確認一次。','錐度車削只能用複式刀座手輪進給，不要動到縱向。'],
  rough:['表面這麼粗，進給量太大了。','精車進給要小、轉速要夠，表面才會亮。'],
  thread:['牙深不夠，再多進幾刀。','螺紋還沒車完整，牙深慢慢吃到 0.6134P。'],
  knurl:['壓花沒壓完整，縱向要走完整段。','壓花範圍不夠，壓入深度也要夠。']
};
/* 依扣分與各項結果挑一組台詞的鍵：滿分區先誇；有扣分先罵最危險的；再看沒拿滿分的項目；都沒有就看分數 */
export function masterKey(score,faults,rows){
  if(score>=90&&!faults.length)return 'top';
  for(const g of MASTER_FAULT)if(faults.some(f=>g.re.test(f.t)||g.a?.includes(f.acc)))return g.k;
  if(score<60)return 'fail';
  const bad=rows.filter(r=>r.v<2).sort((a,b)=>(a.v-b.v)||(b.f.p-a.f.p))[0];
  if(bad&&MASTER_FEAT[bad.f.t])return MASTER_FEAT[bad.f.t];
  return score>=90?'top':score>=70?'good':'pass';
}
export function masterLine(k){const L=MASTER_LINES[k]||MASTER_LINES.pass;return L[Math.floor(Math.random()*L.length)];}
/* 老師傅頭像：自繪的通用人物（工作帽、眼鏡、八字鬍），不使用真人照片 */
export const MASTER_FACE=`<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
  <circle cx="32" cy="32" r="31" fill="#2b3440"/>
  <path d="M10 64c2-12 11-18 22-18s20 6 22 18z" fill="#3d5a80"/>
  <path d="M26 46h12l-6 8z" fill="#e8e1d4"/>
  <ellipse cx="32" cy="32" rx="13" ry="15" fill="#e9b98f"/>
  <path d="M17 26c0-10 7-15 15-15s15 5 15 15z" fill="#4a6b4f"/>
  <rect x="15" y="24" width="34" height="4" rx="2" fill="#3a5640"/>
  <circle cx="26.5" cy="32" r="4" fill="none" stroke="#333" stroke-width="1.6"/>
  <circle cx="37.5" cy="32" r="4" fill="none" stroke="#333" stroke-width="1.6"/>
  <path d="M30.5 32h3" stroke="#333" stroke-width="1.6"/>
  <circle cx="26.5" cy="32" r="1.2" fill="#333"/><circle cx="37.5" cy="32" r="1.2" fill="#333"/>
  <path d="M25 40c3-2.5 5-2 7-1 2-1 4-1.5 7 1-3 1-5 1.5-7 0-2 1.5-4 1-7 0z" fill="#8a8580"/>
  <path d="M28 44q4 2 8 0" fill="none" stroke="#7a4b35" stroke-width="1.3" stroke-linecap="round"/>
</svg>`;
