"""Fit one repeated, three-bay front. Write review images to scratch, candidate JSON to stdout."""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps

from reconstruct import compare, project, rectify


def homography(corners):
    quad = np.asarray(corners, dtype=float)
    if quad.shape != (4, 2) or not np.isfinite(quad).all():
        raise ValueError('Expected four finite wall corners')
    edges = np.roll(quad, -1, axis=0) - quad
    x, y = edges.T
    if not np.all(x * np.roll(y, -1) > y * np.roll(x, -1)):
        raise ValueError('Expected a convex wall clockwise from top left')
    return rectify(quad, 1, 1)


def profile(spec):
    wall = homography(spec['photo']['corners'])

    def opening(mark):
        # Mark opposite edge midpoints, not bounds of the foreshortened quadrilateral.
        left, top, right, bottom = mark
        a, b = [project(wall, [x, (top + bottom) / 2])[0] for x in (left, right)]
        lo, hi = [project(wall, [(left + right) / 2, y])[1] for y in (bottom, top)]
        if not (0 < a < b < 1 and 0 < lo < hi < 1):
            raise ValueError(f'Opening outside wall or inverted: {mark}')
        return (a + b) / 2, b - a, lo, hi

    door, dw, landing, transom = opening(spec['door'])
    lower, upper = [np.array([opening(m) for m in spec[k]]) for k in ('windows', 'upper')]
    if len(lower) != 2 or len(upper) != 3:
        raise ValueError('Expected two principal and three upper windows')
    width = np.median(np.vstack((lower, upper))[:, 1])
    sill, head = lower[:, 2:].mean(axis=0)
    top_sill, top_head = upper[:, 2:].mean(axis=0)
    left, right = spec['base']
    base = np.mean([project(wall, p)[1] for p in (left, right)])
    if not (
        0 < base < landing < sill < head < top_sill < top_head < 1 and sill < transom < top_sill
    ):
        raise ValueError('Check courses, floors and door height')
    for row in (lower, upper):
        centers = row[:, 0]
        if not (width / 2 < centers[0] and centers[-1] < 1 - width / 2 and np.all(np.diff(centers) > width)):
            raise ValueError('Windows overlap or cross a party line')
    if door - lower[-1, 0] <= (dw + width) / 2:
        raise ValueError('Expected a right-hand door clear of both windows')
    result = dict(
        door=door,
        windows=lower[:, 0],
        upper=upper[:, 0],
        sill=sill,
        head=head,
        topSill=top_sill,
        topHead=top_head,
        landing=landing,
        doorHeight=transom - landing,
        windowWidth=width,
        doorWidth=dw,
        base=base,
    )
    return {k: np.round(v, 3).tolist() for k, v in result.items()}


def review(spec, photo, scratch, p):
    ref = spec['photo']
    if hashlib.sha256(photo.read_bytes()).hexdigest() != ref['sha256']:
        raise ValueError('Photo revision changed; recheck pixel readings')
    image = ImageOps.exif_transpose(Image.open(photo)).convert('RGB')
    if list(image.size) != ref['size']:
        raise ValueError('Expected full-resolution image after EXIF orientation')
    wall = homography(ref['corners'])
    inverse = np.linalg.inv(wall)
    # Unit front -> illustrative proportions. The viewer scales by each lot and roof.
    w, h = 800, 1300
    warp = inverse @ np.array([[1 / w, 0, 0], [0, -1 / h, 1], [0, 0, 1]])
    image.transform(
        (w, h), Image.Transform.PERSPECTIVE, (warp / warp[2, 2]).ravel()[:8], Image.Resampling.BICUBIC
    ).save(scratch / 'front-rectified.png')
    draw = ImageDraw.Draw(image)

    def trace(points, color):
        draw.line([tuple(project(inverse, point)) for point in points], fill=color, width=3)

    # Pool widths and floor heights only if the rounded result still fits each reading.
    errors = []

    def check_edge(point, axis, target):
        at = project(wall, point)
        at[axis] = target
        errors.append(np.linalg.norm(project(inverse, at) - point))

    def box(mark, x, width, bottom, top):
        a, b = x - width / 2, x + width / 2
        trace([(a, bottom), (a, top), (b, top), (b, bottom), (a, bottom)], '#00fbc7')

        left, t, right, foot = mark
        check_edge([left, (t + foot) / 2], 0, a)
        check_edge([right, (t + foot) / 2], 0, b)
        check_edge([(left + right) / 2, t], 1, top)
        check_edge([(left + right) / 2, foot], 1, bottom)

    box(spec['door'], p['door'], p['doorWidth'], p['landing'], p['landing'] + p['doorHeight'])
    for mark, x in zip(spec['windows'], p['windows'], strict=True):
        box(mark, x, p['windowWidth'], p['sill'], p['head'])
    for mark, x in zip(spec['upper'], p['upper'], strict=True):
        box(mark, x, p['windowWidth'], p['topSill'], p['topHead'])
    trace([(0, 0), (0, 1), (1, 1), (1, 0), (0, 0)], '#ff9510')
    trace([(0, p['base']), (1, p['base'])], '#ff9510')
    check = spec['holdout']
    u, v = check
    draw.ellipse((u - 7, v - 7, u + 7, v + 7), outline='#ff267d', width=2)
    image.save(scratch / 'front-overlay.png')
    check_edge(check, 1, p['base'])
    if not 0 <= project(wall, check)[0] <= 1 or not np.max(errors) <= 6:
        raise ValueError(f'Check openings and brick band in front-overlay.png: {np.max(errors):.2f} px')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reading', type=Path)
    parser.add_argument('photo', type=Path)
    parser.add_argument('scratch', type=Path)
    parser.add_argument('--roofs', type=Path, help='also project the sample mesh using these roof fits')
    args = parser.parse_args()
    spec = json.loads(args.reading.read_text())
    p = profile(spec)
    args.scratch.mkdir(parents=True, exist_ok=True)
    review(spec, args.photo, args.scratch, p)
    if args.roofs:
        roofs = json.loads(args.roofs.read_text())
        matches = [lot for lot in roofs if lot['bin'] == spec['sampleBin']]
        if len(matches) != 1:
            raise ValueError('Expected a single roof matching the photographed building')
        compare(dict(matches[0], profile=p), spec['photo'], args.photo, args.scratch)
    print(json.dumps(p, indent=2, allow_nan=False))


if __name__ == '__main__':
    main()
