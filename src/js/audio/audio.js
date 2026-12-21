/**
 * Sound synthesized with the Web Audio API.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import {S} from '../sim/state.js';
import {calc} from '../ui/readouts.js';
import {wake3D} from '../render/three/power.js';
import {CHT} from '../sim/chatter.js';
import {WH} from '../sim/whirl.js';
import {wearRisk} from '../sim/toolwear.js';
import {TC} from '../sim/centre.js';
/* ---------- 音效（Web Audio 合成）---------- */
export const AU={ctx:null,on:true,next:0,cracks:0};
export function audioStart(){
  if(AU.ctx||!AU.on)return;
  try{
    const C=new (window.AudioContext||window.webkitAudioContext)();AU.ctx=C;
    const master=C.createGain();master.gain.value=0.7;master.connect(C.destination);AU.master=master;
    const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=nb;
    const noise=()=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s;};
    const flt=(type,f,q)=>{const b=C.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b;};
    const gain=()=>{const g=C.createGain();g.gain.value=0;g.connect(master);return g;};
    const o1=C.createOscillator();o1.type='sawtooth';const o2=C.createOscillator();o2.type='sine';const lp=flt('lowpass',400);const mg=gain();
    o1.connect(lp);o2.connect(lp);lp.connect(mg);o1.start();o2.start();
    const bp1=flt('bandpass',800,1.5),wg=gain();noise().connect(bp1);bp1.connect(wg);
    const bp2=flt('bandpass',2400,5),cg=gain();const am=C.createGain();am.gain.value=1;noise().connect(bp2);bp2.connect(am);am.connect(cg);
    const lfo=C.createOscillator();lfo.frequency.value=8;const lg=C.createGain();lg.gain.value=0.35;lfo.connect(lg);lg.connect(am.gain);lfo.start();
    const o3=C.createOscillator();o3.type='triangle';o3.frequency.value=3100;const tg=gain();o3.connect(tg);o3.start();
    const hp=flt('highpass',3500),hg=gain();noise().connect(hp);hp.connect(hg);
    /* 顫振的尖銳聲：鋸齒波加一個略微走音的方波，經過帶通，再用快速的起伏讓它刺耳 */
    const o4=C.createOscillator();o4.type='sawtooth';const o5=C.createOscillator();o5.type='square';const bp3=flt('bandpass',900,2.5),am2=C.createGain(),vg=gain();
    o4.connect(bp3);o5.connect(bp3);bp3.connect(am2);am2.connect(vg);o4.start();o5.start();
    const lfo2=C.createOscillator();lfo2.frequency.value=31;const lg2=C.createGain();lg2.gain.value=0.45;lfo2.connect(lg2);lg2.connect(am2.gain);lfo2.start();
    Object.assign(AU,{o4,o5,bp3,vg,o1,o2,lp,mg,bp1,wg,bp2,cg,lfo,o3,tg,hg});
  }catch(e){AU.ctx=null;}
}
document.addEventListener('visibilitychange',()=>{if(AU.ctx){if(document.hidden)AU.ctx.suspend();else AU.ctx.resume();}wake3D();});
export function updAudio(){
  if(!AU.ctx)return;const C=AU.ctx,t=C.currentTime,r=Math.abs(S.rpm),on=AU.on&&S.view==='sim'&&!document.hidden;
  const set=(p,v,tc=0.08)=>p.setTargetAtTime(v,t,tc);
  const ld=Math.min(1,Math.max(0,(S.cutLoad-0.5)/0.5));   // 吃刀量過半上限起，馬達被拖慢、切削聲變沉變大
  set(AU.o1.frequency,(42+r/1800*120)*(1-0.18*ld));set(AU.o2.frequency,(84+r/1800*260)*(1-0.18*ld));set(AU.lp.frequency,260+r/1800*1100);
  set(AU.mg.gain,on&&r>2?0.035+0.06*r/1800+0.05*ld:0,0.2);
  set(AU.bp1.frequency,350+r*1.4);set(AU.wg.gain,on&&r>2?0.03+0.07*r/1800:0,0.2);
  const cr=Math.min(1,Math.sqrt(Math.max(0,S.cutRate)/25));
  const f0={s20c:2500,s45c:2200,sus304:3300,al6061:1600,c3604:2000,fc250:1100,c1100:1800,hrc58:3800}[S.mat]||2200;
  set(AU.bp2.frequency,f0*(0.75+0.5*Math.min(1,r/900))*(1-0.3*ld));set(AU.lfo.frequency,Math.max(3,r/60*1.5));
  set(AU.cg.gain,on?cr*0.55*(1+0.5*ld):0,0.03);
  const c=calc(),hot=c.Vc>c.vrec*1.3||S.op==='part'&&S.f>0.12;
  set(AU.o3.frequency,f0*1.3+r*0.4);set(AU.tg.gain,on&&(cr>0.05&&hot||r>30&&TC.heat>0.6)?0.025:0,0.05);
  /* 顫振的音高接近工件的自然頻率：越細長越低沉，短而粗時尖銳 */
  const fc=Math.min(2200,Math.max(380,Number.isFinite(WH.front)?WH.front/60:900))*(0.98+0.04*Math.random()),ca=CHT.amp;
  set(AU.o4.frequency,fc,0.03);set(AU.o5.frequency,fc*2.03,0.03);set(AU.bp3.frequency,fc*1.6);set(AU.vg.gain,on&&ca>0.02?0.05+0.2*ca:0,0.05);
  const rk=on?wearRisk():0;if(rk>0&&t>AU.next){AU.next=t+(0.5-0.4*rk)*(0.4+1.2*Math.random());crackle(rk);}
  set(AU.hg.gain,on&&S.coolant&&S.power&&!S.estop?0.02:0,0.25);
}
/* 崩刃前的爆裂聲：很短的「啪」，越接近崩刃越密、越大聲 */
function crackle(k){
  const C=AU.ctx,t=C.currentTime,s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain(),d=0.02+0.03*Math.random();AU.cracks++;
  s.buffer=AU.nb;s.playbackRate.value=1+Math.random();b.type='bandpass';b.frequency.value=2200+2600*Math.random();b.Q.value=1.2;
  g.gain.setValueAtTime(0.35+0.55*k,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);s.connect(b);b.connect(g);g.connect(AU.master);s.start(t,Math.random());s.stop(t+d+0.01);
}
export function clunk(){if(!AU.ctx||!AU.on)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='square';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+0.1);g.gain.setValueAtTime(0.12,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.14);o.connect(g);g.connect(AU.master);o.start(t);o.stop(t+0.15);}
export function beep(){if(!AU.ctx||!AU.on)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.frequency.value=2600;g.gain.setValueAtTime(0.06,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.07);o.connect(g);g.connect(AU.master);o.start(t);o.stop(t+0.08);}
/* 撞機聲：一段噪音（高通＋帶通）加幾個不和諧的金屬泛音，快速衰減；k 0～1 = 撞擊強度（音量與長度） */
export function playCrash(k=1){
  if(!AU.ctx||!AU.on||document.hidden)return;
  const C=AU.ctx,t=C.currentTime;if(t-(AU.lastCrash||-9)<0.45)return;AU.lastCrash=t;   // 拖曳手輪連續撞到時不要一直重播
  const dur=0.3+0.3*k,out=C.createGain();out.gain.value=0.25+0.45*k;out.connect(AU.master);
  const src=C.createBufferSource();src.buffer=AU.nb;src.playbackRate.value=0.8+0.4*Math.random();
  const hp=C.createBiquadFilter();hp.type='highpass';hp.frequency.value=600;
  const bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800+800*Math.random();bp.Q.value=0.9;
  const ng=C.createGain();ng.gain.setValueAtTime(0.9,t);ng.gain.exponentialRampToValueAtTime(0.001,t+dur*0.6);
  src.connect(hp);hp.connect(bp);bp.connect(ng);ng.connect(out);src.start(t,Math.random());src.stop(t+dur);
  const th=C.createOscillator(),tg=C.createGain();th.type='sine';th.frequency.setValueAtTime(140,t);th.frequency.exponentialRampToValueAtTime(50,t+0.12);   // 低頻「咚」
  tg.gain.setValueAtTime(0.8,t);tg.gain.exponentialRampToValueAtTime(0.001,t+0.18);th.connect(tg);tg.connect(out);th.start(t);th.stop(t+0.2);
  for(const f of [523,1187,1931,2763,3517]){   // 不成整數倍的金屬泛音
    const o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.value=f*(0.97+0.06*Math.random());
    g.gain.setValueAtTime(0.12,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur*(0.4+0.6*Math.random()));o.connect(g);g.connect(out);o.start(t);o.stop(t+dur);}
}
let lastTickZ=0,lastTickX=0;
export function wheelTick(){if(!AU.ctx||!AU.on)return;const zq=Math.round(S.tz/0.5),xq=Math.round(S.tx/0.05);if(zq===lastTickZ&&xq===lastTickX)return;lastTickZ=zq;lastTickX=xq;
  const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='square';o.frequency.value=1800;g.gain.setValueAtTime(0.015,t);g.gain.exponentialRampToValueAtTime(0.0005,t+0.02);o.connect(g);g.connect(AU.master);o.start(t);o.stop(t+0.025);}
document.addEventListener('pointerdown',()=>{audioStart();AU.ctx&&AU.ctx.state==='suspended'&&AU.ctx.resume();},true);
document.addEventListener('keydown',()=>{audioStart();AU.ctx&&AU.ctx.state==='suspended'&&AU.ctx.resume();},true);
