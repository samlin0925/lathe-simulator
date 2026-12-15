#!/usr/bin/env python3
"""
Shrink a screen-recording GIF for the README: one global palette, and every frame after the
first stores only the pixels that changed (the rest is transparent over the previous frame).

Usage:  pip install pillow numpy
        python tools/optimize_gif.py in.gif out.gif [step=2] [thresh=6] [scale=0.8]

  step    keep every n-th frame (the dropped frames' time is added to the kept one)
  thresh  a pixel counts as unchanged if no RGB channel moved more than this (0 = exact)
  scale   resize factor

The README GIFs were made with: demo-chess-pawn step=2 thresh=6; handwheel-turning step=2
thresh=6 scale=0.8; consequence-mode thresh=6 scale=0.8; parts-gallery thresh=6.

Copyright (c) 2026 Sam Lin - MIT License
"""
import os, sys
import numpy as np
from PIL import Image, ImageSequence


def load(path):
    im = Image.open(path)
    frames, durations = [], []
    for f in ImageSequence.Iterator(im):
        frames.append(np.asarray(f.convert('RGB')))
        durations.append(f.info.get('duration', 100))
    return frames, durations


def optimize(src, dst, step=1, thresh=0, scale=1.0, colors=255):
    frames, durations = load(src)
    if step > 1:
        frames, durations = frames[::step], [sum(durations[i:i + step]) for i in range(0, len(durations), step)]
    if scale != 1.0:
        h, w = frames[0].shape[:2]
        size = (round(w * scale), round(h * scale))
        frames = [np.asarray(Image.fromarray(f).resize(size, Image.LANCZOS)) for f in frames]
    # one palette for the whole animation, from a mosaic of evenly spaced frames
    sample = np.linspace(0, len(frames) - 1, min(16, len(frames))).astype(int)
    pal_img = Image.fromarray(np.concatenate([frames[i] for i in sample], axis=0)).quantize(
        colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    palette = pal_img.getpalette()[:colors * 3] + [0, 0, 0]
    clear = colors  # palette index used as transparent
    out, shown_idx, shown_rgb = [], None, None
    for rgb in frames:
        idx = np.asarray(Image.fromarray(rgb).quantize(palette=pal_img, dither=Image.Dither.NONE))
        if shown_idx is None:
            data, shown_idx, shown_rgb = idx, idx.copy(), rgb.astype(int)
        else:
            same = (np.abs(rgb.astype(int) - shown_rgb).max(axis=2) <= thresh) if thresh else (idx == shown_idx)
            data = np.where(same, clear, idx).astype(np.uint8)
            shown_idx = np.where(same, shown_idx, idx)
            shown_rgb = np.where(same[..., None], shown_rgb, rgb.astype(int))
        im = Image.fromarray(data, 'P')
        im.putpalette(palette)
        out.append(im)
    out[0].save(dst, save_all=True, append_images=out[1:], duration=durations, loop=0,
                disposal=1, transparency=clear, optimize=False)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    opts = dict(a.split('=', 1) for a in sys.argv[3:])
    opts = {k: float(v) if k == 'scale' else int(v) for k, v in opts.items()}
    before = os.path.getsize(sys.argv[1])
    optimize(sys.argv[1], sys.argv[2], **opts)
    print(f'{before / 1e6:.2f} MB -> {os.path.getsize(sys.argv[2]) / 1e6:.2f} MB')
