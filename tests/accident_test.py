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
  const [st, ac, wp, mo, pt, hz, r3, wh, ne] = await Promise.all(['sim/state.js', 'sim/accident.js', 'sim/workpiece.js', 'sim/motion.js',
      'input/pointer.js', 'sim/hazard.js', 'render/three/machine.js', 'sim/whirl.js', 'sim/nest.js'].map(at));
  const $ = s => document.querySelector(s), S = st.S;
  const R = r3.R3.renderer, draw = R.render.bind(R);   // software rendering is slow: draw only while a picture is taken
  R.render = (...a) => { if (window.DRAW) draw(...a); };
  window.L = {S, ACC: ac.ACC, HZ: hz.HZ, $, wp, mo, pt, ac, r3, wh, ne, hz,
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
          'rub': '崩損的刀', 'drill': '折斷', 'gear': '變速', 'apron': '兩種進給', 'motor': '馬達', 'bend': '推彎', 'pinch': '切斷', 'whip': '高速甩彎', 'snarl': '拉長切屑', 'emery': '砂布', 'unbal': '偏心工件', 'caliper': '卡尺', 'wrap': '手套'}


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
    for _ in range(2):
        steps(page, ['L.auto()', '?L.S.running', '?!L.S.running'])
    got = page.evaluate("() => ({busy: L.ACC.busy, broken: L.ACC.broken, passes: L.S.passes, mot: L.HZ.mot, rep: L.$('#mAcc').classList.contains('on')})")
    return [] if got == {'busy': False, 'broken': False, 'passes': 2, 'mot': 0, 'rep': False} else [f'normal cutting: {got}']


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
    if r[0] or not 18.99 + 0.05 < r[1] < 19.4 or not r[1] > r[2] > r[3] >= 19: fails.append(f'free end should be larger: {r}')
    page.evaluate('() => { L.to(9.5, L.S.L + 1); L.S.f = 0.2; }')   # spring pass: same dial setting, no infeed
    for _ in range(3): page.evaluate('() => { L.mo.moveTool(9.5, 60); L.mo.moveTool(12, 60); L.mo.moveTool(12, L.S.L + 1); L.mo.moveTool(9.5, L.S.L + 1); }')
    s = page.evaluate(shape); print('        3 spring   ', s)
    if s[0] or not 19 <= s[1] < 19 + (r[1] - 19) * 0.25: fails.append(f'spring passes should bring it to size: {r} -> {s}')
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


def main():
    args = sys.argv[1:]
    shots = None
    if '--shots' in args:
        i = args.index('--shots'); shots = pathlib.Path(args[i + 1]); shots.mkdir(parents=True, exist_ok=True); del args[i:i + 2]
    jobs = [a for a in args if a in CASES or a in ('long chips', 'normal polishing', 'slender work')] or [*CASES, 'normal cutting', 'normal parting', 'normal spinning', 'long chips', 'normal polishing', 'slender work', 'mode off']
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
                fails = normal_cut(page) if name == 'normal cutting' else normal_part(page) if name == 'normal parting' else normal_spin(page) if name == 'normal spinning' else long_chips(page) if name == 'long chips' else normal_polish(page) if name == 'normal polishing' else slender_work(page) if name == 'slender work' else mode_off(page) if name == 'mode off' else accident(page, name, shots)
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
