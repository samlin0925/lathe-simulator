/**
 * Automatic DEMO machining sequences.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {accReset} from '../sim/accident.js';
import {$,$$} from '../core/dom.js';
import {PI} from '../core/math.js';
import {FEEDS,MAT,OPS,SPEEDS} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {ST,endZ,homeTool,maxR,maxRiIn,maxRin,newStock} from '../sim/workpiece.js';
import {autoNut} from '../sim/thread-dial.js';
import {abortProg} from '../sim/programs.js';
import {R3} from '../render/three/machine.js';
import {setCam} from '../render/three/camera.js';
import {wake3D} from '../render/three/power.js';
import {log,msg} from '../ui/notify.js';
import {opgrid,syncManualUI,updStart,updToolbar} from '../ui/controls.js';
import {syncCondUI} from '../ui/dialogs.js';
import {TASK,setTask,taskUI} from './tasks.js';
import {focusStage} from '../ui/mobile.js';
import {ctrDepth,drillTip,isTailOp,peckPath} from '../sim/tailstock.js';
import {FJ} from '../sim/fourjaw.js';
/* ---------- DEMO 示範加工 ---------- */
export function rAt(pts,d){if(d<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++){const [d1,r1]=pts[i],[d0,r0]=pts[i-1];if(d<=d1)return d1===d0?r1:r0+(r1-r0)*(d-d0)/(d1-d0);}return pts[pts.length-1][1];}
function pawnR(d){
  const ball=Math.sqrt(Math.max(0,56.25-(d-7.5)**2));
  if(d<7.5)return ball; if(d<14.5)return Math.max(3.2,ball); if(d<15.5)return 3.2; if(d<17.5)return 9; if(d<18)return 4.5;
  if(d<38)return 4.5+4.5*Math.pow((d-18)/20,1.6); if(d<40)return 12; if(d<41)return 11; if(d<47)return 13+1.2*Math.sin(PI*(d-41)/6); if(d<51)return 13; return 15.5;
}
function knobR(d){const b=Math.sqrt(Math.max(0,169-(d-13)**2));
  if(d<13)return b; if(d<22)return Math.max(5.5,b); if(d<24)return 5.5; if(d<27)return 5.5+2.5*(d-24)/3; if(d<55.5)return 8; return 15.5;}
