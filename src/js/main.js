/**
 * Entry point: loads every module in order and starts the app.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
// Evaluation order matters: modules are listed in dependency-safe order and are also
// concatenated in this order by tools/build.py.
import './core/dom.js';
import './i18n/i18n.js';
import './core/math.js';
import './data/catalog.js';
import './data/master-lines.js';
import './sim/state.js';
import './sim/fourjaw.js';
import './input/haptics.js';
import './sim/workpiece.js';
import './sim/tailstock.js';
import './sim/toolwear.js';
import './sim/cutting.js';
import './sim/compound.js';
import './sim/thread-dial.js';
import './sim/grip.js';
import './sim/motion.js';
import './sim/accident.js';
import './sim/hazard.js';
import './sim/chatter.js';
import './sim/thermal.js';
import './sim/centre.js';
import './sim/whirl.js';
import './sim/nest.js';
import './sim/programs.js';
import './sim/particles.js';
import './sim/geometry.js';
import './render/detail/canvas2d.js';
import './render/detail/detail-view.js';
import './ui/readouts.js';
import './render/three/quality.js';
import './render/three/builders.js';
import './render/three/machine.js';
import './render/three/workpiece-mesh.js';
import './render/three/camera.js';
import './render/three/power.js';
import './render/three/effects.js';
import './render/three/extras.js';
import './input/pointer.js';
import './input/gamepad.js';
import './ui/labels.js';
import './ui/notify.js';
import './ui/controls.js';
import './ui/dro.js';
import './audio/audio.js';
import './ui/dialogs.js';
import './features/demo.js';
import './features/records.js';
import './features/tasks.js';
import './features/care.js';
import './features/truing.js';
import './features/lessons.js';
import './features/gallery.js';
import './ui/cockpit.js';
import './ui/mobile.js';
import './ui/dock.js';
import './features/tour.js';
import './app/loop.js';
import './features/practice.js';
import './features/quiz.js';

import {$} from './core/dom.js';
import {newStock} from './sim/workpiece.js';
import {updReadouts} from './ui/readouts.js';
import {init3D} from './render/three/machine.js';
import {initParts} from './ui/labels.js';
import {log,msg} from './ui/notify.js';
import {bind,initUI,updStart,updToolbar} from './ui/controls.js';
import {demoUI} from './features/demo.js';
import {taskUI} from './features/tasks.js';
import {lessonUI} from './features/lessons.js';
import {galInit} from './features/gallery.js';
import {trueBind} from './features/truing.js';
import {initCockpit} from './ui/cockpit.js';
import {initTouchWheels} from './ui/dock.js';
import {frame} from './app/loop.js';
import {initTour} from './features/tour.js';
/* ---------- 啟動 ---------- */
initUI();bind();newStock(true);
try{init3D();}catch(err){console.error(err);$('#stage').insertAdjacentHTML('beforeend','<div class="err3d">3D 顯示載入失敗：'+err.message+'</div>');}
initParts();initTouchWheels();initCockpit();demoUI();taskUI();lessonUI();galInit();trueBind();updToolbar();updStart();updReadouts();
log('歡迎使用！請直接在 3D 車床上操作，或依右側「開機檢查」步驟進行。','info');
msg('開機步驟：點電氣箱「總電源」→ 取下夾頭扳手 → 關上夾頭護罩 → 主軸操作桿扳「正轉」→ 轉動手輪切削。','info');
requestAnimationFrame(frame);
initTour();
