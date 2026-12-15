<h1 align="center">Conventional Lathe Simulator · 傳統車床操作模擬器</h1>

<p align="center">
  <b>Learn to run a real engine lathe — in your browser.</b><br>
  Turn the handwheels, pull the levers, watch the chips fly. No install, no server, free and open source.
</p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="https://img.shields.io/badge/▶%20Try%20it%20now-live%20demo-2f6b55?style=for-the-badge" alt="Live demo"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/three.js-WebGL-black" alt="three.js">
  <img src="https://img.shields.io/badge/runs%20in-any%20browser-orange" alt="Runs in the browser">
  <img src="https://img.shields.io/badge/PWA-works%20offline-5a3fc0" alt="PWA, works offline">
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20繁中%20%7C%20简中-blue" alt="English, Traditional and Simplified Chinese">
  <a href="https://github.com/samlin0925/lathe-simulator/stargazers"><img src="https://img.shields.io/github/stars/samlin0925/lathe-simulator?style=social" alt="GitHub stars"></a>
</p>

<p align="center"><b><a href="#english">English</a> ｜ <a href="#繁體中文">繁體中文</a></b></p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="docs/demo-chess-pawn.gif" width="820" alt="DEMO: the lathe turns a chess pawn from brass bar stock, step by step, and parts it off into the chip tray"></a>
  <br><sub>DEMO mode: facing, roughing, profile finishing and parting off a brass chess pawn (sped up).</sub>
</p>

---

## English

### What is it?

A **3D conventional (engine) lathe simulator** for machining students, vocational trainees, teachers and anyone curious about how parts are turned. Every control on the machine works: handwheels, spindle lever, auto feed, half-nut, thread dial, compound rest, tailstock, chuck key, E-stop. Make mistakes safely, see why they matter, and get graded on real drawings with tolerances.

