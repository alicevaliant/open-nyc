"""Fit one four-sided row building. See surveys/method.md. Raw inputs stay outside the viewer."""

import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
from urllib.request import urlopen

import laspy
import numpy as np
from PIL import Image, ImageDraw, ImageOps

# Same local frame as geo.js and scripts/park.py. USGS NY_NewYorkCity EPT
# stores Mercator east/north but *unscaled* heights in metres.
URL = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NY_NewYorkCity/'
S = math.cos(math.radians(40.72))
TILE = 40075016.686 / 16384
ORIGIN = np.array([4824 - 8192, 6160 - 8192]) * TILE


def cached(root, name, fetch):
    path = root / name
    if not path.exists():
        if not fetch:
            raise ValueError(f'Missing {path}; use --fetch for public lidar')
        with urlopen(URL + 'ept-data/' + name, timeout=45) as response:
            data = response.read()
        path.write_bytes(data)
    return path


def samples(plan, root, fetch):
    a, b, c, d = plan
    width = np.linalg.norm(b - a)
    if not 5 < width < 60:
        raise ValueError('Unsupported frontage width')
    along = (b - a) / width
    inward = np.array([along[1], -along[0]])
    depth = ((c + d) / 2 - a) @ inward
    if not (
        8 < depth < 75
        and abs((c - d) @ inward) < 1
        and max(abs((d - a) @ along), abs((c - b) @ along)) < 1.5
    ):
        raise ValueError('Expected a near rectangle, street edge first, left to right')
    # Include sidewalk ground in front of the wall. Never borrow a datum
    # from the other side of a sloping block.
    box = np.vstack([plan, a - 10 * inward, b - 10 * inward]) / S + ORIGIN
    box[:, 1] *= -1
    points = []
    for level in range(9):
        side = 62980 / 2**level
        ij = np.floor((box - [-8267099, 4937860]) / side).astype(int)
        for i in range(ij[:, 0].min(), ij[:, 0].max() + 1):
            for j in range(ij[:, 1].min(), ij[:, 1].max() + 1):
                # The 0–90 m elevation band fits one node through depth 8.
                name = f'{level}-{i}-{j}-{int(31153 // side)}.laz'
                f = laspy.read(cached(root, name, fetch))
                v = (np.column_stack((f.x, -np.asarray(f.y))) - ORIGIN) * S - a
                x, t = v @ along, v @ inward
                keep = (x > 1) & (x < width - 1) & (t > -9) & (t < depth)
                points.append(np.column_stack((x, t, f.z, f.classification))[keep])
    x, t, h, cls = np.concatenate(points).T
    ground = h[(cls == 2) & (t < -2)]
    if len(ground) < 12 or np.ptp(np.quantile(ground, [0.1, 0.9])) > 1:
        raise ValueError('Insufficient or uneven sidewalk ground')
    datum = np.median(ground)
    good = (t >= 0) & np.isin(cls, [1, 6]) & (h > datum + 2)
    if not (0 < datum < 90 and good.any() and np.max(h[good]) < 90):
        raise ValueError('Check EPT elevation range')
    # Require support across the width too, not just a strip along one edge.
    counts = np.histogram2d(x[good], t[good], bins=(4, 8), range=((1, width - 1), (0, depth)))[0]
    if counts.min() < 4:
        raise ValueError('Incomplete roof coverage')
    return width, depth, datum, t[good], h[good] - datum


