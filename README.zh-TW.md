<h1 align="center">傳統車床操作模擬器</h1>

<p align="center">
  <b>一台可以學、可以考、還可以故意弄壞的 3D 傳統車床，打開瀏覽器就能用。</b><br>
  親手轉手輪、扳操作桿，看切屑隨溫度變色。免費開源、免安裝、不連網也能用。
</p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="https://img.shields.io/badge/▶%20立即試用-免費線上版-2f6b55?style=for-the-badge" alt="立即試用，免費線上版"></a>
  <a href="#-給老師"><img src="https://img.shields.io/badge/🎓%20給老師-課堂直接用-1f5f8b?style=for-the-badge" alt="給老師"></a>
</p>

<p align="center">
  <a href="https://github.com/samlin0925/lathe-simulator/actions/workflows/ci.yml"><img src="https://github.com/samlin0925/lathe-simulator/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/samlin0925/lathe-simulator/releases/latest"><img src="https://img.shields.io/github/v/release/samlin0925/lathe-simulator" alt="最新版本"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/three.js-WebGL-black" alt="three.js">
  <img src="https://img.shields.io/badge/runs%20in-any%20browser-orange" alt="Runs in the browser">
  <img src="https://img.shields.io/badge/PWA-works%20offline-5a3fc0" alt="PWA, works offline">
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20繁中%20%7C%20简中-blue" alt="English, Traditional and Simplified Chinese">
  <a href="https://github.com/samlin0925/lathe-simulator/stargazers"><img src="https://img.shields.io/github/stars/samlin0925/lathe-simulator?style=social" alt="GitHub stars"></a>
</p>

<p align="center"><a href="README.md">English</a> ｜ <b>繁體中文</b></p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="docs/demo-chess-pawn.gif" width="820" alt="DEMO：車床用黃銅棒料一步步車出西洋棋兵，切斷後掉進切屑盤"></a>
  <br><sub>從棒料到西洋棋兵：端面、粗車、仿形精車、切斷（DEMO 模式，加速播放）。<a href="https://samlin0925.github.io/lathe-simulator/">自己車車看 →</a></sub>
</p>

<table align="center">
<tr>
<td align="center"><b>14</b><br><sub>種加工</sub></td>
<td align="center"><b>8</b><br><sub>種材料</sub></td>
<td align="center"><b>25</b><br><sub>種事故</sub></td>
<td align="center"><b>11</b><br><sub>個評分任務</sub></td>
<td align="center"><b>7</b><br><sub>堂互動課程</sub></td>
<td align="center"><b>9</b><br><sub>個自動 DEMO</sub></td>
<td align="center"><b>3</b><br><sub>種語言</sub></td>
<td align="center"><b>0</b><br><sub>安裝與帳號</sub></td>
</tr>
</table>

---

### 🚀 打開後先玩這四件事

1. **看一個零件怎麼車出來**：到「DEMO」分頁選西洋棋兵或陀螺，車床會從棒料一路車完，成品掉進切屑盤。
2. **做一件老師叫你千萬別做的事**：夾頭扳手不要拿下來，直接開主軸。看扳手甩飛，再讀事故報告。
3. **自己動手車**：主軸運轉時拖曳縱向手輪，DRO 和工件會跟著每一圈變化。
4. **交件給老師傅打分數**：開始任務 1，照圖車好後按「交件評分」，看看老師傅怎麼講評你的作品。