It is a single HTML file that runs on desktop, tablet and phone. **[Open it in your browser →](https://samlin0925.github.io/lathe-simulator/)**

### Highlights

<table>
<tr>
<td width="50%" valign="top">

**🎛️ Hands-on handwheels**<br>
Turn the carriage and cross-slide wheels yourself; the DRO, dial ring and the part change as you cut.

<img src="docs/handwheel-turning.gif" alt="Turning the carriage handwheel with the mouse while the spindle runs; the DRO Z value counts down as the tool cuts along the bar">

</td>
<td width="50%" valign="top">

**💥 Consequence mode**<br>
Leave the chuck key in and start the spindle? Watch it fly out, then read the accident report: cause, the right habit and an illustrative repair bill.

<img src="docs/consequence-mode.gif" alt="Consequence mode: the spindle starts with the chuck key still in the chuck, the key is flung out and an accident report opens">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**🏆 Machining tasks with grading**<br>
9 tasks from a drawing with tolerances. Submit the part and get a score for every dimension, safety deductions and a verdict from an old master machinist.

<img src="docs/task-grading-en.png" alt="Task grading dialog with points per dimension and a verdict">

</td>
<td width="50%" valign="top">

**🧩 Parts gallery and replay**<br>
Every pass is recorded. Keep your part, spin it in 3D, replay how it was cut, export STL for 3D printing or share a link.

<img src="docs/parts-gallery.gif" alt="Parts gallery: a chess pawn is replayed pass by pass from raw stock, then rotated in a 3D viewer">

</td>
</tr>
</table>

- **12 operations** on one workpiece: OD turning, facing, boring, threading, taper, knurling, profiling, parting, center drilling, drilling, reaming, chamfering.
- **8 materials** (S20C, S45C, SUS304, aluminium 6061, brass C3604, cast iron FC250, copper C1100, hardened steel 58 HRC), each with its own cutting force, speed, density, color and chip form.
- **Real shop-floor physics, simplified**: spindle inertia, backlash in the handwheels, thread dial and split threads, clamping force, tool temperature and Taylor tool wear, four-jaw chuck truing with a dial indicator.
- **Interactive lessons** that start from zero: lathe parts, safety and start-up, handwheels and dials, speeds and feeds, facing, OD turning to a tolerance, end-of-day care.
- **9 automatic DEMOs**: stepped shaft, M20 threaded rod, knurled handle, lathe center, chess pawn, bushing, V-belt pulley, ball knob, spinning top.
- **Runs anywhere**: one HTML file, installable as a PWA and usable offline; mouse, touch, keyboard and gamepad (with rumble); English, Traditional Chinese and Simplified Chinese.

<details>
<summary><b>Full feature list (click to expand)</b></summary>

- **Operate the machine directly**: drag the 3D handwheels; click levers, switches, the emergency stop, chuck key, chuck guard, tool post (tool change) and tailstock.
- **Realistic procedure and safety interlocks**: the spindle won't start with the chuck key in or the guard open, no speed changes or measuring while it turns, auto feed and half-nut are interlocked; warnings for excessive depth of cut and crashes into the jaws or tailstock center; a personal protection check (gloves, cuffs, hair, safety glasses) before start-up.
- **Consequence mode**: switch it on in the Settings tab and mistakes such as leaving the chuck key in, too deep a cut, an untightened chuck, a crash or an overheated tool are no longer blocked but play out: the key is flung out, the work flies out of the chuck, the tool tip shatters (only damage to the machine, workpiece and tool is shown), with a crash sound, vibration and an accident report (cause, what to do instead, illustrative repair cost).
- **Clamping force, tool temperature and wear**: the chuck must be tightened with the key, and the grip load comes from the cutting force, stick-out and workpiece inertia; the tool tip heats up with cutting speed, feed, depth of cut and coolant, and wears following a simplified Taylor tool life. A worn tool leaves a rougher surface, and overheating or a worn-out edge chips the tool; the Data tab shows the tool condition and has a "Change insert" button.
- **Three-jaw and four-jaw chucks**: choose a four-jaw independent chuck when loading stock; the work is then off-center and must be trued with a dial indicator (turn the chuck, read the dial, adjust the four jaws) to under 0.02 mm runout before it can be cut.
- **8 materials**: low-carbon steel S20C, medium-carbon steel S45C, stainless steel SUS304, aluminium 6061, free-cutting brass C3604, grey cast iron FC250, pure copper C1100 and hardened steel 58 HRC, each with its own cutting force, recommended cutting speed, density, color and chip form.
- **12 operations**: OD turning, facing, boring, threading, taper, knurling, profiling, parting, center drilling, drilling, reaming and chamfering — all on the same workpiece. The tailstock takes a center drill, a Ø3–Ø20 drill or a Ø6–Ø20 H7 machine reamer fed by its handwheel: skip the center hole and the drill walks; drill deep and you must pull it out to clear chips (peck drilling); ream with the wrong allowance, speed or no cutting oil and the hole comes out oversize or rough.
- **9 automatic DEMOs**: stepped shaft, M20×2.5 threaded rod, knurled handle, lathe center, chess pawn, bushing, V-belt pulley, ball knob and spinning top; the finished part drops into the chip tray.
- **Parts gallery**: every pass is recorded; keep finished parts or parted-off pieces, turn them around in a 3D viewer, replay how they were cut pass by pass, download them as files, export STL for 3D printing, or share a link that opens the part for someone else.
- **9 machining tasks with grading**: from beginner to advanced (OD turning, stepped shaft, facing and parting, taper pin, drilling and chamfering, reaming, threaded rod, bushing, knurled handle). Each task has a drawing with tolerances, and Detail A shows the target profile as a blue dashed line. Machine the part yourself, stop the spindle and press "Submit for grading": points are given for diameters (including H7 holes), hole depth, shoulder positions, taper angle, thread depth, knurl coverage, chamfer and outside and bore roughness (half points within twice the tolerance). Each unsafe action such as a crash, a split thread or leaving the chuck key in costs 5 points, and the result lists what to improve along with a one-line verdict from an old master machinist. Your best score and the top 5 on this device are saved in the browser for each task.
- **Thread dial, backlash, compound rest**: closing the half-nut on the wrong dial line splits the thread (or reverse the spindle to back out with the nut closed); reversing a handwheel has a backlash dead zone (adjustable in the machine panel), so the dial ring and DRO can disagree; the compound rest has its own handwheel and feeds along 29.5° for threads or along the taper angle.
- **Digital readout (DRO)**: X (diameter/radius), Z, spindle speed and cutting speed; zero, ABS/INC, mm/inch and touch-off.
- **Cutting data**: cutting speed, removal rate, cutting force, power, theoretical roughness and machining time, with warnings when you exceed recommended values.
- **Spindle inertia and sound**: the spindle ramps up and coasts down; motor, cutting and coolant sounds react to what you do (can be muted).
- **Interactive lessons**: the "Lessons" tab in the panel teaches you from scratch: lathe parts, safety and start-up, handwheels and dials, speeds and feeds, touching off and facing, OD turning (roughing, measuring and finishing to a tolerance from a drawing), and end-of-day care (clearing chips, wiping down, oiling). Each step shows where to click and why, and moves on when you get it right.
- **Learning content**: a 3D guide to 37 lathe parts, specifications and lathe types, tool geometry, cutting fluids, safety rules; calculation practice (9 problem types) and a quiz.
- **Single-screen cockpit**: a "next step" bar walks you through start-up; handwheels and key controls sit under the machine, so you never have to scroll. The layout adapts to desktop, tablet and phone (portrait or landscape): on a portrait phone the panel becomes a bottom drawer, in landscape a floating side panel, and it closes itself when you rotate the device. On phones and tablets, "Full screen" also hides the browser's address bar (not supported by Safari on iPhone, where it only enlarges the 3D view).
- **Power-friendly rendering**: the 3D view is not redrawn while nothing changes (about once a second when idle) and is capped at about 60 fps; static machine parts are merged, cutting draw calls by about 40%; the canvas resolution is limited on high-DPI screens and lowered automatically if the device can't keep up; sound pauses in a background tab — fine to leave open on tablets, phones and classroom PCs. If the 3D view still stutters, turn on **Low graphics (power saving)** on the Settings tab: lower resolution, no shadows, at most 30 fps and a lighter workpiece mesh (the app suggests it when a device stays slow).
- **Installable and offline**: a PWA you can add to the home screen or install as an app; after one visit online it also works without a connection.
- **Three languages**: English by default; Traditional Chinese and Simplified Chinese (mainland terminology) are picked automatically from the browser language, anything else gets English; switch any time from the header.

</details>

### Quick start

**Online**: open <https://samlin0925.github.io/lathe-simulator/>.

**Locally**:

```bash
git clone https://github.com/samlin0925/lathe-simulator.git
cd lathe-simulator
python -m http.server 8000
# open http://localhost:8000
```

You can also double-click `index.html`. three.js and the fonts load from a CDN, so **an internet connection is needed the first time**. The 3D view needs a browser with WebGL (any recent Chrome, Edge, Safari or Firefox).

**Publish on GitHub Pages**: Repository → Settings → Pages → Source `Deploy from a branch`, Branch `main`, folder `/ (root)`. It goes live in about a minute.

### Controls

| Action | How |
|---|---|
| Turn a handwheel | Drag the big handwheels under the machine or the ones on the 3D model; hover and scroll for fine steps (Shift = faster) |
| Use a part | Click levers, switches, buttons, the tool post, tailstock, etc. on the 3D machine |
| Orbit / pan / zoom | Drag empty space / right-drag / scroll (phone: one finger orbits, two fingers zoom) |
| Keyboard | `←` `→` carriage, `↑` `↓` feed in/out, `[` `]` compound rest, `Space` auto pass, `Esc` E-stop, `R` new stock, `M` measure, `L` labels |
| Gamepad | left stick carriage handwheel, right stick feed in/out, D-pad one step, `LB` `RB` compound rest, `LT` `RT` multiplier ×1/×10/×100, `A` auto pass, `B` E-stop, `X` measure, `Y` labels; the pad rumbles while cutting and on crashes (turn off "Vibration" on the Settings tab) |
| Chuck | Click the key on the chuck to tighten or loosen it; with the four-jaw chuck, click the chuck and choose "True with dial indicator" |
| Panel switches | Settings tab: consequence mode, vibration, low graphics (power saving), backlash; Machine tab: end-of-day care; Data tab: tool condition and "Change insert" |

<details>
<summary><b>Language settings</b></summary>

- The default language is **English**.
- Automatic from the browser (`zh-TW`, `zh-HK`, `zh-MO`, `zh-Hant` → Traditional; `zh-CN`, `zh-SG`, `zh` → Simplified; `en` → English; anything else → English).
- Manual: the language menu in the header (remembered by the browser), or add `#lang-tw`, `#lang-cn` or `#lang-en` to the URL.
- Priority: `#lang-…` in the URL → your last manual choice → browser language → English.
- Translations are applied before three.js loads, so English users never see the Chinese UI first.

</details>

<details>
<summary><b>Project layout</b></summary>

```
lathe-simulator/
├── index.html                ← build output: the single-file app (open or deploy it; do not edit)
├── src/                      ← sources
│   ├── index.html            ← page markup; used in development, loads the CSS and ES modules below
│   ├── styles/               ← style sheets, in cascade order
│   │   ├── base.css          ← color/font variables and resets
│   │   ├── layout.css · components.css · stage.css · dialogs.css · tasks.css · lessons.css
│   │   ├── touch.css · controls.css · learn.css · cockpit.css · gallery.css
│   │   └── responsive.css    ← tablet and phone (portrait/landscape) layouts
│   ├── js/
│   │   ├── main.js           ← entry point: loads every module in order and starts the app
│   │   ├── core/             ← DOM and math helpers
│   │   ├── i18n/             ← language detection and translation (messages.generated.js is built)
│   │   ├── data/             ← materials, operations, speeds, feeds, pitches, the master's lines
│   │   ├── sim/              ← simulation core: machine state, workpiece, cutting, compound rest,
│   │   │                       thread dial, backlash, automatic passes, chips, clamping force,
│   │   │                       tool wear, four-jaw truing, consequence mode
│   │   ├── render/three/     ← 3D lathe (three.js), workpiece mesh, cameras, power-saving rendering
│   │   ├── render/detail/    ← "Detail A" 2D drawing
│   │   ├── input/            ← mouse/touch manipulation of the 3D parts, gamepad and haptics
│   │   ├── ui/               ← cockpit, panel, DRO, messages and next-step bar, labels, phone layout
│   │   ├── audio/            ← Web Audio sound
│   │   ├── features/         ← DEMOs, machining tasks and grading, lessons, end-of-day care, four-jaw truing window, gallery, practice, quiz
│   │   └── app/loop.js       ← main loop
│   └── locales/
│       ├── en.json           ← English translations (keyed by the Chinese text)
│       └── zh-CN-terms.json  ← Simplified Chinese machining terms
├── manifest.webmanifest · sw.js · icons/  ← PWA: installable, works offline after the first visit
├── tools/
│   ├── build.py              ← build: generates the dictionaries and bundles src/ into index.html
│   └── serve.py              ← local development server
├── tests/smoke_test.py       ← browser smoke test (Playwright)
├── docs/                     ← screenshots and README animations
├── CHANGELOG.md              ← version history
├── ROADMAP.md                ← planned features
├── LICENSE
└── README.md
```

</details>

<details>
<summary><b>Development, translations and tech</b></summary>

1. Install the tools: `pip install opencc-python-reimplemented playwright` (the test also needs `python -m playwright install chromium`, or an installed Chrome).
2. Run `python tools/build.py`: it generates `src/js/i18n/messages.generated.js`, rebuilds `index.html` and lists strings that still need English.
3. Run `python tools/serve.py` and open `http://localhost:8000/src/` for the development page (modules load directly; edit and reload) or `http://localhost:8000/` for the built app.
   Use this server rather than `python -m http.server`, which refuses some of the ~50 parallel module requests on Windows.
4. When you are done, run `python tools/build.py` again and `python tests/smoke_test.py`, which checks five browser languages (English, French → English, Traditional, Hong Kong → Traditional, Simplified) for load errors and runs a task grading and a DEMO.

Module conventions (the bundler relies on them):
- Each `import` is on one line; `three` and `three/addons/…` are mapped to the CDN by the import map in `src/index.html`.
- Export only with `export const|let|function|class`; top-level names must be unique across modules (they share one scope in the bundle).
- Add new modules to the list in `src/js/main.js` and new style sheets as `<link>`s in `src/index.html`.
- An imported variable cannot be reassigned in another module; give the owning module a function instead (such as `setTask()` or `clearFlash()`).

#### Editing text and translations

1. UI text is written in Traditional Chinese in `src/index.html` and `src/js/`.
2. Run `python tools/build.py`, add the strings it lists to `src/locales/en.json` (keep any `${...}` placeholders exactly as in the source) and run it again.
3. Simplified Chinese is converted automatically by OpenCC, then `zh-CN-terms.json` applies mainland terminology.
4. The version number is in the "About" dialog in `src/index.html`; update it for each release.

#### Tech

Plain HTML/CSS/JavaScript (ES modules). 3D with [three.js](https://threejs.org/) (WebGL); sound synthesized live with the Web Audio API. No other runtime dependencies; the build needs only Python and OpenCC, no Node.js.

</details>

### Contributing

Bug reports, ideas from the shop floor, translations and pull requests are all welcome — open an [issue](https://github.com/samlin0925/lathe-simulator/issues). Planned work is in [ROADMAP.md](ROADMAP.md) and the history in [CHANGELOG.md](CHANGELOG.md).

**If this is useful for your class or your own learning, please give it a ⭐ — it helps other teachers and students find it.**

### License and author

- Author: **Sam Lin** ([@samlin0925](https://github.com/samlin0925))
- License: [MIT](LICENSE). You may use, modify and redistribute it, including in teaching and commercial projects, **as long as the copyright notice and license text are kept** (please keep the author information in the in-app "About" dialog and at the top of the source).

### Disclaimer

This simulator is for teaching. Cutting values come from simplified models and the machine is a generic design that does not represent any brand. For real machining, follow the machine manual, the tool maker's data and your instructor.

---

## 繁體中文

### 這是什麼？

一個在瀏覽器裡就能操作的 **3D 傳統車床（普通車床／高速車床）模擬器**，給機械科學生、職訓學員、老師，以及對車削加工好奇的人使用。機台上的每個操作都能動：縱向／橫向手輪、主軸操作桿、自動進給、半螺帽、牙標、複式刀座、尾座、夾頭扳手、緊急停止。可以放心犯錯、看到後果、學到原因，還能照工程圖加工並依公差評分。

發布版只有一個 HTML 檔，電腦、平板、手機都能用。**[直接在瀏覽器開啟 →](https://samlin0925.github.io/lathe-simulator/)**

### 亮點

<table>
<tr>
<td width="50%" valign="top">

**🎛️ 親手轉手輪**<br>
自己轉縱向、橫向手輪，DRO、刻度環與工件會跟著切削即時變化。

<img src="docs/handwheel-turning.gif" alt="主軸運轉中用滑鼠轉動縱向手輪，DRO 的 Z 值隨車刀沿工件切削而變化">

</td>
<td width="50%" valign="top">

**💥 後果模式**<br>
夾頭扳手沒取下就開車？扳手直接甩飛，接著跳出事故報告：原因、正確做法與示意維修費用。

<img src="docs/consequence-mode.gif" alt="後果模式：夾頭扳手還插在夾頭上就啟動主軸，扳手被甩飛並出現事故報告">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**🏆 加工任務與評分**<br>
9 個附公差的工程圖任務，交件後逐項尺寸給分、危險操作扣分，再加一句老師傅講評。

<img src="docs/task-grading.png" alt="交件評分視窗，列出各尺寸得分與講評">

</td>
<td width="50%" valign="top">

**🧩 作品集與切削重播**<br>
每一刀自動記錄。收藏作品、3D 旋轉觀看、逐刀重播、匯出 STL 3D 列印，或產生分享連結。

<img src="docs/parts-gallery.gif" alt="作品集：西洋棋兵從原料逐刀重播，再用 3D 檢視旋轉">

</td>
</tr>
</table>

- **12 種加工**可在同一支工件上接續：外徑、端面、搪孔、車螺紋、錐度、壓花、仿形、切斷、中心孔、鑽孔、鉸孔、倒角。
- **8 種材料**（S20C、S45C、SUS304、鋁 6061、快削黃銅 C3604、鑄鐵 FC250、純銅 C1100、熱處理鋼 58 HRC），切削力、切削速度、密度、顏色、切屑形狀各不相同。
- **貼近現場的簡化物理**：主軸慣性、手輪背隙、牙標與亂牙、夾持力、刀尖溫度與 Taylor 刀具磨耗、四爪夾頭百分表找正。
- **互動式教學課程**從零開始：認識車床、安全與開機、手輪與刻度、轉速與進給、端面車削、外徑車到公差、收工保養。
- **9 種 DEMO 自動加工**：階級軸、M20 螺桿、壓花手柄、車床頂心、西洋棋兵、軸套、V 型皮帶輪、圓球把手、陀螺。
- **到處都能跑**：單一 HTML 檔，可安裝成 PWA、離線使用；支援滑鼠、觸控、鍵盤、遊戲手把（含震動）；英文、繁體中文、简体中文。

<details>
<summary><b>完整功能清單（點擊展開）</b></summary>

- **直接操作機器**：拖曳 3D 手輪、點擊操作桿、開關、緊急停止、夾頭扳手、護罩、刀座（換刀）、尾座。
- **真實的操作流程與安全連鎖**：扳手沒取下不能開車、護罩未關主軸無法啟動、旋轉中不能變速或量測、自動進給與半螺帽互鎖；吃刀過深、撞到夾爪或頂心會警告；開機前有個人防護檢查（手套、袖口、頭髮、護目鏡）。
- **後果模式**：「設定」分頁開啟後，忘了取下扳手、吃刀過大、夾頭沒鎖緊、撞刀、刀具過熱時不再被擋下，而是演出扳手甩飛、工件飛出、刀尖崩裂（只呈現機器、工件、刀具的損壞），附撞擊聲、震動與事故報告（原因、正確做法、示意維修費用）。
- **夾持力、刀具溫度與磨耗**：夾頭要用扳手鎖緊，夾持負載依切削力、伸出長度與工件慣量計算；刀尖溫度依切削速度、進給、吃刀量與切削液變化，磨耗依簡化的 Taylor 刀具壽命累積，磨耗大表面變粗，過熱或磨到極限會崩刃，「數據」分頁有刀況條與「換刀片」。
- **三爪與四爪夾頭**：裝料時可選四爪單動夾頭，工件會偏心，要用百分表找正（轉夾頭讀表、調整四支爪）到跳動 0.02 mm 以內才能切削。
- **8 種材料**：低碳鋼 S20C、中碳鋼 S45C、不鏽鋼 SUS304、鋁合金 6061、快削黃銅 C3604、灰鑄鐵 FC250、純銅 C1100、熱處理鋼 58 HRC，各有切削力、建議切削速度、密度、顏色與切屑形狀。
- **12 種加工**：外徑、端面、搪孔、車螺紋、錐度、壓花、仿形、切斷、中心孔、鑽孔、鉸孔、倒角，可在同一支工件上接續加工。尾座可換中心鑽、Ø3～Ø20 鑽頭與 Ø6～Ø20 H7 機械鉸刀，轉尾座手輪推動套筒鑽孔、鉸孔：沒先鑽中心孔鑽頭會偏擺，鑽深了要退出排屑（啄鑽）；鉸削裕量、轉速、切削油不對，孔會鉸大或孔壁粗糙。
- **9 種 DEMO 自動加工**：階級軸、螺桿 M20×2.5、壓花手柄、車床頂心、西洋棋兵、軸套、V 型皮帶輪、圓球把手、陀螺；成品會掉進切屑盤。
- **作品集**：每一刀自動記錄；車好的工件或切下的成品可以收藏，用 3D 檢視旋轉觀看、逐刀重播切削過程，下載成檔案、匯出 STL（3D 列印），或產生分享連結給別人開啟。
- **9 個加工任務與評分**：從入門到進階（外徑、階級軸、端面與切斷、錐度銷、鑽孔與倒角、鉸孔、螺桿、軸套、壓花手柄），每題有工程圖與公差，「放大圖 A」會畫出藍色虛線目標輪廓。自己照圖加工，停車後按「交件評分」：依尺寸公差（含 H7 孔徑）、孔深、肩部位置、錐角、牙深、壓花範圍、倒角與外徑、內孔表面粗糙度給分（超出公差 2 倍內給一半），撞刀、亂牙、扳手沒取下等危險操作每次扣 5 分，並列出改進建議與一句老師傅講評；各任務的最佳成績與本機前 5 名會保存在瀏覽器。
- **牙標、背隙、複式刀座**：在牙標錯誤刻線合上半螺帽會亂牙，可用反轉退回法；手輪換向有背隙死區（機台面板可調），刻度環與 DRO 會差幾格；複式刀座有獨立手輪，車螺紋時沿 29.5° 單側進刀、車錐度時沿錐角進給。
- **數位顯示器（DRO）**：X（直徑／半徑）、Z、轉速與切削速度；可歸零、ABS/INC、mm/inch、對刀輸入。
- **切削數據**：切削速度、材料移除率、切削力、所需功率、理論粗糙度、加工時間，並提示是否超出建議值。
- **主軸慣性與音效**：轉速會慢慢爬升／停下；馬達、切削、切削液聲依狀況變化（可關閉）。
- **互動式教學課程**：面板的「教學」分頁從零帶你學：認識車床、安全與開機、手輪與刻度、轉速與進給、對刀與端面車削、外徑車削（照圖粗車、量測、精車到公差）、收工與日常保養（清屑、擦拭、上油）。每一步告訴你要點哪裡、為什麼，做對了自動進到下一步。
- **學習內容**：37 個零件的 3D 介紹、車床規格與種類、車刀幾何、切削劑、安全守則；9 種題型的計算練習與隨堂測驗。
- **單畫面操作台**：下一步提示會帶你完成開機流程，手輪與常用開關都在畫面下方，不用捲動頁面。電腦、平板、手機（直立或橫向）都會依螢幕大小自動調整版面：手機直立時面板改為底部抽屜，橫向時改為右側浮動面板，轉向時會自動收起面板。在手機、平板上按「全螢幕」會收掉瀏覽器網址列（iPhone 的 Safari 不支援，只會放大 3D 畫面）。
- **省電繪圖**：畫面沒有變化時不重繪 3D（閒置約每秒 1 次），最高約 60 fps；不動的機台零件合併繪製，減少約四成繪圖指令；高解析螢幕會限制畫布像素，效能不足時自動降低解析度；切到背景分頁時暫停音效，適合在平板、手機或教室電腦上長時間開著。如果 3D 畫面還是卡頓，可在「設定」分頁開啟 **低畫質（省電）**：降低解析度、關閉陰影、最多約 30 fps、工件網格較精簡（裝置持續太慢時程式也會提示）。
- **可安裝、可離線**：支援 PWA，可以「加到主畫面」或安裝成應用程式；線上開啟過一次後，沒有網路也能使用。
- **三種語言**：預設英文；繁體中文、简体中文（使用中國大陸慣用術語，如卡盤、絲槓、鏜孔）依瀏覽器語系自動切換，其他語系一律英文；右上角可手動切換。

</details>

### 快速開始

**線上使用**：開啟 <https://samlin0925.github.io/lathe-simulator/> 即可。

**在自己電腦上執行**：

```bash
git clone https://github.com/samlin0925/lathe-simulator.git
cd lathe-simulator
python -m http.server 8000
# 瀏覽器開啟 http://localhost:8000
```

也可以直接雙擊 `index.html` 開啟。程式會從 CDN 載入 three.js 與字型，**第一次開啟需要連網**。3D 畫面需要支援 WebGL 的瀏覽器（Chrome、Edge、Safari、Firefox 的新版本皆可）。

**發布到 GitHub Pages**：Repository → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main`、資料夾 `/ (root)`，儲存後約 1 分鐘即可使用。

### 操作方式

| 動作 | 方法 |
|---|---|
| 轉動手輪 | 拖曳畫面下方的大手輪或 3D 機台上的手輪；游標停在手輪上用滾輪微調（Shift 加快） |
| 操作零件 | 點擊 3D 機台上的操作桿、開關、按鈕、刀座、尾座等 |
| 旋轉／平移／縮放視角 | 拖曳空白處／右鍵拖曳／滾輪（手機：單指旋轉、雙指縮放） |
| 鍵盤 | `←` `→` 縱向移動、`↑` `↓` 進刀／退刀、`[` `]` 複式刀座、`Space` 自動車一刀、`Esc` 緊急停止、`R` 裝夾新料、`M` 量測、`L` 零件標示 |
| 遊戲手把 | 左搖桿縱向手輪、右搖桿進刀／退刀、十字鍵微調一格、`LB` `RB` 複式刀座、`LT` `RT` 倍率 ×1／×10／×100、`A` 自動車一刀、`B` 緊急停止、`X` 量測、`Y` 零件標示；切削與撞刀時手把會震動（「設定」分頁可關閉「震動回饋」） |
| 夾頭 | 點夾頭上的扳手鎖緊／放鬆；四爪夾頭點夾頭選「百分表找正」 |
| 面板開關 | 「設定」分頁：後果模式、震動回饋、低畫質（省電）、背隙；「機台」分頁：收工保養；「數據」分頁：刀況與換刀片 |

<details>
<summary><b>語言設定</b></summary>

- 預設語言是**英文**。
- 自動：依瀏覽器語系（`zh-TW`、`zh-HK`、`zh-MO`、`zh-Hant` → 繁中；`zh-CN`、`zh-SG`、`zh` → 简中；`en` → 英文；其他 → 英文）。
- 手動：右上角語言選單（選擇會記在瀏覽器）；或在網址後加上 `#lang-tw`、`#lang-cn`、`#lang-en`。
- 優先順序：網址 `#lang-…` → 上次手動選擇 → 瀏覽器語系 → 英文。
- 翻譯在 three.js 載入前就套用，英文使用者不會先看到中文畫面。

</details>

<details>
<summary><b>專案結構</b></summary>

```
lathe-simulator/
├── index.html                ← 建置產物：發布用的單檔程式（直接開啟或部署；請勿手動修改）
├── src/                      ← 原始碼
│   ├── index.html            ← 頁面結構；開發時用它，直接載入下面的 CSS 與 ES 模組
│   ├── styles/               ← 樣式表（依層疊順序）
│   │   ├── base.css          ← 色彩、字型變數與重設
│   │   ├── layout.css · components.css · stage.css · dialogs.css · tasks.css · lessons.css
│   │   ├── touch.css · controls.css · learn.css · cockpit.css · gallery.css
│   │   └── responsive.css    ← 平板、手機（直立／橫向）版面
│   ├── js/
│   │   ├── main.js           ← 進入點：依序載入所有模組並啟動
│   │   ├── core/             ← DOM 與數學小工具
│   │   ├── i18n/             ← 語系偵測與翻譯（messages.generated.js 由建置產生）
│   │   ├── data/             ← 材料、加工方式、轉速、進給、螺距等資料，老師傅講評台詞
│   │   ├── sim/              ← 模擬核心：機台狀態、工件、切削、複式刀座、牙標、背隙、自動程序、切屑、夾持力、刀具磨耗、四爪找正、後果模式
│   │   ├── render/three/     ← 3D 車床（three.js）、工件網格、相機、省電繪圖
│   │   ├── render/detail/    ← 「放大圖 A」2D 繪圖
│   │   ├── input/            ← 滑鼠／觸控直接操作 3D 零件、遊戲手把與震動
│   │   ├── ui/               ← 操作台、面板、DRO、訊息與下一步提示、零件標示、手機版面
│   │   ├── audio/            ← Web Audio 音效
│   │   ├── features/         ← DEMO、加工任務與評分、教學課程、收工保養、四爪找正視窗、作品集、計算練習、隨堂測驗
│   │   └── app/loop.js       ← 主迴圈
│   └── locales/
│       ├── en.json           ← 英文翻譯（key 為繁中原文）
│       └── zh-CN-terms.json  ← 簡中機械術語對照（卡盤、絲槓、鏜孔…）
├── manifest.webmanifest · sw.js · icons/  ← PWA：可安裝、載入過一次後可離線使用
├── tools/
│   ├── build.py              ← 建置：產生三語字典，把 src/ 打包成 index.html
│   └── serve.py              ← 本機開發伺服器
├── tests/smoke_test.py       ← 瀏覽器冒煙測試（Playwright）
├── docs/                     ← 截圖與 README 動畫
├── CHANGELOG.md              ← 版本更新紀錄
├── ROADMAP.md                ← 待辦功能
├── LICENSE
└── README.md
```

</details>

<details>
<summary><b>開發、翻譯與技術</b></summary>

1. 安裝工具：`pip install opencc-python-reimplemented playwright`（測試另需 `python -m playwright install chromium`，或已安裝 Chrome）。
2. 執行 `python tools/build.py`：產生翻譯字典 `src/js/i18n/messages.generated.js`，並重新打包 `index.html`，同時列出還沒有英文翻譯的字串。
3. 執行 `python tools/serve.py`，開啟 `http://localhost:8000/src/` 是開發版（直接載入各模組，改完重新整理即可）；`http://localhost:8000/` 是打包後的發布版。
   開發版請用這個伺服器，不要用 `python -m http.server`：後者在 Windows 上同時載入約五十個模組時會有部分連線被拒。
4. 修改完成後再執行一次 `python tools/build.py`，並執行 `python tests/smoke_test.py` 確認五種瀏覽器語系（英文、法文→英文、繁中、香港→繁中、簡中）都能正確載入、沒有錯誤、任務評分與 DEMO 正常。

模組慣例（打包工具依賴這些規則）：
- `import` 一律寫在同一行；`three`、`three/addons/…` 由 `src/index.html` 的 import map 指到 CDN。
- 只用 `export const|let|function|class` 匯出；所有模組的頂層名稱不可重複（打包後共用同一個作用域）。
- 新增模組要加進 `src/js/main.js` 的載入清單；新增樣式表要加進 `src/index.html` 的 `<link>`。
- 匯入的變數不能在別的模組重新指定，請在擁有它的模組提供函式（例如 `setTask()`、`clearFlash()`）。

#### 修改文字與翻譯

1. 介面文字以繁體中文寫在 `src/index.html` 與 `src/js/` 裡。
2. 執行 `python tools/build.py`，把列出的缺少字串加進 `src/locales/en.json`（含 `${...}` 的範本請保留原樣），再執行一次。
3. 簡體中文由 OpenCC 自動轉換，再套用 `zh-CN-terms.json` 的術語對照。
4. 版本號在 `src/index.html` 的「關於」視窗（`版本` 欄位），發新版時請一併更新。

#### 技術

純 HTML／CSS／JavaScript（ES 模組），3D 使用 [three.js](https://threejs.org/)（WebGL），音效使用 Web Audio API 即時合成，執行時沒有其他相依套件；建置只需要 Python 與 OpenCC，不需要 Node.js。

</details>

### 參與貢獻

歡迎回報問題、提供現場經驗與建議、協助翻譯或送 Pull Request，請到 [Issues](https://github.com/samlin0925/lathe-simulator/issues) 留言。規劃中的功能見 [ROADMAP.md](ROADMAP.md)，版本紀錄見 [CHANGELOG.md](CHANGELOG.md)。

**如果這個專案對你的教學或學習有幫助，請幫忙按個 ⭐，讓更多老師和學生找得到它。**

### 授權與作者

- 作者：**Sam Lin**（[@samlin0925](https://github.com/samlin0925)）
- 授權：[MIT License](LICENSE)。歡迎使用、修改、再發布或用於教學與商業用途，**但必須保留原作者的版權聲明與授權文字**（程式內「關於」視窗及原始碼開頭的作者資訊請勿移除）。

### 免責聲明

本模擬器為教學用途，切削數值為簡化模型估算，機台外觀為通用造型示意，不代表任何特定品牌。實際加工請依機台手冊、刀具廠商建議與現場師傅指導。

---

<p align="center">
  <img src="docs/screenshot-en.png" width="49%" alt="English UI">
  <img src="docs/screenshot-zh-TW.png" width="49%" alt="繁體中文介面">
  <img src="docs/demo-spinning-top.png" width="49%" alt="DEMO: spinning top">
  <img src="docs/parts-en.png" width="49%" alt="3D guide to lathe parts">
</p>

<p align="center">© 2026 Sam Lin · <a href="https://github.com/samlin0925">@samlin0925</a> · MIT License</p>
