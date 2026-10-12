"""Measure complete native figures and emit SVG crops; never modify a bitmap."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects

root = Path(__file__).resolve().parents[1]
output = root / 'lib/system/lumos-sequence-registration.json'
selected = sys.argv[1:]
registered = json.loads(output.read_text()) if selected else {}
for sequence in (selected or ('idle', 'walk', 'sit', 'sniff', 'drink', 'nap', 'stretch')):
    rgba = np.asarray(Image.open(root / 'public/companion' / f'lumos-v2-{sequence}.png'))
    alpha = rgba[:, :, 3]
    # Faint cyan halos can touch in a native atlas. Measure each opaque figure,
    # then give its envelope a small margin rather than joining neighboring pets.
    for threshold in (128, 160, 192, 208, 224):
        labels, _ = label(alpha >= threshold)
        sizes, objects = np.bincount(labels.ravel()), find_objects(labels)
        ids = [i for i in range(1, len(sizes)) if sizes[i] > 3000]
        if len(ids) == 12:
            break
    assert len(ids) == 12, (sequence, 'expected 12 complete figures', len(ids))
    ids.sort(key=lambda i: (objects[i-1][0].start + objects[i-1][0].stop) / 2)
    ordered = []
    for row in range(3):
        ordered.extend(sorted(ids[row*4:row*4+4], key=lambda i: objects[i-1][1].start))
    # One scale for the entire sequence. Lying down lowers the body instead of
    # inflating the head back to standing height as a per-frame fit would do.
    first = objects[ordered[0]-1]
    max_height = max(objects[i-1][0].stop-objects[i-1][0].start for i in ordered)
    max_width = max(objects[i-1][1].stop-objects[i-1][1].start for i in ordered)
    scale = min(210 / (first[0].stop-first[0].start), 210 / (max_height+8), 224 / (max_width+8))
    if sequence == 'walk':
        # The walk must have the same visible height as the standing model.
        # One scale for the entire sequence, anchored at the paw baseline.
        idle = registered['idle']['frames'][0]
        idle_height = idle['drawHeight'] * (idle['height']-9) / idle['height']
        scale = min(scale, idle_height / (first[0].stop-first[0].start))
    frames = []
    for component in ordered:
        ys, xs = np.where(labels == component)
        left, right, top, bottom = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        edge_left, edge_right = [], []
        for y in range(top, bottom + 1, 3):
            _, xx = np.where(labels[y:min(y+3, bottom+1)] == component)
            if not len(xx):
                continue
            x0, x1 = max(0, int(xx.min())-3), min(rgba.shape[1], int(xx.max())+4)
            y0, y1 = max(0, y-3), min(rgba.shape[0], y+6)
            edge_left.extend([(x0, y0), (x0, y1)])
            edge_right.extend([(x1, y0), (x1, y1)])
        polygon = edge_left + edge_right[::-1]
        x, y = max(0, left-4), max(0, top-4)
        w, h = min(rgba.shape[1], right+5)-x, min(rgba.shape[0], bottom+5)-y
        baseline = bottom
        center = (left+right)/2
        frames.append({'x': x, 'y': y, 'width': w, 'height': h,
                       'clip': 'M' + ' L'.join(f'{px} {py}' for px, py in polygon) + ' Z',
                       'drawX': round(128+(x-center)*scale, 4), 'drawY': round(224-(baseline-y)*scale, 4),
                       'drawWidth': round(w*scale, 4), 'drawHeight': round(h*scale, 4), 'baseline': baseline})
    registered[sequence] = {'width': rgba.shape[1], 'height': rgba.shape[0], 'frames': frames}
    print(f'{sequence}: {len(frames)} complete frames, common scale {scale:.4f}')
output.write_text(json.dumps(registered, separators=(',', ':'))+'\n')
