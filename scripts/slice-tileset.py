import os
from collections import deque
from PIL import Image, ImageEnhance
import numpy as np

SRC = r'C:\Users\jojo3\.gemini\antigravity\brain\d1aace74-1e69-428a-8a7d-2bf40337e0cd\.user_uploaded\media_1797231737268_a8159d4f.jpg'
ROOT = r'C:\Users\jojo3\.gemini\antigravity\scratch\aether-tactics'
TILES_DIR = os.path.join(ROOT, 'assets', 'tiles')
PROPS_DIR = os.path.join(ROOT, 'assets', 'props')
os.makedirs(TILES_DIR, exist_ok=True)
os.makedirs(PROPS_DIR, exist_ok=True)

BG = np.array([13, 19, 33], dtype=np.int16)


def find_x_segments(arr, y1, y2, min_w=18, thresh=30):
    sub = arr[y1:y2, 16:arr.shape[1] - 16].astype(np.int16)
    dist = np.abs(sub - BG).sum(axis=2)
    col_fg = (dist > thresh).sum(axis=0)
    segs = []
    in_seg = False
    x0 = 0
    for x in range(len(col_fg)):
        if col_fg[x] >= 3 and not in_seg:
            in_seg = True
            x0 = x
        elif col_fg[x] < 3 and in_seg:
            in_seg = False
            if x - x0 >= min_w:
                segs.append((x0 + 16, x + 16))
    if in_seg and len(col_fg) - x0 >= min_w:
        segs.append((x0 + 16, len(col_fg) + 16))
    return segs


def extract_clean_sprite(img_rgb, box, out_path, target_w=None, target_h=None, bg_thresh=38):
    x1, y1, x2, y2 = box
    # Pad by 2px inside image bounds for flood-fill border seeding
    pw, ph = img_rgb.size
    cx1, cy1 = max(0, x1 - 2), max(0, y1 - 2)
    cx2, cy2 = min(pw, x2 + 2), min(ph, y2 + 2)
    crop = img_rgb.crop((cx1, cy1, cx2, cy2)).convert('RGBA')
    arr = np.array(crop)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    dist = np.abs(rgb - BG).sum(axis=2)

    # Flood-fill background from all 4 border edges
    visited = np.zeros((h, w), dtype=bool)
    is_bg = np.zeros((h, w), dtype=bool)
    q = deque()

    def try_seed(yy, xx):
        if not visited[yy, xx] and dist[yy, xx] <= bg_thresh:
            visited[yy, xx] = True
            is_bg[yy, xx] = True
            q.append((yy, xx))

    for xx in range(w):
        try_seed(0, xx)
        try_seed(h - 1, xx)
    for yy in range(h):
        try_seed(yy, 0)
        try_seed(yy, w - 1)

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if dist[ny, nx] <= bg_thresh:
                    visited[ny, nx] = True
                    is_bg[ny, nx] = True
                    q.append((ny, nx))

    # One-pixel soft-fringe cleanup: background-adjacent pixels very close to dark navy
    bg_padded = np.pad(is_bg, 1, mode='constant', constant_values=True)
    adj_bg = (
        bg_padded[:-2, 1:-1] | bg_padded[2:, 1:-1] |
        bg_padded[1:-1, :-2] | bg_padded[1:-1, 2:]
    )
    fringe = (~is_bg) & adj_bg & (dist <= bg_thresh + 16)
    alpha = np.where(is_bg | fringe, 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha

    out = Image.fromarray(arr, 'RGBA')
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)

    # Optional crisp 2x HD resize using LANCZOS + subtle sharpness/contrast punch (avoids NEAREST JPEG muddiness)
    ow, oh = out.size
    if target_w and target_h:
        out = out.resize((target_w, target_h), Image.Resampling.LANCZOS)
    elif target_w:
        nh = max(16, int(round(oh * (target_w / float(ow)))))
        out = out.resize((target_w, nh), Image.Resampling.LANCZOS)
    elif target_h:
        nw = max(16, int(round(ow * (target_h / float(oh)))))
        out = out.resize((nw, target_h), Image.Resampling.LANCZOS)

    # Crisp edge alpha & subtle Nordic HD-2D contrast/sharpness boost
    rgb_img = out.convert('RGB')
    rgb_img = ImageEnhance.Contrast(rgb_img).enhance(1.12)
    rgb_img = ImageEnhance.Sharpness(rgb_img).enhance(1.35)
    a_band = out.getchannel('A').point(lambda p: 255 if p >= 110 else 0)
    out = Image.merge('RGBA', (*rgb_img.split(), a_band))

    out.save(out_path, 'PNG')
    print(f'SAVED {os.path.relpath(out_path, ROOT)}: {out.size[0]}x{out.size[1]} (from {x1},{y1}-{x2},{y2})')


