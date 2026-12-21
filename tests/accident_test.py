#!/usr/bin/env python3
"""
Consequence mode test on the dev page (src/index.html).

For every kind of accident it restarts the machine, performs the unsafe operation the way a user
would (buttons, menus, handwheel keys), and checks that the right report opens, that the damage it
leaves is there, and that the report's button puts the machine back in working order. It also checks
that normal cutting causes no accident and that the interlocks still work when the mode is off.

Usage:  python tools/build.py
        python tests/accident_test.py                  # exit code 1 on failure
        python tests/accident_test.py --shots DIR      # also save a picture of each accident
        python tests/accident_test.py gear bend        # only these
        python tests/accident_test.py --part 1/2       # one half; run both halves side by side to save time
        python tests/accident_test.py --gpu            # draw with the real graphics card, much faster than software

Copyright (c) 2026 Sam Lin <samlin0925@gmail.com> - MIT License
"""
import sys, pathlib
from playwright.sync_api import sync_playwright
import smoke_test as smoke

JS = """async () => {
  const at = p => import('/src/js/' + p);
  const [st, ac, wp, mo, pt, hz, r3, wh, ne, ch, tw, pa, nt, au, th, ce, ts, cu] = await Promise.all(['sim/state.js', 'sim/accident.js', 'sim/workpiece.js', 'sim/motion.js',
      'input/pointer.js', 'sim/hazard.js', 'render/three/machine.js', 'sim/whirl.js', 'sim/nest.js',
      'sim/chatter.js', 'sim/toolwear.js', 'sim/particles.js', 'ui/notify.js', 'audio/audio.js', 'sim/thermal.js', 'sim/centre.js', 'sim/tailstock.js', 'sim/cutting.js'].map(at));
  const $ = s => document.querySelector(s), S = st.S;
  const R = r3.R3.renderer, draw = R.render.bind(R);   // software rendering is slow: draw only while a picture is taken
  R.render = (...a) => { if (window.DRAW) draw(...a); };
  window.L = {S, ACC: ac.ACC, HZ: hz.HZ, $, wp, mo, pt, ac, r3, wh, ne, hz, ch, tw, pa, nt, au, th, ce, ts, cu,
    restart() { $('#bRestart').click(); $('#mcOk').click(); $('#mAcc').classList.remove('on'); S.ppe = true; },
    pick(id, v) { const e = $(id); e.value = v; e.dispatchEvent(new Event('change')); if (e.oninput) e.oninput({target: e}); },
    stock(D, L_, mat = 's45c', chuck = '3', rear = 0) { $('#bNew').click(); $('#mRear').value = rear; $('#mMat').value = mat; $('#mD').value = D; $('#mL').value = L_; $('#mChuck').value = chuck; $('#mStockOk').click(); },
    ready() { S.power = true; $('#bGrip').click(); $('#bGrip').click(); $('#bKey').click(); $('#bGuard').click(); },
    run(v = 1) { $(`[data-sp="${v}"]`).click(); },
    op(k) { $(`#opgrid [data-op=${k}]`).click(); },
    feed(v) { $(`#segFeed [data-af="${v}"]`).click(); },
    nut() { $('#segNut [data-hn="1"]').click(); },
    to(x, z) { S.tx = x; S.tz = z; },
    jz(v) { $(`#jogZ [data-z="${v}"]`).click(); }, jx(v) { $(`#jogX [data-x="${v}"]`).click(); },
    home() { $('#bHome').click(); }, auto() { $('#bStart').click(); }};
}"""