function topR(d){if(d<0.5)return 2.5+d; if(d<12)return 3; if(d<14)return 3+11*(d-12)/2; if(d<20)return 14; if(d<35)return 14-12.8*(d-20)/15; if(d<38.5)return 1.2; return 15.5;}
/* curve：曲面或斜面由兩軸同時移動車出（等同仿形裝置或 CNC），手動車床做不到這種一刀掃過；卡片與日誌會註明是示範效果 */
export const DEMOS=[
  {id:'shaft',name:'階級軸',sub:'S45C Ø40：三段外徑＋倒角',mat:'s45c',D:40,L:100,len:66,part:80,
    prof:[[0,9],[1,10],[25,10],[25,13.5],[25.5,14],[45,14],[45,16.5],[45.5,17],[65,17],[65.01,20.5]]},
  {id:'bolt',name:'螺桿 M20×2.5',sub:'S45C：外徑、倒角、車螺紋',mat:'s45c',D:25,L:90,len:46,part:65,
    prof:[[0,8],[2,10],[45,10],[45.01,13]],thread:{p:2.5,len:40,R:10}},
  {id:'handle',name:'壓花手柄',sub:'鋁合金：外徑、壓花、溝槽',mat:'al6061',D:30,L:90,len:63,part:62,
    prof:[[0,13],[1,14],[62,14],[62.01,15.5]],knurl:[6,40,14],groove:[48,56,9]},
  {id:'center',name:'車床頂心',sub:'S45C：60° 尖端＋錐柄',curve:true,mat:'s45c',D:30,L:80,len:64,part:62,
    prof:[[0,0.6],[11.3,7],[13,7],[13.01,9],[55,11],[55.01,13],[63,13],[63.01,15.5]]},
  {id:'pawn',name:'西洋棋兵',sub:'黃銅：35° 仿形車刀',curve:true,mat:'c3604',D:30,L:75,len:51,part:50,fn:pawnR,tool:'profile'},
  {id:'bush',name:'軸套',sub:'S45C：鑽孔、搪孔、外徑',mat:'s45c',D:40,L:80,len:43,part:38,
    prof:[[0,17],[1,18],[42,18],[42.01,20.5]],drill:{D:16,pilot:8,dep:46},bore:{r:12,len:42}},
  {id:'pulley',name:'V 型皮帶輪',sub:'鑄鐵：搪孔＋兩道 V 槽',mat:'fc250',D:50,L:70,len:37,part:34,
    prof:[[0,23],[1,24],[36,24],[36.01,25.5]],drill:{D:20,pilot:10,dep:40},bore:{r:11,len:38},vgroove:{r:17,at:[10,24]}},
  {id:'knob',name:'圓球把手',sub:'鋁合金：圓球＋頸部＋柄',curve:true,mat:'al6061',D:30,L:80,len:57,part:55,fn:knobR,tool:'profile'},
  {id:'top',name:'陀螺',sub:'黃銅：握柄、圓盤、尖錐',curve:true,mat:'c3604',D:30,L:70,len:37,part:35,fn:topR,tool:'profile'}
];
function spdFor(vc,D=2*Math.max(1,maxR())){const n=1000*vc/(PI*D);let b=SPEEDS[0];for(const s of SPEEDS)if(s<=n)b=s;return b;}
function drillFeed(D){let b=FEEDS[0];for(const f of FEEDS)if(f<=0.015*D*1.3)b=f;return b;}
function segKit(){const segs=[],fv=()=>S.f*S.N/60;
  const k={segs,F:(x,z,v=fv,feed=true)=>segs.push({x,z,v,feed}),RP:(x,z)=>segs.push({x,z,v:()=>30,feed:false}),A:fn=>segs.push({act:fn}),fast:()=>Math.max(3,fv()*4)};
  const e=endZ();if(S.tz<e+1&&S.tx<maxR()+3) k.RP(maxR()+3,S.tz);
  return k;}
