#!/usr/bin/env python3
"""
Browser smoke test for the built app (./index.html) and the dev page (src/index.html).

For each browser language it checks that the right UI language is picked, that the page
loads without script errors, that the 3D view starts, that no untranslated Chinese is left
in the English UI, and that a machining task can be started and graded and a DEMO runs.
For two of the languages it also checks that no tour opens by itself, steps through the screen tour, opens a lesson, imports a part into the gallery and replays
it in the 3D viewer, checks that unreadable gallery data is kept, and toggles the low graphics switch. Finally it loads the page once on a
phone-sized touch screen and checks that nothing is wider than the screen.

Usage:  pip install playwright && python -m playwright install chromium
        python tools/build.py
        python tests/smoke_test.py            # all checks, exit code 1 on failure
        python tests/smoke_test.py --headed   # watch it run
        python tests/smoke_test.py --gpu      # draw with the real graphics card, faster than software
        python tests/smoke_test.py --part 1/2 # built app only (2/2: dev page); run both side by side to save time

Uses the installed Google Chrome if there is one, otherwise Playwright's Chromium.
No internet connection is needed; any request to another site is reported as a failure.

Copyright (c) 2026 Sam Lin <samlin0925@gmail.com> - MIT License
"""
import csv, io, re, sys, threading, functools, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import serve  # noqa: E402

# browser language -> (expected <html lang>, expected language menu value, expected title)
CASES = [
    ('en-US', 'en', 'en', 'Conventional Lathe Simulator'),
    ('fr-FR', 'en', 'en', 'Conventional Lathe Simulator'),   # unsupported -> English
    ('zh-TW', 'zh-Hant-TW', 'tw', '傳統車床操作模擬器'),
    ('zh-HK', 'zh-Hant-TW', 'tw', '傳統車床操作模擬器'),
    ('zh-CN', 'zh-Hans-CN', 'cn', '传统车床操作模拟器'),
]
CJK = re.compile(r'[㐀-鿿]')
LAUNCH_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SAMPLE_PART = ROOT / 'tests/fixtures/sample.lathe.json'   # one OD turning pass, saved from the gallery


def start_server():
    serve.Handler.log_message = lambda *a: None
    srv = serve.Server(('127.0.0.1', 0), functools.partial(serve.Handler, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}'


def open_page(browser, url, **ctx_args):
    """New context and page; collects script errors; waits until startup has finished."""
    ctx = browser.new_context(**ctx_args)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(f'console error: {m.text}')
            if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else None)
    page.on('request', lambda r: errors.append(f'request to another site: {r.url[:120]}')
            if r.url.startswith('http') and not r.url.startswith('http://127.0.0.1') else None)
    page.on('dialog', lambda d: d.accept())
    page.goto(url, wait_until='networkidle')
    # startup ends by writing the welcome line to the log (after the 3D view is created)
    page.wait_for_function("() => document.querySelector('#log li')", timeout=60000)
    page.wait_for_timeout(1000)
    return ctx, page, errors


def confirm_if_asked(page):
    page.evaluate("() => document.querySelector('#mConfirm.on #mcOk')?.click()")


def scenario_tour(page, fails):
    """The page opens ready to operate (no tour, no lesson); the tour opens from the lesson tab and steps to the end."""
    page.wait_for_timeout(1000)
    got = page.evaluate("""() => [!!document.querySelector('#tour'), !!document.querySelector('.modal.on'),
        !!document.querySelector('#lsQuit'), document.querySelector('#dtabs .on').dataset.tab]""")
    if got != [False, False, False, 'set']:
        fails.append(f'page did not open ready to operate: tour, dialog, lesson, tab = {got}')
    page.evaluate("() => { document.querySelector('[data-tab=lesson]').click(); document.querySelector('#tourAgain').click(); }")
    if page.evaluate("() => getComputedStyle(document.querySelector('#tour')).display") != 'block':
        fails.append('opening the tour from the lesson tab did not show it')
    n = page.evaluate("""() => { let n = 1; while (document.querySelector('#tour [data-tv=next]') && n < 20) {
        document.querySelector('#tour [data-tv=next]').click(); n++; } return n; }""")
    if not page.evaluate("() => !!document.querySelector('#tour [data-tv=l1]')"):
        fails.append(f'tour did not end on the lesson 1 card after {n} steps')
    page.evaluate("() => document.querySelector('#tour [data-tv=end]').click()")
    if page.evaluate("() => getComputedStyle(document.querySelector('#tour')).display") != 'none':
        fails.append('closing the tour did not hide it')