LOOSE = 'L.S.power = true; L.$("#bKey").click(); L.$("#bGuard").click(); '   # chuck only hand tight (30%)
# name -> (report expected, [steps]); a step is JS, or a number of milliseconds to wait, or a JS condition to wait for ('?...')
SPIN = '?L.S.rpm * L.S.spindle > 0.9 * L.S.N'
CASES = {
    'key': ('key', ['L.S.power = true; L.$("#bGuard").click(); L.$("#bGrip").click(); L.$("#bGrip").click()', 'L.run()']),
    'key_spinning': ('key', ['L.ready(); L.run()', SPIN, 'L.$("#bKey").click()']),
    'grip_loose': ('grip', ['L.S.grip = 0; L.S.power = true; L.$("#bKey").click(); L.run()']),
    'grip_hand_tight': ('grip', ['L.S.power = true; L.$("#bKey").click(); L.$("#bGuard").click(); L.pick("#selF", 0.4); L.pick("#rgA", 5); L.run()', SPIN, 'L.auto()']),
    'eject_deep': ('eject', ['L.ready(); L.pick("#selF", 0.4); L.run()', SPIN, 'L.to(10, L.S.L + 2); L.jz(-10)']),
    'grip_bore': ('grip', [LOOSE + 'L.op("bore"); L.pick("#rgA", 5); L.pick("#selF", 0.4); L.run()', SPIN, 'L.auto()']),
    'grip_drill': ('grip', ['L.stock(20, 60, "sus304"); ' + LOOSE + 'L.op("drill"); L.pick("#selDD", 18); L.pick("#selF", 0.4); L.run()', SPIN, 'L.auto()']),
    'grip_part': ('grip', ['L.stock(20, 60); ' + LOOSE + 'L.op("part"); L.pick("#selF", 0.4); L.run()', SPIN, 'L.auto()']),
    'grip_thread': ('grip', [LOOSE + 'L.op("thread"); L.pick("#selP", 3); L.run()', SPIN, 'L.to(22, L.S.L + 4); L.nut()']),
    'chip_deep': ('chip', ['L.ready(); L.run()', SPIN, 'L.to(16, L.S.L + 2); L.jz(-10)']),
    'tool_jaw': ('tool', ['L.ready(); L.run()', SPIN, 'L.to(30, 3); L.jz(-10)']),
    'tool_post': ('tool', ['L.stock(10, 40); L.ready(); L.run()', SPIN, 'L.to(35, 5); L.jz(-10)']),
    'jaw_hand': ('jaw', ['L.ready(); L.pick("#selN", 1120); L.run()', SPIN, 'L.to(30, 3); L.jz(-10)']),
    'jaw_feed': ('jaw', ['L.ready(); L.pick("#selN", 1120); L.run()', SPIN, 'L.to(24, 5); L.wp.ST.r.fill(20); L.feed(1)']),
    'tool_centre': ('tool', ['L.ready(); L.op("face"); L.$("#bTail").click(); L.run()', SPIN, 'L.auto()']),
    'tool_bore_solid': ('tool', ['L.ready(); L.op("bore"); L.run()', SPIN, 'L.wp.ST.ri.fill(0); L.to(5, L.S.L + 2); L.jz(-10)']),
    'chip_hot': ('chip', ['L.ready(); L.S.toolMat = "hss"; L.pick("#selN", 1800); L.pick("#selF", 0.1); L.pick("#rgA", 0.5); L.pick("#selSim", "1"); L.run()', SPIN, 'L.auto()']),
    'chip_offcentre': ('chip', ['L.stock(50, 100, "s45c", "4"); L.ready(); L.pick("#rgA", 1); L.pick("#selSim", "1"); L.run()', SPIN, 'L.auto()']),
    'chip_parting': ('chip', ['L.ready(); L.op("part"); L.pick("#selF", 0.3); L.run()', SPIN, 'L.auto()']),
    'pin_feed': ('pin', ['L.ready(); L.run()', SPIN, 'L.to(24, 20); L.feed(1)']),
    'ram_nut': ('ram', ['L.ready(); L.op("thread"); L.run()', SPIN, 'L.to(26, 20); L.nut()']),
    'rev': ('rev', ['L.ready(); L.run(-1)', SPIN, 'L.auto()']),
    'static': ('static', ['L.ready(); L.to(24, L.S.L + 1); L.jz(-1)', 'L.jz(-10)']),
    'rub': ('rub', ['L.ready(); L.run()', SPIN, 'L.ACC.broken = true; L.auto()']),
    'drill_deep': ('drill', ['L.ready(); L.op("drill"); L.pick("#rgDp", 99); L.S.walk = true; L.S.sim = 20; L.run()', SPIN, 'L.auto()']),
    'drill_jam': ('drill', ['L.ready(); L.op("drill"); L.run()', SPIN] + ['L.jz(-10)'] * 8),
    'drill_reverse': ('drill', ['L.ready(); L.op("drill"); L.run(-1)', SPIN, 'L.jz(-10)', 'L.jz(-10)']),
    'centre_deep': ('drill', ['L.ready(); L.op("center"); L.run()', SPIN, 'L.jz(-10)', 'L.jz(-10)', 'L.jz(-10)']),
    'gear': ('gear', ['L.ready(); L.run()', SPIN, 'L.pick("#selN", 1120)']),
    'apron': ('apron', ['L.ready(); L.run()', SPIN, 'L.feed(1); L.nut()']),
    'motor_overload': ('motor', ['L.stock(80, 150); L.ready(); L.S.tail = true; L.pick("#selN", 710); L.pick("#selF", 0.4); L.pick("#rgA", 5); L.pick("#selSim", "1"); L.run()', SPIN, 'L.auto()']),
    'motor_plugging': ('motor', ['L.ready(); L.pick("#selN", 1800); L.run()', SPIN, 'L.run(-1)', SPIN, 'L.run(1)', SPIN, 'L.run(-1)']),
    'bend': ('bend', ['L.stock(12, 200); L.ready(); L.pick("#rgA", 1); L.run()', SPIN, 'L.auto()']),
    'whip_rear': ('whip', ['L.stock(12, 60, "s45c", "3", 900); L.ready(); L.pick("#selN", 1120); L.run()']),
    'whip_front': ('whip', ['L.stock(60, 250); L.ready(); L.pick("#selN", 1800); L.wp.ST.r.fill(4, 20, 480); L.wp.ST.dirty = true; L.run()']),
    'centre_hot': ('centre', ['L.stock(50, 150); L.ready(); L.$("#bTail").click(); L.pick("#selN", 1120); L.S.sim = 20; L.run()', SPIN] + ['L.$("#bTpUp").click()'] * 6),
    'centre_bow': ('bow', ['L.stock(10, 250, "al6061"); L.ready(); L.$("#bTail").click(); L.run()', SPIN] + ['L.$("#bTpUp").click()'] * 6),
    'unbalance': ('unbal', ['L.stock(100, 200, "s45c", "4r"); L.ready(); L.pick("#selN", 1800); L.run()']),
    'snarl_hand': ('snarl', ['L.ready(); L.pick("#selF", 0.05); L.S.sim = 20; L.run()', SPIN, 'L.auto()', '?L.ne.NEST.len > 45', 'L.$("#bPull").click()']),
    'snarl_hook': ('snarl', ['L.ready(); L.pick("#selF", 0.05); L.S.sim = 20; L.run()', SPIN, 'L.auto()', '?L.ne.NEST.len > 20', 'L.$("#bHook").click()']),
    'emery_hand': ('emery', ['L.ready(); L.op("polish"); L.pick("#selPol", "hand"); L.run()', SPIN, 'L.auto()']),
    'emery_jaw': ('emery', ['L.ready(); L.op("polish"); L.pick("#selPol", "hand"); L.run()', SPIN, 'L.to(30, 14); L.jz(-10)']),
    'pinch': ('pinch', ['L.ready(); L.S.tail = true; L.op("part"); L.pick("#selF", 0.1); L.run()', SPIN, 'L.auto()']),
    'caliper': ('caliper', ['L.ready(); L.run()', SPIN, 'L.$("#bMeasure").click()']),
    'wrap_chuck': ('wrap', ['L.ready(); L.$("#bGuard").click(); L.S.ppe = false; L.run()']),
    'wrap_insert': ('wrap', ['L.ready(); L.run()', SPIN, 'L.$("#bInsert").click()']),
}
DAMAGE = {'ram': 'apron', 'pin': 'pin', 'apron': 'apron', 'gear': 'gear', 'motor': 'motor'}
EMPTY = {'unbal', 'jaw', 'eject', 'grip', 'ram', 'pinch'}
TITLES = {'key': '扳手', 'grip': '沒鎖緊', 'eject': '工件從夾頭飛出', 'tool': '撞機', 'chip': '崩刃', 'ram': '半螺帽沒脫開', 'pin': '安全銷', 'jaw': '高速旋轉的夾爪', 'rev': '反轉', 'static': '沒在轉',
          'rub': '崩損的刀', 'drill': '折斷', 'gear': '變速', 'apron': '兩種進給', 'motor': '馬達', 'bend': '推彎', 'pinch': '切斷', 'whip': '高速甩彎', 'centre': '軸承燒壞', 'bow': '頂彎', 'snarl': '拉長切屑', 'emery': '砂布', 'unbal': '偏心工件', 'caliper': '卡尺', 'wrap': '手套'}


