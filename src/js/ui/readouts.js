/**
 * Cutting data calculations and readouts.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {$} from '../core/dom.js';
import {T} from '../i18n/i18n.js';
import {PI,fmt} from '../core/math.js';
import {ETA,MAT,MOTOR_KW,OPS,RT,SPEEDS} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {ST,endZ,maxR,maxRiIn,maxRin} from '../sim/workpiece.js';
import {gripLoad,overhangLD,workMass} from '../sim/grip.js';
import {ctrDepth,drillLoad,drillSafe,drillTip,isTailOp,reamAllow,reamFeed,reamOut,reamVc,tailTool} from '../sim/tailstock.js';
import {WEAR,wearOn,wearRaK} from '../sim/toolwear.js';
import {ACC} from '../sim/accident.js';
import {rearRpm,spinRisk} from '../sim/whirl.js';
import {NEST,nestOn} from '../sim/nest.js';
import {chatForecast} from '../sim/chatter.js';
import {TH,heatK} from '../sim/thermal.js';
import {TC,centreNeed,centreOn,centreSup} from '../sim/centre.js';
import {chipName,chipTemp,tempers} from '../sim/particles.js';
import {masterOn} from './notify.js';
/* ---------- 讀數 ---------- */
export function calc(){
  const m=MAT[S.mat],N=S.N,e=endZ();let R=maxR()||S.D/2,D=2*R,a=S.a,f=S.f,len,n=1;
  switch(S.op){
    case 'profile':
    case 'turn':len=Math.min(0.6*ST.L0,e-4);D=2*maxRin(e-len,e);break;
    case 'taper':len=Math.min(0.5*ST.L0,e-4)/Math.cos(S.taper*PI/180);D=2*maxRin(e-len,e);break;
    case 'face':a=Math.min(a,5);len=maxRin(e-a-1,e);D=2*len;break;
    case 'bore':D=2*((maxRiIn(0,e)||Math.max(4,ST.R0*0.4))+a);len=Math.min(0.6*ST.L0,e-4);break;
    case 'thread':f=S.pitch;a=0.6134*S.pitch;len=Math.min(0.5*ST.L0,e-6);n=Math.max(5,Math.ceil(a/0.12));D=2*maxRin(e-len,e);break;
    case 'knurl':a=0.35;len=Math.min(0.4*ST.L0,30,e-8);D=2*maxRin(e-6-len,e);break;
    case 'radius':{a=RT;const zg=e-Math.min(0.3*ST.L0,25,e-8);len=RT;D=2*maxRin(zg-RT,zg+RT);break;}
    case 'polish':a=0;len=Math.max(0,Math.min(0.6*ST.L0,e-14));D=2*maxRin(e-12,e);break;
    case 'part':{a=3;const zp=e-Math.min(0.3*ST.L0,25,e-8)-1.5;len=maxRin(zp-2,zp+2);D=2*len;break;}
    case 'center':D=tailTool().D;a=D/2;len=ctrDepth(5);break;
    case 'drill':D=S.dd;a=D/2;len=S.dp+drillTip(D);break;
    case 'ream':D=S.rd;a=Math.max(0,reamAllow()||0);len=2*S.dp;break;
    case 'chamfer':D=2*maxRin(e-3,e);a=S.ch;len=S.ch;break;
  }
  len=Math.max(0,len);
  const tl=isTailOp()&&S.op!=='ream',Vc=PI*D*N/1000;   // 鑽孔：兩刃各切 D/2，Fc ≈ kc·f·D／4，移除率 = Vc·f·D／4
  const Fc=m.kc*f*(tl?D/4:S.op==='thread'?a/n*2.2:S.op==='knurl'?2.4:a);
  const mrr=(S.op==='thread'||S.op==='knurl')?NaN:Vc*f*(tl?D/4:a);
  const P=Fc*Vc/60000/ETA;
  const Ra=S.op==='ream'?reamOut(reamAllow()).ra:(S.op==='thread'||S.op==='knurl'||S.op==='part'||S.op==='polish'||tl)?NaN:f*f/(32*(S.op==='chamfer'?0.4:S.nose))*1000*wearRaK();   // 車刀磨耗超過 60 % 時表面變粗
  const t=len/(f*N)*60*n;
  const vrec=S.op==='ream'?reamVc():tl?m.vc.hss*0.9:m.vc[S.toolMat]*({thread:0.35,knurl:0.25,part:0.6}[S.op]||1);   // 鑽頭是高速鋼
  /* 夾持負載（%）：力 × 切削半徑與離夾頭的距離，同 motion.js 的 cutForce；鑽孔只有扭矩。車螺紋、壓花、中心鑽、鉸孔很小，不計 */
  const pl=Math.min(0.3*ST.L0,25,e-8),F0=m.kc*f;
  const g={turn:[F0*a,D/2,e-Math.min(len,e)/4],face:[F0*a,D/2,e],bore:[F0*a,D/2,e],part:[F0*3,D/2,e-pl-1.5],radius:[F0*2*RT,D/2,e-pl],
    chamfer:[F0*1.41*a,D/2,e],drill:[F0*D*D/8,1,0]}[{profile:'turn',taper:'turn'}[S.op]||S.op];
  const load=g&&e>0?gripLoad(...g)*100:NaN;
  return {Vc,f,a,mrr,P,Fc,Ra,t,vrec,D,len,n,grip:S.grip,load};
}
const RO=[
  ['Vc','切削速度 V','m/min',1],['f','進給量 f','mm/rev',2],['a','切削深度 a','mm',2],['mrr','材料移除率','cm³/min',1],
  ['P','所需馬達功率','kW',2],['Fc','主切削力 Fc','N',0],['Ra','理論粗糙度 Ra','µm',2],['t','預估加工時間','秒',1],['grip','夾緊程度','%',0],['load','夾持負載','%',0]];
