/**
 * Parts gallery: records every pass, keeps finished parts, a 3D viewer with pass-by-pass
 * replay, file download / import (.lathe.json), STL export and share links (#part=...).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$} from '../core/dom.js';
import {T} from '../i18n/i18n.js';
import {MAT,OPS} from '../data/catalog.js';
import {S} from '../sim/state.js';
import {ST} from '../sim/workpiece.js';
import {knurlMeshes,workGeo} from '../render/three/workpiece-mesh.js';
import {R3} from '../render/three/machine.js';
import {GFX,onGfx} from '../render/three/quality.js';
import {log,msg} from '../ui/notify.js';
import {confirmBox,openModal} from '../ui/dialogs.js';
/* ---------- 切削紀錄：每一刀結束時記下輪廓有變化的區段 ---------- */
// 半徑、內孔、螺紋深度以 0.01 mm 整數保存；kn 為壓花旗標
const GAL_KEY='lathe-gallery',REC_MAX=400;
const q2=v=>Math.round(v*100);
export let REC=null;
export function recReset(){
  REC={mat:S.mat,D:S.D,L:S.L,n:ST.n,dz:ST.dz,r0:Array.from(ST.r,q2),ri0:Array.from(ST.ri,q2),steps:[],pend:null,piece:null};
  REC.P=[REC.r0.slice(),REC.ri0.slice(),new Array(ST.n).fill(0),new Array(ST.n).fill(0)];
  galStatus();
}
/* 刀具切到材料時呼叫：換了加工方式就先結算上一刀 */
export function recCut(){
  if(!REC)return;
  if(REC.pend&&REC.pend.o!==S.op)recFlush();
  REC.pend={o:S.op,N:S.N,f:S.f,tm:S.toolMat};
}
/* 每格畫面呼叫：停止切削 0.7 秒後把這一刀記下來 */
export function recTick(now){if(REC&&REC.pend&&now-S.lastCut>700)recFlush();}
function recFlush(){
  if(!REC||!REC.pend)return;
  const p=REC.pend,P=REC.P,n=REC.n,d=[];REC.pend=null;
  const cur=i=>[q2(ST.r[i]),q2(ST.ri[i]),q2(ST.th[i]),ST.kn[i]];
  const same=(c,i)=>c[0]===P[0][i]&&c[1]===P[1][i]&&c[2]===P[2][i]&&c[3]===P[3][i];
  for(let i=0;i<n;){
    if(same(cur(i),i)){i++;continue;}
    const e=[i,[],[],[],[]];
    for(let c;i<n&&!same(c=cur(i),i);i++)for(let k=0;k<4;k++){e[k+1].push(c[k]);P[k][i]=c[k];}
    d.push(e);
  }
  if(!d.length)return;
  const L=REC.steps[REC.steps.length-1];
  if(REC.steps.length>=REC_MAX){L.d.push(...d);L.t=Math.round(S.cutTime);}   // 太多刀時併入最後一刀
  else REC.steps.push({o:p.o,N:p.N,f:p.f,tm:p.tm,t:Math.round(S.cutTime),d});
  galStatus();
}
/* 工件切斷後：記下切斷這一刀，並保留切下的工件供收藏 */
export function recPartOff(piece){
  if(!REC)return;
  recFlush();
  REC.piece={p:piece,k:REC.steps.length,t:Math.round(S.cutTime)};
  galStatus();
  log('切下的工件可到「作品」分頁收藏，之後能用 3D 檢視、重播切削過程或分享。','info');
}