def steps(page, todo):
    for s in todo:
        if isinstance(s, (int, float)): page.wait_for_timeout(s)
        elif s[0] == '?': page.wait_for_function('() => ' + s[1:], timeout=15000)
        else: page.evaluate('() => { ' + s + ' }')


def accident(page, name, shots):
    want, todo = CASES[name]
    page.evaluate('() => L.restart()')
    steps(page, todo)
    page.wait_for_function('() => L.ACC.busy', timeout=15000)
    if shots:
        page.wait_for_timeout(400)
        page.evaluate('() => { window.DRAW = true; }')
        page.wait_for_timeout(350)
        page.screenshot(path=str(shots / f'{name}.png'))
        page.evaluate('() => { window.DRAW = false; }')
    page.wait_for_selector('#mAcc.on', timeout=20000)
    got = page.evaluate("""() => ({h: L.$('#accT').textContent, man: L.$('#accMan').textContent, lv: [0,1,2,3].map(i => L.$('#accD' + i).textContent),
        dam: Object.keys(L.ACC.dam), end: L.wp.endZ(), sp: L.S.spindle})""")
    fails = []
    if TITLES[want] not in got['h']: fails.append(f'report is {got["h"]!r}, expected {want}')
    if not got['man'] or not all(got['lv']): fails.append('report has no danger text or damage levels')
    if got['sp']: fails.append('spindle still on')
    if got['dam'] != ([DAMAGE[want]] if want in DAMAGE else []): fails.append(f'machine damage {got["dam"]}')
    if (got['end'] == 0) != (want in EMPTY): fails.append(f'workpiece end at {got["end"]}')
    if want in ('gear', 'motor'):   # closing without repairing: the spindle must stay dead, then the repair button works
        page.evaluate("() => { L.$('#mAcc [data-close]').click(); L.run(); }")
        if page.evaluate('() => L.S.spindle'): fails.append('spindle starts with a broken machine')
        page.wait_for_timeout(300)
        page.evaluate("() => { L.$('#nbGo').click(); L.$('#nbGo').click(); }")
        page.wait_for_function("() => !Object.keys(L.ACC.dam).length", timeout=5000)
    else:
        page.evaluate("() => L.$('#accOk').click()")
    after = page.evaluate("() => ({dam: Object.keys(L.ACC.dam).length, end: L.wp.endZ(), broken: L.ACC.broken || L.ACC.dBroken, bent: !!L.wp.ST.bent})")
    if after['dam'] or after['end'] <= 0 or after['broken'] or after['bent']: fails.append(f'not back to normal after the report: {after}')
    return fails


def normal_cut(page):
    """Sensible settings: two automatic passes and a retreat must not cause any accident or leave heat in the motor."""
    page.evaluate('() => L.restart()')
    steps(page, ['L.ready(); L.pick("#rgA", 2); L.run()', SPIN])
    sizes = []
    for _ in range(2):
        steps(page, ['L.auto()', '?L.S.running', '?!L.S.running'])
        sizes.append(page.evaluate('() => 2 * L.wp.ST.r[Math.round((L.wp.endZ() - 5) / L.wp.ST.dz)]'))
    got = page.evaluate("() => ({busy: L.ACC.busy, broken: L.ACC.broken, passes: L.S.passes, mot: L.HZ.mot, rep: L.$('#mAcc').classList.contains('on')})")
    return [] if got == {'busy': False, 'broken': False, 'passes': 2, 'mot': 0, 'rep': False} and [round(v, 1) for v in sizes] == [46, 42] else [f'normal cutting: {got}, diameters {sizes}, expected 46 and 42']


def normal_part(page):
    """Parting off at the recommended feeds must end with the piece dropping, not with a bent workpiece; nor may work near the chuck count as a crash."""
    fails = []
    for D, L, f in ((50, 100, 0.1), (50, 100, 0.2), (20, 60, 0.1)):
        page.evaluate('() => L.restart()')
        steps(page, [f'L.stock({D}, {L}); L.ready(); L.op("part"); L.pick("#selF", {f}); L.S.sim = 40; L.run()', SPIN, 'L.auto()', '?L.ACC.busy || !L.S.running'])
        got = page.evaluate("() => [L.ACC.busy, L.S.passes, L.wp.endZ() < L.S.L - 5, L.$('#nbText').textContent]")
        if got[:3] != [False, 1, True]: fails.append(f'parting D{D} L{L} f{f}: {got}')
    page.evaluate('() => L.restart()')   # facing and turning a short piece close to the jaws
    steps(page, ['L.stock(50, 20); L.ready(); L.pick("#rgA", 1); L.op("face"); L.S.sim = 40; L.run()', SPIN, 'L.auto()', '?L.ACC.busy || !L.S.running',
                 'L.op("turn"); L.auto()', '?L.ACC.busy || !L.S.running'])
    got = page.evaluate("() => [L.ACC.busy, L.S.passes, L.$('#nbText').textContent]")
    if got[:2] != [False, 2]: fails.append(f'short work: {got}')
    return fails


def normal_spin(page):
    """Critical speed: matches the textbook value, and work that is safe by that value must run at full speed without an accident."""
    fails = []
    for args, speed, risky in (('12, 250', 1800, False), ('100, 200, "s45c", "4"', 1800, False), ('12, 60, "s45c", "3", 900', 280, False), ('30, 60, "s45c", "3", 300', 1800, False), ('12, 60, "s45c", "3", 900', 710, True)):
        page.evaluate('() => L.restart()')
        steps(page, [f'L.stock({args}); L.ready(); L.pick("#selN", {speed}); L.run()'] + ([] if risky else [SPIN, 2500]))
        got = page.evaluate("() => [L.ACC.busy, !!L.wh.spinRisk(L.S.N), Math.round(L.wh.rearRpm()), Math.round(L.wh.frontRpm())]")
        if got[:2] != [False, risky]: fails.append(f'stock({args}) at {speed} rpm: {got}')
        if args == '12, 250' and abs(got[3] / 8230 - 1) > 0.03: fails.append(f'front critical speed {got[3]}, textbook 8230')
        if '900' in args and abs(got[2] / 635 - 1) > 0.01: fails.append(f'rear critical speed {got[2]}, textbook 635')
        page.evaluate("() => L.run(0)")
    return fails


