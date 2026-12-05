"""Subset @fontsource/ma-shan-zheng into a single compact WOFF2 containing
every glyph actually used across index.html, src/*.js, and src/*.css.

Cuts bundle font weight from ~7.05 MB (174 files) down to ~200 KB (1 file)
while preserving 100% crisp calligraphy glyphs for every UI string.
"""
from __future__ import annotations

import glob
import os
import re
import tempfile
from pathlib import Path

from fontTools.merge import Merger
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "node_modules" / "@fontsource" / "ma-shan-zheng" / "files"
OUT_PATH = ROOT / "src" / "assets" / "fonts" / "ma-shan-zheng-subset.woff2"


def collect_used_codepoints() -> set[int]:
    chars: set[str] = set()
    # Always keep ASCII printable + common Chinese punctuation & numerals
    for cp in range(0x20, 0x7F):
        chars.add(chr(cp))
    extra = "《》「」【】（）·、。，：；！？—…～＋－×÷％＆｜／￥一二三四五六七八九十百千万零"
    chars.update(extra)

    files = [ROOT / "index.html"]
    files.extend((ROOT / "src").glob("*.js"))
    files.extend((ROOT / "src").glob("*.css"))
    for fp in files:
        text = fp.read_text(encoding="utf-8", errors="ignore")
        chars.update(text)

    # Filter out control chars & emojis (handled by system emoji font)
    cps = {ord(ch) for ch in chars if ord(ch) >= 0x20 and ord(ch) < 0x10000}
    return cps


def main() -> None:
    used_cps = collect_used_codepoints()
    woff2_files = sorted(FONT_DIR.glob("ma-shan-zheng-*-400-normal.woff2"))
    if not woff2_files:
        raise SystemExit(f"No source woff2 files found in {FONT_DIR}")

    matched_chunks: list[tuple[Path, set[int]]] = []
    covered: set[int] = set()

    for fp in woff2_files:
        font = TTFont(fp)
        cmap = font.getBestCmap() or {}
        overlap = (used_cps - covered) & set(cmap.keys())
        font.close()
        if overlap:
            matched_chunks.append((fp, overlap))
            covered.update(overlap)

    print(f"Scanned {len(woff2_files)} chunks -> {len(matched_chunks)} chunks cover {len(covered)} glyphs")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmpdir:
        sub_paths: list[str] = []
        for idx, (fp, cps) in enumerate(matched_chunks):
            font = TTFont(fp)
            opts = Options()
            opts.flavor = None  # keep raw TTF/OTF for clean merge
            opts.layout_features = ["*"]
            opts.name_IDs = ["*"]
            opts.drop_tables += ["DSIG"]
            subsetter = Subsetter(options=opts)
            subsetter.populate(unicodes=cps)
            subsetter.subset(font)
            out_ttf = os.path.join(tmpdir, f"sub_{idx:03d}.ttf")
            font.save(out_ttf)
            font.close()
            sub_paths.append(out_ttf)

        if len(sub_paths) == 1:
            merged = TTFont(sub_paths[0])
        else:
            merger = Merger()
            merged = merger.merge(sub_paths)

        merged.flavor = "woff2"
        merged.save(str(OUT_PATH))
        merged.close()

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Wrote {OUT_PATH.relative_to(ROOT)} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
