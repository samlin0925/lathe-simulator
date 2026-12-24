<h1 align="center">Conventional Lathe Simulator</h1>

<p align="center">
  <b>A 3D manual lathe you can learn on, get graded on, and crash on purpose — right in your browser.</b><br>
  Turn real handwheels, pull real levers, watch the chips change color. Free, open source, no install, works offline.
</p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="https://img.shields.io/badge/▶%20Try%20it%20now-free%20in%20your%20browser-2f6b55?style=for-the-badge" alt="Try it now, free in your browser"></a>
  <a href="#-for-teachers"><img src="https://img.shields.io/badge/🎓%20For%20teachers-ready%20for%20class-1f5f8b?style=for-the-badge" alt="For teachers"></a>
</p>

<p align="center">
  <a href="https://github.com/samlin0925/lathe-simulator/actions/workflows/ci.yml"><img src="https://github.com/samlin0925/lathe-simulator/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/samlin0925/lathe-simulator/releases/latest"><img src="https://img.shields.io/github/v/release/samlin0925/lathe-simulator" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/three.js-WebGL-black" alt="three.js">
  <img src="https://img.shields.io/badge/runs%20in-any%20browser-orange" alt="Runs in the browser">
  <img src="https://img.shields.io/badge/PWA-works%20offline-5a3fc0" alt="PWA, works offline">
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20繁中%20%7C%20简中-blue" alt="English, Traditional and Simplified Chinese">
  <a href="https://github.com/samlin0925/lathe-simulator/stargazers"><img src="https://img.shields.io/github/stars/samlin0925/lathe-simulator?style=social" alt="GitHub stars"></a>
</p>

<p align="center"><b>English</b> ｜ <a href="README.zh-TW.md">繁體中文</a></p>

<p align="center">
  <a href="https://samlin0925.github.io/lathe-simulator/"><img src="docs/demo-chess-pawn.gif" width="820" alt="DEMO: the lathe turns a chess pawn from brass bar stock, step by step, and parts it off into the chip tray"></a>
  <br><sub>From bar stock to chess pawn: facing, roughing, profile finishing and parting off in brass (DEMO mode, sped up). <a href="https://samlin0925.github.io/lathe-simulator/">Try it yourself →</a></sub>
</p>

<table align="center">
<tr>
<td align="center"><b>14</b><br><sub>operations</sub></td>
<td align="center"><b>8</b><br><sub>materials</sub></td>
<td align="center"><b>25</b><br><sub>accidents to cause</sub></td>
<td align="center"><b>11</b><br><sub>graded tasks</sub></td>
<td align="center"><b>7</b><br><sub>step-by-step lessons</sub></td>
<td align="center"><b>9</b><br><sub>automatic DEMOs</sub></td>
<td align="center"><b>3</b><br><sub>languages</sub></td>
<td align="center"><b>0</b><br><sub>installs or accounts</sub></td>
</tr>
</table>

---

### 🚀 Try these in your first five minutes

1. **Watch a part being made.** Open the DEMO tab and pick the chess pawn or the spinning top. The lathe cuts it from bar stock and drops it into the chip tray.
2. **Do the thing your instructor warned you about.** Leave the chuck key in the chuck and start the spindle. Watch the key fly out, then read the accident report.
3. **Cut it yourself.** Drag the carriage handwheel while the spindle runs and watch the DRO and the part change with every turn.
4. **Get graded.** Start task 1, turn the part to the drawing, press "Submit for grading" and see what an old master machinist thinks of your work.

