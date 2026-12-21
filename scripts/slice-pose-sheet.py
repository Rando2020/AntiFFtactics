import os
from collections import deque
from PIL import Image
import numpy as np

ROOT = r'C:\Users\jojo3\.gemini\antigravity\scratch\aether-tactics'
SHEETS_DIR = os.path.join(ROOT, 'assets', 'sprites', 'sheets')

INPUTS = {
    'knight': r'C:\Users\jojo3\.gemini\antigravity\brain\d1aace74-1e69-428a-8a7d-2bf40337e0cd\.user_uploaded\media_1797831501941_93e5997e.png',
    'whitemage': r'C:\Users\jojo3\.gemini\antigravity\brain\d1aace74-1e69-428a-8a7d-2bf40337e0cd\.user_uploaded\media_1797831505697_12689625.png',
}

# 2 rows x 3 cols:
# (0,0)=front0, (0,1)=back0, (0,2)=front_left
# (1,0)=front1, (1,1)=attack, (1,2)=step
POSE_MAP = [
    ('front0', 0, 0),
    ('back0', 0, 1),
    ('front1', 1, 0),
    ('attack', 1, 1),
    ('step', 1, 2),
]


def remove_white_bg(crop_rgba, thresh=240):
    arr = np.array(crop_rgba)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    is_white = (rgb[:, :, 0] >= thresh) & (rgb[:, :, 1] >= thresh) & (rgb[:, :, 2] >= thresh)

    visited = np.zeros((h, w), dtype=bool)
    is_bg = np.zeros((h, w), dtype=bool)
    q = deque()

    def seed(yy, xx):
        if not visited[yy, xx] and is_white[yy, xx]:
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
                if is_white[ny, nx]:
                    visited[ny, nx] = True
                    is_bg[ny, nx] = True
                    q.append((ny, nx))

    # Clean 1px bright anti-aliased halo next to background
    bg_pad = np.pad(is_bg, 1, mode='constant', constant_values=True)
    adj_bg = bg_pad[:-2, 1:-1] | bg_pad[2:, 1:-1] | bg_pad[1:-1, :-2] | bg_pad[1:-1, 2:]
    near_white = (rgb[:, :, 0] >= thresh - 28) & (rgb[:, :, 1] >= thresh - 28) & (rgb[:, :, 2] >= thresh - 28)
    fringe = (~is_bg) & adj_bg & near_white

    arr[:, :, 3] = np.where(is_bg | fringe, 0, arr[:, :, 3]).astype(np.uint8)
    out = Image.fromarray(arr, 'RGBA')
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def slice_sheet(job_id, src_path, target_h=96):
    img = Image.open(src_path).convert('RGBA')
    w, h = img.size
    cw, ch = w // 3, h // 2
    out_dir = os.path.join(SHEETS_DIR, job_id)
    os.makedirs(out_dir, exist_ok=True)

    for pose_name, row, col in POSE_MAP:
        x1, y1 = col * cw, row * ch
        x2, y2 = (col + 1) * cw if col < 2 else w, (row + 1) * ch if row < 1 else h
        cell = img.crop((x1, y1, x2, y2))
        clean = remove_white_bg(cell, thresh=238)
        ow, oh = clean.size
        nw = max(24, int(round(ow * (target_h / float(oh)))))
        clean = clean.resize((nw, target_h), Image.Resampling.LANCZOS)
        # Keep razor-crisp edges
        a = clean.getchannel('A').point(lambda p: 255 if p >= 115 else 0)
        clean.putalpha(a)
        dst = os.path.join(out_dir, f'{pose_name}.png')
        clean.save(dst, 'PNG')
        print(f'SAVED {os.path.relpath(dst, ROOT)}: {nw}x{target_h}')
        # Also update the single front0 sprite so Longhouse Hub standees show the new art too!
        if pose_name == 'front0':
            main_dst = os.path.join(ROOT, 'assets', 'sprites', f'{job_id}.png')
            clean.save(main_dst, 'PNG')
            print(f'UPDATED {os.path.relpath(main_dst, ROOT)}: {nw}x{target_h}')


if __name__ == '__main__':
    for jid, path in INPUTS.items():
        slice_sheet(jid, path, target_h=96)