**[▶ 開啟模擬器](https://samlin0925.github.io/lathe-simulator/)**：電腦、平板、手機都能用，什麼都不用安裝，也不會上傳任何資料。

### 為什麼做這個？

真的車床很貴、出錯代價高，又是全班輪流用，初學者能實際上機的時間往往只有幾個小時。而最典型的錯誤（夾頭扳手忘了拿、吃刀太深、車螺紋亂牙），偏偏是最不能在真機台上試的。

這個模擬器讓你反覆練習操作流程、故意犯這些錯，看看會發生什麼事。它是 **3D 傳統車床（普通車床／高速車床）**，不是 CNC 或 G-code 模擬器：每個動作都用手操作，跟工廠現場一樣。

### ✨ 亮點

<table>
<tr>
<td width="50%" valign="top">

**🎛️ 親手轉手輪**<br>
自己轉縱向、橫向手輪，DRO、刻度環與工件跟著每個動作變化，換向時還有背隙。

<img src="docs/handwheel-turning.gif" alt="主軸運轉中用滑鼠轉動縱向手輪，DRO 的 Z 值隨車刀沿工件切削而變化">

</td>
<td width="50%" valign="top">

**💥 後果模式：25 種弄壞車床的方法**<br>
危險操作不會被擋下，而是用 3D 演出後果：扳手甩飛、自動進給撞進夾頭、手套被捲入……每次事故都有報告：原因、正確做法與示意維修費用。

<img src="docs/consequence-mode.gif" alt="後果模式：夾頭扳手還插在夾頭上就啟動主軸，扳手被甩飛並出現事故報告">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**🏆 照工程圖加工、依公差評分**<br>
11 個附公差的任務，從第一刀外徑到螺紋、H7 鉸孔與圓弧輪廓。逐項尺寸給分，「操作失誤」與「加工錯誤」分開列出，最後由老師傅講評一句。

<img src="docs/task-grading.png" alt="交件評分視窗，列出各尺寸得分與講評">

</td>
<td width="50%" valign="top">

**🧩 收藏、重播、拿去 3D 列印**<br>
每一刀自動記錄。收藏作品、3D 旋轉觀看、逐刀重播、匯出 STL 3D 列印，或傳分享連結給別人開啟。

<img src="docs/parts-gallery.gif" alt="作品集：西洋棋兵從原料逐刀重播，再用 3D 檢視旋轉">

</td>
</tr>
</table>

### 🔬 跟現場一樣會「出狀況」的物理

不只是長得像車床。工件會依你的切法產生反應，背後是機械加工教科書裡模型的簡化版：

| 你這樣做… | …模擬器會這樣 | 背後的模型 |
|---|---|---|
| 細長工件吃刀太深 | 車出來一頭粗一頭細，末端較粗 | 懸臂梁撓度 |
| 吃刀太寬、轉速太高、伸出太長 | 振刀、尖銳聲、斜斜的振紋 | 再生顫振穩定極限 |
| 猛切又不開切削液 | 刀尖變燙、磨耗、爆裂聲，然後崩刃 | Taylor 刀具壽命 |
| 重切後馬上量 | 量起來偏大，放涼後變小 | 熱膨脹 |
| 尾座頂心頂太緊 | 頂心冒煙，或細長工件被頂彎 | 一端固定、一端頂住的挫曲 |
| 主軸後方伸出長棒料又開高速 | 超過臨界轉速就甩彎 | 懸臂梁自然頻率 |
| 在牙標錯誤刻線合上半螺帽 | 亂牙 | 牙標邏輯 |

鋼的切屑會隨溫度由銀白變草黃、紫、藍；低進給時長切屑會纏成一團；孔越深越要勤退刀排屑。開啟 **師傅模式** 會隱藏儀表，只靠眼睛和耳朵判斷。數值是教學用的概略值，沒有用實機校正（見[免責聲明](#免責聲明)）。

### 一句話看完所有功能

- **14 種加工**可在同一支工件上接續：外徑、端面、搪孔、車螺紋、錐度、壓花、仿形、圓弧成型、切斷、中心孔、鑽孔、鉸孔、倒角、砂布拋光。
- **8 種材料**：S20C、S45C、SUS304、鋁 6061、快削黃銅 C3604、鑄鐵 FC250、純銅 C1100、熱處理鋼 58 HRC，切削力、切削速度、密度、顏色、切屑形狀各不相同。
- **三爪與四爪夾頭**：四爪夾頭要用百分表找正到跳動 0.02 mm 以內才能切削。
- **7 堂從零開始的互動課程**：認識車床、安全與開機、手輪與刻度、轉速與進給、端面車削、外徑車到公差、收工保養。
- **9 種 DEMO 自動加工**：階級軸、M20 螺桿、壓花手柄、車床頂心、西洋棋兵、軸套、V 型皮帶輪、圓球把手、陀螺。
- **學習與練習**：37 個車床零件的 3D 介紹、9 種題型的計算練習、隨堂測驗。
- **到處都能跑**：單一 HTML 檔，不連網也能開，可安裝成 PWA；支援滑鼠、觸控、鍵盤、遊戲手把（含震動）；英文、繁體中文、简体中文。

### 🆕 v1.4 新功能

- 更真實的切削物理：振刀、細長工件讓刀、受熱膨脹、頂心壓力、深孔越鑽越難。
- 後果模式的事故從 v1.3 的 5 種增加到 25 種。
- 評分報告把「操作失誤」和「加工錯誤」分開列出，所有交件紀錄可匯出 CSV。
- 完全離線：three.js 與字型內嵌在 `index.html`，一支隨身碟就能讓整間教室使用。

完整紀錄見 [CHANGELOG.md](CHANGELOG.md)。

<details>
<summary><b>完整功能清單（點擊展開）</b></summary>


- **直接操作機器**：拖曳 3D 手輪、點擊操作桿、開關、緊急停止、夾頭扳手、護罩、刀座（換刀）、尾座。
- **真實的操作流程與安全連鎖**：扳手沒取下不能開車、護罩未關主軸無法啟動、旋轉中不能變速或量測、自動進給與半螺帽互鎖；吃刀過深、撞到夾爪或頂心會警告；開機前有個人防護檢查（手套、袖口、頭髮、護目鏡）。
- **後果模式（預設開啟）**：危險操作不會被擋下，而是用 3D 演出後果，共 25 種事故：扳手甩飛、工件飛出、撞刀、自動進給頂到夾頭剪斷安全銷、半螺帽沒脫開撞進夾頭、旋轉中變速打壞齒輪、馬達過載燒毀、細長工件被推彎、主軸後方的長棒料甩彎、偏心工件甩出、鑽頭折斷、用手拉長切屑或徒手拿砂布被捲入、卡尺或手套被捲入等。只呈現機器、工件、刀具的損壞，附撞擊聲、震動與事故報告（損壞程度、對人的危險、原因、正確做法、示意維修費用）。在「機台」分頁關閉後，安全連鎖會擋下危險操作；教學課程與 DEMO 中不會發生。
- **細長工件會讓刀**：工件被切削力推開，車出來比刻度大；懸臂時末端較粗，頂住尾座時中間較粗，要靠尾座、輕切或空走刀修正。
- **顫振與感官線索**：吃刀太寬、伸出太長或轉速太高會振刀，發出尖銳聲並留下振紋；鋼的切屑依溫度由銀白變草黃、紫、藍；崩刃前會先有斷續的爆裂聲。「師傅模式」隱藏溫度、磨耗與切削中的文字預警，只靠看和聽判斷。
- **頂心壓力、受熱膨脹與深孔**：頂心太鬆工件會晃動，太緊會燒壞頂心或頂彎細長工件；剛車完的工件是熱的，量起來偏大，放涼後變小；孔越深排屑越難、扭矩越大，啄鑽要退得越勤。
- **夾持力、刀具溫度與磨耗**：夾頭要用扳手鎖緊，夾持負載依切削力、伸出長度與工件慣量計算；刀尖溫度依切削速度、進給、吃刀量與切削液變化，磨耗依簡化的 Taylor 刀具壽命累積，磨耗大表面變粗，過熱或磨到極限會崩刃，「數據」分頁有刀況條與「換刀片」。
- **三爪與四爪夾頭**：裝料時可選四爪單動夾頭，工件會偏心，要用百分表找正（轉夾頭讀表、調整四支爪）到跳動 0.02 mm 以內才能切削。
- **8 種材料**：低碳鋼 S20C、中碳鋼 S45C、不鏽鋼 SUS304、鋁合金 6061、快削黃銅 C3604、灰鑄鐵 FC250、純銅 C1100、熱處理鋼 58 HRC，各有切削力、建議切削速度、密度、顏色與切屑形狀。
- **14 種加工**：外徑、端面、搪孔、車螺紋、錐度、壓花、仿形、圓弧成型、切斷、中心孔、鑽孔、鉸孔、倒角、砂布拋光，可在同一支工件上接續加工。尾座可換中心鑽、Ø3～Ø20 鑽頭與 Ø6～Ø20 H7 機械鉸刀，轉尾座手輪推動套筒鑽孔、鉸孔：沒先鑽中心孔鑽頭會偏擺，鑽深了要退出排屑（啄鑽）；鉸削裕量、轉速、切削油不對，孔會鉸大或孔壁粗糙。
- **9 種 DEMO 自動加工**：階級軸、螺桿 M20×2.5、壓花手柄、車床頂心、西洋棋兵、軸套、V 型皮帶輪、圓球把手、陀螺；成品會掉進切屑盤。
- **作品集**：每一刀自動記錄；車好的工件或切下的成品可以收藏，用 3D 檢視旋轉觀看、逐刀重播切削過程，下載成檔案、匯出 STL（3D 列印），或產生分享連結給別人開啟。
- **11 個加工任務與評分**：從入門到進階（外徑、階級軸、端面與切斷、錐度銷、鑽孔與倒角、R 溝槽（成型刀）、鉸孔、螺桿、軸套、壓花手柄、圓頭銷（分段車削）），每題有工程圖與公差，「放大圖 A」會畫出藍色虛線目標輪廓。自己照圖加工，停車後按「交件評分」：依尺寸公差（含 H7 孔徑）、孔深、肩部位置、錐角、牙深、壓花範圍、倒角與外徑、內孔表面粗糙度給分（超出公差 2 倍內給一半），操作失誤或切削不當每次扣 5 分（最多 30 分）。評分報告把「操作失誤」（撞刀、扳手沒取下、旋轉中量測…）和「加工錯誤」（尺寸、粗糙度、切削條件）分開列出，附發生時間、改進建議與一句老師傅講評，可列印或存成 PDF；所有交件紀錄可匯出成 CSV（Excel 可開）。成績只存在瀏覽器。
- **牙標、背隙、複式刀座**：在牙標錯誤刻線合上半螺帽會亂牙，可用反轉退回法；手輪換向有背隙死區（機台面板可調），刻度環與 DRO 會差幾格；複式刀座有獨立手輪，車螺紋時沿 29.5° 單側進刀、車錐度時沿錐角進給。
- **數位顯示器（DRO）**：X（直徑／半徑）、Z、轉速與切削速度；可歸零、ABS/INC、mm/inch、對刀輸入。
- **切削數據**：切削速度、材料移除率、切削力、所需功率、理論粗糙度、加工時間，並提示是否超出建議值。
- **主軸慣性與音效**：轉速會慢慢爬升／停下；馬達、切削、切削液聲依狀況變化（可關閉）。
- **互動式教學課程**：面板的「教學」分頁從零帶你學：認識車床、安全與開機、手輪與刻度、轉速與進給、對刀與端面車削、外徑車削（照圖粗車、量測、精車到公差）、收工與日常保養（清屑、擦拭、上油）。每一步告訴你要點哪裡、為什麼，做對了自動進到下一步。
- **學習內容**：37 個零件的 3D 介紹、車床規格與種類、車刀幾何、切削劑、安全守則；9 種題型的計算練習與隨堂測驗。
- **單畫面操作台**：下一步提示會帶你完成開機流程，手輪與常用開關都在畫面下方，不用捲動頁面。電腦、平板、手機（直立或橫向）都會依螢幕大小自動調整版面：手機直立時面板改為底部抽屜，橫向時改為右側浮動面板，轉向時會自動收起面板。在手機、平板上按「全螢幕」會收掉瀏覽器網址列（iPhone 的 Safari 不支援，只會放大 3D 畫面）。
- **省電繪圖**：畫面沒有變化時不重繪 3D（閒置約每秒 1 次），最高約 60 fps；不動的機台零件合併繪製，減少約四成繪圖指令；高解析螢幕會限制畫布像素，效能不足時自動降低解析度；切到背景分頁時暫停音效，適合在平板、手機或教室電腦上長時間開著。如果 3D 畫面還是卡頓，可在「設定」分頁開啟 **低畫質（省電）**：降低解析度、關閉陰影、最多約 30 fps、工件網格較精簡（裝置持續太慢時程式也會提示）。
- **可安裝、可離線**：three.js 與字型都內嵌在 `index.html`，下載這一個檔案就能在沒有網路的教室使用；也支援 PWA，可以「加到主畫面」或安裝成應用程式。
- **三種語言**：預設英文；繁體中文、简体中文（使用中國大陸慣用術語，如卡盤、絲槓、鏜孔）依瀏覽器語系自動切換，其他語系一律英文；右上角可手動切換。

</details>

### 🎓 給老師

- **免費、免帳號、免安裝**：給學生一個連結就能用。教室電腦、Chromebook、平板、手機都能跑；沒有網路的教室，用隨身碟複製 `index.html` 就能開。
- **現成的課程架構**：從零開始的互動課程，接著是 11 個依工程圖與公差評分的加工任務，還有計算練習與隨堂測驗。
- **安全地失敗**：用後果模式讓學生看到壞習慣的代價，而沒有人會受傷。
- **成績好整理**：學生填姓名或學號後交件，成績單可存成 PDF，全部紀錄可匯出 CSV；資料不會上傳，請學生把檔案交給你。
- **成果看得到**：學生可以收藏作品、逐刀重播，並把分享連結傳給你。

如果你在課堂上使用，歡迎到 [Discussions](https://github.com/samlin0925/lathe-simulator/discussions) 分享用法：你的回饋決定下一步要做什麼。

### ❓ 常見問題

<details>
<summary><b>真的免費嗎？</b></summary>

是的。MIT 授權，沒有廣告、不用帳號、不追蹤使用者。成績與作品只存在你自己的瀏覽器裡。

</details>

<details>
<summary><b>這是 CNC 或 G-code 模擬器嗎？</b></summary>

不是。這是傳統（普通）車床：用手輪和操作桿移動車刀。多數技術人員都從這裡入門，安全習慣也是在這裡養成的。

</details>

<details>
<summary><b>沒有網路、用手機也能用嗎？</b></summary>

都可以。包含 three.js 與字型在內，全部都在一個 `index.html` 裡，可以從隨身碟開啟，也能安裝成應用程式。手機、平板直立或橫向都會自動調整版面。

</details>

<details>
<summary><b>可以取代實機練習嗎？</b></summary>

不行。它適合熟悉步驟、判斷與安全觀念，但車床的手感、力量、聲音與危險，畫面上感受不到。請在上機前後拿來練習，實際操作一定要有合格的老師或師傅在旁指導。

</details>

<details>
<summary><b>可以幫忙翻譯成其他語言嗎？</b></summary>

非常歡迎。英文介面文字都在 `src/locales/en.json` 一個檔案裡，作法見[修改文字與翻譯](#修改文字與翻譯)與 [CONTRIBUTING.md](CONTRIBUTING.md#參與貢獻中文)。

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

也可以直接雙擊 `index.html` 開啟。three.js 與字型都已內嵌，**不需要網路**。3D 畫面需要支援 WebGL 的瀏覽器（Chrome、Edge、Safari、Firefox 的新版本皆可）。

**發布到 GitHub Pages**：Repository → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main`、資料夾 `/ (root)`，儲存後約 1 分鐘即可使用。

### 操作方式

| 動作 | 方法 |
|---|---|
| 轉動手輪 | 拖曳畫面下方的大手輪或 3D 機台上的手輪；游標停在手輪上用滾輪微調（Shift 加快） |
| 操作零件 | 點擊 3D 機台上的操作桿、開關、按鈕、刀座、尾座等 |
| 旋轉／平移／縮放視角 | 拖曳空白處／右鍵拖曳／滾輪（手機：單指旋轉、雙指縮放） |
| 鍵盤 | `←` `→` 縱向移動、`↑` `↓` 進刀／退刀、`[` `]` 複式刀座、`Space` 自動車一刀、`Esc` 緊急停止、`R` 裝夾新料、`M` 量測、`L` 零件標示、`1`～`6` 選視角、`V` 換下一個視角 |
| 遊戲手把 | 左搖桿縱向手輪、右搖桿進刀／退刀、十字鍵微調一格、`LB` `RB` 複式刀座、`LT` `RT` 倍率 ×1／×10／×100、`A` 自動車一刀、`B` 緊急停止、`X` 量測、`Y` 零件標示、按下右搖桿換視角；切削與撞刀時手把會震動（「機台」分頁可關閉「震動回饋」） |
| 夾頭 | 點夾頭上的扳手鎖緊／放鬆；四爪夾頭點夾頭選「百分表找正」 |
| 面板開關 | 「機台」分頁：後果模式、震動回饋、低畫質（省電）、手輪微調（拖曳只轉 1/5）、背隙、收工保養；「教學」分頁：畫面導覽；「數據」分頁：刀況與換刀片 |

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
│   ├── vendor/               ← three.js 與字型（附授權文字），建置時內嵌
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
├── manifest.webmanifest · sw.js · icons/  ← PWA：可安裝、離線使用
├── tools/
│   ├── build.py              ← 建置：產生三語字典，把 src/ 打包成 index.html
│   ├── serve.py              ← 本機開發伺服器
│   ├── make_icons.py         ← 產生 PWA 圖示
│   ├── optimize_gif.py       ← 壓縮 README 動畫
│   └── subset_fonts.py       ← 重做內嵌字型
├── tests/
│   ├── smoke_test.py         ← 瀏覽器冒煙測試（Playwright），CI 也會執行
│   └── accident_test.py      ← 後果模式、切削與鍵盤測試；在自己電腦上跑，CI 不執行
├── .github/                  ← CI 工作流程、Issue 與 PR 範本
├── docs/                     ← 截圖與 README 動畫
├── CHANGELOG.md · ROADMAP.md ← 版本更新紀錄 · 待辦功能
├── CONTRIBUTING.md · CODE_OF_CONDUCT.md
├── LICENSE · THIRD_PARTY_NOTICES.md
└── README.md · README.zh-TW.md
```

</details>

<details>
<summary><b>開發、翻譯與技術</b></summary>

1. 安裝工具：`pip install opencc-python-reimplemented playwright`（測試另需 `python -m playwright install chromium`，或已安裝 Chrome）。
2. 執行 `python tools/build.py`：產生翻譯字典 `src/js/i18n/messages.generated.js`，並重新打包 `index.html`，同時列出還沒有英文翻譯的字串。
3. 執行 `python tools/serve.py`，開啟 `http://localhost:8000/src/` 是開發版（直接載入各模組，改完重新整理即可）；`http://localhost:8000/` 是打包後的發布版。
   開發版請用這個伺服器，不要用 `python -m http.server`：後者在 Windows 上同時載入約五十個模組時會有部分連線被拒。
4. 修改完成後再執行一次 `python tools/build.py`，並執行 `python tests/smoke_test.py` 確認五種瀏覽器語系（英文、法文→英文、繁中、香港→繁中、簡中）都能正確載入、沒有錯誤，打開就能直接操作、畫面導覽、任務評分、DEMO、第 1 課、作品集匯入與重播、低畫質開關都正常，並用手機尺寸的畫面載入一次。

模組慣例（打包工具依賴這些規則）：
- `import` 一律寫在同一行；`three`、`three/addons/…` 由 `src/index.html` 的 import map 指到 `src/vendor/three`，建置時內嵌。
- 建置時若列出「not in the embedded fonts」的字，先 `pip install fonttools brotli`，再執行 `python tools/subset_fonts.py` 重做字型並重新建置（沒做也能用，只是那些字會用系統字型）。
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

### 🤝 參與貢獻

歡迎回報問題、提供現場經驗與建議、協助翻譯或送 Pull Request，不會寫程式也能幫忙：告訴我們真的車床哪裡不一樣，一樣很有價值。入門方式請見 [CONTRIBUTING.md](CONTRIBUTING.md#參與貢獻中文)，再到 [Issues](https://github.com/samlin0925/lathe-simulator/issues) 或 [Discussions](https://github.com/samlin0925/lathe-simulator/discussions) 留言。規劃中的功能見 [ROADMAP.md](ROADMAP.md)，版本紀錄見 [CHANGELOG.md](CHANGELOG.md)。

### ⭐ 讓更多人找得到它

如果這個專案對你的教學或學習有幫助：

- **按個 ⭐**：這是其他老師和學生找到這個專案最主要的方式。
- **分享連結**給老師、同學、機械相關社團或論壇：<https://samlin0925.github.io/lathe-simulator/>
- **告訴我們**你怎麼使用它，到 [Discussions](https://github.com/samlin0925/lathe-simulator/discussions) 留言。

### 授權與作者

- 作者：**Sam Lin**（[@samlin0925](https://github.com/samlin0925)）
- 授權：[MIT License](LICENSE)；第三方元件見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。歡迎使用、修改、再發布或用於教學與商業用途，**但必須保留原作者的版權聲明與授權文字**（程式內「關於」視窗及原始碼開頭的作者資訊請勿移除）。

### 免責聲明

**本模擬器不能取代實機訓練。**它適合用來熟悉步驟、判斷與安全觀念；真的車床的切削手感、力量、聲音與危險，畫面上感受不到。操作真的車床前，一定要由合格的老師或師傅在旁指導，模擬器的成績也不代表實際操作能力。

本模擬器為教學用途，切削數值為簡化模型估算，機台外觀為通用造型示意，不代表任何特定品牌。實際加工請依機台手冊、刀具廠商建議與現場師傅指導。

---

<p align="center">
  <img src="docs/screenshot-en.png" width="49%" alt="英文介面">
  <img src="docs/screenshot-zh-TW.png" width="49%" alt="繁體中文介面">
  <img src="docs/demo-spinning-top.png" width="49%" alt="DEMO：陀螺">
  <img src="docs/parts-en.png" width="49%" alt="車床零件 3D 介紹">
</p>

<p align="center">© 2026 Sam Lin · <a href="https://github.com/samlin0925">@samlin0925</a> · MIT License</p>