**[▶ Open the simulator](https://samlin0925.github.io/lathe-simulator/)**. It runs on desktop, tablet and phone, and nothing is installed or uploaded.

### Why does this exist?

A real lathe is expensive and unforgiving, and a whole class shares it, so beginners often get only a few hours on one. The classic mistakes (a chuck key left in, a cut too deep, a split thread) are exactly the ones you can't afford to learn from on a real machine.

This simulator lets you practice the procedure as often as you like, make those mistakes on purpose, and see what would have happened. It is a **3D conventional (engine) lathe**, not a CNC or G-code simulator: every control works by hand, the way it does on the shop floor.

### ✨ Highlights

<table>
<tr>
<td width="50%" valign="top">

**🎛️ Real handwheels, real feel**<br>
Turn the carriage and cross-slide wheels yourself. The DRO, the dial ring and the part follow every move, including backlash when you reverse.

<img src="docs/handwheel-turning.gif" alt="Turning the carriage handwheel with the mouse while the spindle runs; the DRO Z value counts down as the tool cuts along the bar">

</td>
<td width="50%" valign="top">

**💥 Consequence mode: 25 ways to wreck a lathe**<br>
Unsafe moves aren't blocked; they play out in 3D. The chuck key flies out, the power feed runs into the chuck, a glove gets caught. Each accident comes with a report: the cause, the right habit and an illustrative repair bill.

<img src="docs/consequence-mode.gif" alt="Consequence mode: the spindle starts with the chuck key still in the chuck, the key is flung out and an accident report opens">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**🏆 Graded tasks from real drawings**<br>
11 tasks with tolerances, from a first OD cut to threads, H7 reamed holes and radius profiles. Every dimension is scored, handling errors are listed apart from machining errors, and a master machinist gives you a one-line verdict.

<img src="docs/task-grading-en.png" alt="Task grading dialog with points per dimension and a verdict">

</td>
<td width="50%" valign="top">

**🧩 Keep, replay and 3D-print your parts**<br>
Every pass is recorded. Keep the part, spin it in 3D, replay how it was cut, export it as STL for a 3D printer or send someone a link that opens it.

<img src="docs/parts-gallery.gif" alt="Parts gallery: a chess pawn is replayed pass by pass from raw stock, then rotated in a 3D viewer">

</td>
</tr>
</table>

### 🔬 Physics that behaves like a shop floor

It doesn't only look like a lathe. The work responds to how you cut it, with simplified versions of the models used in machining textbooks:

| You do this… | …and the simulator does this | Model behind it |
|---|---|---|
| Take a deep cut on a long, thin bar | The part comes out tapered: thicker at the free end | Cantilever deflection |
| Cut too wide, too fast, with too much overhang | It chatters, squeals and leaves slanted marks | Regenerative chatter stability limit |
| Push hard and run without coolant | The tip heats up, wears, crackles, then chips | Taylor tool life |
| Measure right after a heavy cut | It reads large, then shrinks as it cools | Thermal expansion |
| Tighten the tailstock center too hard | The center smokes, or slender work bows | Fixed–pinned buckling |
| Spin a long bar sticking out behind the spindle | It whips and bends past the critical speed | Cantilever natural frequency |
| Close the half-nut on the wrong dial line | The thread splits | Thread dial logic |

Steel chips turn from silver to straw, purple and blue as they heat, long chips tangle at low feeds, and deep holes need more frequent pecks. Turn on **Master mode** to hide the gauges and judge by eye and ear alone. The numbers are rough teaching values, not calibrated on a real machine (see the [disclaimer](#disclaimer)).

### Everything in one sentence each

- **14 operations** on one workpiece: OD turning, facing, boring, threading, taper, knurling, profiling, radius forming, parting, center drilling, drilling, reaming, chamfering and emery polishing.
- **8 materials**: S20C, S45C, SUS304, aluminium 6061, brass C3604, cast iron FC250, copper C1100 and hardened steel 58 HRC, each with its own cutting force, speed, density, color and chip form.
- **Three-jaw and four-jaw chucks**: true the four-jaw with a dial indicator to under 0.02 mm before you cut.
- **7 interactive lessons from zero**: lathe parts, safety and start-up, handwheels and dials, speeds and feeds, facing, OD turning to a tolerance, and end-of-day care.
- **9 automatic DEMOs**: stepped shaft, M20 threaded rod, knurled handle, lathe center, chess pawn, bushing, V-belt pulley, ball knob and spinning top.
- **Learn and practice**: a 3D guide to 37 lathe parts, calculation practice with 9 problem types, and a quiz.
- **Runs anywhere**: one HTML file that works offline and installs as a PWA. Mouse, touch, keyboard and gamepad (with rumble). English, Traditional Chinese and Simplified Chinese.

### 🆕 New in v1.4

- Realistic cutting physics: chatter, deflection of slender work, thermal growth, center pressure and harder deep holes.
- 25 kinds of accident in consequence mode, up from 5 in v1.3.
- The grading report separates handling errors from machining errors, and every submission can be exported as CSV.
- Fully offline: three.js and the fonts are inside `index.html`, so one file on a USB stick runs a whole classroom.

See [CHANGELOG.md](CHANGELOG.md) for the full history.

<details>
<summary><b>Full feature list (click to expand)</b></summary>

- **Operate the machine directly**: drag the 3D handwheels; click levers, switches, the emergency stop, chuck key, chuck guard, tool post (tool change) and tailstock.
- **Realistic procedure and safety interlocks**: the spindle won't start with the chuck key in or the guard open, no speed changes or measuring while it turns, auto feed and half-nut are interlocked; warnings for excessive depth of cut and crashes into the jaws or tailstock center; a personal protection check (gloves, cuffs, hair, safety glasses) before start-up.
- **Consequence mode (on by default)**: unsafe operations are not blocked but play out in 3D. There are 25 kinds of accident, including a flung chuck key, work flying out, tool crashes, the power feed running into the chuck and breaking its shear pin, a half-nut left engaged, gears smashed by changing speed while turning, a burned-out motor, slender work bending, a long bar whipping behind the spindle, off-centre work thrown out, a snapped drill, and a caliper, a glove, long chips or hand-held emery cloth being caught. Only damage to the machine, workpiece and tool is shown, with a crash sound, vibration and an accident report (damage levels, danger to people, cause, what to do instead, illustrative repair cost). Switch it off in the Machine tab to have the interlocks block unsafe operations; accidents never happen in lessons or DEMOs.
- **Slender work deflects**: the cutting force pushes the work away and it comes out larger than the dial says, thicker at the free end or, with the tailstock, in the middle. Fix it with the tailstock, lighter cuts or a spring pass.
- **Chatter and sensory cues**: too wide a cut, too much overhang or too high a speed makes the work chatter, squeal and show marks; steel chips turn from silver to straw, purple and blue with heat; an intermittent crackle comes before a tool breaks. **Master mode** hides temperature, wear and text warnings while cutting, so you judge by eye and ear.
- **Center pressure, thermal growth and deep holes**: too loose a center lets the work rattle, too tight burns the center or bows slender work; freshly cut work is hot and measures large, then shrinks as it cools; the deeper the hole, the harder chips are to clear and the higher the torque, so peck more often.
- **Clamping force, tool temperature and wear**: the chuck must be tightened with the key, and the grip load comes from the cutting force, stick-out and workpiece inertia; the tool tip heats up with cutting speed, feed, depth of cut and coolant, and wears following a simplified Taylor tool life. A worn tool leaves a rougher surface, and overheating or a worn-out edge chips the tool; the Data tab shows the tool condition and has a "Change insert" button.
- **Three-jaw and four-jaw chucks**: choose a four-jaw independent chuck when loading stock; the work is then off-center and must be trued with a dial indicator (turn the chuck, read the dial, adjust the four jaws) to under 0.02 mm runout before it can be cut.
- **8 materials**: low-carbon steel S20C, medium-carbon steel S45C, stainless steel SUS304, aluminium 6061, free-cutting brass C3604, grey cast iron FC250, pure copper C1100 and hardened steel 58 HRC, each with its own cutting force, recommended cutting speed, density, color and chip form.
- **14 operations**: OD turning, facing, boring, threading, taper, knurling, profiling, radius forming, parting, center drilling, drilling, reaming, chamfering and emery polishing — all on the same workpiece. The tailstock takes a center drill, a Ø3–Ø20 drill or a Ø6–Ø20 H7 machine reamer fed by its handwheel: skip the center hole and the drill walks; drill deep and you must pull it out to clear chips (peck drilling); ream with the wrong allowance, speed or no cutting oil and the hole comes out oversize or rough.
- **9 automatic DEMOs**: stepped shaft, M20×2.5 threaded rod, knurled handle, lathe center, chess pawn, bushing, V-belt pulley, ball knob and spinning top; the finished part drops into the chip tray.
- **Parts gallery**: every pass is recorded; keep finished parts or parted-off pieces, turn them around in a 3D viewer, replay how they were cut pass by pass, download them as files, export STL for 3D printing, or share a link that opens the part for someone else.
- **11 machining tasks with grading**: from beginner to advanced (OD turning, stepped shaft, facing and parting, taper pin, drilling and chamfering, R groove with a form tool, reaming, threaded rod, bushing, knurled handle, round-end pin by step turning). Each task has a drawing with tolerances, and Detail A shows the target profile as a blue dashed line. Machine the part yourself, stop the spindle and press "Submit for grading": points are given for diameters (including H7 holes), hole depth, shoulder positions, taper angle, thread depth, knurl coverage, chamfer and outside and bore roughness (half points within twice the tolerance). Each handling error or unsuitable cut costs 5 points (30 at most). The report separates **handling errors** (crashes, chuck key left in, measuring while turning…) from **machining errors** (sizes, finish, cutting conditions), with the time each happened, what to improve and a one-line verdict from an old master machinist; print it or save it as PDF. All submissions can be exported as CSV for Excel. Scores stay in the browser.
- **Thread dial, backlash, compound rest**: closing the half-nut on the wrong dial line splits the thread (or reverse the spindle to back out with the nut closed); reversing a handwheel has a backlash dead zone (adjustable in the machine panel), so the dial ring and DRO can disagree; the compound rest has its own handwheel and feeds along 29.5° for threads or along the taper angle.
- **Digital readout (DRO)**: X (diameter/radius), Z, spindle speed and cutting speed; zero, ABS/INC, mm/inch and touch-off.
- **Cutting data**: cutting speed, removal rate, cutting force, power, theoretical roughness and machining time, with warnings when you exceed recommended values.
- **Spindle inertia and sound**: the spindle ramps up and coasts down; motor, cutting and coolant sounds react to what you do (can be muted).
- **Interactive lessons**: the "Lessons" tab in the panel teaches you from scratch: lathe parts, safety and start-up, handwheels and dials, speeds and feeds, touching off and facing, OD turning (roughing, measuring and finishing to a tolerance from a drawing), and end-of-day care (clearing chips, wiping down, oiling). Each step shows where to click and why, and moves on when you get it right.
- **Learning content**: a 3D guide to 37 lathe parts, specifications and lathe types, tool geometry, cutting fluids, safety rules; calculation practice (9 problem types) and a quiz.
- **Single-screen cockpit**: a "next step" bar walks you through start-up; handwheels and key controls sit under the machine, so you never have to scroll. The layout adapts to desktop, tablet and phone (portrait or landscape): on a portrait phone the panel becomes a bottom drawer, in landscape a floating side panel, and it closes itself when you rotate the device. On phones and tablets, "Full screen" also hides the browser's address bar (not supported by Safari on iPhone, where it only enlarges the 3D view).
- **Power-friendly rendering**: the 3D view is not redrawn while nothing changes (about once a second when idle) and is capped at about 60 fps; static machine parts are merged, cutting draw calls by about 40%; the canvas resolution is limited on high-DPI screens and lowered automatically if the device can't keep up; sound pauses in a background tab — fine to leave open on tablets, phones and classroom PCs. If the 3D view still stutters, turn on **Low graphics (power saving)** on the Settings tab: lower resolution, no shadows, at most 30 fps and a lighter workpiece mesh (the app suggests it when a device stays slow).
- **Installable and offline**: three.js and the fonts are inside `index.html`, so that one file runs in a classroom with no internet; it is also a PWA you can add to the home screen or install as an app.
- **Three languages**: English by default; Traditional Chinese and Simplified Chinese (mainland terminology) are picked automatically from the browser language, anything else gets English; switch any time from the header.

</details>

### 🎓 For teachers

- **Free, no accounts, nothing to install**: send students one link. It works on classroom PCs, Chromebooks, tablets and phones. In a room with no internet, copy `index.html` from a USB stick.
- **A ready-made course**: step-by-step lessons for complete beginners, then 11 graded tasks from real drawings with tolerances, plus calculation practice and a quiz.
- **Safe failure**: use consequence mode to show what a careless habit costs, without anyone getting hurt.
- **Easy records**: students enter a name or ID, save the graded report as PDF and export all their submissions as CSV. Nothing is uploaded, so ask them to hand you the files.
- **Visible results**: students can keep their part, replay it pass by pass and send you a link to it.

Using it in class? Please tell us how in [Discussions](https://github.com/samlin0925/lathe-simulator/discussions). Your feedback decides what gets built next.

### ❓ FAQ

<details>
<summary><b>Is it really free?</b></summary>

Yes. It is MIT licensed, with no ads, no accounts and no tracking. Your scores and parts stay in your own browser.

</details>

<details>
<summary><b>Is this a CNC or G-code simulator?</b></summary>

No. It simulates a manual (conventional, engine) lathe: you move the tool with handwheels and levers. That is where most machinists start, and where safety habits are formed.

</details>

<details>
<summary><b>Does it work without internet, or on a phone?</b></summary>

Yes to both. Everything, including three.js and the fonts, is inside one `index.html`, so you can run it from a USB stick or install it as an app. The layout adapts to phones and tablets in portrait and landscape.

</details>

<details>
<summary><b>Can it replace time on a real lathe?</b></summary>

No. It is good for procedure, judgment and safety habits, but a screen can't give you the feel, force, sound and danger of a real machine. Use it before and between real shop sessions, with a qualified instructor for the real thing.

</details>

<details>
<summary><b>Can I add my language?</b></summary>

Please do. All English text is in one file, `src/locales/en.json`; see [Editing text and translations](#editing-text-and-translations) and [CONTRIBUTING.md](CONTRIBUTING.md).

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

You can also double-click `index.html`. three.js and the fonts are embedded, so **no internet connection is needed**. The 3D view needs a browser with WebGL (any recent Chrome, Edge, Safari or Firefox).

**Publish on GitHub Pages**: Repository → Settings → Pages → Source `Deploy from a branch`, Branch `main`, folder `/ (root)`. It goes live in about a minute.

### Controls

| Action | How |
|---|---|
| Turn a handwheel | Drag the big handwheels under the machine or the ones on the 3D model; hover and scroll for fine steps (Shift = faster) |
| Use a part | Click levers, switches, buttons, the tool post, tailstock, etc. on the 3D machine |
| Orbit / pan / zoom | Drag empty space / right-drag / scroll (phone: one finger orbits, two fingers zoom) |
| Keyboard | `←` `→` carriage, `↑` `↓` feed in/out, `[` `]` compound rest, `Space` auto pass, `Esc` E-stop, `R` new stock, `M` measure, `L` labels, `1`–`6` pick a view, `V` next view |
| Gamepad | left stick carriage handwheel, right stick feed in/out, D-pad one step, `LB` `RB` compound rest, `LT` `RT` multiplier ×1/×10/×100, `A` auto pass, `B` E-stop, `X` measure, `Y` labels, press right stick for the next view; the pad rumbles while cutting and on crashes (turn off "Vibration" on the Machine tab) |
| Chuck | Click the key on the chuck to tighten or loosen it; with the four-jaw chuck, click the chuck and choose "True with dial indicator" |
| Panel switches | Machine tab: consequence mode, vibration, low graphics (power saving), fine handwheels (drag turns 1/5 as far), backlash, end-of-day care; Lessons tab: screen tour; Data tab: tool condition and "Change insert" |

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
│   ├── vendor/               ← three.js and the fonts, with their licenses; embedded by the build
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
├── manifest.webmanifest · sw.js · icons/  ← PWA: installable, works offline
├── tools/
│   ├── build.py              ← build: generates the dictionaries and bundles src/ into index.html
│   ├── serve.py              ← local development server
│   ├── make_icons.py         ← generates the PWA icons
│   ├── optimize_gif.py       ← shrinks the README animations
│   └── subset_fonts.py       ← rebuilds the embedded font subsets
├── tests/
│   ├── smoke_test.py         ← browser smoke test (Playwright), also run by CI
│   └── accident_test.py      ← consequence mode, cutting and keyboard tests; run locally, not by CI
├── .github/                  ← CI workflow, issue and pull request templates
├── docs/                     ← screenshots and README animations
├── CHANGELOG.md · ROADMAP.md ← version history · planned features
├── CONTRIBUTING.md · CODE_OF_CONDUCT.md
├── LICENSE · THIRD_PARTY_NOTICES.md
└── README.md · README.zh-TW.md
```

</details>

<details>
<summary><b>Development, translations and tech</b></summary>

1. Install the tools: `pip install opencc-python-reimplemented playwright` (the test also needs `python -m playwright install chromium`, or an installed Chrome).
2. Run `python tools/build.py`: it generates `src/js/i18n/messages.generated.js`, rebuilds `index.html` and lists strings that still need English.
3. Run `python tools/serve.py` and open `http://localhost:8000/src/` for the development page (modules load directly; edit and reload) or `http://localhost:8000/` for the built app.
   Use this server rather than `python -m http.server`, which refuses some of the ~50 parallel module requests on Windows.
4. When you are done, run `python tools/build.py` again and `python tests/smoke_test.py`, which checks five browser languages (English, French → English, Traditional, Hong Kong → Traditional, Simplified) for load errors, checks that the page opens ready to operate, steps through the screen tour, runs a task grading, a DEMO, lesson 1, a gallery import with replay and the low graphics switch, and loads the page once on a phone-sized screen.

Module conventions (the bundler relies on them):
- Each `import` is on one line; `three` and `three/addons/…` are mapped to `src/vendor/three` by the import map in `src/index.html`, and embedded by the build.
- If the build lists characters "not in the embedded fonts", `pip install fonttools brotli`, run `python tools/subset_fonts.py` and build again (without it those characters just use a system font).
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

### 🤝 Contributing

Bug reports, ideas from the shop floor, translations and pull requests are all welcome, and you don't need to code to help: telling us what a real lathe does differently is just as valuable. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started, then pick an [issue](https://github.com/samlin0925/lathe-simulator/issues) or [start a discussion](https://github.com/samlin0925/lathe-simulator/discussions). Planned work is in [ROADMAP.md](ROADMAP.md) and the history in [CHANGELOG.md](CHANGELOG.md).

### ⭐ Help others find it

If this is useful for your class or your own learning:

- **Give it a star** — it is the main way other teachers and students find the project.
- **Share the link** with a teacher, a machining forum or a maker group: <https://samlin0925.github.io/lathe-simulator/>
- **Tell us** how you use it in [Discussions](https://github.com/samlin0925/lathe-simulator/discussions).

### License and author

- Author: **Sam Lin** ([@samlin0925](https://github.com/samlin0925))
- License: [MIT](LICENSE); third-party components are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). You may use, modify and redistribute it, including in teaching and commercial projects, **as long as the copyright notice and license text are kept** (please keep the author information in the in-app "About" dialog and at the top of the source).

### Disclaimer

**This simulator is not a substitute for hands-on training.** It is good for learning procedure, judgment and safety habits, but a screen cannot give you the feel, force, sound and danger of a real lathe. Never run a real lathe without a qualified instructor beside you; a score here does not certify that you can.

This simulator is for teaching. Cutting values come from simplified models and the machine is a generic design that does not represent any brand. For real machining, follow the machine manual, the tool maker's data and your instructor.

---

<p align="center">
  <img src="docs/screenshot-en.png" width="49%" alt="English UI">
  <img src="docs/screenshot-zh-TW.png" width="49%" alt="繁體中文介面">
  <img src="docs/demo-spinning-top.png" width="49%" alt="DEMO: spinning top">
  <img src="docs/parts-en.png" width="49%" alt="3D guide to lathe parts">
</p>

<p align="center">© 2026 Sam Lin · <a href="https://github.com/samlin0925">@samlin0925</a> · MIT License</p>