def scenario_views(page, fails):
    """Keys 1-6 pick a view, V and Shift+V step through them."""
    page.evaluate("() => document.activeElement.blur()")
    now = lambda: page.evaluate("() => document.querySelector('#camsel .on')?.dataset.cam")
    for key, want in (('3', 'tool'), ('v', 'top'), ('Shift+V', 'tool'), ('6', 'all'), ('v', 'op')):
        page.keyboard.press(key)
        if now() != want: fails.append(f'key {key}: view is {now()!r}, expected {want!r}')


def scenario_records(page, fails):
    """The graded task is in the records: export it, print the report, then clear the records."""
    with page.expect_download() as d: page.evaluate("() => document.querySelector('#recCsv').click()")
    raw = pathlib.Path(d.value.path()).read_bytes()
    rows = list(csv.reader(io.StringIO(raw.decode('utf-8-sig'))))
    if not raw.startswith(b'\xef\xbb\xbf'): fails.append('CSV has no byte order mark, Excel would garble it')
    if len(rows) != 2 or len(rows[0]) != 12 or len(rows[1]) != 12: fails.append(f'CSV has the wrong shape: {rows}')
    elif rows[1][0] != "'=1+1 <b>": fails.append(f'CSV name is {rows[1][0]!r}')
    if page.evaluate("() => document.documentElement.lang") == 'en' and CJK.search(raw.decode('utf-8-sig')): fails.append(f'Chinese left in the English CSV: {rows}')
    page.evaluate("() => { document.querySelector('#recClr').click(); document.querySelector('#mcOk').click(); }")
    if page.evaluate("() => localStorage.getItem('lathe-task-log') || localStorage.getItem('lathe-student') || !document.querySelector('#recCsv').disabled"):
        fails.append('clearing the records left something behind')


def scenario_task_demo(page, fails):
    page.evaluate("""() => { const e = document.querySelector('#recName'); e.value = '=1+1 <b>'; e.dispatchEvent(new Event('input', {bubbles: true})); }""")
    page.evaluate("() => { document.querySelector('[data-task]').click(); document.querySelector('#mcOk').click(); }")
    page.wait_for_selector('#tkGrade', state='attached', timeout=20000)
    page.evaluate("() => document.querySelector('#tkGrade').click()")
    page.wait_for_selector('#mTask.on', state='attached', timeout=20000)
    if not page.evaluate("() => /\\d/.test(document.querySelector('#mTaskBox').innerText)"):
        fails.append('grading dialog shows no score')
    got = page.evaluate("""() => { const o = {sum: document.querySelectorAll('.gsum>div').length, who: document.querySelector('.who').textContent}, p = window.print;
        window.print = () => { o.cls = document.body.classList.contains('printrep'); }; document.querySelector('#tgPrint').click(); window.print = p;
        o.title = document.title; dispatchEvent(new Event('afterprint')); o.after = document.body.classList.contains('printrep'); return o; }""")
    if got['sum'] != 2 or got['who'] != '=1+1 <b>' or not got['cls'] or got['after'] or not got['title'].startswith('=1+1 <b>'): fails.append(f'graded report or its print view is wrong: {got}')
    page.evaluate("() => { document.querySelector('#mTask [data-close]').click(); document.querySelector('#tkQuit').click(); document.querySelector('#mcOk').click(); }")
    scenario_records(page, fails)
    page.evaluate("() => { document.querySelector('#demoGrid button[data-demo]').click(); document.querySelector('#mcOk').click(); }")
    page.wait_for_timeout(8000)
    if not page.evaluate("() => /DEMO/.test(document.querySelector('#nbText').textContent)"):
        fails.append('DEMO did not start')


