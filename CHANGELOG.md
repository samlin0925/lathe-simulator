# 更新紀錄 · Changelog

本檔記錄每個版本的重要變更，格式參考 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/)，版本號採用 [語意化版本](https://semver.org/lang/zh-TW/)。
程式內的版本號在 `src/index.html` 的「關於」視窗（`版本` 欄位），發新版時請一併更新。

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [未發布 Unreleased]

### 變更 Changed
- **用尾座手輪調頂心鬆緊**：頂心頂上工件後，拖曳 3D 尾座手輪（或用滾輪）順時針頂緊、逆時針放鬆，每 1/4 圈一檔；到最緊或最鬆時手輪轉不動。原本的「頂心頂緊／放鬆一點」按鈕保留，按下時手輪也會跟著轉。
  **Set the centre pressure with the tailstock handwheel**: with the centre against the work, drag the 3D tailstock handwheel (or scroll) clockwise to tighten and counter-clockwise to loosen, one step per quarter turn; at either end the wheel stops turning. The "tighten / loosen a little" buttons stay and now turn the wheel too.

### 修正 Fixed
- 用遊戲手把轉手輪（特別是複式刀座）時，3D 模型約 1 秒才跳一次，DRO 卻一直在變；現在模型會即時跟著動。
  Turning a handwheel with a gamepad (notably the compound rest) moved the 3D model only about once a second while the DRO kept changing; the model now follows at once.

## [1.4.0] - 2026-12-21

### 新增 Added
- **評分報告分開列出「操作失誤」與「加工錯誤」**：操作失誤是撞刀、扳手沒取下、旋轉中量測這類步驟與安全問題；加工錯誤是尺寸、粗糙度沒達到要求，或切削條件、裝夾不當。每一項都有發生時間與改進建議，可列印或存成 PDF。
  **The grading report separates handling errors from machining errors**: handling errors are procedure and safety mistakes such as crashes, a chuck key left in or measuring while turning; machining errors are sizes and finish out of specification, or unsuitable cutting conditions or support. Each is listed with its time and advice, and the report can be printed or saved as PDF.
- **成績匯出**：每次交件都會記錄（最多 300 筆），「任務」分頁可填姓名或學號、匯出 CSV、清除紀錄。只存在瀏覽器，不會上傳。
  **Score export**: every submission is recorded (up to 300); the Tasks tab takes a name or student ID, exports CSV and clears the records. They stay in the browser and are never uploaded.
- **完全離線**：three.js 與字型內嵌在 `index.html`，下載這一個檔案就能在沒有網路的教室使用，也不再連到任何外部網站。檔案由約 0.7 MB 變成約 2.8 MB（壓縮傳輸約 1.2 MB）。
  **Fully offline**: three.js and the fonts are embedded in `index.html`, so that one file runs in a classroom with no internet and no longer contacts any other site. The file grows from about 0.7 MB to 2.8 MB (about 1.2 MB compressed).
- **視角快速切換**：鍵盤 1～6 直接選視角，V（或按下手把右搖桿）換下一個，Shift+V 換上一個。
  **Quick view switching**: keys 1–6 pick a view, V (or pressing the gamepad's right stick) goes to the next one and Shift+V to the previous one.
- 「關於」、頁尾與 README 寫明本模擬器不能取代實機訓練。
  The About dialog, footer and READMEs state that the simulator is not a substitute for hands-on training.
- **頂心壓力**：尾座頂上工件後，可用「頂心頂緊一點／放鬆一點」（「機台」分頁，或點 3D 尾座）調整推力，頂上時預設約 1 kN。太鬆會晃動、留下振紋，讓刀也變大；太緊時頂心發燙冒煙，再不處理軸承會燒壞，細長工件則會被頂彎（兩種新事故，共 25 種；後果模式關閉時改為自動停主軸）。工件受熱伸長，會越頂越緊，粗車幾刀後要再檢查。頂彎的界線用一端固定、一端頂住的挫曲公式計算；尾座剛性與軸承發熱是概略值，沒有用實機校正。
  **Center pressure**: with the tailstock center in place, "Tighten / Ease the center a little" (Machine tab, or click the 3D tailstock) sets the thrust, about 1 kN to begin with. Too loose and the work rattles, gets marks and deflects more; too tight and the center smokes and its bearing burns out, or slender work bows (two new accidents, 25 in all; with consequence mode off the spindle stops instead). The work grows longer as it heats and presses harder, so check again after a few roughing passes. Bowing uses the buckling formula for a bar fixed at one end and supported at the other; tailstock stiffness and bearing heating are rough values, not calibrated on a real lathe.
- **工件受熱膨脹**：切削熱讓工件變熱、直徑變大，剛車完量測會偏大，放涼後就變小。例如 Ø48 的 S45C 比室溫高 40 °C 時，放涼後小約 0.02 mm。開切削液，或停車按「等工件放涼」（直接跳過等待；任務中計入用時）可以避免。任務一律以放涼後的尺寸評分；溫熱時鉸孔會提醒孔會縮小。整支工件當成同一個溫度，流進工件的熱是概略比例，長度方向的膨脹不計；教學課程與 DEMO 不受影響。
  **Thermal growth**: cutting heat warms the work and its diameter grows, so it measures large straight after a cut and shrinks as it cools: Ø48 S45C 40 °C above room temperature ends up about 0.02 mm smaller. Use coolant, or stop and press "Let the work cool" (skips the wait; counted in the task time). Tasks are graded at the cooled size, and reaming warm work warns that the hole will shrink. The whole part is taken as one temperature, the share of heat entering it is a rough value, and growth in length is ignored; lessons and DEMOs are unaffected.
- **深孔越鑽越難**：超過直徑 3 倍深之後，排屑越來越難、扭矩越來越大，每次能鑽的深度逐漸縮短；切屑快塞滿時鑽頭聲變沉並提醒，孔壁也變粗。扭矩到極限鑽頭就會折斷，由進給量、孔深與切屑堵塞程度一起決定。自動鑽孔會跟著縮短每次啄鑽的深度，「數據」分頁也會預估。切削液有助排屑，鑄鐵與黃銅的碎屑較好排。
  **Deep holes get harder**: past 3 diameters chips are harder to clear, torque rises and the safe peck gets shorter; the drill sounds labored and a warning appears before the flutes fill up, and the wall gets rougher. The drill breaks at its torque limit, set by feed, depth and packed chips together. Automatic drilling shortens its pecks to match and the Data tab gives a forecast. Coolant helps clear chips, and the short chips of cast iron and brass clear more easily.
- **顫振（振刀）**：吃刀太寬、工件伸出太長或轉速太高時會振刀：發出尖銳聲（越細長越低沉），機台與手把震動，表面留下斜斜的振紋、粗糙度變差，刀具磨耗加快。減少吃刀量、降低轉速、加大進給量或頂住尾座就會停；穩定地再輕車一刀可以去掉振紋。「數據」分頁會預估目前設定會不會振刀。例如 S45C Ø20 伸出 150 mm、450 rpm、0.2 mm/rev，吃刀約 0.37 mm 以上會振。以再生顫振的穩定極限計算，阻尼與機台剛性是概略值，沒有用實機校正。搪孔、螺紋、壓花、倒角與 DEMO 不計；作品集與切下的工件不顯示振紋（粗糙度有記錄）。
  **Chatter**: a cut that is too wide, too much overhang or too high a speed makes the work chatter: it squeals (lower pitched the more slender the work), the machine and gamepad shake, slanted marks appear, the surface gets rougher and the tool wears faster. A lighter cut, lower speed, higher feed or the tailstock stops it, and a stable light pass removes the marks. The Data tab predicts whether the current settings will chatter. For example S45C Ø20 sticking out 150 mm at 450 rpm and 0.2 mm/rev chatters above about 0.37 mm deep. It uses the regenerative stability limit; damping and machine stiffness are rough values, not calibrated on a real lathe. Boring, threading, knurling, chamfering and DEMOs are not included; gallery parts and parted-off pieces do not show the marks (their roughness is recorded).
- **切屑顏色**：鋼與不鏽鋼的切屑依溫度由銀白變成草黃、褐、紫、藍、灰藍（概略估計，依切削速度、進給量、切削液與磨耗）。鋁、銅、黃銅與鑄鐵不變色。
  **Chip colour**: steel and stainless chips turn from silver to straw, brown, purple, blue and grey-blue with temperature (a rough estimate from speed, feed, coolant and wear). Aluminium, copper, brass and cast iron chips do not change.
- **崩刃前的爆裂聲**：刀尖過熱、磨耗到極限或吃刀太接近上限時，會先聽到斷續的爆裂聲，越來越密。模擬速度調快時，也至少有 0.8 秒的前兆才會崩刃（一次吃刀超過上限，或高速鋼刀切熱處理鋼，仍會立刻崩）。
  **Crackle before the tool breaks**: an overheated tip, a worn-out edge or a cut close to the limit crackles first, more and more often. Even at high simulation speed there is at least 0.8 s of warning before the tool chips (a cut past the limit, or HSS on hardened steel, still breaks it at once).
- **師傅模式**（「機台」分頁，預設關，存在本機）：隱藏刀尖溫度、磨耗、建議清單與切削中的文字預警，只靠看和聽判斷；主軸停下來後，操作紀錄列出剛才的徵兆。安全連鎖、下一步提示與事故報告照常，教學課程與 DEMO 中不作用。
  **Master mode** (Machine tab, off by default, remembered on this device): hides tip temperature, wear, the advice list and text warnings while cutting, so you judge by eye and ear; once the spindle stops, the operation log lists the signs that came up. Interlocks, next-step hints and accident reports stay on, and it has no effect in lessons and DEMOs.
- **細長棒料高速甩彎**：裝夾新料時可選「主軸後方伸出長度」（300～900 mm），棒料穿過主軸孔、後端沒有支撐。轉速接近臨界轉速會先提醒，超過就甩彎（新事故）。臨界轉速用懸臂梁的自然頻率計算：Ø12 鋼棒伸出 900 mm 約 635 rpm。夾頭前方的工件依目前輪廓計算，細頸後面留著大頭時最危險；Ø12×250 的直棒約 8,200 rpm，在這台車床上不會發生。
  **Slender bars whip at speed**: when clamping new stock you can choose how far the bar sticks out behind the spindle (300–900 mm, unsupported). Near the critical speed a warning appears; past it the bar whips and bends (new accident). The critical speed is the natural frequency of a cantilever: about 635 rpm for a Ø12 steel bar sticking out 900 mm. Work in front of the chuck is checked from its current profile, and a heavy end behind a thin neck is the worst case; a plain Ø12×250 bar is good for about 8,200 rpm, so it does not happen on this lathe.
- **偏心工件高速甩出**：四爪夾頭可選「隨手放上」（偏心 6～9 mm）。離心力超過 200 N 時提醒、機台震動；力矩超過夾持容量的一半，約 3 秒後夾爪鬆脫，工件甩出（新事故，「一半」與「3 秒」是教學用的概略值）。後果模式關閉時，連鎖會擋下這兩種開車。事故共 21 種。
  **Off-centre work is thrown out**: the 4-jaw chuck can be loaded "by eye" (6–9 mm off centre). Above 200 N of centrifugal force a warning appears and the machine shakes; when its moment passes half the grip capacity the jaws let go after about 3 s and the work flies out (new accident; "half" and "3 s" are rough teaching values). With consequence mode off, the interlock refuses to start in both cases. There are now 21 kinds of accident.
- **長切屑纏繞**：鋼、鋁、純銅用 0.15 mm/rev 以下的自動進給車削時，切屑不會斷，越積越長，在刀座旁纏成一團；太多時會刮傷工件（粗糙度變差）。停主軸後用鉤子清掉；主軸還在轉就用手拉或用鉤子勾，會被捲進去（新事故）。0.15／0.2 mm/rev 是教學用的概略分界，實際還看刀片斷屑槽與吃刀量。事故共 22 種。
  **Tangled long chips**: turning steel, aluminium or copper with a power feed of 0.15 mm/rev or less makes chips that do not break; they grow into a nest by the tool post and, when there are too many, scratch the work (worse roughness). Stop the spindle and clear them with a hook; pulling them by hand or with a hook while the spindle turns drags it in (new accident). 0.15/0.2 mm/rev is a rough teaching limit; in reality it also depends on the chip breaker and depth of cut. There are now 22 kinds of accident.
- **砂布拋光**：新的加工方式，磨平刀痕、降低粗糙度（最低約 Ra 0.4 µm），直徑只小不到 0.01 mm。砂布可以裝在夾具上（安全，預設），或徒手拿著兩端（危險）：徒手貼在旋轉的工件上約 2.5 秒，或碰到夾爪，就會連手一起捲進去（新事故；「2.5 秒」是演出用的，真實情況無法預料）。後果模式關閉時會擋下徒手拋光。事故共 23 種、加工方式共 14 種。
  **Emery polishing**: a new operation that smooths tool marks and lowers the roughness (down to about Ra 0.4 µm) while taking less than 0.01 mm off the diameter. The cloth goes in a holder (safe, the default) or is held by both ends in bare hands (dangerous): after about 2.5 s on turning work, or on touching a jaw, it drags the hand in (new accident; the 2.5 s is staged, in reality it cannot be predicted). With consequence mode off, polishing by hand is refused. There are now 23 kinds of accident and 14 operations.
- **畫面導覽**：從「教學」分頁的「畫面導覽」打開，用 7 張說明卡依序指出 3D 車床、DRO、手輪、緊急停止、右側分頁，最後建議從第 1 課開始（可直接開始）。外框與變暗不擋操作，隨時可以略過。打開網站時不會自動出現，一進來就能直接操作車床。手機上看不到的目標會改成置中說明。
  **Screen tour**: opened with "Screen tour" on the Lessons tab, seven cards point out the 3D lathe, the DRO, the handwheels, the E-stop and the tabs, and end by suggesting lesson 1 (with a button to start it). The highlight and dimming do not block anything and the tour can be skipped at any time. It never opens by itself, so the lathe is ready to operate as soon as the page loads. On a phone, cards whose target is hidden are shown centred.
- **手輪微調開關**：「機台」分頁「開關」區新增「手輪微調」（預設關，存在本機）。開啟後拖曳手輪（3D 手輪與觸控手輪）的轉動量變成 1/5，用滑鼠或手指也能精確進刀；滾輪不受影響。第 3 課也會提到。
  **Fine handwheels switch**: a new "Fine handwheels" switch under Switches on the Machine tab (off by default, remembered on this device). When on, dragging a handwheel (3D or touch) turns it 1/5 as far, so a mouse or finger can make precise moves; the scroll wheel is unchanged. Lesson 3 mentions it.
- **吃刀過深的事故前預警**：手動切削時吃刀量超過上限的 75 %，會先出現黃色提醒（4 秒一次）並讓手把輕震；吃刀量過半上限起，切削聲會變沉變大、馬達聲被拖慢，在被擋下或後果模式的事故發生前就聽得出來。
  **Warning before cutting too deep**: when a manual cut goes past 75% of the depth limit, a yellow warning appears (at most every 4 s) and a gamepad gives a light rumble; from half the limit up, the cutting sound gets deeper and louder and the motor sounds strained, so you can hear it before the cut is stopped or, in consequence mode, before the accident.
- **R3 圓弧成型刀**：新的加工方式「圓弧成型」，半圓刀刃橫向切入就把 R3 圓弧印在工件上（3D、放大圖 A、自動車一刀、讀值與進給量提醒都支援）。
  **R3 radius form tool**: a new "Radius forming" operation whose half-round edge copies an R3 arc into the work when plunged (3D model, Detail A, auto pass, readouts and a feed warning).
- **兩個圓弧任務**：「R 溝槽（成型刀）」評溝槽底徑、位置與圓弧形狀；「圓頭銷（分段車削）」照座標表車出階梯，再用兩個手輪修掉稜角，評 R5 輪廓偏差，只車階梯不修整拿不到圓弧的分數。評分新增「圓弧輪廓」與「溝槽位置」兩種項目。
  **Two radius tasks**: "R groove (form tool)" grades the groove bottom diameter, position and arc form; "Round-end pin (step turning)" has you cut steps from a coordinate table and blend the corners with both handwheels, graded on the R5 profile error (steps alone do not earn the arc points). Grading gains "radius profile" and "groove position" items.

### 變更 Changed
- 任務中發生的後果模式事故現在一律扣分（每次 5 分，合計最多 30 分）。以前只認得部分訊息，像旋轉中量測、變速打壞齒輪都沒有扣到。
  Every consequence mode accident during a task now costs points (5 each, 30 at most). Before, only some messages were recognized, so accidents such as measuring while turning or smashing the gears were missed.
- **修正 3D 切屑沒有畫出來**：切屑飛出與落在切屑盤的模型一直被誤判為看不見而略過，現在會正常顯示。
  **Fixed: 3D chips were never drawn**: chips flying off and lying in the tray were wrongly skipped as out of view; they now show.
- **修正「自動車一刀」第二刀起沒有切到**：外徑與仿形車削連按兩次以上時，起始直徑誤把上一刀留下的肩部算進去，整刀走在空中。現在每按一次直徑都會再減少 2a。
  **Fixed: the auto pass cut nothing from the second pass on**: for turning and profiling, the starting diameter wrongly included the shoulder left by the previous pass, so the tool ran in the air. Each press now takes another 2a off the diameter.
- **細長工件會讓刀**：車外徑、錐度與仿形車削時，工件被切削力推開，車出來比刻度大：懸臂時末端較粗，頂住尾座時中間較粗。例如 S45C Ø20 伸出 150 mm，吃刀 0.5 mm、進給 0.2 mm/rev，端部約大 0.09 mm。用尾座頂住、減少吃刀量，或最後不進刀再走一兩刀（空走刀）就能改善。後果模式開或關都一樣；短而粗的工件幾乎不變，DEMO 不受影響。徑向力取主切削力的 0.3 倍，是概略值；夾頭與頂心的彈性、搪孔刀桿的讓刀還沒有計算。
  **Slender work deflects**: when turning diameters, tapers and profiles the cutting force pushes the work away and it comes out larger than the dial says: thicker at the free end, or in the middle when the tailstock supports it. For example S45C Ø20 sticking out 150 mm, 0.5 mm deep at 0.2 mm/rev, is about 0.09 mm over size at the end. Use the tailstock, take lighter cuts, or finish with a spring pass or two. It works the same with consequence mode on or off; short, stout work hardly changes and DEMOs are unaffected. The radial force is taken as 0.3 of the main cutting force, a rough value; the give of the chuck and centre and of boring bars is not included yet.
- **活頂心改成細長型**：前段 Ø9、長 22 mm，直徑 Ø10 左右的工件頂上尾座後也有空間車外徑。原本約 Ø30 以下的工件一下刀就撞到頂心。
  **Slim live centre**: a Ø9 nose 22 mm long leaves room to turn work down to about Ø10 with the tailstock in place. Before, anything under about Ø30 hit the centre as soon as the cut began.
- **後果模式預設開啟，接受危險操作**：自由練習與任務中，原本被擋下的危險操作現在都能做，並用 3D 演出後果。事故從 5 種增加到 17 種，新增：自動進給撞進夾頭、反轉切削、把刀壓進不轉的工件、用崩損的刀硬切、鑽頭折斷、旋轉中變速打壞齒輪（頭座透視）、兩種進給同時接合、馬達過載燒毀（先冒煙、轉速變慢）、細長工件被推彎（依懸臂梁撓度計算）、頂著尾座切斷、旋轉中量測、手套被捲入。事故發生時慢動作播放並把視角移到出事的位置；報告加上機台、工件、刀具、人員的損壞程度與對人的危險。馬達、齒輪箱、護板損壞後要維修才能再用。曾經手動關閉後果模式的人維持關閉。
  **Consequence mode is on by default and accepts unsafe operations**: in free practice and tasks, unsafe operations that used to be blocked can now be done, and the result plays out in 3D. Accidents grow from 5 to 17 kinds; new ones are the power feed running into the chuck, cutting in reverse, pushing the tool into stationary work, cutting with a broken tool, snapped drills, changing speed while turning (see-through headstock), engaging both feeds, motor burn-out (smoke and slowing first), slender work bending (cantilever deflection), parting against the centre, measuring while turning, and a glove being caught. Accidents play in slow motion with the camera moved to the spot, and the report adds damage levels for machine, workpiece, tool and people plus the danger to people. A broken motor, gearbox or apron must be repaired before use. If you had switched the mode off yourself, it stays off.
- **刀座鎖緊手柄的角度**：四方刀座的鎖緊手柄原本平行中心線、指向夾頭，改成朝操作者與尾座側、與中心線成 45°；第 1 課「車刀與四方刀座」補上為什麼不能朝向夾頭。
  **Tool post lock handle angle**: the four-way tool post handle pointed along the lathe axis at the chuck; it now points toward the operator and tailstock at 45°, and lesson 1 explains why it must not point at the chuck.
- **DEMO 標示兩軸聯動**：西洋棋兵、圓球把手、陀螺、車床頂心的曲面與斜面是兩軸同時移動車出來的，卡片加上「示範：兩軸聯動」標籤、精車步驟註明是示範效果，並說明手動車床要用複式刀座、成型刀或分段車削再修整。
  **DEMOs marked as two-axis**: the chess pawn, ball knob, spinning top and lathe centre DEMOs cut their curves and slopes by moving both axes at once; their cards now carry a "Demo: two axes at once" tag, the finishing step says it is a demo effect, and a note explains how a manual lathe does it (compound rest, form tool, or step cuts blended by hand).
- **冒煙測試**：也會確認打開網站時沒有導覽或課程擋著、停在「設定」分頁，並從「教學」分頁走完畫面導覽。
  **Smoke test**: also checks that the page opens on the Setup tab with no tour or lesson running, and steps through the screen tour from the Lessons tab.
- **冒煙測試涵蓋更多功能**：`tests/smoke_test.py` 除了任務評分與 DEMO，也會開始並離開第 1 課、從 `tests/fixtures/sample.lathe.json` 匯入作品並在 3D 檢視重播、切換低畫質開關，並用手機尺寸（390×844、觸控）載入頁面，檢查 3D 畫面正常、沒有比螢幕寬的內容；等待時間放寬，減少在較慢機器上誤判失敗。
  **Smoke test covers more features**: besides task grading and a DEMO, `tests/smoke_test.py` now starts and leaves lesson 1, imports a part from `tests/fixtures/sample.lathe.json` and replays it in the 3D viewer, toggles the low graphics switch, and loads the page on a phone-sized touch screen (390×844), checking that the 3D view starts and nothing is wider than the screen; waits are longer so slower machines do not fail by mistake.

### 修正 Fixed
- 裝過「主軸後方伸出」的棒料後開始任務或 DEMO，新料不再跟著伸出（原本高速時會甩彎出事故）。
  Starting a task or DEMO after loading a bar that sticks out behind the spindle no longer keeps the overhang (it could whip at speed).
- DRO 先按 X0 再按 Z0（或相反）時，前一軸的歸零會保留。
  Zeroing one DRO axis no longer clears the zero of the other.
- 後果模式關閉時，任務中的車刀崩刃、切削力超過夾持力、刀座撞到夾頭、鑽頭扭矩到極限、頂心壓太緊、徒手拿砂布與旋轉中清切屑也會扣分；3 秒內只有數字不同的同一種訊息只扣一次。
  With consequence mode off, tasks now also deduct points for a chipped tool, a cut the chuck cannot hold, the tool post hitting the chuck, a drill at its torque limit, an over-tightened center, hand-held emery cloth and clearing chips while turning. Repeats within 3 s that differ only in their numbers count once.
- 同一次移動先切到料再被擋下時，切掉的部分會立刻顯示並記進作品紀錄。
  When a move cuts and is then stopped, the cut now shows at once and is recorded for the gallery.
- 鍵盤：視窗開著時按鍵不再動到機台，Esc 改為關閉視窗（沒有視窗時仍是緊急停止）；用 Tab 移到按鈕後可用空白鍵按下；Ctrl+L 等瀏覽器組合鍵不再觸發功能。
  Keyboard: keys no longer reach the machine behind an open window, where Esc closes the window (otherwise it is still the E-stop); Space presses a button reached with Tab; browser shortcuts such as Ctrl+L no longer trigger actions.
- 夾頭上沒有工件時，建議轉速不再顯示「Infinity rpm」。
  The speed hint no longer shows "Infinity rpm" when the chuck is empty.
- **尾座頂住時的撓度算得太小**：原本一律當成懸臂的 1/36，中央低估約 8 倍，靠近夾頭更多；改用一端固定、一端頂住的梁計算。
  **Deflection with the tailstock was too small**: it was always 1/36 of the cantilever value, about 8 times too low at mid-span and more near the chuck; it now uses a beam fixed at the chuck and supported at the centre.
- **損壞的作品不再被覆蓋**：作品集裡讀不出來的作品，原本會在下次存檔時永久消失；現在保留原始資料，並可下載。
  **Damaged gallery parts are no longer overwritten**: parts that could not be read used to vanish for good at the next save; the original data is now kept and can be downloaded.
- **圓弧成型的完成訊息**：原本會顯示「undefined」。
  **Radius forming message**: it used to end with "undefined".
- **切斷不再被誤判成工件推彎**：進給 0.1 mm/rev 以上切斷，快切斷時會跳出「工件太細長」的事故。切槽裡的細頸現在不列入撓度計算，工件會正常落下。
  **Parting off is no longer reported as bent work**: at 0.1 mm/rev and above, the last bit of the neck set off the "too slender" accident. The neck in the groove is now left out of the deflection, and the piece drops as it should.
- **吃刀過深的後果依夾持負載決定**：夾持負載超過 100% 工件才會飛出；夾得住時改為車刀崩刃。訊息改為顯示實際的切削深度。
  **Too deep a cut now follows the grip load**: the work flies out only when the load is over 100%; if the chuck holds, the tool breaks instead. The message now gives the real depth of cut.
- **夾持力檢查涵蓋更多加工**：搪孔、切斷、圓弧成型、倒角、鑽孔、車螺紋也會檢查夾頭抓不抓得住，「數據」分頁的夾持負載也列入前五種。壓花、中心鑽、鉸孔的扭矩很小，不計。
  **Clamping check covers more operations**: boring, parting, radius forming, chamfering, drilling and threading are now checked too, and the grip load on the Data tab includes the first five. Knurling, centre drilling and reaming need little torque and are left out.
- **刀座會撞到夾頭**：原本只檢查刀尖，刀座會穿進夾頭。刀座的位置也往尾座側移，讓車刀夾在靠夾頭的一側。
  **The tool post can hit the chuck**: only the tool tip was checked, so the post passed through the chuck. The post also moved toward the tailstock, so the tool sits on its chuck side.
- **撞進夾頭的後果分級**：慢轉時崩刀；600 rpm 以上工件被撞飛（新事故）；自動進給先剪斷安全銷（新事故），換安全銷前自動進給不能用；半螺帽沒脫開最嚴重。600 rpm 是教學用的概略分界。事故共 19 種。
  **Graded chuck crashes**: at low speed the tool breaks; from 600 rpm the work is knocked out (new accident); the power feed breaks its shear pin first (new accident) and stays dead until the pin is replaced; a half-nut left engaged is the worst. 600 rpm is a rough teaching threshold. There are now 19 kinds of accident.

## [1.3.0] - 2026-12-15

### 新增 Added
- **低畫質（省電）開關**：「設定」分頁「開關」區新增「低畫質（省電）」（預設關，存在本機）。開啟後 3D 畫面解析度上限 1 倍、像素上限約 120 萬、不畫陰影、每秒最多約 30 格，工件圓周分段減少（一般 72→48、螺紋 128→96），切削時重建工件網格的間隔由 70 ms 拉長到 180 ms；作品集的 3D 檢視也一併降低解析度。陰影、解析度與幀率立即生效，反鋸齒在重新整理頁面後才改變。解析度已自動降到最低、畫面仍持續過慢時，會提示一次可以開啟低畫質。
  **Low graphics (power saving) switch**: a new "Low graphics (power saving)" switch under Switches on the Settings tab (off by default, remembered on this device). When on, the 3D view is limited to 1× resolution and about 1.2 megapixels, draws no shadows and runs at most about 30 frames per second; the workpiece uses fewer segments around its circumference (72→48, or 128→96 for threads) and is rebuilt every 180 ms instead of 70 ms while cutting; the parts gallery's 3D viewer also renders at lower resolution. Shadows, resolution and frame rate change at once; anti-aliasing changes after the page is reloaded. If the device stays too slow even after the resolution has been lowered as far as it goes, the app suggests turning the switch on, once.

### 變更 Changed
- **效能改善（手機、平板較不卡頓）**：切削液粒子重複使用，不再每格產生數百個暫時物件；落地的切屑沿用已算好的位置，切屑沒有移動時不重新上傳給 GPU；工件網格改用重複使用的緩衝區與 16 位元索引；零件標示每格只計算一次清單，位置沒變就不寫 DOM；作品集的 3D 檢視只在旋轉、縮放或換刀次時重繪，不再每格重繪。three.js 改用同版本的壓縮檔（`three.module.min.js`），首次載入的檔案約小一半；離線快取版本升為 v2。
  **Performance (less stutter on phones and tablets)**: coolant particles are reused instead of creating hundreds of temporary objects every frame; chips that have landed keep their computed placement, and the chip instances are not re-uploaded to the GPU while no chip moves; the workpiece mesh is built in reused buffers with 16-bit indices where possible; part labels compute their list once per frame and only touch the DOM when a label moves; the parts gallery's 3D viewer redraws only when rotated, zoomed or stepped instead of every frame. three.js is now loaded as the minified build of the same version (`three.module.min.js`), about half the download on first load; the offline cache version is bumped to v2.
- **專案文件與協作**：README 拆成英文 `README.md` 與中文 `README.zh-TW.md`，並新增「為什麼做這個」與「給老師」段落；新增 `CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、Issue 範本（錯誤回報、功能建議／現場回饋、翻譯）與 PR 範本；新增 GitHub Actions CI（建置檢查、`index.html` 是否已重建、瀏覽器冒煙測試）。第三方聲明從 `LICENSE` 移到 `THIRD_PARTY_NOTICES.md`，讓 GitHub 正確辨識為 MIT 授權。README 動畫重新編碼（新增 `tools/optimize_gif.py`），四個 GIF 合計由 10.5 MB 降到 4.6 MB。
  **Project docs and collaboration**: the README is split into English `README.md` and Chinese `README.zh-TW.md`, with new "Why?" and "For teachers" sections; added `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, issue templates (bug report, idea or shop-floor feedback, translation) and a pull request template; added GitHub Actions CI (build check, built `index.html` up to date, browser smoke test). Third-party notices moved from `LICENSE` to `THIRD_PARTY_NOTICES.md` so GitHub recognizes the MIT license. The README animations are re-encoded (new `tools/optimize_gif.py`), from 10.5 MB to 4.6 MB for the four GIFs.

### 修正 Fixed
- 「數據」分頁的「刀況」兩條進度條並排時，面板較窄就被擠得幾乎看不到，英文標籤還會換行疊到數值；改成上下兩列各佔滿寬度，「換刀片」按鈕放在右側。
  The two tool-condition bars on the Data tab sat side by side, so in a narrow panel they were squeezed almost out of sight and the English labels wrapped onto the values; they are now stacked full width with the "Change insert" button on the right.
- 更新 README 截圖（v1.2.0 介面：複式刀座、刀況與夾持讀值、老師傅講評）。
  Updated the README screenshots to the v1.2.0 interface (compound rest, tool condition and grip readouts, the master's verdict).

## [1.2.0] - 2026-12-11

### 新增 Added
- **四爪單動夾頭與百分表找正**：「裝夾新料」可選三爪自動定心夾頭或四爪單動夾頭。四爪夾頭的 3D 模型有四支各自進退的爪與外緣的調整螺桿方孔；裝上的工件隨機偏心（跳動 0.3～1.2 mm），開車時看得到工件偏擺，沒找正前車刀不能切削。點夾頭選「百分表找正」（或下一步提示的「找正」）開啟找正視窗：左邊是從尾座看的夾頭正視圖（偏心放大 25 倍）、右邊是一圈 100 格（每格 0.01 mm）的百分表；用滑桿或「第 N 爪朝上」按鈕用手轉動夾頭（3D 夾頭跟著轉），可將百分表歸零，讀值、最大、最小與擺動即時顯示。選一支爪後依 0.5／0.1／0.05／0.01 mm 鎖緊或放鬆（對面的爪自動配合），照「讀值差的一半」逐步調整，轉滿一圈擺動小於 0.02 mm 就完成找正，四爪均勻鎖緊，之後和三爪一樣切削。DEMO、任務與教學課程固定用三爪夾頭。
  **Four-jaw independent chuck and dial-indicator truing**: "Load new stock" can now fit a three-jaw self-centering chuck or a four-jaw independent chuck. The four-jaw chuck's 3D model has four independently moving jaws with square adjusting-screw sockets on the rim. The work is loaded off-center at random (0.3–1.2 mm runout), visibly wobbles when the spindle runs, and cannot be cut until it is trued. Click the chuck and choose "True with dial indicator" (or "True" in the next-step hint) to open the truing window: on the left, the chuck seen from the tailstock (offset magnified 25×); on the right, a dial indicator with 100 divisions of 0.01 mm. Turn the chuck by hand with the slider or the "Jaw N up" buttons (the 3D chuck turns too), zero the indicator, and watch the reading, maximum, minimum and swing live. Select a jaw and tighten or loosen it by 0.5/0.1/0.05/0.01 mm (the opposite jaw follows), adjusting by half the difference in readings; once a full turn swings less than 0.02 mm the work is true, all four jaws are tightened evenly, and it cuts just like the three-jaw chuck. DEMOs, tasks and lessons always use the three-jaw chuck.
- **新材料：純銅 C1100、熱處理鋼 58 HRC**：純銅（紅銅色、長捲切屑）軟而黏，切削速度太低時積屑刃讓表面粗糙度變成 1.8 倍（其他材料 1.5 倍），並提醒加切削油。熱處理鋼（58 HRC）切削力大、建議切削速度很低（碳化物約 40 m/min）；裝料時提示「熱處理鋼需用 CBN 刀片，傳統車床不建議」，用高速鋼車刀一切就崩刃。「認識車床」新增「常用車削材料」說明卡，切削劑說明補上純銅與熱處理鋼。
  **New materials: pure copper C1100 and hardened steel 58 HRC**: copper (copper-red, long curled chips) is soft and sticky; at too low a cutting speed the built-up edge makes the surface 1.8× rougher (1.5× for other materials), with a reminder to use cutting oil. Hardened steel (58 HRC) needs a high cutting force and a very low cutting speed (about 40 m/min with carbide); loading it warns that it needs CBN inserts and is not recommended on a conventional lathe, and an HSS tool chips at the first cut. "Lathe parts" gains a "Common turning materials" card, and the cutting-fluid card covers copper and hardened steel.
- **刀具溫度、磨耗與崩刃**：刀座上的車刀會發熱與磨耗。刀尖溫度依實際切削速度與建議值的比例、進給量與吃刀量上升，沒切削或開切削液時下降（鑄鐵乾切削，切削液不算）；磨耗依簡化的 Taylor 刀具壽命公式累積，高速鋼刀對轉速比碳化物敏感得多，過熱時磨得更快。磨耗超過 60% 時理論粗糙度變粗（最多 2 倍），讀值與成品表面都會反映。刀尖溫度過高持續數秒、磨耗到極限，或吃刀量太接近上限時**崩刃**：一般模式警告並停止進給，後果模式演出崩刃碎片與新的事故報告「車刀崩刃」；之後必須換刀才能切削。「數據」分頁新增「刀況」條（刀尖溫度、刀具磨耗）與「換刀片」按鈕（停車後才能換），換加工種類或刀具材質也會換上新刀；溫度過高、磨耗超過 60% 會提醒。任務評分不額外扣分，但磨耗過大時改進建議會提醒「精車前請換刀片」。DEMO 不累積磨耗，教學課程只提醒、不崩刃。
  **Tool temperature, wear and chipping**: the tool on the tool post now heats up and wears. Tip temperature rises with the ratio of actual to recommended cutting speed, the feed and the depth of cut, and falls when not cutting or with coolant (cast iron is cut dry, so coolant does not count there). Wear builds up following a simplified Taylor tool-life law; HSS is far more sensitive to speed than carbide, and an overheated tool wears faster. Past 60% wear the theoretical roughness gets worse (up to 2×), in the readouts and on the finished surface. Overheating for a few seconds, a worn-out edge or cutting too close to the depth limit **chips the tool**: in normal mode you get a warning and the feed stops; in consequence mode the edge shatters with fragments and a new "tool chipped" accident report. Either way the tool must be changed before cutting again. The Data tab gains tool-condition bars (tip temperature, wear) and a "Change insert" button (spindle stopped); changing the operation or tool material also fits a new tool. Overheating and wear past 60% give reminders. Tasks take no extra points off, but heavy wear adds "change the insert before finishing" to the advice. No wear in DEMOs; lessons only warn and never chip the tool.
- **夾持力與工件慣量**：夾頭多了「夾緊程度」。自由練習裝上新料時只用手轉緊（30%），要用夾頭扳手鎖緊：點夾頭上的扳手選「鎖緊夾頭」，或按「開關」區的「夾頭」按鈕，每次 +35%，到 100% 才算鎖緊（扳手的 T 形把手會跟著轉）；扳手選單也可以放鬆夾頭（0%）。依材料密度計算工件質量與轉動慣量，夾持扭矩容量依夾緊程度、夾持長度與直徑估算，需求扭矩是切削力 × 切削半徑，加上伸出長度造成的力臂（尾座頂住時大幅減少）。夾持負載超過 80% 黃色警告，超過 100% 一般模式擋下並警告、後果模式工件鬆脫飛出（新的事故報告「夾頭沒鎖緊」）；夾頭放鬆就開車，主軸起動的慣性也會讓工件打滑。伸出超過直徑 4 倍又沒用尾座頂住時，切削會提醒「伸出過長」。讀值區新增「夾緊程度」「夾持負載」與工件質量，開機檢查清單與下一步提示多了「鎖緊夾頭」，「一鍵開機準備」會順便鎖緊。DEMO、任務與教學課程的料都已鎖緊；第 2 課新增「用扳手鎖緊夾頭」一步。材料資料補上密度。
  **Clamping force and workpiece inertia**: the chuck now has a tightness. New stock in free practice is only hand-tight (30%) and must be tightened with the chuck key: click the key on the chuck and choose "Tighten chuck", or press the Chuck button under Switches, +35% each time; it is tight only at 100% (the key's T-handle turns as you tighten). The key menu can also loosen the chuck (0%). The workpiece mass and moment of inertia come from the material density; the clamping torque capacity is estimated from tightness, grip length and diameter, and the demand is cutting force × cutting radius plus a lever arm from the stick-out (much smaller with the tailstock center in). A grip load over 80% gives a yellow warning; over 100% the move is blocked with a warning, or in consequence mode the workpiece comes loose and flies out (a new "chuck not tightened" accident report). Starting the spindle with the chuck loosened makes the work slip from its own inertia. Cutting with more than 4× diameter stick-out and no tailstock support gives a "stick-out too long" reminder. The readouts gain chuck tightness, grip load and workpiece mass; the start-up checklist and next-step hints gain "tighten the chuck", and "One-click start-up" tightens it too. Stock in DEMOs, tasks and lessons is already tight; lesson 2 gains a "tighten the chuck with the key" step. Materials now carry their density.
- **後果模式**：「設定」分頁的背隙設定下方新增「顯示錯誤操作的後果」開關（預設關，存在本機；教學課程與 DEMO 中一律關閉）。開啟後，以下錯誤不再被安全連鎖擋下，而是演出後果：夾頭扳手沒取下就開車 → 扳手被甩飛落地；吃刀量過大 → 工件從夾頭鬆脫飛出，夾頭清空（按 R 重新裝料）；車刀撞夾爪或尾座頂心 → 刀尖崩裂、碎片飛出，換刀（重新選一次加工種類或換刀具材質）前不能再切削。每次事故有撞擊聲、手把／手機震動、畫面短暫震動，1 秒後出現「事故報告」（發生了什麼、原因、正確做法、示意維修費用）。飛出物件約 3 秒後淡出移除，只呈現機器、工件、刀具的損壞。後果模式下未完成個人防護檢查就開電源會顯示紅色警告，任務中記一次安全扣分。
  **Consequence mode**: a new "Show what mistakes cause" switch under the backlash setting on the Settings tab (off by default, remembered on this device; always off during lessons and DEMOs). When on, these mistakes are no longer blocked by the interlocks but play out: starting with the chuck key in → the key is flung out and falls; too deep a cut → the workpiece comes loose and flies out of the chuck, leaving it empty (press R to load new stock); running the tool into the jaws or the tailstock center → the tip chips, fragments fly, and the tool cannot cut until it is changed (select the operation again or change the tool material). Each accident has a crash sound, gamepad/phone vibration and a short screen shake, followed after a second by an accident report (what happened, cause, what to do instead, illustrative repair cost). Flung objects fade out after about 3 s; only damage to the machine, workpiece and tool is shown. In consequence mode, turning on the power without the PPE check shows a red warning and counts as a safety fault in tasks.
- **遊戲手把與震動回饋**：支援標準配置的遊戲手把（Xbox、PS 等，Chrome）：左搖桿轉縱向手輪、右搖桿進刀／退刀（類比速度，死區 0.15）、十字鍵微調一格、LB／RB 轉複式刀座、LT／RT 切換倍率 ×1／×10／×100（十字鍵一格 0.01／0.1／1 mm）、A 自動車一刀、B 緊急停止、X 量測、Y 零件標示；手輪移動和鍵盤一樣有背隙與刻度。切削時手把依切削量輕震，刻度每轉過一格短震一下，撞刀時強震；手機與平板在撞刀時震動。「設定」分頁新增「震動回饋」開關（預設開）。第一次偵測到手把會顯示按鍵說明。
  **Gamepad and haptic feedback**: standard-mapping gamepads (Xbox, PlayStation, … in Chrome) are supported: left stick turns the carriage handwheel, right stick feeds in and out (analog speed, 0.15 dead zone), the D-pad moves one step, LB/RB turn the compound rest, LT/RT switch the multiplier ×1/×10/×100 (0.01/0.1/1 mm per D-pad step), A runs an auto pass, B is the emergency stop, X measures and Y toggles part labels; handwheel moves have backlash and dial readings just like the keyboard. The pad rumbles lightly with the cutting load, ticks as the dial passes each division and jolts on a crash; phones and tablets vibrate on crashes. A new "Vibration" switch on the Settings tab (on by default) turns this off. The button layout is shown the first time a pad is detected.
- **老師傅講評**：交件評分結果最上方多了老師傅（自繪頭像）的一句講評。台詞依主要問題挑選：有安全扣分時先講最危險的（扳手沒拔、撞刀、亂牙、主軸還在轉就量測或變速、吃刀量過大、鉸刀倒轉或頂底、鑽太深或壓太深、沒開車就進刀），否則看沒拿滿分的項目（尺寸、錐度、表面粗糙度、螺紋牙深、壓花），再依分數區間誇獎或要你重來；每組 2～4 句隨機抽，語氣嚴厲但不罵人。台詞集中在 `src/js/data/master-lines.js`，方便補充老師傅的口頭禪。每個任務也會在本機保留前 5 名成績（含日期與用時），顯示在評分結果，任務清單的最佳成績滑過可看。
  **The master's verdict**: the grading result now opens with a one-line remark from an old master machinist (a drawn avatar). The line depends on the main problem: safety faults come first, worst first (chuck key left in, crashes, cross-threading, measuring or changing speed with the spindle running, too deep a cut, reversing or bottoming the reamer, drilling or knurling too deep, feeding in without the spindle running); otherwise the feature that lost the most points (size, taper, surface finish, thread depth, knurl); otherwise praise or "start over" by score. Each group has 2–4 lines picked at random, stern but never abusive. The lines live in `src/js/data/master-lines.js` so the master's own sayings can be added easily. Each task also keeps its top 5 scores on this device (with date and time taken), shown in the result and when hovering the best score in the task list.
- **收工與日常保養（第 7 課）**：「機台」分頁新增「收工保養」按鈕（主軸停止、電源關閉後才能按），帶你做完收工：確認停機斷電 → 清除切屑（點切屑盤或床軌，切屑會消失；提醒用刷子或鉤子，不可以用手）→ 擦拭床面與滑台 → 床軌、導螺桿與進刀桿上油（上過油的地方閃一下油光）→ 刀具退回、尾座退到床尾 → 取下工件、擦拭夾頭。完成後記錄日期；如果上次切削過卻沒有收工保養，下次開機前的提示會先提醒檢查床軌與油位。也可從「教學」分頁的課程列表開始，原本規劃的第 7～10 課順延為第 8～11 課。
  **End-of-day care (lesson 7)**: a new "End-of-day care" button on the Machine tab (available once the spindle is stopped and the power is off) walks you through shutting down: confirm the machine is stopped and switched off → clear the chips (click the chip tray or the ways and the chips disappear, with a reminder to use a brush or hook, never your hands) → wipe the bed and slides → oil the ways, lead screw and feed rod (oiled surfaces flash with a brief sheen) → back off the tool and move the tailstock to the end of the bed → unload the work and wipe the chuck. The date is saved when you finish; if the machine was used for cutting last time without the end-of-day routine, the start-up hints first remind you to check the ways and the oil level. It can also be started from the lesson list on the Lessons tab; the planned lessons 7–10 become 8–11.
- **開機前個人防護檢查**：開機流程在「開啟總電源」前多一步，勾選 4 項（不戴手套、袖口扣好或穿短袖、長髮盤起戴帽、戴護目鏡），每項附上原因；同一次瀏覽只要檢查一次，重新裝料不用再做。第 2 課「安全與開機」的第一步改為實際完成這份檢查表。
  **Pre-start personal protection check**: the start-up steps gain a check before "turn on the main power": tick 4 items (no gloves, cuffs buttoned or short sleeves, long hair tied up under a cap, safety glasses), each with the reason why. It is needed once per visit, not after every new bar. The first step of lesson 2 "Safety and start-up" now has you fill in this checklist.
- **撞機音效**：車刀撞到夾爪或尾座頂心、搪孔刀撞到實心端面、吃刀量過大、壓花過深、鉸刀頂底、主軸沒轉就碰到工件時，會有用 Web Audio 即時合成的金屬撞擊聲（強度依情況不同）。遵守靜音設定，DEMO 不會觸發。
  **Crash sound**: hitting the chuck jaws or the tailstock center, running the boring bar into solid material, too deep a cut, knurling too deep, bottoming the reamer or touching the work with the spindle stopped now plays a metallic crash, synthesized live with Web Audio (louder for harder hits). It respects the sound setting and never plays during a DEMO.
- **作品集**：面板新增「作品」分頁。每支料的每一刀都會自動記錄（加工方式、轉速、進給與切削後的輪廓），可以收藏夾頭上的工件或切斷落下的成品。收藏的作品可用獨立的 3D 檢視旋轉、縮放觀看，並以滑桿或「重播切削過程」逐刀重播當初是怎麼車出來的；顯示全長、最大外徑、最小內孔、表面粗糙度、刀數與切削時間。作品可下載成 `.lathe.json` 檔案再匯入、匯出 STL（可 3D 列印），或產生分享連結（作品資料壓縮在網址裡，不需伺服器），對方開啟連結即可看 3D 模型與重播，並加入自己的作品集。作品集保存在瀏覽器。
  **Parts gallery**: a new "Gallery" tab in the panel. Every pass on the current bar is recorded automatically (operation, speed, feed and the resulting profile), and you can keep the part in the chuck or the piece that was parted off. Kept parts open in their own 3D viewer to rotate and zoom, and a slider or "Replay the machining" steps through how the part was made, pass by pass; the viewer shows overall length, largest OD, smallest bore, surface roughness, number of passes and cutting time. Parts can be downloaded as `.lathe.json` files and imported again, exported as STL (for 3D printing), or shared with a link (the part is compressed into the URL, no server needed); whoever opens the link sees the 3D model and the replay and can add it to their own gallery. The gallery is stored in the browser.
- **互動式教學課程**：面板新增「教學」分頁，讓沒碰過車床的人一步一步學會操作。每一步說明要做什麼、為什麼，鏡頭會轉到要操作的零件，做對了自動進到下一步，做錯會提醒；上方提示列同步顯示目前步驟，完成的課程保存在瀏覽器。先推出 6 課：認識車床（14 步）、安全與開機（15 步：含開機前檢查油位、用扳手鎖緊夾頭）、手輪與刻度（11 步：DRO 歸零、刻度一格多少、直徑與半徑、背隙）、轉速與進給（13 步：V = πDN／1000、依材料與刀具算轉速選檔位、進給量與理論粗糙度、粗車與精車，步驟中即時顯示計算結果）、對刀與端面車削（15 步：碰端面設 Z0、車端面、試車外徑量測後「對刀設定 X」）、外徑車削（20 步：照圖面粗車兩刀、停車量測、算出精車量，精車到 Ø46 ±0.1、長 40）。
  **Interactive lessons**: a new "Lessons" tab in the panel teaches complete beginners step by step. Each step says what to do and why, turns the camera to the part to use, moves on by itself when done correctly and warns about mistakes; the bar at the top shows the current step, and finished lessons are saved in the browser. Six lessons so far: Lathe parts (14 steps), Safety and start-up (15 steps, including the pre-start oil check and tightening the chuck with the key), Handwheels and dials (11 steps: zeroing the DRO, dial divisions, diameter vs radius, backlash), Speeds and feeds (13 steps: V = πDN/1000, working out the speed from material and tool and choosing a gear, feed and theoretical roughness, roughing vs finishing, with live calculations in the steps), Touching off and facing (15 steps: touch the face for Z0, face the end, test-cut and measure the OD, then "Set X"), and OD turning (20 steps: two roughing passes to a drawing, stop and measure, work out the finishing cut, and finish to Ø46 ±0.1 × 40 long).
- 面板新增「任務」分頁：9 個加工任務（入門、基礎、進階），每題有工程圖、尺寸公差與操作提示，「放大圖 A」以藍色虛線顯示目標輪廓。開始任務會換上指定材料。
  New "Tasks" tab in the panel: 9 machining tasks (beginner, basic, advanced), each with a drawing, tolerances and tips; Detail A shows the target profile as a blue dashed line. Starting a task clamps the specified stock.
- 交件評分：停車後依外徑、內徑、孔深、肩部位置、全長（切斷後的成品）、錐角、螺紋牙深、壓花範圍、倒角、表面粗糙度給分，超出公差 2 倍內給一半；撞刀、亂牙、吃刀過深、扳手未取下等危險操作每次扣 5 分（最多 30 分），並列出改進建議。各任務最佳成績保存在瀏覽器。
  Grading: after stopping the spindle, points are given for outside and bore diameters, hole depth, shoulder positions, overall length (of the parted-off piece), taper angle, thread depth, knurl coverage, chamfer and surface roughness, with half points within twice the tolerance. Each unsafe action (crash, split thread, cut too deep, chuck key left in, …) costs 5 points (30 at most), and the result lists what to improve. The best score for each task is saved in the browser.
- **尾座鑽孔**：「加工方式」新增中心孔與鑽孔，尾座換上 A 型中心鑽或 Ø3～Ø20 HSS 麻花鑽頭，轉尾座手輪推動套筒進給（行程 120 mm），也可設定鑽孔深度後自動鑽孔。沒有先鑽中心孔，鑽頭會在端面滑動偏擺，把孔鑽歪、鑽大；手動鑽孔每 2～3 倍直徑要把鑽頭退出孔外排屑（啄鑽），否則切屑塞住排屑槽，自動鑽孔會自己啄鑽。中心鑽鑽太深、鑽頭撞到夾頭、套筒伸到極限都會警告；大鑽頭建議先鑽導孔。
  **Tailstock drilling**: the operation list gains center drilling and drilling. The tailstock takes a type A center drill or a Ø3–Ø20 HSS twist drill, fed by turning the tailstock handwheel (120 mm quill travel), or drilled automatically to a set depth. Without a center hole the drill walks on the face and drills an oversize, off-center hole; when drilling by hand the drill must be pulled clear to clear chips every 2–3 diameters (peck drilling) or the flutes clog, and automatic drilling pecks by itself. Center drilling too deep, hitting the chuck and running out of quill travel give warnings; a pilot hole is recommended for large drills.
- **90° 倒角車刀**：「加工方式」新增倒角，選 C0.5～C3，在端面外緣車出 45° 倒角，也可手動車。
  **90° chamfering tool**: the operation list gains chamfering (C0.5–C3), which cuts a 45° chamfer on the outer edge of the face, automatically or by hand.
- 新增任務「鑽孔與倒角」（鋁合金 Ø30 × 60）：中心孔、Ø10 鑽孔深 25 mm、C1 倒角，評分包含孔徑、全徑孔深與倒角；沒先鑽中心孔把孔鑽大時會提示。
  New task "Drilling and chamfering" (aluminium Ø30 × 60): center hole, Ø10 hole 25 mm deep and a C1 chamfer, graded on hole diameter, full-diameter depth and chamfer, with a hint when skipping the center hole made the hole oversize.
- **鉸孔**：「加工方式」新增鉸孔，尾座換上 Ø6～Ø20 H7 HSS 機械鉸刀，轉尾座手輪或自動鉸孔到設定深度。鉸刀只有前端導角切削：底孔要比鉸刀小 0.1～0.3 mm（鑽頭新增 Ø5.8、Ø7.8、Ø9.8、Ø11.8、Ø15.8、Ø19.7），裕量太大孔會鉸大、太小只會摩擦；轉速太高孔會鉸大，進給量不當或沒加切削油孔壁變粗；底孔太小或鉸到孔底會「頂到」並停止。鉸刀在孔內不可反轉，也不能修正鑽歪、鑽大的孔。
  **Reaming**: the operation list gains reaming. The tailstock takes a Ø6–Ø20 H7 HSS machine reamer, fed by the tailstock handwheel or automatically to a set depth. Only the reamer's lead chamfer cuts: the hole must be 0.1–0.3 mm under size (new Ø5.8, Ø7.8, Ø9.8, Ø11.8, Ø15.8 and Ø19.7 drills). Too much allowance or too high a speed reams the hole oversize, too little allowance only rubs, and a wrong feed or no cutting oil leaves a rough wall; a hole that is too small, or reaching the bottom of the hole, stops the reamer. The spindle cannot be reversed with the reamer in the hole, and reaming cannot correct an off-center or oversize hole.
- 新增任務「鉸孔」（S45C Ø30 × 60）：中心孔、Ø9.8 鑽孔、Ø10 H7 鉸孔深 20 mm，評分包含 H7 孔徑（量到 0.001 mm）、鉸孔深度與內孔粗糙度 Ra 1.6。工件現在也記錄內孔粗糙度：鑽孔約 Ra 6.3，搪孔依進給量與刀鼻半徑，鉸孔約 Ra 0.8。
  New task "Reaming" (S45C Ø30 × 60): center hole, Ø9.8 drill, then ream Ø10 H7 to 20 mm deep, graded on the H7 bore size (measured to 0.001 mm), reamed depth and bore roughness Ra 1.6. The workpiece now also records bore roughness: about Ra 6.3 drilled, from feed and nose radius when bored, and about Ra 0.8 reamed.
- DEMO「軸套」與「V 型皮帶輪」改成實際用尾座鑽孔：中心孔 → 導孔 → 鑽孔（啄鑽排屑），再搪孔。
  The "Bushing" and "V-belt pulley" DEMOs now really drill from the tailstock (center hole, pilot hole, then the full drill with pecking) before boring.
- 工件每一段會記錄最後一刀留下的理論表面粗糙度，切削速度低於建議值的 30% 時粗糙度變差。
  Each section of the workpiece now records the theoretical roughness left by the last cut; cutting below 30% of the recommended speed makes it rougher.

### 改進 Changed
- 術語統一：「小刀台」一律改稱「複式刀座」，零件介紹與第 1 課第一次出現時註明「俗稱小刀台」；簡體中文為「小刀架（俗称小拖板）」。
  Terminology: the Chinese UI now always calls the compound rest 複式刀座 instead of the colloquial 小刀台 (noted as the common name where the part is first introduced). The English UI is unchanged.
- **原始碼改為分資料夾的模組化架構**：原本單一的 `src/lathe.src.html` 拆成 `src/index.html`（頁面結構）、`src/styles/`（11 個樣式表）、`src/js/`（36 個 ES 模組，依 core、i18n、data、sim、render、input、ui、audio、features、app 分類）與 `src/locales/`（翻譯）。`tools/build.py` 改為把這些檔案打包成發布用的單檔 `index.html`，網址、離線雙擊開啟與 GitHub Pages 部署方式都不變；開發時可用新的 `tools/serve.py` 直接執行模組版。
  **Sources are now split into folders and modules**: the single `src/lathe.src.html` became `src/index.html` (markup), `src/styles/` (11 style sheets), `src/js/` (36 ES modules grouped into core, i18n, data, sim, render, input, ui, audio, features and app) and `src/locales/` (translations). `tools/build.py` now bundles them into the single-file `index.html`, so the URL, double-click use and GitHub Pages deployment are unchanged; the new `tools/serve.py` runs the module version for development.
- 預設語言為英文，依瀏覽器語系自動切換繁體中文（`zh-TW`、`zh-HK`、`zh-MO`、`zh-Hant`）或簡體中文；翻譯改在 three.js 載入前套用，英文使用者不會先看到一閃而過的中文畫面。
  English is the default language; Traditional or Simplified Chinese is picked from the browser language. Translations are now applied before three.js loads, so English users no longer see the Chinese UI flash first.
- 新增 `tests/smoke_test.py`：用瀏覽器檢查五種語系的載入、語言選擇、3D 畫面、英文介面是否有漏翻，以及任務評分與 DEMO。
  Added `tests/smoke_test.py`, a browser test that checks loading, language selection, the 3D view and leftover Chinese in the English UI for five browser languages, and runs a task grading and a DEMO.
- 換搪孔刀時，只在端面還沒有孔的情況下才自動預鑽；已用尾座鑽好的孔會保留。
  Switching to the boring bar only pre-drills when the face has no hole yet, so a hole drilled from the tailstock is kept.
- 面板分頁按鈕稍微縮窄，英文介面的關閉鈕不再貼到右緣。
  Panel tab buttons are slightly narrower so the close button no longer touches the right edge in English.

### 修正 Fixed
- 3D 機台的縱向手輪與橫向手輪在畫面上重疊，看起來互相卡住（搪孔時橫向滑台退到最內，兩輪幾乎相碰）。縱向手輪往左下移，橫向滑台在全行程內兩輪都保持間隙。
  In the 3D machine the carriage handwheel and the cross-slide handwheel overlapped and looked jammed (when boring, with the cross slide all the way in, they nearly touched). The carriage handwheel has moved down and to the left, leaving clearance over the whole cross-slide travel.
- 車端面時一直跳「吃刀量過大」：車刀 X 在外徑內側（例如上一刀車到中心後）往夾頭方向縱向進 0.5 mm，會被當成徑向吃刀十幾 mm。現在縱向切入端面時，只檢查軸向切入量（上限 max(2, 半徑 × 0.1) mm），一次縱向切入太深才警告；橫向進給車端面時以端面車削深度檢查。外徑車削的判斷不變。
  Facing kept stopping with "Depth of cut too large": moving the tool toward the chuck by 0.5 mm with X inside the OD (for example after the previous pass ended at the center) counted as a radial cut of well over 10 mm. Moving along Z into the face now checks only how far the tool goes into the face (at most max(2, radius × 0.1) mm), so only a plunge that is too deep warns, and feeding across the face checks the facing depth. The check for OD turning is unchanged.
- 橫向自動進給車端面時，模擬速度高或畫面更新慢的情況下，會在還沒到中心前就判定「已到中心」而脫開，端面中心留下一圈沒車到；現在會先車到中心再脫開。
  When facing with the cross auto feed at a high simulation speed or a low frame rate, the feed could disengage as "reached the center" before getting there, leaving an uncut ring in the middle of the face. It now cuts to the center before disengaging.

## [1.1.2] - 2026-12-05

### 改進 Changed
- 手機、平板按「全螢幕」時改用瀏覽器真正的全螢幕，收掉網址列；用返回鍵離開時按鈕會同步。電腦維持只放大 3D 畫面（Esc 是緊急停止）；iPhone Safari 不支援，只放大 3D 畫面。
  On phones and tablets, "Full screen" now uses the browser's real fullscreen and hides the address bar; leaving with the back gesture keeps the button in sync. Desktop still only enlarges the 3D view (Esc is the emergency stop); Safari on iPhone does not support it and only enlarges the 3D view.
- 很矮的直立手機（高度 600px 以下，例如 360×640 扣掉網址列）操作台再壓縮一級，3D 畫面變大。
  On very short portrait phones (600 px tall or less, e.g. 360×640 minus the address bar) the control dock is compacted further, leaving more room for the 3D view.

### 修正 Fixed
- 扣掉網址列後高度 560px 以下的直立手機被當成橫向，改用右側浮動面板，「細部 A」與座標顯示蓋住上方按鈕；現在依螢幕方向判斷，一律使用直立版面。
  Portrait phones 560 px tall or less (after the address bar) were treated as landscape: they got the floating side panel, and the detail view and readout covered the top buttons. Orientation is now checked, so they always get the portrait layout.
- v1.1.1 在電腦上按「全螢幕」後按 Esc，會同時離開全螢幕並觸發緊急停止；現在電腦不使用瀏覽器全螢幕。
  In v1.1.1, pressing Esc after "Full screen" on a desktop both left fullscreen and triggered the emergency stop; desktops no longer use browser fullscreen.

## [1.1.1] - 2026-12-05

### 改進 Changed
- 3D 機台中不會移動、材質相同的零件合併成單一網格，大幅減少每幀繪圖呼叫次數，低階裝置更順暢。
  Static machine parts sharing a material are merged into one mesh, cutting draw calls per frame.

### 修正 Fixed
- 重建夾爪時釋放舊的幾何資料，避免反覆換料後記憶體持續增加。
  Old jaw geometry is disposed when the jaws are rebuilt, so memory no longer grows after repeated stock changes.

## [1.1.0] - 2026-12-05

### 新增 Added
- **牙標**：在錯誤刻線合上半螺帽會亂牙；可用主軸反轉、半螺帽不放開的方式退回。
  Thread dial: closing the half-nut on the wrong line splits the thread; reverse the spindle to back out.
- **手輪背隙**：換向時有死區（機台面板可調），刻度環與 DRO 會差幾格。
  Handwheel backlash with an adjustable dead zone.
- **小刀台手輪**（`[` `]` 鍵）：車螺紋沿 29.5° 單側進刀，車錐度沿錐角進給。
  Compound rest handwheel (`[` `]` keys), feeding along 29.5° for threads or along the taper angle.

### 改進 Changed
- **單畫面版面**：電腦、平板、手機都不需捲動；手機直立時面板為底部抽屜、橫向為浮動面板，轉向時自動收起；標題列與下方操作列依實際寬度自動精簡。
  Single-screen layout on desktop, tablet and phone (portrait drawer, landscape floating panel); header and dock compact themselves by width.
- **省電繪圖**：畫面無變化時不重繪（閒置約 1 fps，上限約 60 fps）、限制畫布像素、效能不足時自動降解析度、降低陰影更新頻率、背景分頁暫停音效。
  Power-saving rendering: redraw only on change, capped pixel ratio, adaptive resolution, throttled shadows, sound paused in background tabs.
- 更新 README、程式內說明（小刀台按鍵）、英文翻譯與截圖。
  Updated README, in-app help, English translations and screenshots.

## [1.0.0] - 2026-11-28

首次公開發布。 First public release.

### 新增 Added
- 瀏覽器即可執行的單一 HTML 檔 3D 傳統車床模擬器（three.js）。
  Single-file 3D conventional lathe simulator running in the browser.
- 直接操作 3D 機台：手輪、主軸操作桿、自動進給桿、半螺帽、緊急停止、夾頭扳手、護罩、刀座、尾座。
- 安全連鎖：扳手未取下或護罩未關不能開車、旋轉中不能變速或量測、自動進給與半螺帽互鎖、吃刀過深與撞機警告。
- 8 種加工（外徑、端面、搪孔、螺紋、錐度、壓花、仿形、切斷）與 9 種 DEMO 自動加工。
- 數位顯示器（DRO）、切削數據計算、主軸慣性與即時合成音效。
- 學習內容：37 個零件的 3D 介紹、車床規格、車刀幾何、切削劑、安全守則、計算練習與隨堂測驗。
- 繁體中文、簡體中文（大陸術語）、English 三種語言，依瀏覽器語系自動切換；`tools/build.py` 產生多語版本。

[未發布 Unreleased]: https://github.com/samlin0925/lathe-simulator/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/samlin0925/lathe-simulator/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/samlin0925/lathe-simulator/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/samlin0925/lathe-simulator/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/samlin0925/lathe-simulator/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/samlin0925/lathe-simulator/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/samlin0925/lathe-simulator/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/samlin0925/lathe-simulator/releases/tag/v1.0.0
