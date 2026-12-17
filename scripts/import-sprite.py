import sys, os
from PIL import Image

def chroma_key_and_crop(src_path, dst_path, target_h=64):
    img = Image.open(src_path).convert("RGBA")
    px = img.load()
    w, h = img.size

    # Chroma-key #FF00FF magenta + soft pink/magenta JPEG fringe cleanup
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # Strong magenta detection: high R & B, low G
            magenta_score = min(r, b) - g
            if magenta_score > 75 and r > 120 and b > 120:
                px[x, y] = (0, 0, 0, 0)
            elif magenta_score > 35 and r > 90 and b > 90:
                # Despill magenta fringe on outline edge pixels
                new_r = min(r, g + 20)
                new_b = min(b, g + 20)
                px[x, y] = (new_r, g, new_b, a)

    # Tight crop to non-transparent bounding box
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)

    # Downsample cleanly using NEAREST/BOX to crisp pixel-art dimensions (~target_h px tall)
    cw, ch = img.size
    scale = target_h / float(ch)
    nw = max(16, int(round(cw * scale)))
    nh = target_h
    img = img.resize((nw, nh), Image.Resampling.NEAREST)

    # Second pass: kill any stray semi-transparent pixels for razor-crisp pixel edges
    px2 = img.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = px2[x, y]
            if a < 128 or (min(r, b) - g > 65 and r > 110 and b > 110):
                px2[x, y] = (0, 0, 0, 0)
            else:
                px2[x, y] = (r, g, b, 255)

    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    img.save(dst_path, "PNG")
    print(f"IMPORTED {os.path.basename(dst_path)}: {nw}x{nh}")

if __name__ == "__main__":
    chroma_key_and_crop(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 64)