def scenario_lesson(page, fails):
    page.evaluate("() => { document.querySelector('[data-tab=lesson]').click(); document.querySelector('[data-l=l1]').click(); }")
    page.wait_for_timeout(300)
    confirm_if_asked(page)   # a DEMO is running, so the lesson asks before resetting the machine
    page.wait_for_selector('.lsn-step', state='attached', timeout=20000)
    cnt = page.evaluate("() => document.querySelector('.lsn-cnt')?.textContent || ''")
    if not re.match(r'1 / \d+', cnt): fails.append(f'lesson 1 did not start at step 1 (counter {cnt!r})')
    if not page.evaluate("() => document.querySelector('.lsn-t')?.textContent.trim()"):
        fails.append('lesson step has no title')
    page.evaluate("() => document.querySelector('#lsQuit').click()")
    page.wait_for_timeout(300)
    confirm_if_asked(page)
    if not page.evaluate("() => document.querySelectorAll('#lessonBox [data-l]').length"):
        fails.append('leaving the lesson did not bring back the lesson list')


def scenario_gallery(page, fails):
    page.evaluate("() => document.querySelector('[data-tab=gal]').click()")
    page.set_input_files('#galFile', str(SAMPLE_PART))
    try:   # importing saves the part and opens the 3D viewer
        page.wait_for_selector('#mGal.on', state='attached', timeout=20000)
    except Exception:  # noqa: BLE001
        fails.append('importing a part did not open the 3D viewer; message: '
                     + page.evaluate("() => document.querySelector('#nbText').textContent"))
        return
    got = page.evaluate("""() => ({items: document.querySelectorAll('#galList .galit').length,
        steps: +document.querySelector('#g3Step').max, canvas: !!document.querySelector('#g3View canvas')})""")
    if got['items'] != 1: fails.append(f'gallery lists {got["items"]} parts after import, expected 1')
    if got['steps'] < 1: fails.append('imported part has no passes to replay')
    if not got['canvas']: fails.append('gallery 3D viewer has no canvas')
    page.evaluate("() => document.querySelector('#g3Play').click()")
    try:
        page.wait_for_function("() => +document.querySelector('#g3Step').value >= 1", timeout=10000)
    except Exception:  # noqa: BLE001
        fails.append('gallery replay did not advance')
    page.evaluate("() => document.querySelector('#mGal [data-close]').click()")
    # data that cannot be read must survive the next save: one damaged part, then a damaged list
    for damaged, keep in (('[{"id":"x","name":"old","p":"zBROKEN"}]', '"p":"zBROKEN"'), ('[{"id":"y"', '{\\"id\\":\\"y\\"')):
        page.evaluate("v => localStorage.setItem('lathe-gallery', v)", damaged)
        page.wait_for_load_state('networkidle'); page.reload(wait_until='networkidle')
        try:
            page.wait_for_selector('#galBad', state='attached', timeout=20000)
            page.evaluate("() => document.querySelector('[data-tab=gal]').click()")
            page.set_input_files('#galFile', str(SAMPLE_PART))
            page.wait_for_selector('#mGal.on', state='attached', timeout=20000)
        except Exception as e:  # noqa: BLE001
            fails.append('damaged gallery data: ' + str(e).split('\n')[0]); continue
        saved = page.evaluate("() => localStorage.getItem('lathe-gallery')")
        if keep not in saved or saved.count('"p":"') < 1: fails.append(f'damaged gallery data was lost: {saved[:200]}')
        page.evaluate("() => document.querySelector('#mGal [data-close]').click()")


def scenario_low_gfx(page, fails):
    for want in ('1', '0'):
        page.evaluate("() => document.querySelector('#bLowGfx').click()")
        page.wait_for_timeout(1000)
        got = page.evaluate("() => [localStorage.getItem('lathe-gfx-low'), document.querySelector('#bLowGfx').classList.contains('on')]")
        if got != [want, want == '1']: fails.append(f'low graphics switch: stored {got[0]!r}, lit {got[1]}, expected {want!r}')
    if page.evaluate("() => !!document.querySelector('.err3d')"): fails.append('3D view failed after the low graphics switch')