function demoSteps(d){
  const vc=MAT[d.mat].vc.carb,Tz=z=>{const E=S.demo.E;return d.fn?d.fn(E-z):rAt(d.prof,E-z);},tool=d.tool||'turn';
  const st=[];
  st.push({t:'端面車削：車平端面 1 mm',op:'turn',set:()=>({N:spdFor(vc),f:0.15}),b:k=>{const e=endZ(),R=maxR();k.RP(R+3,e+3);k.RP(R+3,e-1);k.F(-0.2,e-1);k.RP(0,e+3);k.RP(R+3,e+3);}});
  const getE=()=>{if(S.demo.E==null)S.demo.E=endZ();return S.demo.E;};
  if(d.drill){const dr=d.drill,vh=MAT[d.mat].vc.hss*0.9;   // 尾座：中心孔 → 導孔 → 鑽孔（HSS 鑽頭，啄鑽排屑）
    st.push({t:'中心孔：尾座中心鑽在端面鑽出 60° 中心孔，讓鑽頭定心',op:'center',set:()=>({N:spdFor(vh,6.3),f:0.05}),b:k=>{
      const E=getE();k.RP(0,E+3);k.F(0,E-ctrDepth(5));k.RP(0,S.qh);}});
    for(const D of [dr.pilot,dr.D])st.push({t:D===dr.D?`鑽孔：Ø${D} 鑽頭擴孔到深 ${dr.dep} mm`:`導孔：Ø${D} 鑽頭啄鑽深 ${dr.dep} mm，分次退出排屑`,op:'drill',
      set:()=>({N:spdFor(vh,D),f:drillFeed(D),dd:D,dp:dr.dep}),b:k=>{const E=getE();peckPath(k.F,k.RP,E,E-dr.dep-drillTip(D),S.qh);}});}
  if(d.bore){const bo=d.bore;st.push({t:`搪孔：搪孔刀分次擴孔至 Ø${bo.r*2}`,op:'bore',set:()=>({N:spdFor(vc),f:0.15}),b:k=>{
    const E=getE(),zE=E-bo.len,cri=maxRiIn(zE,E)||4;
    k.RP(Math.max(0.6,cri-1),E+12);
    for(let x=Math.min(bo.r,cri+1.5);;x=Math.min(bo.r,x+1.5)){k.RP(Math.max(0.6,cri-1),E+4);k.F(x,E+4,k.fast,false);k.F(x,zE);k.RP(x-0.8,zE);k.RP(x-0.8,E+5);if(x>=bo.r)break;}
    k.RP(Math.max(0.6,bo.r-2),E+12);}});}
  st.push({t:`外徑粗車：每刀 2 mm，留 0.3 mm 精車量${tool==='profile'?'（35° 仿形車刀）':''}`,op:tool,set:()=>({N:spdFor(vc),f:0.25,a:2}),b:k=>{
    const E=getE(),z0=E,z1=E-d.len,R=maxRin(z1,E+1),out=R+3;let minT=1e9;for(let z=z1;z<=z0;z+=0.25)minT=Math.min(minT,Tz(z));
    for(let L=R-2;;L-=2){k.RP(out,z0+2);k.F(Math.max(L,Tz(z0)+0.3),z0+2,k.fast,false);
      for(let z=z0;z>=z1-1e-6;z-=0.5)k.F(Math.max(L,Tz(z)+0.3),z);k.RP(out,z1);k.RP(out,z0+2);if(L<=minT+0.3)break;}}});
  st.push({t:d.curve?'精車：兩軸同時移動沿輪廓車到尺寸（示範效果，等同仿形裝置）':'精車：沿輪廓車到尺寸（小進給、高轉速）',op:tool,set:()=>({N:spdFor(vc*1.3),f:0.08}),b:k=>{
    const E=S.demo.E,z0=E,z1=E-d.len,out=maxRin(z1,E+1)+3;k.RP(out,z0+2);k.F(Tz(z0),z0+2,k.fast,false);
    for(let z=z0;z>=z1-1e-6;z-=0.25)k.F(Tz(z),z);k.RP(out,z1);k.RP(out,z0+3);}});
  if(d.thread){const t=d.thread;st.push({t:`車螺紋：M${t.R*2}×${t.p}，半螺帽嚙合導螺桿，分多刀進刀`,op:'thread',set:()=>({N:110,pitch:t.p}),b:k=>{
    const E=S.demo.E,zS=E+4,zE=E-t.len,h=0.6134*t.p,n=Math.max(6,Math.ceil(h/0.15));
    for(let i=1;i<=n;i++){const dd=h*Math.sqrt(i/n);k.RP(t.R+2,zS);k.F(t.R-dd,zS,k.fast,false);k.A(autoNut);k.F(t.R-dd,zE,()=>S.pitch*S.N/60);k.A(()=>{S.halfNut=S.hnWait=false;});k.RP(t.R+2,zE);k.RP(t.R+2,zS);}}});}
  if(d.vgroove){const vg=d.vgroove;st.push({t:`車 V 槽：成形刀切入至 Ø${vg.r*2}`,op:'thread',set:()=>({N:spdFor(vc*0.5),f:0.08,pitch:1.5}),b:k=>{
    const E=getE(),out=maxR()+3;for(const dc of vg.at){const z=E-dc;k.RP(out,z);k.F(vg.r,z);k.RP(out,z);}k.RP(out,E+8);}});}
  if(d.knurl){const [a,b,R]=d.knurl;st.push({t:'壓花：低轉速、大進給，壓出菱形花紋',op:'knurl',set:()=>({N:70,f:0.3}),b:k=>{
    const E=S.demo.E;k.RP(R+3,E-a);k.F(R-0.35,E-a,k.fast,false);k.F(R-0.35,E-b);k.RP(R+3,E-b);k.RP(R+3,E+8);}});}
  if(d.groove){const [a,b,r]=d.groove;st.push({t:`車溝槽：切斷刀分次切入至 Ø${r*2}`,op:'part',set:()=>({N:spdFor(vc*0.6),f:0.08}),b:k=>{
    const E=S.demo.E,out=maxR()+3;for(let q=a+1.5;q<=b-1.5+1e-6;q+=2.5){const z=E-q;k.RP(out,z);k.F(r,z);k.RP(out,z);}k.RP(out,E+8);}});}
  st.push({t:'切斷：切斷刀切到中心，成品落下',op:'part',set:()=>({N:spdFor(vc*0.6),f:0.08}),b:k=>{
    const E=S.demo.E,zp=E-d.part-1.5,out=maxRin(zp-3,zp+3)+3;k.RP(out,E+8);k.RP(out,zp);k.F(-0.3,zp);k.RP(out,zp);k.RP(out,zp+15);k.RP(out+10,300);}});
  return st;
}
const CURVE_NOTE='注意：這個 DEMO 的曲面、斜面是縱向與橫向同時移動車出來的，等同仿形裝置或 CNC。手動車床上，斜面用複式刀座偏轉角度車，圓弧用成型刀，或先分段車出階梯再用兩個手輪修整。';
export function demoStart(id){
  const d=DEMOS.find(x=>x.id===id);if(!d)return;
  if(S.running&&!S.demo){msg('請先暫停目前的加工。','warn');return;}
  if(TASK){setTask(null);taskUI();log('已結束加工任務（開始 DEMO）','info');}
  S.demo=null;abortProg();accReset();
  Object.assign(S,{mat:d.mat,D:d.D,L:d.L,toolMat:'carb',tail:false,estop:false,autoFeed:0,halfNut:false,hnWait:false,op:'turn',sim:20});
  $('#selTool').value='carb';FJ.on=false;S.rear=0;newStock(true);
  Object.assign(S,{power:true,keyIn:false,grip:100,guard:true,coolant:d.mat!=='fc250',spindle:1});
  syncCondUI();opgrid();updToolbar();syncManualUI();
  S.demo={d,steps:demoSteps(d),i:0,E:null};
  if(R3)setCam('work');
  focusStage(true);
  log(`DEMO 開始：${d.name}（${MAT[d.mat].name} Ø${d.D}×${d.L}）`,'info');
  if(d.curve)log(CURVE_NOTE,'info');
  demoNext();
}
export function demoNext(){
  const D=S.demo;if(!D)return;
  if(D.i>=D.steps.length){const name=D.d.name;S.demo=null;S.running=false;updStart();demoUI();
    msg(`DEMO 完成！「${name}」已切下，掉進切屑盤。可以拖曳畫面看看成品。`,'ok');log(`DEMO 完成：${name}`,'ok');
    setTimeout(()=>{if(!R3||!R3.pieces.length)return;const m=R3.pieces[R3.pieces.length-1].mesh,p=m.position;R3.follow=false;R3.camMode='pan';
      $$('#camsel button').forEach(b=>b.classList.remove('on'));R3.cam.position.set(p.x+90,-140,p.z+300);R3.ctl.target.set(p.x+20,-395,p.z);R3.ctl.update();wake3D();},1700);
    return;}
  const st=D.steps[D.i++],wasTail=isTailOp();
  Object.assign(S,st.set());syncCondUI();
  if(st.op!==S.op){S.op=st.op;opgrid();}
  if(wasTail||isTailOp())homeTool();   // 換上／卸下尾座的中心鑽、鑽頭
  const k=segKit();st.b(k);
  S.prog={segs:k.segs,i:0,info:{}};S.running=true;updStart();
  msg(`DEMO「${D.d.name}」步驟 ${D.i}/${D.steps.length}：${st.t}（${S.N} rpm）`,'info');
  log(`DEMO 步驟 ${D.i}：${st.t}｜${OPS[S.op].tn}｜${S.N} rpm`,'info');
  demoUI();
}
export function demoUI(){
  $('#bFsStop').classList.toggle('hide',!S.demo);if(!S.demo)$('#selDemoM').value='';
  const D=S.demo;
  $$('#demoGrid button').forEach(b=>b.classList.toggle('on',!!D&&D.d.id===b.dataset.demo));
  $('#demoStop').classList.toggle('hide',!D);
  $('#demoState').textContent=D?`進行中：步驟 ${D.i}/${D.steps.length}　${D.steps[D.i-1]?D.steps[D.i-1].t:''}`:'選一個成品，機台會自動完成開機、換刀、端面、粗車、精車到切斷，成品會掉進切屑盤。按 Space 可暫停。';
}
