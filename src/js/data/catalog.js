/**
 * Materials, operations, speeds, feeds, pitches and machine constants.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
/* ---------- 資料 ---------- */
/* rho：密度 g/cm³（夾持力計算工件質量與慣量用）；E：彈性模數 GPa（hazard.js 計算工件被推彎多少）；c 比熱 J/(kg·K)、al 熱膨脹係數 10⁻⁶/K、k 熱傳導率 W/(m·K)（thermal.js 計算工件受熱）；bue：切削速度太低時積屑刃讓表面變粗的倍數（預設 1.5）；
   hard：熱處理硬化鋼，高速鋼刀一切就崩刃，碳化物也只能低速輕切（實務上用 CBN 刀片） */
export const MAT={
  s20c:{raw:'#4a4743',cut:'#d5d9dd',name:'低碳鋼 S20C',kc:2000,vc:{hss:30,carb:150},c1:'#7d858d',c2:'#c3c9cf',chip:'#8e959c',rho:7.85,c:486,al:11.7,k:50,E:205,curl:true},
  s45c:{raw:'#3d3b39',cut:'#cdd2d7',name:'中碳鋼 S45C',kc:2300,vc:{hss:25,carb:120},c1:'#6f7880',c2:'#b8bfc6',chip:'#858c93',rho:7.85,c:486,al:11.7,k:48,E:205,curl:true},
  sus304:{raw:'#9ba0a3',cut:'#e1e4e7',name:'不鏽鋼 SUS304',kc:2600,vc:{hss:15,carb:90},c1:'#8b9298',c2:'#d4d8dc',chip:'#a7adb2',rho:7.93,c:500,al:17.3,k:16,E:193,curl:true},
  al6061:{raw:'#b4b9be',cut:'#eef1f4',name:'鋁合金 6061',kc:800,vc:{hss:90,carb:400},c1:'#a3abb2',c2:'#e9edf0',chip:'#c9d0d6',rho:2.7,c:896,al:23.4,k:167,E:69,curl:true},
  c3604:{raw:'#a3843d',cut:'#efcd70',name:'快削黃銅 C3604',kc:1000,vc:{hss:60,carb:250},c1:'#a8873a',c2:'#ecd58c',chip:'#d4b25a',rho:8.5,c:380,al:20.5,k:120,E:100,curl:false},
  fc250:{raw:'#3a3b3c',cut:'#9a9fa4',name:'灰鑄鐵 FC250',kc:1200,vc:{hss:20,carb:100},c1:'#4f555a',c2:'#8f969c',chip:'#5c6267',rho:7.2,c:460,al:11,k:50,E:110,curl:false},
  c1100:{raw:'#8c4f33',cut:'#eda57c',name:'純銅 C1100',kc:1100,vc:{hss:40,carb:200},c1:'#a8603d',c2:'#f0b48e',chip:'#cf7a4e',rho:8.94,c:385,al:17,k:390,E:115,curl:true,bue:1.8},
  hrc58:{raw:'#2b2e33',cut:'#c2c7cc',name:'熱處理鋼 58 HRC',kc:3500,vc:{hss:5,carb:40},c1:'#5d646b',c2:'#aeb5bb',chip:'#4b5068',rho:7.85,c:460,al:11.5,k:35,E:205,curl:false,hard:true}
};
/* R 成型刀的刀刃半徑（mm）：刀寬 2·RT，刀尖（DRO 的 X）是圓弧最低點，Z 是刀寬中心 */
export const RT=3;
/* 砂布拋光：砂布寬度的一半（mm），刀尖的 Z 是砂布中心；EMERY_RA：拋光能達到的最低粗糙度 µm */
export const EMERY=10,EMERY_RA=0.4;
export const OPS={
  turn:{name:'外徑車削',tool:'turn',tn:'外徑車刀',desc:'車刀沿工件軸向往主軸頭方向縱向進給，使外徑變小。每按一次「開始切削」車一刀，直徑減少 2a。'},
  face:{name:'端面車削',tool:'turn',tn:'外徑車刀',desc:'車刀在端面以橫向進給由外往中心切削，使端面平整並決定長度。須退開尾座。'},
  bore:{name:'搪孔',tool:'bore',tn:'搪孔刀（內孔車刀）',desc:'以搪孔刀在預鑽孔內縱向進給，擴大內徑。選取時會先以鑽頭預鑽孔。'},
  thread:{name:'車外螺紋',tool:'thread',tn:'60° 螺紋車刀',desc:'半螺帽與導螺桿嚙合，往復台每轉移動一個螺距。複式刀座偏轉 29.5°，分多刀逐次進刀至螺紋深度 0.6134P。'},
  taper:{name:'錐度車削',tool:'turn',tn:'偏轉複式刀座',desc:'將複式刀座偏轉 α 角，車刀沿斜線進給車出短錐度（小端在尾座側）。錐度 tan α = (D − d)／(2ℓ)。'},
  knurl:{name:'壓花',tool:'knurl',tn:'壓花刀',desc:'以壓花輪擠壓工件表面形成菱形花紋，宜用低轉速、較大進給並加切削油。'},
  profile:{name:'仿形車削',tool:'profile',tn:'35° 仿形車刀',desc:'35° 菱形刀片可車削凹弧、圓球等複雜外形；刀具左側刃幾乎垂直，可往主軸頭方向車出肩部。DEMO「西洋棋兵」使用此刀。'},
  center:{name:'中心孔',tool:'center',tn:'中心鑽（尾座）',desc:'尾座套筒裝 A 型中心鑽 Ø2.5／6.3，轉尾座手輪在端面鑽出 60° 中心孔，讓鑽頭定心、不會偏擺。中心鑽很細，進給要小、不可鑽太深。'},
  drill:{name:'鑽孔',tool:'drill',tn:'麻花鑽頭（尾座）',desc:'尾座鑽夾頭裝高速鋼（HSS）麻花鑽頭，轉尾座手輪進給。先鑽中心孔；每鑽 2～3 倍直徑要退出孔外排屑（啄鑽）；大鑽頭先鑽導孔。自動鑽孔依設定的鑽孔深度（全徑深度）啄鑽。'},
  ream:{name:'鉸孔',tool:'ream',tn:'H7 機械鉸刀（尾座）',desc:'鑽孔後用 HSS 機械鉸刀把孔鉸到精密尺寸（H7）與光滑孔壁。底孔要比鉸刀小 0.1～0.3 mm（例如 Ø10 鉸刀先鑽 Ø9.8）；轉速約鑽孔的 1/3、進給量較大，並加切削油。鉸刀在孔內不可反轉，鉸完在主軸正轉中退出。鉸孔不能修正鑽歪、鑽大的孔。'},
  radius:{name:'圓弧成型',tool:'radius',tn:'R3 圓弧成型刀',desc:'刀刃磨成半徑 3 mm 的半圓，橫向切入工件，刀刃的形狀直接印在工件上，車出 R3 的圓弧溝槽或肩部圓角。手動車床車圓弧最常用成型刀：位置看 DRO 的 Z（刀寬中心），深度看 XØ。接觸面寬，進給量要小（0.03～0.08 mm/rev），否則容易振刀。'},
  chamfer:{name:'倒角',tool:'chamfer',tn:'90° 倒角車刀',desc:'90° V 形倒角車刀在端面外緣車出 45° 倒角，去除毛邊、方便組裝。選好倒角 C 值，自動車一刀會從外徑往內進 C 值。'},
  polish:{name:'砂布拋光',tool:'polish',tn:'砂布',desc:'車好的外圓用砂布磨掉刀痕，讓表面更光滑；直徑只會小不到 0.01 mm，不能用來修尺寸。砂布一定要裝在夾具（或墊在木塊、銼刀上），兩手離工件遠遠的；徒手拿著砂布包住旋轉的工件，砂布一咬住就會把手捲進去。'},
  part:{name:'切斷',tool:'part',tn:'切斷刀',desc:'切斷刀橫向進給至中心將工件切下。刀尖須與中心等高、伸出要短，進給量宜小（0.05～0.12 mm/rev）。須退開尾座。'}
};
export const SPEEDS=[45,70,110,180,280,450,710,1120,1800];
export const FEEDS=[0.05,0.08,0.1,0.12,0.15,0.2,0.25,0.3,0.4];
export const PITCHES=[0.75,1,1.25,1.5,1.75,2,2.5,3];
export const NOSES=[0.2,0.4,0.8,1.2,1.6];
export const CHAMS=[0.5,1,1.5,2,3];
export const MOTOR_KW=5.5, ETA=0.8;
export const motorKW=(Fc,Vc)=>Fc*Vc/60000/ETA;   // 所需馬達功率 kW（Fc N、Vc m/min）
