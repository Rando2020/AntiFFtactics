import os
from collections import deque
from PIL import Image
import numpy as np

UI_SRC = r'C:\Users\jojo3\.gemini\antigravity\brain\d1aace74-1e69-428a-8a7d-2bf40337e0cd\.user_uploaded\media_1797549592278_ecee23e3.jpg'
ICON_SRC = r'C:\Users\jojo3\.gemini\antigravity\brain\d1aace74-1e69-428a-8a7d-2bf40337e0cd\.user_uploaded\media_1797549705709_bad8254d.jpg'
ROOT = r'C:\Users\jojo3\.gemini\antigravity\scratch\aether-tactics'
UI_DIR = os.path.join(ROOT, 'assets', 'ui')
ICON_DIR = os.path.join(ROOT, 'assets', 'icons')
os.makedirs(UI_DIR, exist_ok=True)
os.makedirs(ICON_DIR, exist_ok=True)


def extract_box(img_rgb, box, out_path, bg_rgb, bg_thresh=38, resize_to=None, hollow_center=False):
    x1, y1, x2, y2 = box
    pw, ph = img_rgb.size
    cx1, cy1 = max(0, x1 - 2), max(0, y1 - 2)
    cx2, cy2 = min(pw, x2 + 2), min(ph, y2 + 2)
    crop = img_rgb.crop((cx1, cy1, cx2, cy2)).convert('RGBA')
    arr = np.array(crop)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    bg = np.array(bg_rgb, dtype=np.int16)
    dist = np.abs(rgb - bg).sum(axis=2)

    visited = np.zeros((h, w), dtype=bool)
    is_bg = np.zeros((h, w), dtype=bool)
    q = deque()

    def seed(yy, xx):
        if not visited[yy, xx] and dist[yy, xx] <= bg_thresh:
            visited[yy, xx] = True
            is_bg[yy, xx] = True
            q.append((yy, xx))

    for xx in range(w):
        seed(0, xx)
        seed(h - 1, xx)
    for yy in range(h):
        seed(yy, 0)
        seed(yy, w - 1)

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if dist[ny, nx] <= bg_thresh:
                    visited[ny, nx] = True
                    is_bg[ny, nx] = True
                    q.append((ny, nx))

    bg_padded = np.pad(is_bg, 1, mode='constant', constant_values=True)
    adj_bg = (
        bg_padded[:-2, 1:-1] | bg_padded[2:, 1:-1] |
        bg_padded[1:-1, :-2] | bg_padded[1:-1, 2:]
    )
    fringe = (~is_bg) & adj_bg & (dist <= bg_thresh + 18)
    alpha = np.where(is_bg | fringe, 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha

    out = Image.fromarray(arr, 'RGBA')
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)

    # For portrait_frame, flood-fill the flat inner parchment window from the center so hero portraits sit cleanly inside!
    if hollow_center:
        a2 = np.array(out)
        hh, ww, _ = a2.shape
        c_rgb = a2[hh // 2, ww // 2, :3].astype(np.int16)
        rgb2 = a2[:, :, :3].astype(np.int16)
        # Parchment interior is bright warm beige (R>180, G>150, B>105)
        is_parch = (rgb2[:, :, 0] > 175) & (rgb2[:, :, 1] > 145) & (rgb2[:, :, 2] > 100) & (np.abs(rgb2 - c_rgb).sum(axis=2) < 95)
        vis2 = np.zeros((hh, ww), dtype=bool)
        q2 = deque()
        cy0, cx0 = hh // 2, ww // 2
        if is_parch[cy0, cx0]:
            vis2[cy0, cx0] = True
            q2.append((cy0, cx0))
        while q2:
            cy, cx = q2.popleft()
            a2[cy, cx, 3] = 0
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = cy + dy, cx + dx
                if 14 <= ny < hh - 14 and 14 <= nx < ww - 14 and not vis2[ny, nx] and is_parch[ny, nx]:
                    vis2[ny, nx] = True
                    q2.append((ny, nx))
        out = Image.fromarray(a2, 'RGBA')

    if resize_to:
        out = out.resize(resize_to, Image.Resampling.LANCZOS)

    out.save(out_path, 'PNG')
    print(f'SAVED {os.path.relpath(out_path, ROOT)}: {out.size[0]}x{out.size[1]}')


def find_bands(arr, bg_rgb, thresh=32):
    bg = np.array(bg_rgb, dtype=np.int16)
    dist = np.abs(arr.astype(np.int16) - bg).sum(axis=2)
    fg = dist > thresh
    row_sum = fg.sum(axis=1)
    bands = []
    in_b = False
    y0 = 0
    for y in range(len(row_sum)):
        if row_sum[y] > 15 and not in_b:
            in_b = True
            y0 = y
        elif row_sum[y] <= 15 and in_b:
            in_b = False
            if y - y0 > 18:
                bands.append((y0, y))
    if in_b and len(row_sum) - y0 > 18:
        bands.append((y0, len(row_sum)))
    return bands


def find_x_segs(arr, y1, y2, bg_rgb, thresh=32, min_w=24):
    bg = np.array(bg_rgb, dtype=np.int16)
    sub = arr[y1:y2, :].astype(np.int16)
    dist = np.abs(sub - bg).sum(axis=2)
    col_fg = (dist > thresh).sum(axis=0)
    segs = []
    in_s = False
    x0 = 0
    for x in range(len(col_fg)):
        if col_fg[x] >= 3 and not in_s:
            in_s = True
            x0 = x
        elif col_fg[x] < 3 and in_s:
            in_s = False
            if x - x0 >= min_w:
                segs.append((x0, x))
    if in_s and len(col_fg) - x0 >= min_w:
        segs.append((x0, len(col_fg)))
    return segs


def main():
    # 1. Slice Sheet 1: Illuminated Nordic Parchment UI Kit
    ui_img = Image.open(UI_SRC).convert('RGB')
    ui_arr = np.array(ui_img)
    ui_bg = (10, 16, 32)
    ui_bands = find_bands(ui_arr, ui_bg)
    print('UI BANDS:', ui_bands)
    ui_rows_names = [
        ['panel_wide', 'panel_square', 'portrait_frame'],
        ['btn_normal', 'btn_primary', 'btn_disabled'],
        ['banner_crimson', 'banner_gold'],
        ['bar_hp', 'bar_en', 'wax_seal'],
        ['corner_tl', 'corner_tr', 'corner_bl', 'corner_br'],
    ]
    for (y1, y2), names in zip(ui_bands[:3], ui_rows_names[:3]):
        segs = find_x_segs(ui_arr, y1, y2, ui_bg)
        print(f'UI ROW {y1}-{y2} ({len(segs)}): {segs}')
        for (x1, x2), name in zip(segs, names):
            extract_box(
                ui_img, (x1, y1, x2, y2),
                os.path.join(UI_DIR, f'{name}.png'),
                ui_bg, bg_thresh=40,
                hollow_center=(name == 'portrait_frame')
            )

    # Explicit clean bands for Row 4 (bars + wax seal) & Row 5 (4 corners) so wax_seal never overlaps corners!
    r4_segs = find_x_segs(ui_arr, 422, 502, ui_bg)
    if len(r4_segs) >= 2:
        extract_box(ui_img, (r4_segs[0][0], 420, r4_segs[0][1], 505), os.path.join(UI_DIR, 'bar_hp.png'), ui_bg, bg_thresh=40)
        extract_box(ui_img, (r4_segs[1][0], 420, r4_segs[1][1], 505), os.path.join(UI_DIR, 'bar_en.png'), ui_bg, bg_thresh=40)
    extract_box(ui_img, (860, 405, 998, 536), os.path.join(UI_DIR, 'wax_seal.png'), ui_bg, bg_thresh=40)
    r5_segs = find_x_segs(ui_arr, 528, 662, ui_bg)
    for (x1, x2), cname in zip(r5_segs, ['corner_tl', 'corner_tr', 'corner_bl', 'corner_br']):
        extract_box(ui_img, (x1, 526, x2, 664), os.path.join(UI_DIR, f'{cname}.png'), ui_bg, bg_thresh=40)

    # 2. Slice Sheet 2: 24 Nordic Job Crests & Spoils Icons (exact 4x6 grid)
    ic_img = Image.open(ICON_SRC).convert('RGB')
    ic_arr = np.array(ic_img)
    ic_bg = (10, 17, 35)
    ic_bands = find_bands(ic_arr, ic_bg)
    print('ICON BANDS:', ic_bands)
    icon_rows_names = [
        ['job_knight', 'job_archer', 'job_blackmage', 'job_whitemage', 'job_ninja', 'job_samurai'],
        ['job_monk', 'job_squire', 'job_chemist', 'job_timemage', 'job_dragoon', 'job_cairncaller'],
        ['hearthDraught', 'rimeflask', 'stormhorn', 'whetstoneOil', 'wolfPeltCloak', 'runedFrostblade'],
        ['rimeglassLens', 'hearthsteelBuckler', 'forgeAnvil', 'hacksilver', 'renownScroll', 'partyBag'],
    ]
    row2_cols = [(18, 178), (183, 343), (347, 509), (511, 672), (675, 835), (843, 1005)]
    for idx, ((y1, y2), names) in enumerate(zip(ic_bands, icon_rows_names)):
        segs = row2_cols if idx == 1 else find_x_segs(ic_arr, y1, y2, ic_bg)
        print(f'ICON ROW {y1}-{y2} ({len(segs)}): {segs}')
        for (x1, x2), name in zip(segs, names):
            extract_box(
                ic_img, (x1, y1, x2, y2),
                os.path.join(ICON_DIR, f'{name}.png'),
                ic_bg, bg_thresh=42,
                resize_to=(128, 128) if name.startswith('job_') else None
            )


if __name__ == '__main__':
    main()
