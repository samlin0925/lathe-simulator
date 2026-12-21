#!/usr/bin/env python3
"""
Build the distributable single-file app (./index.html) from the sources in ./src.

Source layout
  src/index.html            page markup; links styles/*.css and loads js/main.js (ES modules)
  src/styles/*.css          style sheets, in cascade order (the <link> order in src/index.html)
  src/js/**/*.js            ES modules; js/main.js lists them in evaluation order
  src/locales/en.json       English translations (key = Traditional Chinese source text)
  src/locales/zh-CN-terms.json  Simplified Chinese machining terms applied after OpenCC

What it does
  1. Extracts every Traditional Chinese UI string from the markup and the modules.
  2. Builds the English and Simplified Chinese dictionaries and writes
     src/js/i18n/messages.generated.js (needed to run src/index.html directly).
  3. Bundles everything into ./index.html: CSS, fonts and three.js (src/vendor) inlined, the i18n runtime as a classic
     script (so the page is translated before three.js finishes loading), and all other
     modules concatenated, in main.js order, into one inline module script.
     The result makes no network requests: it works from GitHub Pages, or offline by
     double-clicking the file.

Module conventions (the bundler relies on them)
  - Every import is a single line: `import {a,b} from './x.js';` or `import './x.js';`
    Bare specifiers ('three', 'three/addons/...') are external and resolved by the import map.
  - Exports are only `export const|let|function|class ...` at the start of a line.
  - Top-level names are unique across all modules (they share one scope in the bundle).

Usage:  pip install opencc-python-reimplemented
        python tools/build.py            # writes ./index.html
        python tools/build.py --check    # also fails (exit 1) if English strings are missing
Missing English strings are listed so you can add them to src/locales/en.json.
UI characters missing from the embedded fonts are listed too (they still show, in a system
font); tools/subset_fonts.py adds them.

Copyright (c) 2026 Sam Lin <samlin0925@gmail.com> - MIT License
"""
import base64, json, re, sys, pathlib
try:
    import opencc
except ImportError:
    sys.exit('Please run: pip install opencc-python-reimplemented')

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
JS = SRC / 'js'
LOCALES = SRC / 'locales'
OUT = ROOT / 'index.html'
MESSAGES = JS / 'i18n' / 'messages.generated.js'
I18N_ENTRY = 'i18n/i18n.js'
GENERATED = 'i18n/messages.generated.js'
CJK = re.compile(r'[㐀-鿿]')
IMPORT_RE = re.compile(r"^import\s+(?:(.+?)\s+from\s+)?'([^']+)';\s*$")
EXPORT_RE = re.compile(r'^export (?=(?:const|let|var|function|async|class)\b)', re.M)
LINK_RE = re.compile(r'^<link rel="stylesheet" href="(styles/[^"]+)">\n', re.M)
IMPORTMAP_RE = re.compile(r'(<script type="importmap">\n)(.*?)(\n</script>)', re.S)
CSSURL_RE = re.compile(r'url\(\.\./(vendor/[^)]+)\)')
MODSCRIPT_RE = re.compile(r'^(?:<!--[^\n]*-->\n)?<script type="module" src="js/([^"]+)"></script>\n', re.M)


# ---------------------------------------------------------------- modules
class Module:
    def __init__(self, rel):
        self.rel = rel
        self.path = JS / rel
        text = self.path.read_text(encoding='utf8')
        self.deps, self.external, body = [], [], []
        for line in text.split('\n'):
            if line.startswith('import'):
                m = IMPORT_RE.match(line)
                if not m:
                    raise SystemExit(f'{rel}: imports must be on one line: {line}')
                spec = m.group(2)
                if spec.startswith('.'):
                    self.deps.append(resolve(rel, spec))
                else:
                    self.external.append(line)
                continue
            body.append(line)
        body = '\n'.join(body)
        if re.search(r'^export\s+(?:default|\{|\*)', body, re.M):
            raise SystemExit(f'{rel}: only `export const|let|function|class` is supported')
        self.code = EXPORT_RE.sub('', body).strip('\n') + '\n'


def resolve(base, spec):
    parts = pathlib.PurePosixPath(base).parent.joinpath(spec).parts
    out = []
    for p in parts:
        if p == '..':
            out.pop()
        elif p != '.':
            out.append(p)
    return '/'.join(out)


def module_order():
    """Modules in the order main.js imports them (bare imports first, as listed)."""
    main = Module('main.js')
    order = list(dict.fromkeys(main.deps))
    seen = set(order)
    # include anything imported transitively but not listed in main.js
    i = 0
    while i < len(order):
        for d in Module(order[i]).deps:
            if d not in seen and d != GENERATED:
                raise SystemExit(f'{order[i]} imports {d}, which main.js does not list')
        i += 1
    return main, order