def check_page(browser, url, locale, lang, sel, title, scenario):
    fails = []
    ctx, page, errors = open_page(browser, url, locale=locale, viewport={'width': 1440, 'height': 900})
    got = page.evaluate("""() => ({lang: document.documentElement.lang, title: document.title,
        sel: document.querySelector('#selLang').value, err3d: !!document.querySelector('.err3d'),
        text: document.body.innerText})""")
    if got['lang'] != lang: fails.append(f'<html lang> is {got["lang"]!r}, expected {lang!r}')
    if got['sel'] != sel: fails.append(f'language menu is {got["sel"]!r}, expected {sel!r}')
    if got['title'] != title: fails.append(f'title is {got["title"]!r}, expected {title!r}')
    if got['err3d']: fails.append('3D view failed to start')
    if sel == 'en':
        left = sorted({l.strip() for l in got['text'].split('\n') if CJK.search(l)})
        # the language menu lists the Chinese language names on purpose
        left = [l for l in left if not re.fullmatch(r'(繁體中文|简体中文|English|\s)+', l)]
        if left: fails.append('untranslated text in English UI: ' + ' | '.join(left[:5]))
    if scenario:
        for name, run in (('tour', scenario_tour), ('views', scenario_views), ('task and DEMO', scenario_task_demo), ('lesson', scenario_lesson),
                          ('gallery', scenario_gallery), ('low graphics', scenario_low_gfx)):
            try:
                run(page, fails)
            except Exception as e:  # noqa: BLE001
                fails.append(f'{name} scenario failed: ' + str(e).split('\n')[0])
    fails += errors
    ctx.close()
    return fails


def check_file(browser):
    """index.html opened by double-clicking, with no network: 3D view and embedded fonts must work."""
    fails = []
    ctx, page, errors = open_page(browser, (ROOT / 'index.html').as_uri(), locale='zh-CN', offline=True, viewport={'width': 1440, 'height': 900})
    if page.evaluate("() => !!document.querySelector('.err3d') || !document.querySelector('#stage canvas')"): fails.append('3D view failed to start')
    fonts = page.evaluate("() => document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/['\"]/g, '')))")
    for f in ('Noto Sans TC', 'Noto Sans SC', 'IBM Plex Mono'):
        if f not in fonts: fails.append(f'embedded font {f} did not load ({fonts})')
    ctx.close()
    return fails + errors


def check_phone(browser, url):
    """Portrait phone with touch: page starts, 3D view works, nothing wider than the screen."""
    fails = []
    ctx, page, errors = open_page(browser, url, locale='zh-TW', viewport={'width': 390, 'height': 844},
                                  device_scale_factor=3, is_mobile=True, has_touch=True)
    got = page.evaluate("""() => ({err3d: !!document.querySelector('.err3d'), width: innerWidth,
        scroll: document.documentElement.scrollWidth, canvas: !!document.querySelector('canvas')})""")
    if got['err3d'] or not got['canvas']: fails.append('3D view failed to start')
    if got['scroll'] > got['width'] + 1: fails.append(f'page is {got["scroll"]} px wide on a {got["width"]} px screen')
    fails += errors
    ctx.close()
    return fails


def main():
    if not (ROOT / 'src/js/i18n/messages.generated.js').exists():
        sys.exit('Run `python tools/build.py` first.')
    srv, base = start_server()
    failed = 0
    gpu = ['--ignore-gpu-blocklist'] if '--gpu' in sys.argv else LAUNCH_ARGS
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel='chrome', headless='--headed' not in sys.argv, args=gpu)
        except Exception:  # noqa: BLE001 - Chrome not installed
            browser = p.chromium.launch(headless='--headed' not in sys.argv, args=gpu)
        targets = [('build', '/index.html'), ('dev', '/src/index.html')]
        if '--part' in sys.argv:
            k, n = map(int, sys.argv[sys.argv.index('--part') + 1].split('/')); targets = targets[k - 1::n]
        for target, path in targets:
            for i, (locale, lang, sel, title) in enumerate(CASES):
                fails = check_page(browser, base + path, locale, lang, sel, title, scenario=i in (0, 2))
                print(f'{"FAIL" if fails else "ok  "}  {target:5s} {locale}')
                for f in fails: print('        ' + f[:300])
                failed += bool(fails)
            fails = check_phone(browser, base + path)
            print(f'{"FAIL" if fails else "ok  "}  {target:5s} phone 390x844')
            for f in fails: print('        ' + f[:300])
            failed += bool(fails)
        if 'build' in dict(targets):
            fails = check_file(browser)
            print(f'{"FAIL" if fails else "ok  "}  build opened from disk, offline')
            for f in fails: print('        ' + f[:300])
            failed += bool(fails)
        browser.close()
    srv.shutdown()
    print('All checks passed.' if not failed else f'{failed} check(s) failed.')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
