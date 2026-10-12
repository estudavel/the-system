"""Measure the native atlas; isolate cutouts without changing bitmap pixels."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects

root = Path(__file__).resolve().parents[1]
rgba = np.asarray(Image.open(root / 'public/companion/lumos-unified-rig.png'))
labels, _ = label(rgba[:, :, 3] >= 16)
sizes, objects = np.bincount(labels.ravel()), find_objects(labels)
ids = [i for i in range(1, len(sizes)) if sizes[i] > 3000]
assert len(ids) == 9, f'Expected nine separate native components, got {len(ids)}'
ids.sort(key=lambda i: objects[i-1][0].start)
ordered = []
for row in range(3):
    ordered.extend(sorted(ids[row*3:row*3+3], key=lambda i: objects[i-1][1].start))
names = ['head', 'closed', 'body', 'tail', 'frontUpper', 'frontLower', 'hindUpper', 'hindLower', 'reference']
parts = {}
for name, component in zip(names, ordered):
    ys, xs = np.where(labels == component)
    left, right, top, bottom = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    edge_left, edge_right = [], []
    for y in range(top, bottom + 1, 4):
        _, xx = np.where(labels[y:min(y+4, bottom+1)] == component)
        if not len(xx):
            continue
        x0, x1 = max(0, int(xx.min())-2), min(rgba.shape[1], int(xx.max())+3)
        y0, y1 = max(0, y-2), min(y+4, bottom+3)
        edge_left.extend([(x0, y0), (x0, y1)])
        edge_right.extend([(x1, y0), (x1, y1)])
    polygon = edge_left + edge_right[::-1]
    x, y = max(0, left-3), max(0, top-3)
    parts[name] = {'x': x, 'y': y, 'width': min(rgba.shape[1], right+4)-x,
                   'height': min(rgba.shape[0], bottom+4)-y,
                   'clip': 'M' + ' L'.join(f'{px} {py}' for px, py in polygon) + ' Z'}
(root / 'lib/system/lumos-rig-registration.json').write_text(json.dumps(parts, separators=(',', ':'))+'\n')
print(f'Registered {len(parts)} native cutouts; PNG unchanged.')
