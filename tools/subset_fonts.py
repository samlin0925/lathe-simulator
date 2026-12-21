#!/usr/bin/env python3
"""
Rebuild the embedded Chinese fonts in src/vendor/fonts from the full Noto Sans TC and SC fonts.

Run it when tools/build.py lists UI characters that are not in the embedded fonts:

  pip install fonttools brotli
  python tools/subset_fonts.py            # downloads the full fonts (about 30 MB) from Google Fonts' GitHub
  python tools/subset_fonts.py --dir DIR  # use NotoSansTC.ttf and NotoSansSC.ttf in DIR instead
  python tools/build.py

Noto Sans TC keeps every character of the UI, in weights 400 to 900. Noto Sans SC keeps only the
Simplified Chinese characters and punctuation that Noto Sans TC lacks or draws differently, so shared shapes are
not stored twice. charset.txt lists the covered characters, plus the characters neither font has
(those always use a system font).

Copyright (c) 2026 Sam Lin <samlin0925@gmail.com> - MIT License
"""
import pathlib, sys, tempfile, urllib.request
import build
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = build.SRC / 'vendor/fonts'
URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosans{0}/NotoSans{1}%5Bwght%5D.ttf'


def load(code, folder):
    path = folder / f'NotoSans{code}.ttf'
    if not path.exists():
        print('Downloading', path.name)
        urllib.request.urlretrieve(URL.format(code.lower(), code), path)
    return path


def shape(font, char):
    """Outline and advance of a character in the default weight, to compare the TC and SC shapes."""
    name = font.getBestCmap()[ord(char)]
    coords, ends, flags = font['glyf'][name].getCoordinates(font['glyf'])
    return list(coords), list(ends), font['hmtx'][name][0]


def subset(path, chars, out):
    font = TTFont(path)
    opt = Options(); opt.flavor = 'woff2'; opt.layout_features = ['kern', 'palt', 'locl']; opt.name_IDs = ['*']
    s = Subsetter(opt); s.populate(text=''.join(chars)); s.subset(font)
    font = instantiateVariableFont(font, {'wght': (400, 400, 900)})
    font['head'].modified = font['head'].created   # same bytes for the same input
    font.recalcTimestamp = False
    font.flavor = 'woff2'; font.save(out)
    print(f'{out.name}: {len(chars)} characters, {out.stat().st_size // 1024} KB')


def main():
    args = sys.argv[1:]
    folder = pathlib.Path(args[args.index('--dir') + 1]) if '--dir' in args else pathlib.Path(tempfile.mkdtemp())
    page = (build.SRC / 'index.html').read_text(encoding='utf8')
    main_mod, order = build.module_order()
    js = '\n'.join(build.Module(r).code for r in order if r != build.GENERATED) + main_mod.code
    data, _, _ = build.dictionaries(page, js)
    tw, cn = build.ui_chars(page, js, data)
    tw |= {chr(c) for c in range(0x20, 0x7f)}
    tc_path, sc_path = load('TC', folder), load('SC', folder)
    tc, sc = TTFont(tc_path), TTFont(sc_path)
    in_tc, in_sc = tc.getBestCmap(), sc.getBestCmap()
    tc_set = sorted(c for c in tw | cn if ord(c) in in_tc)
    sc_set = sorted(c for c in cn if (build.CJK.match(c) or 0x3000 <= ord(c) < 0x3040 or 0xff00 <= ord(c) < 0xfff0) and ord(c) in in_sc and (ord(c) not in in_tc or shape(tc, c) != shape(sc, c)))
    subset(tc_path, tc_set, FONTS / 'NotoSansTC-subset.woff2')
    subset(sc_path, sc_set, FONTS / 'NotoSansSC-subset.woff2')
    (FONTS / 'charset.txt').write_text(''.join(sorted(tw | cn)) + '\n', encoding='utf8', newline='\n')
    none = ''.join(c for c in sorted(tw | cn) if c not in tc_set and c not in sc_set)
    if none: print('In neither font (system font is used):', none)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
