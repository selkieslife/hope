#!/usr/bin/env python3
"""
Selkie's product-photo pipeline.

Turns one owner-supplied photo into the web files the site uses, and keeps
content/image-manifest.json (intrinsic sizes + responsive variants) current.
Needs only Pillow: `pip install pillow`. Not part of the site build.

    # a product's standard photo (feeds menu rows, dish page, gifting, postcard)
    python3 tools/images/process.py add fairy-bread-roll ~/photos/fbr.jpg

    # a separate postcard-only photo (never overwrites the standard one)
    python3 tools/images/process.py add golden-hour ~/photos/gh.jpg --hero

    # optional focal point for crops, as fractions of width,height
    python3 tools/images/process.py add tiramisu in.jpg --focal 0.5,0.4

    # rebuild manifest entries for files already in public/img/products
    python3 tools/images/process.py index

What it writes, for slug S:
    public/img/products/S.webp          long side <= 1600 px, never upscaled
    public/img/products/S-800.webp      800 px wide variant (when source is wider)
    public/img/og/S.jpg                 1200x630 share card (standard photo only)
    public/img/products/S-hero*.webp    instead of the above, with --hero

Every output is re-encoded from pixels, so camera EXIF (GPS, device, time)
never reaches the public repo. The original stays wherever the owner keeps it
(the Product Images panel, and the local product-photos/originals folder);
originals are never committed to this public repo.

Prints a JSON summary for the caller to record.
"""

import argparse
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
PRODUCTS = ROOT / 'public' / 'img' / 'products'
OG = ROOT / 'public' / 'img' / 'og'
MANIFEST = ROOT / 'content' / 'image-manifest.json'

MAX_LONG = 1600
VARIANT_W = 800
OG_SIZE = (1200, 630)
SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')


def load_manifest():
    if MANIFEST.exists():
        return json.loads(MANIFEST.read_text())
    return {}


def save_manifest(data):
    MANIFEST.write_text(json.dumps(dict(sorted(data.items())), indent=2) + '\n')


def web(path: Path) -> str:
    return '/' + path.relative_to(ROOT / 'public').as_posix()


def open_clean(src: Path) -> Image.Image:
    im = Image.open(src)
    im = ImageOps.exif_transpose(im)  # honour the camera's rotation, then drop EXIF
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGB')
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, (255, 253, 245))
        bg.paste(im, mask=im.split()[3])
        im = bg
    return im


def fit(im: Image.Image, long_side: int) -> Image.Image:
    w, h = im.size
    scale = min(1.0, long_side / max(w, h))
    if scale >= 1.0:
        return im.copy()
    return im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)


def width_to(im: Image.Image, width: int) -> Image.Image:
    w, h = im.size
    return im.resize((width, round(h * width / w)), Image.LANCZOS)


def cover_crop(im: Image.Image, size, focal):
    tw, th = size
    w, h = im.size
    scale = max(tw / w, th / h)
    rw, rh = round(w * scale), round(h * scale)
    im = im.resize((rw, rh), Image.LANCZOS)
    fx, fy = focal
    left = min(max(round(fx * rw - tw / 2), 0), rw - tw)
    top = min(max(round(fy * rh - th / 2), 0), rh - th)
    return im.crop((left, top, left + tw, top + th))


def add(slug, src, hero=False, focal=(0.5, 0.5)):
    if not SLUG.match(slug):
        sys.exit(f'bad slug: {slug}')
    src = Path(src)
    im = open_clean(src)
    orig_w, orig_h = im.size
    PRODUCTS.mkdir(parents=True, exist_ok=True)
    OG.mkdir(parents=True, exist_ok=True)

    base = f'{slug}-hero' if hero else slug
    main = fit(im, MAX_LONG)
    main_path = PRODUCTS / f'{base}.webp'
    main.save(main_path, 'WEBP', quality=82, method=6)
    variants = []
    small_path = PRODUCTS / f'{base}-800.webp'
    if main.width > VARIANT_W:
        width_to(main, VARIANT_W).save(small_path, 'WEBP', quality=80, method=6)
        variants.append({'src': web(small_path), 'width': VARIANT_W})
    elif small_path.exists():
        small_path.unlink()
    variants.append({'src': web(main_path), 'width': main.width})

    manifest = load_manifest()
    manifest[web(main_path)] = {'width': main.width, 'height': main.height, 'variants': variants}
    save_manifest(manifest)

    out = {
        'slug': slug,
        'role': 'hero' if hero else 'standard',
        'source_px': [orig_w, orig_h],
        'orientation': 'portrait' if orig_h > orig_w else 'landscape' if orig_w > orig_h else 'square',
        'image': web(main_path),
        'size_px': [main.width, main.height],
        'variants': [v['src'] for v in variants],
        'low_resolution': max(orig_w, orig_h) < 1200,
    }
    if not hero:
        og_path = OG / f'{slug}.jpg'
        cover_crop(main, OG_SIZE, focal).save(og_path, 'JPEG', quality=84, optimize=True, progressive=True)
        out['og'] = web(og_path)
    print(json.dumps(out, indent=2))


def index():
    manifest = load_manifest()
    for path in sorted(PRODUCTS.glob('*.webp')):
        if re.search(r'-\d+$', path.stem):
            continue
        with Image.open(path) as im:
            w, h = im.size
        small = PRODUCTS / f'{path.stem}-800.webp'
        variants = ([{'src': web(small), 'width': VARIANT_W}] if small.exists() else [])
        entry = {'width': w, 'height': h}
        if variants:
            entry['variants'] = variants + [{'src': web(path), 'width': w}]
        manifest[web(path)] = entry
    save_manifest(manifest)
    print(json.dumps({'indexed': len(manifest)}))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('add')
    a.add_argument('slug')
    a.add_argument('source')
    a.add_argument('--hero', action='store_true')
    a.add_argument('--focal', default='0.5,0.5')
    sub.add_parser('index')
    args = ap.parse_args()
    if args.cmd == 'add':
        fx, fy = (float(x) for x in args.focal.split(','))
        add(args.slug, args.source, args.hero, (fx, fy))
    else:
        index()


if __name__ == '__main__':
    main()
