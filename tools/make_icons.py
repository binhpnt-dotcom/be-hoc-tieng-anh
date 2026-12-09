"""Tạo biểu tượng app (chú gà con trên nền vàng) từ hình Fluent Emoji 3D đã tải.

Cách chạy:  python -E -P tools/make_icons.py <thư mục PNG đã tải> <thư mục app>
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def gradient(size, top, bottom):
    im = Image.new("RGB", (size, size), top)
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=c)
    return im


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    src = Path(sys.argv[1]) / "ui-chick.png"
    out = Path(sys.argv[2]) / "img" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    chick = Image.open(src).convert("RGBA")

    base = gradient(1024, (255, 236, 170), (255, 196, 92))
    art = chick.resize((700, 700), Image.LANCZOS)
    base.paste(art, ((1024 - 700) // 2, (1024 - 700) // 2 + 30), art)

    for name, size in [("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)]:
        base.resize((size, size), Image.LANCZOS).save(out / name, "PNG", optimize=True)
        print("đã tạo", out / name)


if __name__ == "__main__":
    main()