/* ---------- 作品資料 ---------- */
const AF={r:100,ri:100,th:100,th2:100,ra:10,rai:10,kn:1,cut:1,cutIn:1};   // 存檔時的倍率（整數化）
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function snapItem(kind){
  recFlush();
  const P=kind==='piece'?REC.piece:null,src=P?P.p:ST;
  let n=0;for(let i=0;i<src.r.length;i++)if(src.r[i]>0)n=i+1;
  const g=k=>src[k]?Array.from(src[k]).slice(0,n):new Array(n).fill(0);
  const it={format:'lathe-part',v:1,id:newId(),name:'',date:new Date().toISOString(),kind:P?'piece':'chuck',
    mat:REC.mat,D:REC.D,L:REC.L,dz:REC.dz,z0:P?Math.round(P.p.z0/REC.dz):0,pitch:src.pitch||ST.pitch,ph2:P?0:ST.ph2,time:P?P.t:Math.round(S.cutTime),
    h:{n:REC.n,r0:REC.r0.slice(),ri0:REC.ri0.slice(),s:REC.steps.slice(0,P?P.k:undefined)}};
  for(const k in AF)it[k]=g(k);
  return it;
}
/* 轉成檔案格式：陣列整數化後做連續值壓縮（值, 次數, 值, 次數…） */
function rle(a){const o=[];let pv=0,c=0;for(const v of a){if(c&&v===pv)c++;else{if(c)o.push(pv,c);pv=v;c=1;}}if(c)o.push(pv,c);return o;}
function unrle(o,k){const a=[];if(!Array.isArray(o))return a;
  for(let i=0;i+1<o.length&&a.length<20000;i+=2){const v=+o[i]/k,c=Math.min(+o[i+1]|0,20000);for(let j=0;j<c;j++)a.push(Number.isFinite(v)?v:0);}
  return a;}
function toFile(it){
  const o={format:'lathe-part',v:1,name:it.name,date:it.date,kind:it.kind,mat:it.mat,D:it.D,L:it.L,dz:it.dz,z0:it.z0,pitch:it.pitch,ph2:it.ph2,time:it.time,a:{}};
  for(const k in AF)o.a[k]=rle(it[k].map(v=>Math.round(v*AF[k])));
  if(it.h)o.h={n:it.h.n,r0:rle(it.h.r0),ri0:rle(it.h.ri0),s:it.h.s};
  return o;
}
function fromFile(o){
  if(!o||o.format!=='lathe-part'||!o.a)throw new Error('format');
  const num=(v,d,lo,hi)=>{v=+v;return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):d;};
  const it={format:'lathe-part',v:1,id:newId(),name:String(o.name||'').slice(0,60),date:String(o.date||''),kind:o.kind==='piece'?'piece':'chuck',
    mat:MAT[o.mat]?o.mat:'s45c',D:num(o.D,50,1,500),L:num(o.L,100,1,1000),dz:num(o.dz,0.25,0.05,5),z0:num(o.z0,0,0,20000)|0,
    pitch:num(o.pitch,1.5,0.1,10),ph2:num(o.ph2,0,-1,1),time:num(o.time,0,0,1e7)};
  for(const k in AF)it[k]=unrle(o.a[k],AF[k]);
  const n=it.r.length;if(!n)throw new Error('empty');
  for(const k in AF){const a=it[k];a.length=n;for(let i=0;i<n;i++)if(!(a[i]>=0))a[i]=0;}
  it.h=null;
  if(o.h&&Array.isArray(o.h.s)){
    const hn=num(o.h.n,0,1,20000)|0,steps=[];
    for(const s of o.h.s.slice(0,REC_MAX)){
      if(!s||!Array.isArray(s.d))continue;
      const d=s.d.filter(e=>Array.isArray(e)&&e.length===5&&e.slice(1).every(Array.isArray)).map(e=>[num(e[0],0,0,hn)|0,...e.slice(1).map(a=>a.map(v=>+v||0))]);
      steps.push({o:OPS[s.o]?s.o:'turn',N:num(s.N,0,0,1e5),f:num(s.f,0,0,10),tm:s.tm==='hss'?'hss':'carb',t:num(s.t,0,0,1e7),d});
    }
    const r0=unrle(o.h.r0,1),ri0=unrle(o.h.ri0,1);r0.length=ri0.length=hn;
    for(let i=0;i<hn;i++){r0[i]=+r0[i]||0;ri0[i]=+ri0[i]||0;}
    it.h={n:hn,r0,ri0,s:steps};
  }
  return it;
}
/* 壓縮成網址可用的字串：deflate-raw + base64url（瀏覽器不支援壓縮時直接 base64） */
const b64u=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const ub64u=s=>{const b=atob(s.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const zpipe=async(u,ts)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(ts)).arrayBuffer());
async function pack(o){
  const u=new TextEncoder().encode(JSON.stringify(o));
  return typeof CompressionStream==='function'?'z'+b64u(await zpipe(u,new CompressionStream('deflate-raw'))):'j'+b64u(u);
}
async function unpack(s){
  const u=ub64u(s.slice(1));
  return JSON.parse(new TextDecoder().decode(s[0]==='z'?await zpipe(u,new DecompressionStream('deflate-raw')):u));
}

