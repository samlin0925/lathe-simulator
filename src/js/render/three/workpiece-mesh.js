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
/* ---------- 工件幾何（旋轉體）---------- */
export function buildWork(){
  const m=MAT[S.mat],geo=workGeo(ST,m,true);
  if(R3.workMesh){R3.workG.remove(R3.workMesh);R3.workMesh.geometry.dispose();}
  const mesh=new THREE.Mesh(geo,R3.workMat);mesh.castShadow=true;mesh.receiveShadow=true;R3.workG.add(mesh);R3.workMesh=mesh;
  // 壓花
  R3.knMeshes.forEach(k=>{R3.workG.remove(k);k.geometry.dispose();});R3.knMeshes=[];
  for(const km of knurlMeshes(ST,m,R3.knTex)){R3.workG.add(km);R3.knMeshes.push(km);}
  ST.dirty=false;R3.lastBuild=performance.now();
}
/* 旋轉體幾何：st 是工件輪廓（ST 或作品集的紀錄），held＝夾在夾頭上（第 0 片往夾頭內延伸 40 mm） */
export function workGeo(st,m,held){
  const dz=st.dz;
  const hasTh=st.th.some(v=>v>0)||st.th2.some(v=>v>0),SEG=hasTh?128:72;
  const cs=new Float32Array(SEG),sn=new Float32Array(SEG);for(let j=0;j<SEG;j++){const a=j/SEG*2*PI;cs[j]=Math.cos(a);sn[j]=Math.sin(a);}
  const cRaw=new THREE.Color(m.raw),cCut=new THREE.Color(m.cut),cIn=new THREE.Color(m.cut).multiplyScalar(0.8);
  const pos=[],col=[],idx=[];
  const strip=pts=>{
    if(pts.length<2)return;
    // 簡化：去除無變化的中間點
    const q=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];
      if(b.th>0||a.th>0||c.th>0||b.th2>0||a.th2>0||c.th2>0||b.raw!==a.raw||b.raw!==c.raw||b.c!==a.c||b.c!==c.c||Math.abs((b.r-a.r)-(c.r-b.r))>1e-4||Math.abs(b.x-a.x-(c.x-b.x))>1e-4) q.push(b);
      else if(b.raw&&Math.floor(b.x/4)!==Math.floor(a.x/4)) q.push(b);}
    q.push(pts[pts.length-1]);
    const base=pos.length/3;
    for(const p of q){for(let j=0;j<SEG;j++){let r=p.r;
        if(p.th>0||p.th2>0){const u0=p.x/st.pitch-j/SEG,u=frac(u0);let g=(p.th||0)*(1-Math.abs(2*u-1));
          if(p.th2>0){const v=frac(u0+st.ph2);g=Math.max(g,p.th2*(1-Math.abs(2*v-1)));}r-=g;}
        pos.push(p.x,r*cs[j],r*sn[j]);
        const k=p.raw?0.8+0.25*hash(j>>2,Math.floor(p.x/4)):1;col.push(p.c.r*k,p.c.g*k,p.c.b*k);}}
    for(let k=0;k<q.length-1;k++)for(let j=0;j<SEG;j++){const a=base+k*SEG+j,b=base+k*SEG+(j+1)%SEG,c=a+SEG,d=b+SEG;idx.push(a,b,c,b,d,c);}
  };
  const runsR=runs(st.r,i=>st.r[i]>0);
  for(const [a,b] of runsR){
    const x0=held&&a===0?-40:a*dz, riL=st.ri[a], rL=held&&a===0?st.R0:st.r[a];
    strip([{x:x0,r:riL,c:cRaw,raw:true},{x:x0,r:rL,c:cRaw,raw:true}]);
    // 外徑
    const O=[];if(held&&a===0)O.push({x:-40,r:st.R0,c:cRaw,raw:true,th:0});
    for(let i=a;i<=b;i++){const cut=st.cut[i];O.push({x:i*dz,r:st.r[i],c:cut?cCut:cRaw,raw:!cut,th:st.th[i],th2:st.th2[i]});}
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
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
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
export function spawn3D(n,x,z){
  const inside=toolType()==='bore'||isTailOp(),curl=MAT[S.mat].curl;
  for(let k=0;k<n;k++){
    if(R3.chips.length>=900) R3.chips.shift();
    R3.chips.push({p:new THREE.Vector3(z+(inside?2:1),inside?0:3,x+(inside?0:1)),
      v:inside?new THREE.Vector3(250+Math.random()*250,(Math.random()-.3)*80,(Math.random()-.5)*60):new THREE.Vector3((Math.random()-.4)*160,120+Math.random()*260,180+Math.random()*320),
      r:new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6),w:new THREE.Vector3(Math.random()*20,Math.random()*20,Math.random()*20),rest:false,curl,s:0.7+Math.random()*0.9});
  }
}
export function step3D(dt){
  if(!R3)return;
  // 切屑
  const g=-9800,floorY=-408;
  let nc=0,nb=0;const D=R3.dummy;
  for(const c of R3.chips){
    if(!c.rest){c.v.y+=g*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;
      if(c.p.y<floorY&&c.p.x>-35&&c.p.x<465&&c.p.z>-195&&c.p.z<235){c.p.y=floorY;c.rest=true;}
      else if(c.p.y<-990){c.p.y=-990;c.rest=true;}}
    D.position.copy(c.p);D.rotation.copy(c.r);D.scale.setScalar(c.s);D.updateMatrix();
    if(c.curl){if(nc<900)R3.chipsC.setMatrixAt(nc++,D.matrix);}else{if(nb<900)R3.chipsB.setMatrixAt(nb++,D.matrix);}
  }
  R3.chipsC.count=nc;R3.chipsB.count=nb;R3.chipsC.instanceMatrix.needsUpdate=true;R3.chipsB.instanceMatrix.needsUpdate=true;
  // 切削液
  const arr=R3.coolGeo.attributes.position.array;
  if(S.coolant&&S.power&&!S.estop&&R3.nozzleLocal){
    const nzW=R3.crossG.localToWorld(R3.nozzleLocal.clone());const tip=new THREE.Vector3(S.tz+1,2,S.tx+1);
    const dir=tip.clone().sub(nzW).normalize();
    for(let k=0;k<6;k++){if(R3.cool.length>=500)R3.cool.shift();R3.cool.push({p:nzW.clone().add(new THREE.Vector3((Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2)),v:dir.clone().multiplyScalar(700+Math.random()*150)});}
  }
  for(const p of R3.cool){p.v.y+=g*0.35*dt;p.p.addScaledVector(p.v,dt);
    if(p.p.distanceTo(new THREE.Vector3(S.tz,0,S.tx))<10){p.v.set((Math.random()-.5)*200,-50,120+Math.random()*100);} }
  R3.cool=R3.cool.filter(p=>p.p.y>-410);
  for(let i=0;i<500;i++){const p=R3.cool[i];if(p){arr[i*3]=p.p.x;arr[i*3+1]=p.p.y;arr[i*3+2]=p.p.z;}else{arr[i*3+1]=-5000;}}
  R3.coolGeo.attributes.position.needsUpdate=true;
  // 切下的工件
  for(const p of R3.pieces){if(p.rest)continue;p.v.y+=g*dt;p.mesh.position.addScaledVector(p.v,dt);p.mesh.rotation.z+=dt*0.6;
    if(p.mesh.position.y<-408+p.R){p.mesh.position.y=-408+p.R;p.rest=true;}}
}
export function sync3D(){
  const g=geom(),M=R3.M;
  if(ST.dirty&&performance.now()-R3.lastBuild>70) buildWork();
  buildTool();
  R3.chuckG.rotation.x=-S.angle;
  if(FJ.on)R3.workG.position.set(0,FJ.e[0],FJ.e[1]);else R3.workG.position.set(0,0,0);   // 四爪夾頭沒找正時工件偏心（跟著夾頭轉，看得到偏擺）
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
  if(tl){const k=S.op+'|'+S.dd+'|'+S.rd;if(R3.drillKey!==k){R3.drillKey=k;buildDrill();}
    R3.drillG.position.x=S.tz-g.tsZ;R3.twheel.rotation.z=-(hwPos('z')/TW)*2*PI;}
  // 燈
  R3.bulb.material.emissiveIntensity=S.light?2.5:0;R3.spot.intensity=S.light?3.5e4:0;R3.spot.target.position.set(S.tz,0,S.tx);
  R3.scene.background.set(S.light?'#cdd5db':'#9aa3aa');
  drawDRO();
  R3.chipMat.color.set(MAT[S.mat].chip);
  if(R3.follow){const d=new THREE.Vector3(S.tz,0,S.tx).sub(R3.ctl.target).multiplyScalar(0.15);R3.ctl.target.add(d);R3.cam.position.add(d);}
}
