/**
 * 3D workpiece (lathe geometry), dropped parts, chips and per-frame sync.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
import * as THREE from 'three';
import {PI} from '../../core/math.js';
import {FEEDS,MAT,SPEEDS} from '../../data/catalog.js';
import {S} from '../../sim/state.js';
import {ST,toolType} from '../../sim/workpiece.js';
import {compDir,hwPos} from '../../sim/compound.js';
import {frac,tdM,tdTurn} from '../../sim/thread-dial.js';
import {geom} from '../../sim/geometry.js';
import {runs} from '../detail/canvas2d.js';
import {hash,tdTex} from './builders.js';
import {R3,buildDrill,buildTool,toolTipLocal} from './machine.js';
import {TW,isTailOp,tailTool} from '../../sim/tailstock.js';
import {drawDRO} from '../../ui/dro.js';
import {FJ} from '../../sim/fourjaw.js';
import {GFX} from './quality.js';
import {syncExtras} from './extras.js';
import {ACC} from '../../sim/accident.js';
import {WEAR,wearOn} from '../../sim/toolwear.js';
import {chipCol} from '../../sim/particles.js';
import {TC} from '../../sim/centre.js';
/* ---------- 工件幾何（旋轉體）---------- */
export function buildWork(){
  const m=MAT[S.mat],geo=workGeo(ST,m,true,GFX.low);
  if(ST.bent){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);if(x>0)p.setY(i,p.getY(i)+ST.bent*x*x);}geo.computeVertexNormals();}   // 被車刀推彎的工件：懸臂彎曲
  if(R3.workMesh){R3.workG.remove(R3.workMesh);R3.workMesh.geometry.dispose();}
  const mesh=new THREE.Mesh(geo,R3.workMat);mesh.castShadow=true;mesh.receiveShadow=true;R3.workG.add(mesh);R3.workMesh=mesh;
  // 壓花
  R3.knMeshes.forEach(k=>{R3.workG.remove(k);k.geometry.dispose();});R3.knMeshes=[];
  for(const km of knurlMeshes(ST,m,R3.knTex)){R3.workG.add(km);R3.knMeshes.push(km);}
  ST.dirty=false;R3.lastBuild=performance.now();
}
/* 建網格用的暫存緩衝區：重複使用，切削時每次重建不必重新配置大陣列 */
let PB=new Float32Array(1<<16),CB=new Float32Array(1<<16),IB=new Uint32Array(1<<17);
function grow(a,n){if(a.length>=n)return a;let L=a.length;while(L<n)L*=2;const b=new a.constructor(L);b.set(a);return b;}
/* 旋轉體幾何：st 是工件輪廓（ST 或作品集的紀錄），held＝夾在夾頭上（第 0 片往夾頭內延伸 40 mm），low＝低畫質（圓周分段較少） */
export function workGeo(st,m,held,low=false){
  const dz=st.dz;
  const hasTh=st.th.some(v=>v>0)||st.th2.some(v=>v>0),SEG=hasTh?(low?96:128):(low?48:72);
  const cs=new Float32Array(SEG),sn=new Float32Array(SEG);for(let j=0;j<SEG;j++){const a=j/SEG*2*PI;cs[j]=Math.cos(a);sn[j]=Math.sin(a);}
  const cRaw=new THREE.Color(m.raw),cCut=new THREE.Color(m.cut),cIn=new THREE.Color(m.cut).multiplyScalar(0.8);
  let np=0,ni=0;
  const strip=pts=>{
    if(pts.length<2)return;
    // 簡化：去除無變化的中間點
    const q=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];
      if(b.cm>0&&(b.cm!==a.cm||b.cm!==c.cm||i%4===0)) q.push(b);   // 振紋：每 1 mm 留一點，才畫得出波紋
      else if(b.th>0||a.th>0||c.th>0||b.th2>0||a.th2>0||c.th2>0||b.raw!==a.raw||b.raw!==c.raw||b.c!==a.c||b.c!==c.c||Math.abs((b.r-a.r)-(c.r-b.r))>1e-4||Math.abs(b.x-a.x-(c.x-b.x))>1e-4) q.push(b);
      else if(b.raw&&Math.floor(b.x/4)!==Math.floor(a.x/4)) q.push(b);}
    q.push(pts[pts.length-1]);
    const base=np/3;
    PB=grow(PB,np+q.length*SEG*3);CB=grow(CB,np+q.length*SEG*3);IB=grow(IB,ni+(q.length-1)*SEG*6);
    for(const p of q){const cm=p.cm||0,nw=cm?Math.max(8,Math.min(SEG>>2,Math.round(p.r*0.9))):0;
      for(let j=0;j<SEG;j++){let r=p.r;
        if(p.th>0||p.th2>0){const u0=p.x/st.pitch-j/SEG,u=frac(u0);let g=(p.th||0)*(1-Math.abs(2*u-1));
          if(p.th2>0){const v=frac(u0+st.ph2);g=Math.max(g,p.th2*(1-Math.abs(2*v-1)));}r-=g;}
        let k=p.raw?0.8+0.25*hash(j>>2,Math.floor(p.x/4)):1;
        if(cm){const w=Math.sin(2*PI*(nw*j/SEG-p.x/9));r+=0.05*cm*w;k*=1-0.22*cm*(1+w);}   // 振紋：沿圓周的小波浪，斜斜地排列（起伏放大過，只供辨認）
        PB[np]=p.x;PB[np+1]=r*cs[j];PB[np+2]=r*sn[j];CB[np]=p.c.r*k;CB[np+1]=p.c.g*k;CB[np+2]=p.c.b*k;np+=3;}}
    for(let k=0;k<q.length-1;k++)for(let j=0;j<SEG;j++){const a=base+k*SEG+j,b=base+k*SEG+(j+1)%SEG,c=a+SEG,d=b+SEG;
      IB[ni]=a;IB[ni+1]=b;IB[ni+2]=c;IB[ni+3]=b;IB[ni+4]=d;IB[ni+5]=c;ni+=6;}
  };
  const runsR=runs(st.r,i=>st.r[i]>0);
  for(const [a,b] of runsR){
    const x0=held&&a===0?-40:a*dz, riL=st.ri[a], rL=held&&a===0?st.R0:st.r[a];
    strip([{x:x0,r:riL,c:cRaw,raw:true},{x:x0,r:rL,c:cRaw,raw:true}]);
    // 外徑
    const O=[];if(held&&a===0)O.push({x:-40,r:st.R0,c:cRaw,raw:true,th:0});
    for(let i=a;i<=b;i++){const cut=st.cut[i];O.push({x:i*dz,r:st.r[i],c:cut?cCut:cRaw,raw:!cut,th:st.th[i],th2:st.th2[i],cm:st.cm?st.cm[i]:0});}
    let cur=[O[0]];
    for(let i=1;i<O.length;i++){const p=O[i-1],q=O[i];
      if(Math.abs(q.r-p.r)>0.09&&q.x-p.x<=dz+1e-6){const xm=(p.x+q.x)/2;cur.push({x:xm,r:p.r,c:p.c,raw:p.raw,th:p.th,th2:p.th2});strip(cur);
        strip([{x:xm,r:p.r,c:cCut},{x:xm,r:q.r,c:cCut}]);cur=[{x:xm,r:q.r,c:q.c,raw:q.raw,th:q.th,th2:q.th2},q];}
      else cur.push(q);}
    strip(cur);
    // 端面
    const xe=b*dz+dz*0.5;cur[cur.length-1]=Object.assign({},cur[cur.length-1]);
    const ec=st.cut[b]?cCut:cRaw;
    strip([{x:b*dz,r:st.r[b],c:ec,th:0},{x:b*dz,r:st.ri[b],c:ec,th:0}]);
    // 內孔
    let anyIn=false;for(let i=a;i<=b;i++)if(st.ri[i]>0){anyIn=true;break;}
    if(anyIn){const I=[];for(let i=b;i>=a;i--)I.push({x:i*dz,r:st.ri[i],c:st.cutIn[i]?cCut:cIn,th:0});if(held&&a===0)I.push({x:-40,r:st.ri[0],c:cIn,th:0});
      let cu=[I[0]];for(let i=1;i<I.length;i++){const p=I[i-1],q=I[i];
        if(Math.abs(q.r-p.r)>0.09&&p.x-q.x<=dz+1e-6){const xm=(p.x+q.x)/2;cu.push({x:xm,r:p.r,c:p.c,th:0});strip(cu);strip([{x:xm,r:p.r,c:cCut},{x:xm,r:q.r,c:cCut}]);cu=[{x:xm,r:q.r,c:q.c,th:0},q];}
        else cu.push(q);}
      strip(cu);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(PB.slice(0,np),3));geo.setAttribute('color',new THREE.BufferAttribute(CB.slice(0,np),3));
  geo.setIndex(new THREE.BufferAttribute(np/3<65536?new Uint16Array(IB.subarray(0,ni)):IB.slice(0,ni),1));geo.computeVertexNormals();
  return geo;
}
export function knurlMeshes(st,m,knTex){
  const dz=st.dz,out=[];
  for(const [a,b] of runs(st.kn,i=>st.kn[i]&&st.r[i]>0)){let r=0;for(let i=a;i<=b;i++)r=Math.max(r,st.r[i]);const L=(b-a+1)*dz;
    const t=knTex.clone();t.needsUpdate=true;t.repeat.set(2*PI*r/1.6,L/1.6);
    const g=new THREE.CylinderGeometry(r+0.05,r+0.05,L,96,1,true);g.rotateZ(-PI/2);
    const km=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,metalness:0.85,roughness:0.35,color:m.cut}));km.position.x=a*dz+L/2;out.push(km);}
  return out;
}
export function dropPiece3D(piece){
  const dz=ST.dz,pts=[];let n=0;for(let i=0;i<piece.r.length;i++)if(piece.r[i]>0)n=i;
  const rin=i=>Math.max(0.01,(piece.ri&&piece.ri[i])||0);
  pts.push(new THREE.Vector2(rin(0),0));
  for(let i=0;i<=n;i++){const th=piece.th[i]||0;
    if(th>0){for(let j=0;j<4;j++){const x=(i+j/4)*dz,u=((x/piece.pitch)%1+1)%1;pts.push(new THREE.Vector2(Math.max(0.01,piece.r[i]-th*(1-Math.abs(2*u-1))),x));}}
    else pts.push(new THREE.Vector2(Math.max(0.01,piece.r[i]),i*dz));}
  pts.push(new THREE.Vector2(rin(n),n*dz));
  if(piece.ri&&piece.ri.some(v=>v>0)){for(let i=n;i>=0;i--)pts.push(new THREE.Vector2(rin(i),i*dz));}
  const g=new THREE.LatheGeometry(pts,64);g.rotateZ(-PI/2);
  const m=MAT[S.mat];const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:m.cut,metalness:0.9,roughness:0.28}));mesh.castShadow=true;
  for(const [a,b] of runs(piece.kn,i=>piece.kn[i]&&piece.r[i]>0)){let rr=0;for(let i=a;i<=b;i++)rr=Math.max(rr,piece.r[i]);const L=(b-a+1)*dz;
    const t=R3.knTex.clone();t.needsUpdate=true;t.repeat.set(2*PI*rr/1.6,L/1.6);const kg=new THREE.CylinderGeometry(rr+0.05,rr+0.05,L,96,1,true);kg.rotateZ(-PI/2);
    const km=new THREE.Mesh(kg,new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,metalness:0.85,roughness:0.35,color:m.cut}));km.position.x=a*dz+L/2;mesh.add(km);}
  mesh.position.set(piece.z0,0,0);R3.pieceGroup.add(mesh);
  const R=Math.max(...piece.r);
  R3.pieces.push({mesh,v:new THREE.Vector3(40,60,620),w:3,R,rest:false});
  while(R3.pieces.length>4){const p=R3.pieces.shift();R3.pieceGroup.remove(p.mesh);}
}
const CHIPC=new Map();   // 切屑顏色 → THREE.Color
export function spawn3D(n,x,z){
  const inside=toolType()==='bore'||isTailOp(),curl=MAT[S.mat].curl;
  const css=chipCol(S.chipT);let col=CHIPC.get(css);if(!col){if(CHIPC.size>200)CHIPC.clear();CHIPC.set(css,col=new THREE.Color(css));}
  for(let k=0;k<n;k++){
    if(R3.chips.length>=900) R3.chips.shift();
    R3.chips.push({p:new THREE.Vector3(z+(inside?2:1),inside?0:3,x+(inside?0:1)),
      v:inside?new THREE.Vector3(250+Math.random()*250,(Math.random()-.3)*80,(Math.random()-.5)*60):new THREE.Vector3((Math.random()-.4)*160,120+Math.random()*260,180+Math.random()*320),
      r:new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6),w:new THREE.Vector3(Math.random()*20,Math.random()*20,Math.random()*20),rest:false,curl,col,s:0.7+Math.random()*0.9});
  }
}
const _tip=new THREE.Vector3(),_hit=new THREE.Vector3(),_dir=new THREE.Vector3(),_nz=new THREE.Vector3(),COOLPOOL=[];
let chipArr=null,chipN=-1,chip0=null,coolShown=-1;
export function step3D(dt){
  if(!R3)return;
  // 切屑：只重算還在飛的切屑；落地的沿用上次的矩陣。沒有變化就不重新上傳給 GPU
  const g=-9800,floorY=-408;
  let nc=0,nb=0,moved=false;const D=R3.dummy,CH=R3.chips;
  if(CH!==chipArr||CH.length!==chipN||CH[0]!==chip0){chipArr=CH;chipN=CH.length;chip0=CH[0];moved=true;}
  for(const c of CH){
    if(!c.rest||!c.m){
      if(!c.rest){c.v.y+=g*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;
        if(c.p.y<floorY&&c.p.x>-35&&c.p.x<465&&c.p.z>-195&&c.p.z<235){c.p.y=floorY;c.rest=true;}
        else if(c.p.y<-990){c.p.y=-990;c.rest=true;}}
      D.position.copy(c.p);D.rotation.copy(c.r);D.scale.setScalar(c.s);D.updateMatrix();
      (c.m||(c.m=new THREE.Matrix4())).copy(D.matrix);moved=true;}
  }
  if(moved){
    for(const c of CH){if(c.curl){if(nc<900){R3.chipsC.setColorAt(nc,c.col);R3.chipsC.setMatrixAt(nc++,c.m);}}else{if(nb<900){R3.chipsB.setColorAt(nb,c.col);R3.chipsB.setMatrixAt(nb++,c.m);}}}
    R3.chipsC.count=nc;R3.chipsB.count=nb;R3.chipsC.instanceMatrix.needsUpdate=true;R3.chipsB.instanceMatrix.needsUpdate=true;
    for(const o of [R3.chipsC,R3.chipsB])if(o.instanceColor)o.instanceColor.needsUpdate=true;}
  // 切削液：粒子物件重複使用（避免每格產生大量暫時物件，手機上會造成卡頓）
  const C=R3.cool;
  if(S.coolant&&S.power&&!S.estop&&R3.nozzleLocal){
    const nzW=R3.crossG.localToWorld(_nz.copy(R3.nozzleLocal));_tip.set(S.tz+1,2,S.tx+1);
    _dir.copy(_tip).sub(nzW).normalize();
    for(let k=0;k<6;k++){if(C.length>=500)COOLPOOL.push(C.shift());
      const p=COOLPOOL.pop()||{p:new THREE.Vector3(),v:new THREE.Vector3()};
      p.p.set(nzW.x+(Math.random()-.5)*2,nzW.y+(Math.random()-.5)*2,nzW.z+(Math.random()-.5)*2);p.v.copy(_dir).multiplyScalar(700+Math.random()*150);C.push(p);}
  }
  _hit.set(S.tz,0,S.tx);
  let n=0;
  for(let i=0;i<C.length;i++){const p=C[i];p.v.y+=g*0.35*dt;p.p.addScaledVector(p.v,dt);
    if(p.p.distanceToSquared(_hit)<100){p.v.set((Math.random()-.5)*200,-50,120+Math.random()*100);}
    if(p.p.y>-410)C[n++]=p;else COOLPOOL.push(p);}
  C.length=n;
  if(n||coolShown){const arr=R3.coolGeo.attributes.position.array;
    for(let i=0;i<500;i++){const p=C[i];if(p){arr[i*3]=p.p.x;arr[i*3+1]=p.p.y;arr[i*3+2]=p.p.z;}else{arr[i*3+1]=-5000;}}
    R3.coolGeo.attributes.position.needsUpdate=true;coolShown=n;}
  // 切下的工件
  for(const p of R3.pieces){if(p.rest)continue;p.v.y+=g*dt;p.mesh.position.addScaledVector(p.v,dt);p.mesh.rotation.z+=dt*0.6;
    if(p.mesh.position.y<-408+p.R){p.mesh.position.y=-408+p.R;p.rest=true;}}
}
export function sync3D(){
  const g=geom(),M=R3.M;
  if(ST.dirty&&performance.now()-R3.lastBuild>(GFX.low?180:70)) buildWork();   // 切削時重建工件網格的間隔（低畫質較長）
  buildTool();
  R3.chuckG.rotation.x=-S.angle;
  if(FJ.on)R3.workG.position.set(0,FJ.e[0],FJ.e[1]);else R3.workG.position.set(0,0,0);   // 四爪夾頭沒找正時工件偏心（跟著夾頭轉，看得到偏擺）
  syncExtras();
  R3.keyG.visible=S.keyIn;R3.keyG.children[0].rotation.y=S.grip/100*PI*1.5;   // 鎖得越緊，T 形把手轉得越多
  R3.guardG.rotation.x=S.guard?0:-1.9;
  R3.carG.position.x=g.az;
  R3.crossG.position.z=-g.ay;
  const t=toolTipLocal();R3.toolG.position.copy(t);
  const cd=compDir();R3.compG.rotation.y=cd.rot;
  R3.compG.position.set(0,0,0);R3.postG.position.set(S.cu*cd.uz,0,S.cu*cd.ux);R3.hoseG.position.copy(R3.postG.position);
  const tl=isTailOp();   // 鑽孔時往復台停在 S.park，縱向／橫向手輪不動
  R3.aw.rotation.z=-((tl?S.park.z:hwPos('z'))/25)*2*PI;R3.awDial.rotation.z=R3.aw.rotation.z;
  R3.cw.rotation.z=((tl?S.park.x:hwPos('x'))/2.5)*2*PI;R3.cwDial.rotation.z=R3.cw.rotation.z;
  R3.cmw.rotation.z=-(hwPos('c')/2.5)*2*PI;R3.cmDial.rotation.z=R3.cmw.rotation.z;
  R3.afPiv.rotation.y=S.autoFeed===1?-0.45:S.autoFeed===2?0.45:0;
  R3.hnPiv.rotation.x=S.halfNut?-0.5:S.hnWait?-0.22:0;
  R3.spPiv.rotation.x=S.spindle*0.45;
  const si=SPEEDS.indexOf(S.N);R3.spL1a.rotation.z=(Math.floor(si/3)-1)*0.7;R3.spL2a.rotation.z=(si%3-1)*0.7;
  const fi=FEEDS.indexOf(S.f);R3.fbL.rotation.z=(Math.floor(fi/3)-1)*0.7;R3.fbL2.rotation.z=(fi%3-1)*0.7;
  if(Math.abs(S.rpm)>0.5){R3.frod.rotation.x=-S.angle*0.5;R3.crod.rotation.x=0;R3.lscrew.rotation.x=-S.angle*0.5;}
  {const m=tdM();if(R3.tdM!==m){R3.tdM=m;R3.tdFace.material.map.dispose();R3.tdFace.material.map=tdTex(m);R3.tdFace.material.needsUpdate=true;}
   R3.tdFace.rotation.z=-tdTurn()*2*PI;}
  R3.pwr.rotation.z=S.power?-PI/2:0;R3.led.material.emissiveIntensity=S.power&&!S.estop?2:0;
  R3.csh.parent.rotation.z=S.coolant?-0.8:0.8;R3.lsh.parent.rotation.z=S.light?-0.8:0.8;
  R3.esb.position.z=S.estop?14:19;
  // 尾座
  const L0=ST.L0;R3.tailG.position.x=g.tsZ;
  const qx0=tl?(S.tz+tailTool().TL-g.tsZ):S.tail?(L0+40-g.tsZ):(-8);   // 套筒前端（尾座座標）
  if(R3.qx0!==qx0){R3.qx0=qx0;R3.quill.scale.x=(40-qx0)/40;R3.quill.position.x=(qx0+40)/2;}
  R3.centerG.visible=!tl;R3.centerG.position.x=S.tail?(L0-g.tsZ):(qx0-40);
  R3.drillG.visible=tl;
  if(tl){const k=S.op+'|'+S.dd+'|'+S.rd+'|'+ACC.dBroken;if(R3.drillKey!==k){R3.drillKey=k;buildDrill();}
    R3.drillG.position.x=S.tz-g.tsZ;R3.twheel.rotation.z=-(hwPos('z')/TW)*2*PI;}
  else R3.twheel.rotation.z=TC.wa;   // 頂心模式：手輪轉到哪就停在哪（centre.js centreWheel）
  // 燈
  R3.bulb.material.emissiveIntensity=S.light?2.5:0;R3.spot.intensity=S.light?3.5e4:0;R3.spot.target.position.set(S.tz,0,S.tx);
  R3.scene.background.set(S.light?'#cdd5db':'#9aa3aa');
  drawDRO();
  {const m=S.toolMat==='carb'?M.insert:M.hss;m.emissive.set('#ff3c00');m.emissiveIntensity=wearOn()&&!ACC.broken?Math.max(0,WEAR.heat-0.65)*3:0;}   // 刀尖過熱：燒紅
  R3.chipMat.color.set(chipCol(S.chipT));   // 纏在一起的長切屑：顏色跟著最近一次切削的溫度
  if(R3.follow){const d=new THREE.Vector3(S.tz,0,S.tx).sub(R3.ctl.target).multiplyScalar(0.15);R3.ctl.target.add(d);R3.cam.position.add(d);}
}
