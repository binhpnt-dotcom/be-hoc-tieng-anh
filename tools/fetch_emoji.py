"""Tải hình emoji 3D (Microsoft Fluent Emoji, giấy phép MIT) cho mọi từ trong app/data/words.json.

Cách chạy:  python tools/fetch_emoji.py <thư mục tải tạm> <thư mục app> [--lai]
- Tải PNG gốc 256x256 qua jsDelivr (bản sao của GitHub) vào thư mục tải tạm.
- Chuyển sang WebP (nhẹ hơn) và lưu vào <app>/img/e/<id>.webp.
- Chỉ tải hình còn thiếu; --lai thì tải và chuyển lại tất cả.
- In ra danh sách từ không tìm thấy hình để chọn hình khác.
"""
import json
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

BASE = "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/"


def candidates(folder: str):
    f = folder.lower().replace(" ", "_")
    q = urllib.parse.quote(folder)
    yield f"{BASE}{q}/3D/{urllib.parse.quote(f)}_3d.png"
    yield f"{BASE}{q}/Default/3D/{urllib.parse.quote(f)}_3d_default.png"


def fetch(item, dl_dir: Path):
    key, folder = item
    dest = dl_dir / f"{key}.png"
    if dest.exists() and dest.stat().st_size > 0:
        return key, folder, "cached"
    for url in candidates(folder):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "be-hoc-tieng-anh-build"})
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
            if data[:8] == b"\x89PNG\r\n\x1a\n":
                dest.write_bytes(data)
                return key, folder, "ok"
        except Exception:
            continue
    return key, folder, "missing"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    dl_dir = Path(sys.argv[1])
    app_dir = Path(sys.argv[2])
    out_dir = app_dir / "img" / "e"
    dl_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    data = json.loads((app_dir / "data" / "words.json").read_text(encoding="utf-8"))
    items = {}
    for t in data["topics"]:
        for w in t["words"]:
            if "fluent" in w:
                items[w["id"]] = w["fluent"]
    items.update(data.get("ui", {}))
    # Hình đã có thì giữ nguyên (mã hóa lại sẽ đổi file, iPhone phải tải lại cả bộ). Thêm --lai để làm lại hết.
    if "--lai" not in sys.argv:
        items = {k: f for k, f in items.items() if not (out_dir / f"{k}.webp").exists()}

    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(lambda it: fetch(it, dl_dir), items.items()))

    missing = [(k, f) for k, f, s in results if s == "missing"]
    total = 0
    for k, f, s in results:
        if s == "missing":
            continue
        src = dl_dir / f"{k}.png"
        dst = out_dir / f"{k}.webp"
        im = Image.open(src)
        im.load()
        im = im.convert("RGBA")
        im.save(dst, "WEBP", quality=82, method=6)
        total += dst.stat().st_size

    print(f"Hình đã có: {len(results) - len(missing)}/{len(results)}, tổng {total/1024/1024:.2f} MB WebP")
    for k, f in missing:
        print(f"THIẾU: {k} ({f})")


if __name__ == "__main__":
    main()
