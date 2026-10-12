"""Read native RGBA atlases and measure clipping/placement; never alter bitmaps."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects

root = Path(__file__).resolve().parents[1]
registered = {}
for action in ('sit', 'sniff', 'drink', 'nap'):
    rgba = np.asarray(Image.open(root / 'public/companion' / f'lumos-{action}-atlas.png'))
    alpha = rgba[:, :, 3]
    labels, _ = label(alpha >= 16)
    sizes = np.bincount(labels.ravel())
    objects = find_objects(labels)
    ids = [i for i in range(1, len(sizes)) if sizes[i] > 2000]
    assert len(ids) == 8, (action, len(ids))
    ids.sort(key=lambda i: (objects[i-1][0].start + objects[i-1][0].stop) / 2)
    ordered = sorted(ids[:4], key=lambda i: objects[i-1][1].start) + sorted(ids[4:], key=lambda i: objects[i-1][1].start)
    frames = []
    for frame, component in enumerate(ordered):
        ys, xs = np.where(labels == component)
        left, right, top, bottom = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        edge_left, edge_right = [], []
        # Conservative four-pixel bands include all native figure pixels; the
        # envelope excludes neighboring figures even when their boxes overlap.
        for y in range(top, bottom + 1, 4):
            yy, xx = np.where(labels[y:min(y+4, bottom+1)] == component)
            if not len(xx):
                continue
            x0, x1 = max(0, int(xx.min())-2), min(rgba.shape[1], int(xx.max())+3)
            y1 = min(y+4, bottom+3)
            edge_left.extend([(x0, max(0, y-2)), (x0, y1)])
            edge_right.extend([(x1, max(0, y-2)), (x1, y1)])
        polygon = edge_left + edge_right[::-1]
        path = 'M' + ' L'.join(f'{x} {y}' for x, y in polygon) + ' Z'
        core_y = np.where((labels == component) & (alpha >= 128))[0]
        baseline = int(core_y.max())
        x, y = max(0, left-3), max(0, top-3)
        w, h = min(rgba.shape[1], right+4)-x, min(rgba.shape[0], bottom+4)-y
        frames.append({'x': x, 'y': y, 'width': w, 'height': h, 'clip': path,
                       'drawX': 30+(x-frame%4*384)*.5, 'drawY': 225-(baseline-y)*.5,
                       'drawWidth': w*.5, 'drawHeight': h*.5, 'baseline': baseline,
                       'sourceColumn': frame%4, 'sourceRow': frame//4,
                       'pixelCount128': int(((labels == component) & (alpha >= 128)).sum())})
    registered[action] = frames
output = root / 'lib/system/lumos-activity-registration.json'
output.write_text(json.dumps(registered, separators=(',', ':'))+'\n')
print(f'Registered {sum(map(len, registered.values()))} native poses; PNGs untouched.')
