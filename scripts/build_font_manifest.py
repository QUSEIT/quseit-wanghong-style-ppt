#!/usr/bin/env python3
"""
扫描技能包内 font/CN/ 和 font/English/ 目录的所有 .ttf / .otf 字体文件，
生成 font/manifest.json。

字体命名规范（参考 IMPROVEMENT.md）：
  - 文件名格式：`字体名-英文标识.ttf/otf`
  - 例：dimon-shou-xie-ti.otf, LXGW-WenKai-TC.ttf, Ordinary-Man.ttf
  - family 显示名 = stem（去扩展名），dash 替成空格
  - 例：dimon-shou-xie-ti → "dimon shou xie ti"
  - 例：LXGW-WenKai-TC → "LXGW WenKai TC"
  - 例：Ordinary-Man → "Ordinary Man"

注意：当前使用的所有 .ttf / .otf 都是 npm @fontpkg 或 Google Fonts 子集优化版，
其内部 name 表被剥除，浏览器只认 CSS font-family 字符串。所以**统一以文件 stem
为 family 名**，不读 TTF 内部。

用法（在技能根目录）：
    python3 scripts/build_font_manifest.py
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
FONT_CN = HERE / "font" / "CN"
FONT_EN = HERE / "font" / "English"
OUT = HERE / "font" / "manifest.json"


def scan_dir(directory: Path, lang: str) -> list:
    if not directory.is_dir():
        return []
    items = []
    for fp in sorted(directory.iterdir()):
        if fp.suffix.lower() not in (".ttf", ".otf"):
            continue
        if fp.name.startswith("."):
            continue
        # 重要：family 直接用 stem，不读 TTF name 表
        # 因为字体文件已被优化，name 表是空的
        stem = fp.stem
        display = stem.replace("-", " ")
        items.append({
            "file": fp.name,
            "family": display,  # CSS 里要用这个字符串
            "stem": stem,        # URL 参数用这个
            "lang": lang,
        })
    return items


def main() -> int:
    cn = scan_dir(FONT_CN, "cn")
    en = scan_dir(FONT_EN, "en")

    manifest = {
        "version": 1,
        "cn": cn,
        "en": en,
    }

    OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {OUT}")
    print(f"  CN fonts: {len(cn)}")
    for f in cn:
        print(f"    - {f['file']:30s}  → {f['family']}  (?cn={f['stem']})")
    print(f"  EN fonts: {len(en)}")
    for f in en:
        print(f"    - {f['file']:30s}  → {f['family']}  (?en={f['stem']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