def long_chips(page):
    """Chips break at a normal feed and in brass, grow at a small one; once stopped, the hook clears them and the bare hand does not."""
    fails = []
    for mat, f, grows in (('s45c', 0.2, False), ('c3604', 0.05, False), ('s45c', 0.05, True)):
        page.evaluate('() => L.restart()')
        steps(page, [f'L.stock(50, 60, "{mat}"); L.ready(); L.pick("#rgA", 1); L.pick("#selF", {f}); L.S.sim = 20; L.run()', SPIN, 'L.auto()', '?L.ACC.busy || !L.S.running'])
        got = page.evaluate('() => [L.ACC.busy, L.ne.nestOn()]')
        if got != [False, grows]: fails.append(f'{mat} f{f}: {got}')
    steps(page, ['L.run(0)', '?Math.abs(L.S.rpm) < 1', 'L.$("#bPull").click()'])
    if page.evaluate('() => L.ACC.busy || !L.ne.nestOn()'): fails.append('pulling by hand with the spindle stopped should only warn')
    page.evaluate('() => L.$("#bHook").click()')
    if page.evaluate('() => L.ACC.busy || L.ne.nestOn()'): fails.append('the hook did not clear the chips')
    return fails


def normal_polish(page):
    """Cloth in the holder: two passes smooth the surface, hardly change the diameter, stop at a shoulder and cause no accident."""
    page.evaluate('() => L.restart()')
    run = ['L.auto()', '?L.ACC.busy || !L.S.running']
    steps(page, ['L.ready(); L.S.sim = 20; L.pick("#rgA", 2); L.pick("#selF", 0.3); L.run()', SPIN, *run, 'L.op("polish")'])
    look = '() => { const i = Math.round((L.wp.endZ() - 12) / L.wp.ST.dz); return [L.wp.ST.r[i], L.wp.ST.ra[i], L.wp.ST.r[40], L.ACC.busy, L.S.passes]; }'
    a = page.evaluate(look)
    steps(page, run * 2)
    b = page.evaluate(look)
    ok = b[1] <= max(0.4, a[1] * 0.35) + 1e-6 and 0 < a[0] - b[0] < 0.01 and b[2] == a[2] and b[3:] == [False, 3]
    fails = [] if ok else [f'polishing: {a} -> {b} ' + page.evaluate("() => L.$('#nbText').textContent")]
    page.evaluate("() => { L.$('#bAcc').click(); L.S.pol = 'hand'; }")   # mode off: bare hands are refused
    steps(page, ['L.auto()', '?!L.S.running'])
    if page.evaluate('() => L.ACC.busy || L.S.passes !== 3'): fails.append('mode off: polishing by hand was not refused')
    page.evaluate("() => L.$('#bAcc').click()")
    return fails


def slender_work(page):
    """Deflection: matches beam theory; slender work comes out tapered (free end) or barrel shaped (tailstock), spring passes reduce it, stiff work keeps its size."""
    fails = []
    # unit load on a uniform D20 x 200 S45C bar: cantilever z^3/3EI; fixed-pinned: times 1 - u(3-u)^2/4, u = z/L
    page.evaluate('() => L.restart()'); steps(page, ['L.stock(20, 200)'])
    import math
    EI = 205000 * math.pi / 64 * 20 ** 4
    for tail in (False, True):
        for z in (50, 100, 150):
            u = z / 200; want = z ** 3 / 3 / EI * (1 - u * (3 - u) ** 2 / 4 if tail else 1)
            got = page.evaluate(f'() => {{ L.S.tail = {str(tail).lower()}; return L.hz.deflect(1, {z}); }}')
            if abs(got / want - 1) > 0.05: fails.append(f'deflection tail={tail} z={z}: {got:.3e}, beam theory {want:.3e}')
    cut = ['L.auto()', '?L.ACC.busy || !L.S.running']
    shape = '() => { const s = L.wp.ST, a = Math.round((L.wp.endZ() - 1) / s.dz), b = Math.round((L.wp.endZ() - 0.59 * s.L0) / s.dz), m = Math.round((L.wp.endZ() - 0.45 * s.L0) / s.dz); return [L.ACC.busy, 2 * s.r[a], 2 * s.r[m], 2 * s.r[b]]; }'
    def turn(D, Lz, a, tail='false', off=False):
        page.evaluate('() => L.restart()')
        steps(page, [f'L.stock({D}, {Lz}); L.ready(); if ({tail}) L.$("#bTail").click(); L.pick("#rgA", {a}); L.S.sim = 40; L.run()', SPIN, *cut])
        return page.evaluate(shape)
    r = turn(50, 100, 2)
    if r[0] or max(abs(v - 46) for v in r[1:]) > 0.01: fails.append(f'stiff work should keep its size: {r}')
    r = turn(20, 150, 0.5); print('        free end   ', r)
    if r[0] or not 18.99 + 0.05 < r[1] < 19.4 or not r[1] > r[2] > r[3] >= 18.99: fails.append(f'free end should be larger: {r}')
    page.evaluate('() => { L.to(9.5, L.S.L + 1); L.S.f = 0.2; }')   # spring pass: same dial setting, no infeed
    for _ in range(3): page.evaluate('() => { L.mo.moveTool(9.5, 60); L.mo.moveTool(12, 60); L.mo.moveTool(12, L.S.L + 1); L.mo.moveTool(9.5, L.S.L + 1); }')
    s = page.evaluate(shape); print('        3 spring   ', s)
    if s[0] or not 18.99 <= s[1] < 19 + (r[1] - 19) * 0.25: fails.append(f'spring passes should bring it to size: {r} -> {s}')
    t = turn(20, 150, 0.5, 'true'); print('        tailstock  ', t)
    if t[0] or not (t[2] > t[1] and t[1] - 19 < 0.02 and t[2] - 19 < (r[1] - 19)): fails.append(f'with the tailstock the middle should be larger: {t}')
    c = turn(12, 100, 0.5, 'true')   # small work: the slim centre leaves room for the tool
    if c[0] or c[2] >= 12: fails.append(f'D12 with the tailstock: {c}')
    page.evaluate("() => { L.restart(); L.$('#bAcc').click(); }")   # mode off: same size error
    steps(page, ['L.stock(20, 150); L.ready(); L.pick("#rgA", 0.5); L.S.sim = 40; L.run()', SPIN, *cut])
    o = page.evaluate(shape)
    if [round(v, 2) for v in o[1:]] != [round(v, 2) for v in r[1:]]: fails.append(f'mode off gives another size: {o} / {r}')
    page.evaluate("() => L.$('#bAcc').click()")
    return fails