/* ---------- 作品集（瀏覽器 localStorage） ---------- */
let GAL=[],SHARED=null;
/* 讀不出來的作品不能丟：BAD 保留原始資料，存檔時原樣寫回（整份清單都讀不出來時，整串文字當成一件） */
let BAD=[],READY=null;
async function galLoad(){
  let list=[],raw=null;
  try{raw=localStorage.getItem(GAL_KEY);list=JSON.parse(raw)||[];if(!Array.isArray(list))list=[raw];}catch(e){list=raw?[raw]:[];}
  const out=[];BAD=[];
  for(const e of list){try{const it=fromFile(await unpack(e.p));it.id=e.id||it.id;it.name=e.name||it.name;it._p=e.p;out.push(it);}catch(err){console.warn('gallery item kept but unreadable',err);BAD.push(e);}}
  GAL=out;galList();
}
async function galSave(){
  for(const it of GAL)if(!it._p)it._p=await pack(toFile(it));
  try{localStorage.setItem(GAL_KEY,JSON.stringify([...GAL.map(it=>({id:it.id,name:it.name,p:it._p})),...BAD]));return true;}
  catch(e){msg('瀏覽器的儲存空間已滿，這個作品沒有存進作品集。請刪除一些舊作品，或先用「下載檔案」保存。','warn');return false;}
}
async function galAdd(it,ask){
  await READY;   // 還在讀取時先等，免得蓋掉還沒讀完的作品
  let name=it.name||T(`作品 ${GAL.length+1}`);
  if(ask){const v=prompt(T('幫這個作品取個名字：'),name);if(v===null)return false;name=v.trim().slice(0,60)||name;}
  it.name=name;it._p=null;GAL.unshift(it);
  if(!await galSave()){GAL.shift();return false;}
  galList();return true;
}
async function galKeep(kind){
  if(!REC)return;
  if(kind==='piece'&&!REC.piece){msg('目前沒有切下的工件。用切斷刀把工件切下來後，就能收藏切下的部分。','info');return;}
  recFlush();
  if(kind==='chuck'&&!REC.steps.length){msg('這支料還沒有切削過。先車幾刀，再把成品收藏起來。','info');return;}
  const it=snapItem(kind);
  if(await galAdd(it,true)){msg(`已收藏「${it.name}」，可在「作品」分頁用 3D 檢視、重播切削過程或分享。`,'ok');log(`收藏作品：${it.name}`,'ok');}
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dims(it){
  let a=-1,b=-1,R=0,Ri=1e9,raMin=1e9,raMax=0;
  for(let i=0;i<it.r.length;i++){if(it.r[i]<=0)continue;if(a<0)a=i;b=i;R=Math.max(R,it.r[i]);if(it.ri[i]>0)Ri=Math.min(Ri,it.ri[i]);
    if(it.ra[i]>0){raMin=Math.min(raMin,it.ra[i]);raMax=Math.max(raMax,it.ra[i]);}}
  return {len:a<0?0:(b-a+1)*it.dz,dia:2*R,bore:Ri<1e9?2*Ri:0,raMin:raMax?raMin:0,raMax};
}
function galStatus(){
  const el=$('#galRec');if(!el||!REC)return;
  const k=REC.steps.length+(REC.pend?1:0);
  el.textContent=k?`目前這支料已自動記錄 ${k} 刀`:'目前這支料還沒有切削紀錄';
  $('#galPiece').disabled=!REC.piece;
}
function drawThumb(cv,it){
  const g=cv.getContext('2d'),W=cv.width,H=cv.height,n=it.r.length,d=dims(it),m=MAT[it.mat];
  g.clearRect(0,0,W,H);
  const sc=Math.min((W-8)/Math.max(1,n*it.dz),(H-8)/Math.max(1,d.dia)),cy=H/2;
  let i0=0;while(i0<n&&it.r[i0]<=0)i0++;
  const x0=(W-(d.len*sc))/2;
  g.fillStyle=m.cut;
  for(let i=i0;i<n;i++){if(it.r[i]<=0)continue;const x=x0+(i-i0)*it.dz*sc,w=Math.max(1,it.dz*sc+0.5),r=it.r[i]*sc,ri=it.ri[i]*sc;
    g.fillStyle=it.th[i]>0?'#9aa3aa':it.kn[i]?'#8c959c':m.cut;g.fillRect(x,cy-r,w,r-ri);g.fillRect(x,cy+ri,w,r-ri);}
  g.strokeStyle='rgba(0,0,0,.25)';g.setLineDash([4,3]);g.beginPath();g.moveTo(2,cy);g.lineTo(W-2,cy);g.stroke();g.setLineDash([]);
}
function galList(){
  const box=$('#galList');if(!box)return;
  const bad=BAD.length?`<div class="galempty">有 ${BAD.length} 件作品讀不出來，原始資料已保留。<button class="btn sm" id="galBad">下載原始資料</button></div>`:'';
  if(!GAL.length){box.innerHTML=bad||'<div class="galempty">作品集還是空的。車好一支工件後按上面的按鈕收藏。</div>';return;}
  box.innerHTML=bad+GAL.map(it=>{const d=dims(it),k=it.h?it.h.s.length:0;
    const meta=`${MAT[it.mat].name} · 長 ${d.len.toFixed(1)} mm · Ø${d.dia.toFixed(2)} · ${k} 刀`;
    return `<div class="galit" data-id="${esc(it.id)}"><canvas width="132" height="52"></canvas><div class="gm"><b data-noi18n>${esc(it.name)}</b><small>${meta}</small><small data-noi18n>${esc(new Date(it.date).toLocaleString())}</small></div>
<div class="ga"><button class="btn sm" data-a="view">3D 檢視</button><button class="btn sm" data-a="file">下載檔案</button><button class="btn sm" data-a="share">分享</button><button class="btn sm" data-a="ren">改名</button><button class="btn sm" data-a="del">刪除</button></div></div>`;}).join('');
  box.querySelectorAll('.galit').forEach(el=>drawThumb(el.querySelector('canvas'),GAL.find(it=>it.id===el.dataset.id)));
}
async function galAct(a,it){
  if(a==='view')g3Open(it,false);
  else if(a==='file')saveFile(it);
  else if(a==='share')shareLink(it);
  else if(a==='ren'){const v=prompt(T('新的名字：'),it.name);if(v&&v.trim()){it.name=v.trim().slice(0,60);it._p=null;await galSave();galList();}}
  else if(a==='del')confirmBox('刪除作品',`確定要刪除「${it.name}」嗎？刪除後無法復原（已下載的檔案不受影響）。`,async()=>{GAL=GAL.filter(x=>x!==it);await galSave();galList();});
}

/* ---------- 檔案：下載、匯入、STL、分享連結 ---------- */
const fname=it=>(it.name||'part').replace(/[\\/:*?"<>|\s]+/g,'_');
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function saveFile(it){download(new Blob([JSON.stringify(toFile(it))],{type:'application/json'}),fname(it)+'.lathe.json');}
async function importFile(f){
  try{const it=fromFile(JSON.parse(await f.text()));if(await galAdd(it,false)){msg(`已匯入「${it.name}」`,'ok');g3Open(it,false);}}
  catch(e){console.warn(e);msg('這不是車床模擬器的作品檔（.lathe.json），無法匯入。','warn');}
}
function saveStl(it){
  const geo=workGeo(itemST(it),MAT[it.mat],it.kind==='chuck'),p=geo.attributes.position.array,ix=geo.index.array,nt=ix.length/3;
  const dv=new DataView(new ArrayBuffer(84+nt*50)),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),nv=new THREE.Vector3();
  dv.setUint32(80,nt,true);let o=84;
  for(let t=0;t<nt;t++){a.fromArray(p,ix[3*t]*3);b.fromArray(p,ix[3*t+1]*3);c.fromArray(p,ix[3*t+2]*3);
    nv.subVectors(c,b).cross(new THREE.Vector3().subVectors(a,b)).normalize();
    for(const v of [nv,a,b,c]){dv.setFloat32(o,v.x,true);dv.setFloat32(o+4,v.y,true);dv.setFloat32(o+8,v.z,true);o+=12;}o+=2;}
  geo.dispose();
  download(new Blob([dv.buffer],{type:'model/stl'}),fname(it)+'.stl');
}
async function shareLink(it){
  const url=location.href.split('#')[0]+'#part='+await pack(toFile(it));
  if(location.protocol==='file:')msg('目前是從本機檔案開啟的，分享連結只能在這台電腦使用；要分享給別人請用網站版，或改用「下載檔案」。','warn');
  else if(url.length>60000)msg('這個作品的切削紀錄很長，連結可能太長而無法在部分程式中開啟；建議改用「下載檔案」分享。','warn');
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:it.name,url});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(url);msg('分享連結已複製。對方用瀏覽器開啟，就能看到這個作品的 3D 模型和切削過程。','ok');}
  catch(e){prompt(T('複製這個分享連結：'),url);}
}