# ---------------------------------------------------------------- i18n
def extract(html, js):
    segs, seen = [], set()
    def add(t):
        t = t.strip()
        if t and CJK.search(t) and t not in seen:
            seen.add(t); segs.append(t)
    html = re.sub(r'<style>.*?</style>', '', html, flags=re.S)
    html = re.sub(r'<script\b.*?</script>', '', html, flags=re.S)
    html = re.sub(r'<!--.*?-->', '', html, flags=re.S)
    for m in re.finditer(r'>([^<>]+)<', html): add(m.group(1))
    for m in re.finditer(r'(?:title|placeholder|content)="([^"]*)"', html): add(m.group(1))
    js = re.sub(r'//[^\n]*', '', js)
    for m in re.finditer(r"`((?:[^`\\]|\\.)*)`|'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"", js):
        t = next(g for g in m.groups() if g is not None)
        for part in re.split(r'<[^>]+>', t): add(part)
    return segs


def split_tpl(s):
    out, i, buf = [], 0, ''
    while i < len(s):
        if s.startswith('${', i):
            j, d, q = i + 2, 1, None
            while j < len(s) and d > 0:
                c = s[j]
                if q:
                    if c == q: q = None
                elif c in "'\"`": q = c
                elif c == '{': d += 1
                elif c == '}': d -= 1
                j += 1
            if d: return None
            out += [('lit', buf), ('expr', s[i + 2:j - 1])]; buf = ''; i = j
        else:
            buf += s[i]; i += 1
    out.append(('lit', buf)); return out


def jsre(t): return re.sub(r'([.*+?^${}()|\[\]\\/])', r'\\\1', t)


def build_dict(keys, get):
    X, P = {}, []
    for src in keys:
        tgt = get(src)
        if tgt is None: continue
        parts = split_tpl(src) if '${' in src else None
        if parts and any(k == 'expr' for k, _ in parts):
            lits = ''.join(v for k, v in parts if k == 'lit')
            if not CJK.search(lits): continue
            exprs = [v for k, v in parts if k == 'expr']
            rx = '^' + ''.join(jsre(v) if k == 'lit' else '([\\s\\S]*?)' for k, v in parts) + '$'
            used = [False] * len(exprs)
            def ref(e):
                for n, x in enumerate(exprs):
                    if x == e and not used[n]: used[n] = True; return '$' + str(n + 1)
                for n, x in enumerate(exprs):
                    if x == e: return '$' + str(n + 1)
                raise SystemExit(f'Placeholder ${{{e}}} not found in source: {src}')
            tp = split_tpl(tgt)
            if tp is None: raise SystemExit('Bad template: ' + tgt)
            P.append((len(lits), rx, ''.join(v if k == 'lit' else ref(v) for k, v in tp)))
        else:
            X[src] = tgt
    P.sort(key=lambda x: -x[0])
    return {'x': X, 'p': [[a, b] for _, a, b in P]}


def dictionaries(html, js):
    segs = extract(html, js)
    en = json.loads((LOCALES / 'en.json').read_text(encoding='utf8'))
    terms = sorted(json.loads((LOCALES / 'zh-CN-terms.json').read_text(encoding='utf8')), key=lambda x: -len(x[0]))
    cc, c1 = opencc.OpenCC('tw2sp'), opencc.OpenCC('t2s')
    def to_cn(t):
        o = cc.convert(t)
        for a, b in terms: o = o.replace(a, b)
        return o
    def cn_get(src):
        if '${' not in src: return to_cn(src)
        toks, txt = [], ''
        for k, v in split_tpl(src):
            if k == 'lit': txt += v
            else: toks.append(v); txt += f'⟦{len(toks)-1}⟧'
        return re.sub(r'⟦(\d+)⟧', lambda m: '${' + toks[int(m.group(1))] + '}', to_cn(txt))
    keys = list(dict.fromkeys(segs + list(en.keys())))
    missing = [k for k in segs if k not in en]
    data = {'en': build_dict(keys, en.get), 'cn': build_dict(keys, cn_get),
            'cm': {c: c1.convert(c) for c in sorted(set(CJK.findall(html + js))) if c1.convert(c) != c}}
    return data, segs, missing


# ---------------------------------------------------------------- third-party files
def data_uri(path, mime):
    raw = path.read_bytes()
    if mime.startswith('text/'): raw = raw.replace(b'\r\n', b'\n')   # same output whatever git did to line ends
    return f'data:{mime};base64,' + base64.b64encode(raw).decode('ascii')


def embed_importmap(page, externals):
    """Point every bare specifier the modules use at a data: URL instead of a file."""
    m = IMPORTMAP_RE.search(page)
    if not m: raise SystemExit('src/index.html has no import map')
    src = json.loads(m.group(2))['imports']
    imports, todo = {}, [IMPORT_RE.match(l).group(2) for l in externals]
    while todo:
        spec = todo.pop(0)
        if spec in imports: continue
        prefix = max((k for k in src if spec == k or (k.endswith('/') and spec.startswith(k))), key=len, default=None)
        if prefix is None: raise SystemExit(f'{spec} is not in the import map')
        path = SRC / (src[prefix] + spec[len(prefix):])
        imports[spec] = data_uri(path, 'text/javascript')
        for dep in re.findall(r"^(?:import .*|\} )from '([^']+)';", path.read_text(encoding='utf8'), re.M):
            if dep.startswith('.'): raise SystemExit(f'{path.name}: relative import {dep} cannot be embedded')
            todo.append(dep)
    return page[:m.start(2)] + json.dumps({'imports': imports}, indent=0) + page[m.end(2):]


def ui_chars(html, js, data):
    """Characters shown in Traditional Chinese / English, and in Simplified Chinese."""
    keep = lambda t: {c for c in t if ord(c) > 0x20 and c.isprintable()}
    tw = keep(re.sub(r'<!--.*?-->', '', html, flags=re.S)) | keep(re.sub(r'/\*.*?\*/|//[^\n]*', '', js, flags=re.S)) | keep(json.dumps(data['en'], ensure_ascii=False))
    cn = keep(json.dumps(list(data['cn']['x'].values()) + [p[1] for p in data['cn']['p']], ensure_ascii=False)) | {data['cm'].get(c, c) for c in tw}
    return tw, cn


# ---------------------------------------------------------------- build
def main():
    check = '--check' in sys.argv[1:]
    page = (SRC / 'index.html').read_text(encoding='utf8')
    main_mod, order = module_order()
    mods = [Module(r) for r in order if r != GENERATED]
    all_js = '\n'.join(m.code for m in mods) + main_mod.code

    data, segs, missing = dictionaries(page, all_js)
    MESSAGES.write_text(
        '// Generated by tools/build.py from src/locales — do not edit.\n'
        'export const I18N=' + json.dumps(data, ensure_ascii=False) + ';\n', encoding='utf8', newline='\n')

    # boot script: the i18n runtime and whatever it imports, run as a classic script
    boot, todo = [], [I18N_ENTRY]
    while todo:
        r = todo.pop()
        if r in boot: continue
        boot.insert(0, r); todo += Module(r).deps
    for r in boot:
        if Module(r).external:
            raise SystemExit(f'{r} is part of the i18n boot script and cannot import three.js')
    boot_js = '\n'.join(Module(r).code for r in boot)
    app_mods = [m for m in mods if m.rel not in boot]
    externals = list(dict.fromkeys(l for m in app_mods + [main_mod] for l in m.external))
    app_js = '\n'.join(externals) + '\n' + ''.join(
        f'/* ===== {m.rel} ===== */\n{m.code}' for m in app_mods) + '/* ===== main.js ===== */\n' + main_mod.code

    # page: inline styles, replace module script tags
    css = []
    def take_css(m):
        css.append((SRC / m.group(1)).read_text(encoding='utf8').rstrip('\n'))
        return '\0CSS\0\n' if len(css) == 1 else ''
    out = LINK_RE.sub(take_css, embed_importmap(page, externals))
    if not css: raise SystemExit('No style sheets linked from src/index.html')
    sheet = CSSURL_RE.sub(lambda m: 'url(' + data_uri(SRC / m.group(1), 'font/woff2') + ')', '\n'.join(css))
    out = out.replace('\0CSS\0', '<style>\n' + sheet + '\n</style>')
    scripts = MODSCRIPT_RE.findall(out)
    if scripts[-1:] != ['main.js']: raise SystemExit('src/index.html must load js/main.js last')
    out = MODSCRIPT_RE.sub('', out)
    tag = ('<!-- Built by tools/build.py from src/ — edit the files in src/, not this file. -->\n'
           '<script>\n' + boot_js + '</script>\n'
           '<script type="module">\n' + app_js + '</script>\n')
    if out.count('</body>') != 1: raise SystemExit('src/index.html needs exactly one </body>')
    out = out.replace('</body>', tag + '</body>')
    OUT.write_text(out, encoding='utf8', newline='\n')
    print(f'Wrote {OUT.name} ({len(out)//1024} KB) from {len(mods)} modules and {len(css)} style sheets. '
          f'Strings: {len(segs)}, EN missing: {len(missing)}')
    for k in missing: print('  missing EN:', k)
    have = set((SRC / 'vendor/fonts/charset.txt').read_text(encoding='utf8'))
    tw, cn = ui_chars(page, all_js, data)
    lack = sorted(c for c in tw | cn if c not in have)
    if lack: print('  not in the embedded fonts (run tools/subset_fonts.py):', ''.join(lack))
    if check and missing: sys.exit(1)



if __name__ == '__main__':
    main()