def chatter(page):
    """Chatter: slender work squeals and gets marks and a rough surface; the tailstock or a lighter cut cures it; stout work, DEMO parts and the tasks' own stock stay quiet."""
    fails = []
    cut = ['L.pk = 0; L.tm = setInterval(() => { L.pk = Math.max(L.pk, L.ch.CHT.amp); }, 10); L.auto()', '?L.ACC.busy || !L.S.running', 'clearInterval(L.tm)']
    look = '() => { const s = L.wp.ST, i = Math.round((L.wp.endZ() - 5) / s.dz), m = Math.round((L.wp.endZ() - 0.4 * s.L0) / s.dz); return [L.ACC.busy, L.pk, s.ra[i], s.cm[i], s.ra[m], s.cm[m]]; }'
    def turn(D, Lz, a, extra='', mat='s45c'):
        page.evaluate('() => L.restart()')
        steps(page, [f'L.stock({D}, {Lz}, "{mat}"); L.ready(); {extra} L.pick("#rgA", {a}); L.S.sim = 5; L.run()', SPIN, *cut])
        return page.evaluate(look)
    quiet = turn(50, 100, 2)
    if quiet[0] or quiet[1] or quiet[3] or quiet[5]: fails.append(f'stout work must not chatter: {quiet}')
    r = turn(20, 150, 0.5); print('        free end   ', r)
    if r[0] or r[1] < 0.4 or r[3] < 0.5 or r[2] < quiet[2] + 2: fails.append(f'slender work should chatter: {r}')
    steps(page, ['L.pick("#rgA", 0.1)', *cut])   # a light pass takes the marks off again
    s = page.evaluate(look); print('        light pass ', s)
    if s[0] or s[1] or s[3] or abs(s[2] - r[4]) > 0.1:
        fails.append(f'a light pass should clean it up: {s}')
    t = turn(20, 150, 0.5, 'L.$("#bTail").click();')
    if t[0] or t[1] or t[5]: fails.append(f'the tailstock should stop the chatter: {t}')
    # stock and roughing cut of each turning task, at the speed nearest the recommended one, tool at the free end
    for mat, D, Lz, a, N in (('al6061', 30, 70, 2, 1800), ('s45c', 40, 100, 2, 710), ('al6061', 35, 80, 2, 1800), ('s45c', 30, 70, 1.5, 1120), ('al6061', 30, 80, 2, 1800), ('al6061', 25, 70, 2, 1800), ('s45c', 25, 90, 1.5, 1120), ('al6061', 40, 60, 2, 1800), ('al6061', 30, 90, 2, 1800)):
        page.evaluate('() => L.restart()'); steps(page, [f'L.stock({D}, {Lz}, "{mat}")'])
        w, lim = page.evaluate(f'() => L.ch.chatForecast({a}, Math.PI * {D} * {N} / 1000)')
        if w > lim: fails.append(f'task stock {mat} D{D} L{Lz} a{a}: chatters above {lim:.2f}')
    return fails


def senses(page):
    """Chip colour follows the temperature, the crackle comes before the tool breaks, and master mode hides numbers and warnings until the spindle stops."""
    fails = []
    page.evaluate('() => L.restart()')
    got = page.evaluate("""() => { const o = {}, S = L.S, P = L.pa; S.f = 0.2;
        for (const [k, mat, v, cool] of [['hss', 's45c', 25, 0], ['dry', 's45c', 120, 0], ['wet', 's45c', 120, 1], ['fast', 's45c', 280, 0], ['al', 'al6061', 400, 0]]) {
            S.mat = mat; S.coolant = !!cool; const t = P.chipTemp(v); o[k] = [P.tempers() ? P.chipName(t) : '', P.chipCol(t)]; }
        S.mat = 's45c'; S.coolant = false; return o; }""")
    if [got[k][0] for k in ('hss', 'dry', 'wet', 'fast', 'al')] != ['銀白色', '藍色', '草黃色', '灰藍色', '']: fails.append(f'chip colours: {got}')
    if got['al'][1] != '#c9d0d6': fails.append(f'aluminium chips must not change colour: {got["al"]}')
    if page.evaluate('() => [L.r3.R3.chipsC, L.r3.R3.chipsB].some(m => m.frustumCulled)'): fails.append('3D chips would be culled and never drawn')
    # crackle: heard for a while before the tool chips, even at 20x; master mode on
    page.mouse.click(480, 5)   # a real click starts the sound
    page.evaluate("() => { L.restart(); L.$('#bMaster').click(); L.$('#log').innerHTML = ''; }")
    steps(page, ['L.ready(); L.S.toolMat = "hss"; L.pick("#selN", 1800); L.pick("#selF", 0.1); L.pick("#rgA", 0.5); L.S.sim = 20; L.run()', SPIN,
                 'L.t0 = 0; L.au.AU.cracks = 0; L.tm = setInterval(() => { if (!L.t0 && L.tw.wearRisk() > 0) L.t0 = performance.now(); if (L.ACC.busy) { L.t1 = performance.now(); clearInterval(L.tm); } }, 5); L.auto()',
                 300, 'L.seen = [L.$("#wHeatV").textContent, L.$("#warns").children.length, L.$("#nbText").textContent]', '?L.ACC.busy'])
    page.wait_for_timeout(50)
    g = page.evaluate('() => ({lead: L.t1 - L.t0, cracks: L.au.AU.cracks, ctx: L.au.AU.ctx && L.au.AU.ctx.state, seen: L.seen, col: L.S.chipT, held: L.nt.MASTER.held.size})')
    print('        ', g)
    if g['lead'] < 700: fails.append(f'only {g["lead"]:.0f} ms of warning before the tool chipped')
    if g['ctx'] == 'running' and not g['cracks']: fails.append('no crackle before the tool chipped')
    if g['seen'][0] != '—' or g['seen'][1] != 1 or not g['held']: fails.append(f'master mode should hide the numbers and warnings: {g}')
    page.wait_for_selector('#mAcc.on', timeout=20000); page.evaluate("() => L.$('#accOk').click()")
    steps(page, ['?!L.nt.MASTER.held.size'])
    if '徵兆：' not in page.evaluate("() => L.$('#log').textContent"): fails.append('the signs were not listed after the spindle stopped')
    if page.evaluate("() => localStorage.getItem('lathe-master')") != '1': fails.append('master mode is not remembered')
    page.evaluate("() => { L.$('#bMaster').click(); L.restart(); }")
    if page.evaluate("() => L.nt.masterOn() || L.$('#wHeatV').textContent === '—' || localStorage.getItem('lathe-master') !== '0'"): fails.append('switching master mode off did not bring the numbers back')
    return fails