def roof(depth, t, h):
    # Piecewise planar across the lot, with slopes along depth. Fit half-metre
    # strip medians so vents and small dormers do not dictate a whole plane.
    train = np.random.default_rng(42).permutation(len(t)) % 5 != 0
    n = round(depth * 2)
    strip = np.floor(t * n / depth).astype(int)
    rows = []
    for i in range(n):
        k = train & (strip == i)
        if k.sum() >= 4:
            rows.append((i, np.median(t[k]), np.median(h[k])))
    if len(rows) < 0.9 * n:
        raise ValueError('Sparse roof coverage')
    ids, u, y = np.array(rows).T
    # Dynamic programming: least total clipped squared error plus a cost
    # per additional plane. Require at least 2 m of support for each.
    best = {0: (0, [])}
    for end in range(4, len(rows) + 1):
        options = []
        for start in range(end - 3):
            if start not in best:
                continue
            s = slice(start, end)
            # Median pairwise slope resists high returns at the back of a step.
            i, j = np.triu_indices(end - start, 1)
            slope = np.median((y[s][j] - y[s][i]) / (u[s][j] - u[s][i]))
            intercept = np.median(y[s] - slope * u[s])
            if abs(slope) > 0.85:
                continue
            error = np.minimum((slope * u[s] + intercept - y[s]) ** 2, 1).sum()
            score, planes = best[start]
            lo = planes[-1][1] if planes else 0
            hi = depth if end == len(rows) else (ids[end - 1] + 1) * depth / n
            options.append(
                (
                    score + error + 0.75,
                    planes + [[lo, hi, slope * lo + intercept, slope * hi + intercept]],
                )
            )
        if options:
            best[end] = min(options)
    if len(rows) not in best:
        raise ValueError('Roof not supported by longitudinal planes')
    planes = np.round(best[len(rows)][1], 3)
    pred = np.zeros_like(t)
    for a, b, low, high in planes:
        k = (t >= a) & (t < b)
        pred[k] = np.interp(t[k], [a, b], [low, high])
    delta = abs(pred[~train] - h[~train])
    stats = dict(
        returns=len(h),
        strips=len(rows),
        total=n,
        heldOut=len(delta),
        medianError=round(float(np.median(delta)), 3),
        withinHalfMetre=round(float(np.mean(delta <= 0.5)), 3),
    )
    if len(delta) < 50 or np.median(delta) > 0.25 or np.mean(delta <= 0.5) < 0.75:
        raise ValueError(f'Check laser fit: {stats}')
    return planes.tolist(), stats


def project(matrix, xy):
    p = matrix @ [*xy, 1]
    return p[:2] / p[2]


def rectify(corners, width, height):
    # One plane, not a camera solution for projecting the sides or rear.
    rows, target = [], []
    for (x, y), (a, b) in zip(
        corners, [(0, height), (width, height), (width, 0), (0, 0)], strict=True
    ):
        rows.extend(([x, y, 1, 0, 0, 0, -a * x, -a * y], [0, 0, 0, x, y, 1, -b * x, -b * y]))
        target.extend((a, b))
    return np.append(np.linalg.solve(rows, target), 1).reshape(3, 3)


def facade(spec, width, height, photo, root):
    ref = spec['photo']
    if hashlib.sha256(photo.read_bytes()).hexdigest() != ref['sha256']:
        raise ValueError('Photo revision changed; recheck pixel readings')
    image = ImageOps.exif_transpose(Image.open(photo)).convert('RGB').resize(ref['size'])
    draw = ImageDraw.Draw(image)
    matrix = rectify(ref['corners'], width, height)
    inverse = np.linalg.inv(matrix)

    def line(points, color):
        draw.line([tuple(project(inverse, p)) for p in points], fill=color, width=2)

    if len(spec['levels']) != 3 or not spec['openings']:
        raise ValueError('Expected three courses and at least one opening')
    openings, errors = [], []
    for kind, l, top, r, bottom in spec['openings']:
        # Opposite edge midpoints, not a bounding box of the rectified corners.
        if kind not in ('arch', 'entry', 'window', 'bow', 'gable'):
            raise ValueError(f'Unknown opening {kind}')
        a, b = [project(matrix, (i, (top + bottom) / 2))[0] for i in (l, r)]
        y, z = [project(matrix, ((l + r) / 2, j))[1] for j in (bottom, top)]
        if kind == 'entry':
            if abs(y) > 0.4 or z - (b - a) / 2 < 3.2:
                raise ValueError('Expected an arched entrance at sidewalk level')
            y = 0
        if kind == 'arch' and z - y < (b - a) / 2:
            raise ValueError('Arch taller than opening')
        if any(
            a < right and b > left and y < upper and z > lower
            for _, left, lower, right, upper in openings
        ):
            raise ValueError('Overlapping openings')
        if not (0 < a < b < width and 0 <= y < z < height):
            raise ValueError(f'Opening outside facade: {kind, l, top}')
        openings.append([kind, *np.round([a, y, b, z], 3)])
        outline = [(a, z), (b, z)]
        if kind in ('entry', 'arch'):
            rad = (b - a) / 2
            outline = [
                ((a + b) / 2 - rad * math.cos(t), z - rad + rad * math.sin(t))
                for t in np.linspace(0, math.pi, 25)
            ]
        line([(a, y), *outline, (b, y), (a, y)], '#00fbc7')
    levels = []
    for (l, top, r, bottom), check in zip(spec['levels'], spec['holdout'], strict=True):
        level = np.mean([project(matrix, p)[1] for p in [(l, top), (r, bottom)]])
        levels.append(round(float(level), 3))
        line([(0, level), (width, level)], '#ff9510')
        at = project(matrix, check)
        errors.append(round(float(np.linalg.norm(project(inverse, [at[0], level]) - check)), 2))
    image.save(root / 'overlay.png')
    base, belt, frieze = levels
    if not 0 < base < belt < frieze < height - 1.8:
        raise ValueError('Check the three courses below the cornice')
    if max(errors) > 6:
        raise ValueError(f'Check horizontal bands in overlay.png: {errors} px')
    return openings, levels, errors