export function updReadouts(){
  const c=calc(),tl=isTailOp(),e=endZ(),mst=masterOn();
  $('#readouts').innerHTML=RO.map(([k,n,u,d])=>{
    let lab=n;if(k==='f'&&S.op==='thread')lab='螺距 P';if(k==='a'&&S.op==='thread')lab='螺紋深度 h';if(k==='a'&&S.op==='part')lab='切斷刀寬';
    if(k==='a'&&tl)lab=S.op==='ream'?'鉸削裕量（半徑）':'切削深度 D/2';if(k==='a'&&S.op==='chamfer')lab='倒角 C';if(k==='a'&&S.op==='radius')lab='圓弧半徑 R';
    if(k==='t'&&S.op==='thread')lab=`加工時間（${c.n} 刀）`;
    const hot=!mst&&((k==='P'&&c.P>MOTOR_KW)||(k==='Vc'&&c.Vc>c.vrec*1.3)||(k==='grip'&&S.grip<100)||(k==='load'&&c.load>80));
    return `<div class="ro${hot?' hot':''}"><div class="k">${lab}</div><div class="v">${fmt(c[k],d)}<span class="u">${u}</span></div></div>`;}).join('');
  $('#roNote').textContent=T(`${OPS[S.op].name} · ${MAT[S.mat].name} · 已切削 ${S.cutTime.toFixed(1)} 秒 · 工件 ${workMass().toFixed(2)} kg`)+(TH.dT>2&&!mst?T(` · 工件約 ${Math.round(20+TH.dT)} °C`):'');
  // 提醒
  const W=[];
  if(S.op==='polish') W.push(S.pol==='hand'?['d','徒手拿砂布拋光旋轉的工件，手會被捲進去！請把砂布改成裝在夾具上。']:['g','砂布裝在夾具上，手離工件遠遠的。拋光只磨平刀痕，直徑幾乎不變。']);
  else if(e<=0) W.push(['w','夾頭上沒有工件：先裝夾新料。']);
  else if(c.Vc>c.vrec*1.3) W.push(['w',`切削速度 ${c.Vc.toFixed(0)} m/min 高於建議值 ${c.vrec.toFixed(0)} m/min，刀具會快速磨耗或燒刀。`]);
  else if(c.Vc<c.vrec*0.45&&S.op!=='thread'&&S.op!=='knurl') W.push(['w',`切削速度偏低（建議約 ${c.vrec.toFixed(0)} m/min），容易產生積屑刃、表面粗糙。`]);
  else W.push(['g',`切削速度在建議範圍內（建議約 ${c.vrec.toFixed(0)} m/min）。`]);
  if(c.P>MOTOR_KW) W.push(['d',`所需功率 ${c.P.toFixed(1)} kW 超過馬達 ${MOTOR_KW} kW，會悶車！請減少切削深度或進給量。`]);
  const tailNeeded=['turn','thread','taper','knurl'].includes(S.op);
  const ld=overhangLD();
  if(ld>4&&tailNeeded&&!S.tail) W.push(['d',`伸出過長：伸出 ${e.toFixed(0)} mm，約直徑的 ${ld.toFixed(1)} 倍，請用尾座活頂心頂住。`]);
  else if(ld>3&&tailNeeded&&!S.tail) W.push(['w',`伸出長度 ${e.toFixed(0)} mm 超過直徑 3 倍，建議使用尾座活頂心支撐。`]);
  const cz=e-Math.min(c.len,e)/4,side=['turn','profile','taper'].includes(S.op);
  if(e>0){const [w,lim]=chatForecast(c.a,c.Vc,side?centreSup(c.Fc,cz):1);
    if(w>lim) W.push(['w',['radius','part'].includes(S.op)?'預估會振刀（顫振）：刀刃接觸面太寬、工件不夠穩。請降低轉速、縮短伸出長度，進給量用 0.05～0.08 mm/rev。':`預估會振刀（顫振）：這個條件下切削深度約 ${lim.toFixed(2)} mm 以下才穩定。請減少切削深度、降低轉速、加大進給量${S.tail?'':'，伸出長時用尾座頂住'}。`]);}
  if(tempers()&&!tl&&!['thread','knurl','polish'].includes(S.op)){const t=chipTemp(c.Vc),n=chipName(t),pale=n==='銀白色';
    W.push(S.toolMat==='hss'&&!pale?['w',`預估切屑：${n}，約 ${Math.round(t/10)*10} °C。高速鋼刀切出有顏色的切屑，代表刀尖太熱：請降低轉速或開切削液。`]:n==='灰藍色'?['w',`預估切屑：${n}，約 ${Math.round(t/10)*10} °C。溫度太高，刀片磨耗會很快：請降低轉速或開切削液。`]:['g',`預估切屑：${n}，約 ${Math.round(t/10)*10} °C。顏色越深代表越熱，切削時可以對照。`]);}
  if(nestOn()) W.push(['d',`長切屑纏在刀座旁，約 ${Math.round(NEST.len)} m：退刀、停主軸，再用鉤子清掉（機台頁「用鉤子清長切屑」，或點 3D 畫面上的切屑）。`]);
  {const risk=spinRisk(S.N);
    if(risk) W.push(['d',risk]);
    else if(S.rear>0) W.push(['w',`棒料從主軸後方伸出 ${S.rear} mm：臨界轉速約 ${Math.round(rearRpm())} rpm，轉速不可接近它。`]);}
  if(e>0&&S.grip<100) W.push(['w',`夾頭只鎖到 ${S.grip}%：開車切削前用夾頭扳手鎖緊到 100%。`]);
  if(c.load>100) W.push(['d',`夾持負載約 ${c.load.toFixed(0)}%：夾爪抓不住這一刀的切削力，工件會鬆脫！請鎖緊夾頭，或減少切削深度、進給量${S.tail?'':'，伸出長時用尾座頂住'}。`]);
  else if(c.load>80) W.push(['w',`夾持負載約 ${c.load.toFixed(0)}%，接近夾持力上限：${S.grip<100?'請鎖緊夾頭，或':''}減少切削深度、進給量。`]);
  if(S.tail&&['face','part','bore'].includes(S.op)) W.push(['d',`${OPS[S.op].name}須先退開尾座。`]);
  if(centreOn()){const need=side?centreNeed(c.Fc,cz):0,F=(TC.F/1000).toFixed(1);
    if(TC.heat>0.6) W.push(['d',`頂心發燙（推力約 ${F} kN）：請放鬆頂心，或降低轉速，否則軸承會燒壞。`]);
    else if(TC.rho>0.4) W.push(['d',`頂心推力約 ${F} kN，細長工件快被頂彎了：請放鬆頂心。`]);
    else if(TC.F<0.9*need) W.push(['w',`頂心推力約 ${F} kN，這一刀約需要 ${(need/1000).toFixed(1)} kN 才頂得住：請頂緊一點，或減少切削深度。`]);
    else if(TC.F/5000*S.N/1000>0.6) W.push(['w',`頂心推力約 ${F} kN，用 ${S.N} rpm 轉久了頂心會發燙：請放鬆一點，或降低轉速。`]);
    else W.push(['g',`頂心推力約 ${F} kN，適中。工件受熱會伸長，粗車幾刀後要再檢查。`]);}
  {const sh=c.D*(heatK()-1);if(sh>=0.005&&S.op!=='polish') W.push(['w',`工件溫熱，約 ${Math.round(20+TH.dT)} °C：現在量 Ø${c.D.toFixed(0)} 會大約 ${sh.toFixed(3)} mm。精車前先放涼或開切削液。`]);}
  if(S.op==='thread'&&S.N>180) W.push(['w','車螺紋宜用低轉速（約 180 rpm 以下），初學者更應放慢，以免來不及脫開半螺帽。']);
  if(S.op==='radius'&&S.f>0.08) W.push(['w','成型刀整段刀刃同時切削，接觸面寬：進給量建議 0.03～0.08 mm/rev，太大會振刀、表面出現波紋。']);
  if(S.op==='part'&&S.f>0.12) W.push(['w','切斷進給量偏大，建議 0.05～0.12 mm/rev，以免切斷刀斷裂。']);
  if(S.op==='drill'){const b=Math.round(e/ST.dz),q=S.dp/S.dd,ld2=drillLoad(e-S.dp,0.7,S.f/(0.04*S.dd));
    if(q>4) W.push(['w',`深孔（直徑的 ${q.toFixed(1)} 倍）：切屑越來越難排出、扭矩越來越大。接近孔底時每鑽約 ${(0.7*drillSafe(S.dp)).toFixed(0)} mm 就要退出排屑，並開切削液。`]);
    if(ld2>0.9) W.push(['d',`鑽到 ${S.dp} mm 深時，扭矩約是 Ø${S.dd} 鑽頭極限的 ${Math.round(ld2*100)}%：請減少進給量。`]);
    if(S.dd>=14&&!(ST.r[b]>0&&ST.ri[b]>=0.2*S.dd)) W.push(['w',`Ø${S.dd} 鑽頭較大，橫刃阻力大、容易偏擺：建議先用小鑽頭（約 Ø${Math.round(S.dd*0.5)}）鑽導孔再擴孔。`]);
    if(S.f>1.6*0.015*S.dd) W.push(['w',`進給量偏大：Ø${S.dd} 鑽頭建議約 ${(0.015*S.dd).toFixed(2)} mm/rev，太大容易折斷鑽頭。`]);}
  if(S.op==='ream'){const al=reamAllow(),fr=reamFeed(S.rd);
    if(Number.isNaN(al)) W.push(['d','端面還沒有孔：先鑽中心孔，再鑽出比鉸刀小 0.1～0.3 mm 的底孔（例如 Ø10 鉸刀先鑽 Ø9.8）。']);
    else if(al<=0) W.push(['d',`孔徑已經不小於 Ø${S.rd} 鉸刀，鉸刀切不到孔壁。鉸孔不能修正鑽大、鑽歪的孔。`]);
    else if(2*al>0.4) W.push(['w',`鉸削裕量 ${(2*al).toFixed(2)} mm 太大：底孔應比鉸刀小 0.1～0.3 mm，否則孔會鉸大、孔壁粗糙。`]);
    else if(2*al<0.08) W.push(['w',`鉸削裕量 ${(2*al).toFixed(2)} mm 太小：鉸刀只會摩擦擠壓孔壁。`]);
    else W.push(['g',`鉸削裕量 ${(2*al).toFixed(2)} mm（直徑），適當。`]);
    if(S.f>1.8*fr||S.f<0.4*fr) W.push(['w',`鉸孔進給量宜約 ${fr.toFixed(2)} mm/rev（比鑽孔大）；太大或太小孔壁都會粗糙。`]);
    if(!S.coolant&&S.mat!=='fc250') W.push(['w','鉸孔要加切削油（開切削液），否則孔壁粗糙、鉸刀容易磨耗。']);}
  if(S.op==='center'&&S.f>0.1) W.push(['w','中心鑽很細，進給量宜 0.1 mm/rev 以下，以免折斷。']);
  if(S.op==='knurl'&&S.N>110) W.push(['w','壓花宜用低轉速（約 45～110 rpm）。']);
  if(Number.isFinite(c.Ra)&&c.Ra>6.3) W.push(['w',`理論粗糙度 ${c.Ra.toFixed(1)} µm 偏粗，精車可降低進給量或加大刀鼻半徑。`]);
  if(ACC.dBroken) W.push(['d','鑽頭（鉸刀）已經折斷：重新選一次加工種類，換上新的。']);
  if(ACC.broken) W.push(['d','車刀已崩刃，不能再切削：停車後按「換刀片」，或重新選一次加工種類。']);
  else if(WEAR.wear>0.6&&wearOn()) W.push(['w',`車刀磨耗 ${Math.round(WEAR.wear*100)}%：表面粗糙度會變差（理論值 ×${wearRaK().toFixed(2)}），精車前請換刀片。`]);
  if(WEAR.heat>0.85&&wearOn()) W.push(['d',`刀尖溫度 ${Math.round(WEAR.heat*100)}%：快要燒刀、崩刃！請退刀，降低轉速${S.coolant?'':'、開切削液'}。`]);
  if(MAT[S.mat].hard) W.push(['d',`熱處理鋼（58 HRC）需用 CBN 刀片，傳統車床不建議車削${S.toolMat==='hss'||isTailOp()?'：高速鋼刀具一切就會崩刃或磨平':'：碳化鎢車刀只能低轉速、小吃刀量輕切'}。`]);
  if(MAT[S.mat].bue&&c.Vc<c.vrec*0.6&&!tl) W.push(['w','純銅很黏，轉速偏低時積屑刃特別嚴重、表面拉毛：轉速依建議值選，並加切削油。']);
  if(S.mat==='fc250'&&S.coolant) W.push(['w','鑄鐵一般採乾切削，切削液會與鑄鐵粉混成泥狀。']);
  updWear();
  if(mst){W.length=0;W.push(['g','師傅模式：提醒已隱藏。看切屑顏色、刀尖和工件表面，聽切削聲來判斷；主軸停下來後，操作紀錄會列出剛才的徵兆。']);}
  $('#warns').innerHTML=W.map(([k,t])=>`<li class="${k}">${t}</li>`).join('');
  // 轉速提示
  const m=MAT[S.mat],vr=c.vrec,Nr=1000*vr/(PI*c.D);let best=SPEEDS[0];for(const s of SPEEDS) if(s<=Nr*1.05) best=s;
  $('#nHint').innerHTML=e<=0?'夾頭上沒有工件：先裝夾新料。':!(c.D>0)?'—':`V = πDN／1000 = π×${c.D.toFixed(1)}×${S.N}／1000 = <b>${c.Vc.toFixed(1)}</b> m/min<br>建議 V ≈ ${vr.toFixed(0)} m/min → N ≈ ${Nr.toFixed(0)} rpm，選用檔位 <b>${best}</b> rpm`;
}
/* 刀況條：溫度、磨耗（0～100 %）；尾座刀具與壓花輪不計 */
function updWear(){
  const mst=masterOn(),on=wearOn()&&!mst,bar=(id,v,w,d)=>{const el=$(id);el.style.width=Math.min(100,v*100).toFixed(0)+'%';el.className=v>=d?'d':v>=w?'w':'';};
  $('#tcond').classList.toggle('off',!on);
  bar('#wHeat',on?WEAR.heat:0,0.7,0.85);bar('#wWear',on?WEAR.wear:0,0.4,0.6);
  $('#wHeatV').textContent=on?Math.round(WEAR.heat*100)+'%':'—';$('#wWearV').textContent=ACC.broken&&wearOn()?'崩刃':on?Math.round(WEAR.wear*100)+'%':'—';
  $('#wNote').textContent=mst?'師傅模式：溫度與磨耗不顯示。切屑變成灰藍色（高速鋼刀只要切屑有顏色就太熱）、刀尖發紅、表面變粗，或聽到斷續的爆裂聲，就是該退刀檢查的時候。':!on?'尾座的鑽頭、鉸刀、壓花輪與砂布不計刀況。':S.demo?'DEMO 不累積磨耗。':`${S.toolMat==='carb'?'碳化物刀片耐熱，':'高速鋼刀怕熱，'}轉速過高、沒開切削液、吃刀太重會讓刀尖過熱崩刃；磨耗超過 60% 表面變粗，換刀片後歸零。`;
}