def heat(page):
    """Cutting warms the work: it measures larger than it will be when cool, the numbers follow from the heat put in, and waiting or coolant cures it."""
    fails = []
    cut = ['L.auto()', '?L.ACC.busy || !L.S.running']
    dia = '() => { const s = L.wp.ST, r = s.r[Math.round((L.wp.endZ() - 5) / s.dz)]; return [2 * r, 2 * r * L.th.heatK(), L.th.TH.dT, L.S.tx]; }'
    # energy balance on a D50 x 100 S45C bar: 10 kJ into 1.541 kg x 486 J/(kg K)
    page.evaluate('() => { L.restart(); L.th.TH.E = 10000; L.th.stepHeat(0); }')
    got, want = page.evaluate('() => L.th.TH.dT'), 10000 / (0.7854 * 0.05 ** 2 * 0.1 * 7850 * 486)
    if abs(got / want - 1) > 0.02: fails.append(f'temperature rise {got:.2f} K, expected {want:.2f}')
    res = {}
    for cool in (False, True):
        page.evaluate('() => L.restart()')
        steps(page, ['L.stock(30, 80, "al6061"); L.ready(); L.pick("#selN", 1800); L.S.sim = 20; L.run()', SPIN] + (['L.$("#bCool").click()'] if cool else []) + cut * 3)
        cold, hot, dT, _ = res[cool] = page.evaluate(dia)
        print('        coolant' if cool else '        dry    ', [round(v, 4) for v in res[cool]])
        if abs(hot / cold - 1 - 23.4e-6 * dT) > 1e-9: fails.append(f'expansion does not match: {res[cool]}')
    if not (3 < res[False][2] < 60) or not res[True][2] < res[False][2] / 3: fails.append(f'temperatures: {res}')
    # dry again: warm the work, turn to a dial setting, measure hot, let it cool, measure again
    page.evaluate('() => L.restart()')
    steps(page, ['L.ready(); L.run()', SPIN, 'L.th.TH.dT = 40; L.to(24, L.S.L + 1); L.S.f = 0.02; L.mo.moveTool(24, 70); L.to(40, 120)', 'L.run(0)', '?Math.abs(L.S.rpm) < 1', 'L.th.TH.dT = 40; L.$("#bMeasure").click()'])
    warm, r, hid = page.evaluate("() => [L.$('#nbText').textContent, 2 * L.wp.ST.r[Math.round(80 / L.wp.ST.dz)], L.$('#bCoolWk').classList.contains('hide')]")
    if '溫熱' not in warm or 'Ø48.00' not in warm: fails.append(f'hot measurement: {warm}')
    if not 47.965 < r < 47.985: fails.append(f'cooled diameter {r}, expected about {48 / (1 + 11.7e-6 * 40):.3f}')
    page.wait_for_timeout(400)
    page.evaluate("() => { L.$('#bCoolWk').click(); L.$('#bMeasure').click(); }")
    cool, dT = page.evaluate("() => [L.$('#nbText').textContent, L.th.TH.dT]")
    if '溫熱' in cool or 'Ø47.98' not in cool or dT: fails.append(f'after cooling: {cool} {dT}')
    page.evaluate('() => { L.th.TH.dT = 40; L.S.lesson = true; }')
    if page.evaluate('() => L.th.heatK()') != 1: fails.append('lessons must not include expansion')
    page.evaluate('() => { L.S.lesson = false; }')
    return fails


def centre(page):
    """Centre pressure: buckling load matches Euler, too loose rattles, the default is quiet, heat raises the pressure, easing it helps; mode off stops the spindle."""
    fails = []
    import math
    page.evaluate('() => L.restart()'); steps(page, ['L.stock(12, 200); L.ready(); L.$("#bTail").click()', 400])
    want = 20.19 * 205000 * math.pi / 64 * 12 ** 4 / 200 ** 2
    got = page.evaluate('() => [L.ce.TC.pcr, L.ce.TC.F, L.$("#bTpUp").classList.contains("hide"), L.$("#tTail").textContent]')
    if abs(got[0] / want - 1) > 0.04 or got[1] != 1000 or got[2] or 'kN' not in got[3]: fails.append(f'buckling load {got}, Euler {want:.0f}')
    cut = ['L.pk = 0; L.tm = setInterval(() => { L.pk = Math.max(L.pk, L.ch.CHT.amp); }, 10); L.auto()', '?L.ACC.busy || !L.S.running', 'clearInterval(L.tm)']
    look = '() => { const s = L.wp.ST, i = Math.round((L.wp.endZ() - 5) / s.dz); return [L.ACC.busy, L.pk, s.ra[i]]; }'
    def turn(n):
        page.evaluate('() => L.restart()')
        steps(page, ['L.stock(40, 120); L.ready(); L.$("#bTail").click(); ' + 'L.$("#bTpDn").click(); ' * n + 'L.pick("#rgA", 1.5); L.S.sim = 10; L.run()', SPIN, *cut])
        return page.evaluate(look)
    ok, loose = turn(0), turn(2)
    print('        right', ok, ' loose', loose)
    if ok[0] or ok[1]: fails.append(f'the default pressure should be quiet: {ok}')
    if loose[0] or loose[1] < 0.3 or loose[2] < ok[2] + 1: fails.append(f'a loose centre should rattle: {loose}')
    page.evaluate('() => L.restart()')   # growth of the work presses the centre harder; easing it brings the pressure down
    steps(page, ['L.stock(20, 200); L.ready(); L.$("#bTail").click(); L.th.TH.dT = 60', 100])
    a = page.evaluate('() => L.ce.TC.F'); steps(page, ['L.$("#bTpDn").click()', 100]); b = page.evaluate('() => L.ce.TC.F')
    if not 3000 < a < 5500 or not b < a - 200: fails.append(f'thrust after heating {a:.0f} N, after easing {b:.0f} N')
    page.evaluate("() => { L.restart(); L.$('#bAcc').click(); }")
    steps(page, ['L.stock(50, 150); L.ready(); L.$("#bTail").click(); L.pick("#selN", 1120); L.S.sim = 20; L.run()', SPIN] + ['L.$("#bTpUp").click()'] * 6 + ['?!L.S.spindle'])
    if page.evaluate('() => L.ACC.busy || !L.S.tail'): fails.append('mode off: the spindle should just stop')
    page.evaluate("() => L.$('#bAcc').click()")
    return fails