def compare(record, reference, photo, root):
    # Orthographic elevation of the exact viewer triangles, warped back onto
    # the reading plane. Not an estimate of parallax or a test of the sides.
    script = Path(__file__).with_name('study-mesh.js')
    raw = subprocess.check_output(['node', script], input=json.dumps(record).encode())
    points, indices, colors, detail = [np.array(a).reshape(-1, 3) for a in json.loads(raw)]
    a, b = np.array(record['ring'][:2]) * TILE * S / 4096
    width = np.linalg.norm(b - a)
    axis = (b - a) / width
    offset = points[:, [0, 2]] - a
    distance = offset @ [-axis[1], axis[0]]
    height = record['height'] if 'height' in record else record['planes'][0][2]
    transform = np.linalg.inv(rectify(reference['corners'], width, height))
    image = ImageOps.exif_transpose(Image.open(photo)).convert('RGB').resize(reference['size'])
    model = Image.new('RGB', image.size, '#27282a')
    draw = ImageDraw.Draw(model)
    xy = np.column_stack((offset @ axis, points[:, 1] + 0.68))
    pixels = [tuple(project(transform, p)) for p in xy]
    for tri in indices[np.argsort(distance[indices].mean(axis=1))]:
        if distance[tri].min() < -0.002:
            continue
        i = tri[0]
        rgb = tuple(np.clip(colors[i] * detail[i, 1], 0, 255).astype(int))
        draw.polygon([pixels[k] for k in tri], fill=rgb)
    result = Image.new('RGB', (image.width * 2, image.height))
    result.paste(image)
    result.paste(model, (image.width, 0))
    result.save(root / 'compare.png')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reading', type=Path)
    parser.add_argument('photo', type=Path)
    parser.add_argument('scratch', type=Path)
    parser.add_argument('--fetch', action='store_true', help='download missing USGS nodes')
    args = parser.parse_args()
    args.scratch.mkdir(exist_ok=True, parents=True)
    spec = json.loads(args.reading.read_text())
    width, depth, datum, t, h = samples(
        np.array(spec['ring']) * TILE * S / 4096, args.scratch, args.fetch
    )
    planes, scores = roof(depth, t, h)
    openings, levels, errors = facade(spec, width, planes[0][2], args.photo, args.scratch)
    record = {
        k: spec[k] for k in ('bin', 'tile', 'feature', 'ring', 'palette', 'legend', 'ornament')
    }
    record.update(
        planes=planes,
        openings=openings,
        levels=levels,
        fit=dict(ground=round(float(datum), 2), **scores, bandErrorPx=errors),
    )
    compare(record, spec['photo'], args.photo, args.scratch)
    print(json.dumps(record, indent=2, allow_nan=False))


if __name__ == '__main__':
    main()
