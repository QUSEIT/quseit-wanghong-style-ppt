#!/usr/bin/env python3
"""
扫描技能包内 font/CN/ 目录的所有 .ttf / .otf 字体文件，生成 font/manifest.json。

字体命名规范：
  - 文件名格式：`字体名-英文标识.ttf/otf`
  - 例：LXGW-WenKai-TC.ttf, Ma-Shan-Zheng.ttf
  - family 显示名 = stem（去扩展名），dash 替成空格
  - 例：LXGW-WenKai-TC → "LXGW WenKai TC"
  - 例：Ma-Shan-Zheng    → "Ma Shan Zheng"

注意：当前使用的所有 .ttf / .otf 都是 Google Fonts / 子集优化版，
其内部 name 表被剥除或限定，浏览器只认 CSS font-family 字符串。
所以**统一以文件 stem 为 family 名**，不读 TTF 内部。

v2.2 起：本技能默认只支持中文（font/CN/），英文走中文 fallback 不再单列。
如需添加新字体，将 .ttf / .otf 文件放入 font/CN/，然后运行本脚本。

用法（在技能根目录）：
    python3 scripts/build_font_manifest.py
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
FONT_CN = HERE / "font" / "CN"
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
        # family 直接用 stem，不读 TTF name 表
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

    manifest = {
        "version": 2,
        "cn": cn,
        "en": [],  # 留空保持结构向后兼容
    }

    OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {OUT}")
    print(f"  CN fonts: {len(cn)}")
    for f in cn:
        print(f"    - {f['file']:30s}  → {f['family']}  (?font={f['stem']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