def deep_hole(page):
    """Deep holes: the safe peck gets shorter and the torque higher with depth; the automatic pecking gets through 9 diameters, hand feeding without clearing does not."""
    fails = []
    page.evaluate('() => L.restart()')
    steps(page, ['L.stock(30, 120); L.ready(); L.op("drill"); L.pick("#selDD", 6)'])
    safe = page.evaluate('() => [6, 18, 30, 60].map(d => L.ts.drillSafe(d) / 6)')
    if safe[:2] != [3, 3] or not 3 > safe[2] > safe[3] >= 1: fails.append(f'safe peck in diameters: {safe}')
    steps(page, ['L.pick("#selF", 0.08); L.pick("#rgDp", 54); L.S.sim = 40; L.q = []; L.run()', SPIN,
                 'L.auto(); L.tm = setInterval(() => { if (L.S.dIn) L.q.push([L.wp.endZ() - L.S.tz, L.ts.drillLoad(L.S.tz)]); }, 5)', '?L.ACC.busy || !L.S.running', 'clearInterval(L.tm)'])
    q, busy, dep = page.evaluate('() => [L.q, L.ACC.busy, L.ts.holeDepth()]')
    top = lambda a, b: max((v for d, v in q if a <= d < b), default=0)
    print('        load at 0-2D, 7-9D:', round(top(0, 12), 2), round(top(42, 56), 2), 'depth', dep)
    if busy or dep < 54 or not top(42, 56) > top(0, 12) * 1.2 or top(0, 99) >= 1: fails.append(f'automatic deep drilling: busy {busy}, depth {dep}')
    return fails


def mode_off(page):
    """Mode off: interlocks stop the same mistakes."""
    page.evaluate("() => { L.restart(); L.$('#bAcc').click(); L.S.power = true; L.run(); }")
    fails = [] if page.evaluate('() => !L.ACC.on && L.S.spindle === 0 && !L.ACC.busy') else ['guard or key interlock did not hold with the mode off']
    steps(page, ['L.ready(); L.run()', SPIN, 'L.pick("#selN", 1120); L.$("#bMeasure").click(); L.to(24, 20); L.feed(1)', '?!L.S.autoFeed'])
    got = page.evaluate("() => [L.ACC.busy, L.S.N, L.S.tz > 1.2, localStorage.getItem('lathe-accident')]")
    if got != [False, 450, True, '0']: fails.append(f'mode off: {got}')
    page.evaluate('() => L.run(0)'); steps(page, ['?Math.abs(L.S.rpm) < 1'])
    steps(page, ['L.stock(12, 60, "s45c", "3", 900); L.ready(); L.$("#bGuard").click(); L.pick("#selN", 1120); L.run()'])
    if page.evaluate('() => L.S.spindle'): fails.append('mode off: spindle starts above the critical speed of the bar')
    page.evaluate("() => L.$('#bAcc').click()")
    return fails


def task_faults(page):
    """Accidents during a task count, and the report lists handling errors and machining errors apart."""
    fails = []
    page.evaluate("() => { L.restart(); L.$('[data-task=t1]').click(); L.$('#mcOk').click(); L.S.ppe = true; }")
    for prep, kind in (('L.S.power = true; L.$("#bKey").click(); L.$("#bGuard").click(); L.run()', None),
                       ('L.$("#bMeasure").click()', 'caliper'),
                       ('L.run()', None), ('L.to(2, L.S.L + 2); L.jz(-10)', 'chip or eject')):
        page.evaluate('() => { ' + prep + ' }')
        if kind is None: page.wait_for_function('() => ' + SPIN[1:], timeout=15000); continue
        page.wait_for_selector('#mAcc.on', timeout=20000)
        page.evaluate("() => L.$('#mAcc [data-close]').click()")
    page.wait_for_function('() => Math.abs(L.S.rpm) < 1', timeout=15000)
    page.evaluate("() => L.$('#tkGrade').click()")
    r = page.evaluate("() => JSON.parse(localStorage.getItem('lathe-task-log')).pop()")
    if [len(r['op']), len(r['mc'])] != [1, 1]: fails.append(f"expected one error of each kind: {r['op']} {r['mc']}")
    elif '卡尺' not in r['op'][0][1]: fails.append(f"handling error is {r['op']}")
    if r['pen'] != 10: fails.append(f"penalty is {r['pen']}, expected 10")
    heads = page.evaluate("() => [...document.querySelectorAll('#mTaskBox h3')].map(e => e.textContent)")
    if heads[:2] != ['操作失誤', '加工錯誤']: fails.append(f'report sections are {heads}')
    page.evaluate("() => { L.$('#mTask [data-close]').click(); L.$('#tkQuit').click(); L.$('#mcOk').click(); }")
    return fails


def leftover_bar(page):
    """A bar sticking out behind the spindle must not stay when a task or a DEMO loads its own stock."""
    fails = []
    for what, go in (('task', "L.$('[data-task=t1]').click()"), ('DEMO', "L.$('[data-demo=pawn]').click()")):
        page.evaluate("() => { L.restart(); L.stock(12, 60, 's45c', '3', 900); " + go + "; L.$('#mcOk').click(); }")
        got = page.evaluate('() => [L.S.rear, L.S.D]')
        if got != [0, 30]: fails.append(f'{what}: rear length and diameter are {got}')
        page.evaluate("() => L.$('#bRestart').click()"); page.evaluate("() => L.$('#mcOk').click()")
    return fails


def dro_zero(page):
    """Zeroing one axis keeps the zero of the other; from ABS the other axis stays absolute."""
    got = page.evaluate("""() => { const o = [], d = L.S.dro, key = k => { L.$(`#droBtns [data-d=${k}]`).click(); o.push([d.inc, d.x0, d.z0]); };
        L.restart(); L.to(20, 90); key('x0'); key('z0'); L.to(15, 80); key('x0'); key('abs'); key('z0'); return o; }""")
    want = [[True, 40, 100], [True, 40, 90], [True, 30, 90], [False, 30, 90], [True, 0, 80]]
    return [] if got == want else [f'zeros are {got}, expected {want}']