/* ---------- 3D 檢視與切削重播 ---------- */
let G3=null;
function itemST(it){   // 作品 → workGeo 需要的輪廓物件
  return {dz:it.dz,R0:it.D/2,r:it.r,ri:it.ri,th:it.th,th2:it.th2,kn:it.kn,cut:it.cut,cutIn:it.cutIn,pitch:it.pitch,ph2:it.ph2};
}
function histST(it,k){   // 第 k 刀之後的整支料
  const h=it.h,n=h.n,P=[h.r0.slice(),h.ri0.slice(),new Array(n).fill(0),new Array(n).fill(0)];
  for(const s of h.s.slice(0,k))for(const e of s.d){const i0=e[0];for(let q=0;q<4;q++){const a=e[q+1];for(let j=0;j<a.length&&i0+j<n;j++)P[q][i0+j]=a[j];}}
  const st={dz:it.dz,R0:it.D/2,pitch:it.pitch,ph2:0,r:[],ri:[],th:[],th2:new Array(n).fill(0),kn:P[3],cut:[],cutIn:[]};
  for(let i=0;i<n;i++){st.r[i]=P[0][i]/100;st.ri[i]=P[1][i]/100;st.th[i]=P[2][i]/100;st.cut[i]=P[0][i]<h.r0[i]||P[2][i]>0?1:0;st.cutIn[i]=P[1][i]>h.ri0[i]?1:0;}
  return st;
}
function g3Init(){
  if(G3)return G3;
  const renderer=new THREE.WebGLRenderer({antialias:!GFX.low});
  renderer.setPixelRatio(Math.min(GFX.low?1:2,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.9;
  $('#g3View').appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#dfe5ea');
  scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
  const dl=new THREE.DirectionalLight('#ffffff',1.4);dl.position.set(300,500,600);scene.add(dl);
  const cam=new THREE.PerspectiveCamera(32,1,1,50000),ctl=new OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;
  const grp=new THREE.Group();scene.add(grp);
  G3={renderer,scene,cam,ctl,grp,raf:0,it:null,k:0,mode:'',play:0,dirty:true};
  addEventListener('resize',()=>{if(G3.raf)g3Size();});
  onGfx(low=>{G3.renderer.setPixelRatio(Math.min(low?1:2,devicePixelRatio||1));if(G3.raf)g3Size();});
  return G3;
}
function g3Size(){const el=$('#g3View'),w=el.clientWidth,h=el.clientHeight;G3.renderer.setSize(w,h);G3.cam.aspect=w/Math.max(1,h);G3.cam.updateProjectionMatrix();G3.dirty=true;}
function g3Frame(){
  const box=new THREE.Box3().setFromObject(G3.grp);if(box.isEmpty())return;
  const c=box.getCenter(new THREE.Vector3()),r=box.getSize(new THREE.Vector3()).length()/2;
  const dist=r/Math.sin(THREE.MathUtils.degToRad(G3.cam.fov/2))*1.05;
  G3.cam.position.copy(c).add(new THREE.Vector3(0.25,0.45,1).normalize().multiplyScalar(dist));G3.cam.near=dist/100;G3.cam.far=dist*10;G3.cam.updateProjectionMatrix();
  G3.ctl.target.copy(c);G3.ctl.update();
}
function g3Show(k){
  const it=G3.it,n=it.h?it.h.s.length:0,fin=k>=n;G3.k=k;
  G3.grp.children.slice().forEach(o=>{G3.grp.remove(o);o.traverse(x=>{if(x.geometry)x.geometry.dispose();if(x.material){if(x.material.map)x.material.map.dispose();x.material.dispose();}});});
  const st=fin?itemST(it):histST(it,k),m=MAT[it.mat],held=!fin||it.kind==='chuck';
  const mesh=new THREE.Mesh(workGeo(st,m,held),new THREE.MeshStandardMaterial({vertexColors:true,metalness:0.88,roughness:0.3,side:THREE.DoubleSide}));
  if(R3&&R3.knTex)knurlMeshes(st,m,R3.knTex).forEach(km=>mesh.add(km));
  if(fin)mesh.position.x=it.z0*it.dz;
  G3.grp.add(mesh);G3.dirty=true;
  const mode=fin?'fin':'hist';if(G3.mode!==mode){G3.mode=mode;g3Frame();}
  $('#g3Step').value=k;
  const s=it.h&&it.h.s[k-1];
  $('#g3Lbl').textContent=fin?(it.kind==='piece'?'成品：切下的工件':'成品'):k===0?`原始材料 Ø${it.D} × ${it.L} mm`:`第 ${k} 刀：${OPS[s.o].name}，N ${s.N} rpm，f ${s.f} mm/rev`;
  $('#g3Steps').querySelectorAll('li').forEach((li,i)=>li.classList.toggle('on',i===k));
  const on=$('#g3Steps').querySelector('li.on');if(on)on.scrollIntoView({block:'nearest'});
}
function g3Loop(){
  if(!$('#mGal').classList.contains('on')){G3.raf=0;g3Stop();return;}
  if(G3.ctl.update()||G3.dirty){G3.dirty=false;G3.renderer.render(G3.scene,G3.cam);}   // 畫面沒變化就不重畫
  G3.raf=requestAnimationFrame(g3Loop);
}
function g3Stop(){if(G3&&G3.play){clearInterval(G3.play);G3.play=0;$('#g3Play').textContent='▶ 重播切削過程';}}
function g3Open(it,shared){
  openModal('#mGal');g3Init();g3Stop();
  G3.it=it;G3.mode='';SHARED=shared?it:null;
  const n=it.h?it.h.s.length:0,d=dims(it),mm=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
  $('#g3Name').textContent=it.name;
  $('#g3Add').classList.toggle('hide',!shared);
  $('#g3Rep').classList.toggle('hide',!n);
  $('#g3Step').max=n;
  const rows=[`材料：${MAT[it.mat].name}（原料 Ø${it.D} × ${it.L} mm）`,`全長 ${d.len.toFixed(2)} mm，最大外徑 Ø${d.dia.toFixed(2)} mm`];
  if(d.bore)rows.push(`最小內孔 Ø${d.bore.toFixed(2)} mm`);
  if(d.raMax)rows.push(`外徑表面粗糙度 Ra ${d.raMin.toFixed(1)}～${d.raMax.toFixed(1)} µm`);
  if(n)rows.push(`共 ${n} 刀，切削時間 ${mm(Math.round(it.time))}`);
  $('#g3Info').innerHTML=rows.map(r=>`<span>${esc(r)}</span>`).join('');
  const steps=n?it.h.s:[];
  $('#g3Steps').innerHTML=['<li data-k="0">原始材料</li>',...steps.map((s,i)=>`<li data-k="${i+1}">${esc(`第 ${i+1} 刀：${OPS[s.o].name}，N ${s.N} rpm，f ${s.f} mm/rev`)}</li>`)].join('');
  g3Size();g3Show(n);
  if(!G3.raf)G3.raf=requestAnimationFrame(g3Loop);
}
function g3Toggle(){
  if(G3.play){g3Stop();return;}
  const n=G3.it.h?G3.it.h.s.length:0;if(!n)return;
  let k=G3.k>=n?0:G3.k;g3Show(k);
  $('#g3Play').textContent='❚❚ 暫停';
  G3.play=setInterval(()=>{k++;g3Show(k);if(k>=n)g3Stop();},Math.max(250,Math.min(900,9000/n)));
}

/* ---------- 啟動：綁定按鈕、讀取作品集、開啟分享連結 ---------- */
export function galInit(){
  $('#galKeep').onclick=()=>galKeep('chuck');
  $('#galPiece').onclick=()=>galKeep('piece');
  $('#galImport').onclick=()=>$('#galFile').click();
  $('#galFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f);};
  $('#galList').onclick=e=>{if(e.target.id==='galBad'){download(new Blob([JSON.stringify(BAD)],{type:'application/json'}),'lathe-gallery-unreadable.json');return;}const b=e.target.closest('[data-a]'),el=e.target.closest('.galit');if(!b||!el)return;const it=GAL.find(x=>x.id===el.dataset.id);if(it)galAct(b.dataset.a,it);};
  $('#g3Step').oninput=e=>{g3Stop();g3Show(+e.target.value);};
  $('#g3Steps').onclick=e=>{const li=e.target.closest('li');if(li){g3Stop();g3Show(+li.dataset.k);}};
  $('#g3Play').onclick=g3Toggle;
  $('#g3File').onclick=()=>saveFile(G3.it);
  $('#g3Stl').onclick=()=>saveStl(G3.it);
  $('#g3Share').onclick=()=>shareLink(G3.it);
  $('#g3Add').onclick=async()=>{if(SHARED&&await galAdd(SHARED,false)){msg(`已把「${SHARED.name}」加入作品集`,'ok');$('#g3Add').classList.add('hide');SHARED=null;}};
  galStatus();READY=galLoad();
  const m=location.hash.match(/^#part=([\w-]+)/);
  if(m){history.replaceState(null,'',location.pathname+location.search);
    unpack(m[1]).then(o=>{const it=fromFile(o);it.name=it.name||T('分享的作品');g3Open(it,true);msg('這是別人分享的作品：可以旋轉觀看、重播切削過程，或加入你的作品集。','info');})
      .catch(e=>{console.warn(e);msg('分享連結已損壞或不完整，無法開啟作品。','warn');});}
}
