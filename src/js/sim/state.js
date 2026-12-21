/**
 * Machine state shared by the whole simulator, and backlash settings.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
/* ---------- 狀態 ---------- */
export const S={rpm:0,remAcc:0,cutRate:0,cutLoad:0,dro:{x0:0,z0:0,inc:false,diam:true,inch:false},power:false,keyIn:true,guard:false,light:true,coolant:false,spindle:0,estop:false,labels:false,tail:false,
  op:'turn',mat:'s45c',toolMat:'carb',N:450,f:0.2,a:2,D:50,L:100,nose:0.8,pitch:1.5,taper:5,sim:5,
  tx:0,tz:0,autoFeed:0,halfNut:false,prog:null,running:false,angle:0,cutTime:0,passes:0,
  chips:[],cool:[],falling:null,chipAcc:0,lastCut:0,view:'sim',info:null,
  cu:0,blk:1,gap:{z:0,x:0,c:0},rev:0,ls:0,hnWait:false,hnA:0,hnPsi:0,blTip:0,
  meas:0,xDir:0,xFlips:0,dd:10,dp:20,rd:10,ch:1,park:{z:0,x:0},qh:0,tsz:0,dclr:0,dIn:false,walk:false,ralw:NaN,ppe:false,lesson:false,grip:100,rear:0,pol:'holder',chipT:20};   // dd 鑽頭直徑、dp 鑽孔／鉸孔深度、rd 鉸刀直徑、ch 倒角 C；xDir／xFlips 橫向手輪最後的方向與換向次數（教學課程用）；ppe 本次瀏覽已完成開機前個人防護檢查；lesson 教學課程進行中；grip 夾緊程度 %（grip.js）；rear 棒料從主軸後方伸出的長度 mm（whirl.js）；pol 砂布的拿法（holder 夾具、hand 徒手）；chipT 最近一次切屑的溫度 °C（particles.js）；其餘見 tailstock.js
/* 背隙（mm，滑台座標；x 為半徑值）、導螺桿螺距 */
export const BL={z:0.15,x:0.05,c:0.04}, LS=6;
export const blOf=ax=>BL[ax]*S.blk;