def interlock_faults(page):
    """Mode off: a chipped tool and a cut the chuck cannot hold cost points, once each, as machining errors."""
    fails = []
    page.evaluate("() => { L.restart(); L.$('#bAcc').click(); }")
    try:
        page.evaluate("() => { L.$('[data-task=t2]').click(); L.$('#mcOk').click(); L.S.power = true; L.$('#bKey').click(); L.$('#bGuard').click(); }")
        page.evaluate("() => L.mo.toolChip('test')")
        if '加工錯誤 1 次' not in page.text_content('#tkState'): fails.append('chipped tool: ' + page.text_content('#tkState'))
        page.evaluate('() => { L.ac.repairTool(); L.run(); }'); steps(page, [SPIN])
        page.evaluate('() => { L.S.f = 3; L.to(14.5, 102); L.jz(-10); L.to(15, 102); L.jz(-10); L.S.f = 0.2; }')
        if '操作失誤 0 次、加工錯誤 2 次' not in page.text_content('#tkState'): fails.append('weak grip: ' + page.text_content('#tkState'))
    finally:
        page.evaluate("() => { L.S.f = 0.2; L.$('#bAcc').click(); L.restart(); }")
    return fails


def cut_then_stop(page):
    """A move that cuts and is then stopped still updates the picture and the cutting record."""
    page.evaluate("() => { L.restart(); L.$('#bAcc').click(); L.ready(); L.run(); }"); steps(page, [SPIN])
    got = page.evaluate("""() => { const ST = L.wp.ST; ST.r.fill(24.5); ST.dirty = false; L.to(24, 1.6); L.jz(-10);
        return [ST.cut.some(v => v), ST.dirty, L.S.tz > 1]; }""")
    page.wait_for_timeout(1200)
    rec = page.text_content('#galRec')
    page.evaluate("() => { L.$('#bAcc').click(); L.restart(); }")
    return [] if got == [True, True, True] and '1 刀' in rec else [f'{got} {rec}']


def keyboard(page):
    """Keys do not reach the machine behind a window; Space presses a button reached with Tab; browser shortcuts are left alone."""
    fails, kb = [], page.keyboard
    st = lambda: page.evaluate("() => [L.S.tz, L.S.estop, document.querySelectorAll('.modal.on').length, L.S.labels]")
    page.evaluate("() => { L.restart(); document.activeElement.blur(); }"); z = st()[0]
    page.click('#bAbout'); kb.press('ArrowLeft'); kb.press('Space')
    if st() != [z, False, 1, False]: fails.append(f'keys behind a window: {st()}')
    kb.press('Escape')
    if st() != [z, False, 0, False]: fails.append(f'Esc should only close the window: {st()}')
    kb.press('Escape')
    if not st()[1]: fails.append('Esc is not the emergency stop')
    kb.press('Escape'); kb.press('Control+l')
    if st()[3]: fails.append('Ctrl+L switched the labels')
    kb.press('ArrowLeft')
    if not st()[0] < z: fails.append('arrow key does not move the tool')
    light = lambda: page.evaluate('() => L.S.light')
    page.evaluate("() => { L.$('#dtabs [data-tab=mach]').click(); L.$('#bLight').scrollIntoView(); }")
    a = light(); page.click('#bLight'); b = light(); kb.press('Space'); c = light()
    if [b, c] != [not a, not a]: fails.append(f'Space after a mouse click pressed the button again: {[a, b, c]}')
    kb.press('Tab'); page.focus('#bLight'); kb.press('Space')
    if light() != a: fails.append('Space does not press a button reached with Tab')
    page.evaluate('() => L.restart()')
    return fails


def empty_chuck(page):
    """No work in the chuck: no speed advice instead of "Infinity rpm"."""
    t = page.evaluate("() => { L.restart(); L.wp.ST.r.fill(0); L.pick('#selF', 0.2); return L.$('#nHint').textContent + L.$('#warns').textContent; }")
    page.evaluate('() => L.restart()')
    return [] if '沒有工件' in t and 'Infinity' not in t and 'NaN' not in t else [t]


CHECKS = {'normal cutting': normal_cut, 'normal parting': normal_part, 'normal spinning': normal_spin, 'long chips': long_chips, 'normal polishing': normal_polish,
          'slender work': slender_work, 'chatter': chatter, 'senses': senses, 'heat': heat, 'centre': centre, 'deep hole': deep_hole, 'task faults': task_faults, 'mode off': mode_off,
          'leftover bar': leftover_bar, 'dro zero': dro_zero, 'interlock faults': interlock_faults, 'cut then stop': cut_then_stop, 'keyboard': keyboard, 'empty chuck': empty_chuck}


def main():
    args = sys.argv[1:]
    shots = None
    if '--shots' in args:
        i = args.index('--shots'); shots = pathlib.Path(args[i + 1]); shots.mkdir(parents=True, exist_ok=True); del args[i:i + 2]
    jobs = [a for a in args if a in CASES or a in CHECKS] or [*CASES, *CHECKS]
    if '--part' in args:
        k, n = map(int, args[args.index('--part') + 1].split('/')); jobs = jobs[k - 1::n]
    gpu = ['--ignore-gpu-blocklist'] if '--gpu' in args else smoke.LAUNCH_ARGS
    srv, base = smoke.start_server()
    failed = 0
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel='chrome', headless='--headed' not in args, args=gpu)
        except Exception:  # noqa: BLE001 - Chrome not installed
            browser = p.chromium.launch(headless='--headed' not in args, args=gpu)
        ctx, page, errors = smoke.open_page(browser, base + '/src/index.html', locale='zh-TW', viewport={'width': 960, 'height': 640})
        page.evaluate("() => document.querySelector('#tour [data-tv=end]')?.click()")
        page.evaluate(JS)
        if not page.evaluate('() => L.ACC.on'): print('FAIL consequence mode is not on by default'); failed += 1
        for name in jobs:
            try:
                fails = CHECKS[name](page) if name in CHECKS else accident(page, name, shots)
            except Exception as e:  # noqa: BLE001
                fails = [str(e).split('\n')[0] + ' | ' + page.evaluate("() => JSON.stringify([L.$('#nbText').textContent, L.S.rpm | 0, L.S.tx, L.S.tz, L.S.running, L.S.autoFeed, L.HZ.mot, L.HZ.P])")]
            fails += errors; errors.clear()
            print(f'{"FAIL" if fails else "ok  "}  {name}', flush=True)
            for f in fails: print('        ' + f[:400])
            failed += bool(fails)
        browser.close()
    srv.shutdown()
    print('All checks passed.' if not failed else f'{failed} check(s) failed.')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