def main():
    img = Image.open(SRC).convert('RGB')
    arr = np.array(img)

    rows = {
        'row1_tiles': (14, 96),
        'row4_ruins': (350, 450),
        'row5_camp': (456, 531),
        'row6_nature': (537, 662),
    }

    detected = {}
    for name, (y1, y2) in rows.items():
        segs = find_x_segments(arr, y1, y2, min_w=16, thresh=32)
        detected[name] = segs
        print(f'{name} ({len(segs)} items): {segs}')

    # 1. Slice Row 1 Isometric Terrain Blocks at crisp 2x HD (100px wide for 50px logical iso tiles!)
    tile_names = [
        'grass', 'grass_autumn', 'earth', 'stone', 'ruin',
        'snow_stone', 'snow', 'glacier', 'ice', 'basalt'
    ]
    r1 = detected['row1_tiles']
    if len(r1) == len(tile_names):
        for (x1, x2), tname in zip(r1, tile_names):
            extract_clean_sprite(img, (x1, 14, x2, 96), os.path.join(TILES_DIR, f'{tname}.png'), target_w=100)
    else:
        print(f'WARNING: row1_tiles count {len(r1)} != {len(tile_names)}')

    # 2. Slice Row 4 Ruins & Banners at crisp 2x HD
    r4 = detected['row4_ruins']
    if len(r4) >= 9:
        extract_clean_sprite(img, (r4[0][0], 350, r4[0][1], 450), os.path.join(PROPS_DIR, 'archway.png'), target_h=96)
        extract_clean_sprite(img, (r4[4][0], 350, r4[4][1], 450), os.path.join(PROPS_DIR, 'pillar.png'), target_h=96)
        for sx1, sx2 in r4:
            cx = (sx1 + sx2) // 2
            if 610 <= cx <= 670:
                extract_clean_sprite(img, (sx1, 350, sx2, 450), os.path.join(PROPS_DIR, 'banner.png'), target_h=96)
                break
        extract_clean_sprite(img, (r4[-1][0], 350, r4[-1][1], 450), os.path.join(PROPS_DIR, 'runePortal.png'), target_h=100)

    # 3. Slice Row 5 Camp, Braziers, Monolith, Cairn Stones (skullCairn), Crystals, Barrels, Tent, Lantern at 2x HD
    r5 = detected['row5_camp']
    r5_map = [
        ('torch', 16, 86, 88),           # Roaring Nordic hearth brazier
        ('runeMonolith', 210, 285, 100), # Glowing cyan rune monolith
        ('skullCairn', 286, 370, 92),    # Weathered snow-dusted Nordic cairn stones!
        ('crystal', 360, 445, 84),       # Rimeglass crystal cluster
        ('barrel', 515, 600, 76),        # Iron-bound barrels
        ('chest', 602, 685, 72),         # Supply crates / stash
        ('campTent', 740, 865, 96),      # Crimson-trim Nordic camp tent
        ('lanternPost', 865, 945, 88),   # Hanging timber lantern post
    ]
    for pname, minx, maxx, th in r5_map:
        for sx1, sx2 in r5:
            cx = (sx1 + sx2) // 2
            if minx <= cx <= maxx:
                extract_clean_sprite(img, (sx1, 456, sx2, 531), os.path.join(PROPS_DIR, f'{pname}.png'), target_h=th)
                break

    # 4. Slice Row 6 Nature, Statue, Frozen Waterfall, Hearth Forge at crisp 2x HD
    r6 = detected['row6_nature']
    r6_map = [
        ('bridgePost', 525, 595, 92),      # Stone gatepost
        ('statue', 595, 700, 116),         # Nordic sword hero statue
        ('frozenWaterfall', 710, 805, 108),# Frozen waterfall
        ('hearthForge', 895, 995, 96),     # Stone hearth-forge
    ]
    for pname, minx, maxx, th in r6_map:
        for sx1, sx2 in r6:
            cx = (sx1 + sx2) // 2
            if minx <= cx <= maxx:
                extract_clean_sprite(img, (sx1, 537, sx2, 662), os.path.join(PROPS_DIR, f'{pname}.png'), target_h=th)
                break
    # Explicit Row 6 pines & snow-capped rocky outcrop at crisp 2x HD
    extract_clean_sprite(img, (84, 537, 148, 662), os.path.join(PROPS_DIR, 'tree.png'), target_h=112)
    extract_clean_sprite(img, (143, 537, 212, 662), os.path.join(PROPS_DIR, 'pineCluster.png'), target_h=116)
    extract_clean_sprite(img, (418, 537, 524, 662), os.path.join(PROPS_DIR, 'boulder.png'), target_h=76)


if __name__ == '__main__':
    main()
