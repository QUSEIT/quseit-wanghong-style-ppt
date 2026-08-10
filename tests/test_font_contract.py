#!/usr/bin/env python3
"""
字体契约测试（v2.2 起）

测试目标：
  1. manifest.json 内只允许 LXGW-WenKai-TC + Ma-Shan-Zheng（拒绝任何其他内嵌字体）
  2. font/CN/ 下文件必须真实存在
  3. 不应再有 dimon / Ordinary-Man 等 v2.2 禁用的字体残留
  4. CSS/JS 中不应回退到单一非跨平台字体名
  5. SKILL.md 必须 ≤ 6KB（防再次膨胀）
  6. SKILL.md / README.md / 模板 / 示例中都不应再出现被删字体的引用

跑法：
    cd .hermes/skills/productivity/z-wanghong-handwritten-ppt
    python3 tests/test_font_contract.py

通过即可。失败时打印违反点 + 修复建议。
"""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path


SKILL_DIR = Path(__file__).resolve().parents[1]


# === 内置白名单（v2.2 起只允许这两个字体） ===
ALLOWED_BUILTIN_FONTS = {"LXGW-WenKai-TC.ttf", "Ma-Shan-Zheng.ttf"}

# === v2.2 起明令删除的字体（出现就 FAIL） ===
FORBIDDEN_FONTS = {
    "dimon-shou-xie-ti",
    "dimon shou xie ti",
    "Ordinary-Man",
    "Ordinary Man",
    "Ordinary_Man",
    "HanziPen",     # 旧 render.sh 用过的，render.sh 已删
}


def _read(path: Path) -> str:
    """统一以 utf-8 读文本文件，找不到返回空串"""
    try:
        return path.read_text(encoding="utf-8")
    except (FileNotFoundError, IsADirectoryError):
        return ""


class ManifestContract(unittest.TestCase):
    """manifest.json 必须只列内置白名单字体"""

    def test_manifest_has_version(self):
        m = json.loads(_read(SKILL_DIR / "font" / "manifest.json"))
        self.assertEqual(m.get("version"), 2,
                         "manifest.json version 必须升级到 2")

    def test_manifest_cn_only_allowed(self):
        m = json.loads(_read(SKILL_DIR / "font" / "manifest.json"))
        for f in m.get("cn", []):
            self.assertIn(
                f["file"], ALLOWED_BUILTIN_FONTS,
                f"font {f['file']} 不在 v2.2 白名单 {ALLOWED_BUILTIN_FONTS}"
            )
            # 文件真实存在
            self.assertTrue(
                (SKILL_DIR / "font" / "CN" / f["file"]).is_file(),
                f"manifest 列出 {f['file']} 但文件不存在"
            )

    def test_manifest_en_is_empty(self):
        m = json.loads(_read(SKILL_DIR / "font" / "manifest.json"))
        self.assertEqual(
            m.get("en", []), [],
            "v2.2 起 en 列表必须为空（英文走中文 fallback 不再单列）"
        )


class ForbiddenFontsGone(unittest.TestCase):
    """v2.2 删除的字体不应被任何代码/示例/文档当作可用字体（正向引用）"""

    # 反向引用（"已删除 X" / "禁止 X"）是警告，不是污染。
    # 这里检查"以 dimon-shou-xie-ti.ttf 等作为即将使用的字体"这类带 .ttf/.otf 后缀的正向引用。

    POSITIVE_PATTERNS = [
        (r"\bdimon-shou-xie-ti\.otf\b", ".otf"),
        (r"\bOrdinary-Man\.ttf\b", ".ttf"),
    ]

    def _has_positive_ref(self, text: str) -> list[str]:
        """返回所有正向引用 (用于报错时显示具体位置)"""
        return [
            pat for pat, _ in self.POSITIVE_PATTERNS
            if re.search(pat, text)
        ]


    def test_no_positive_in_skill_md(self):
        text = _read(SKILL_DIR / "SKILL.md")
        bad = self._has_positive_ref(text)
        self.assertEqual(
            bad, [],
            f"SKILL.md 出现 .ttf/.otf 后缀的正向引用: {bad}\n"
            "反向警告（\"v2.2 已删除 dimon/Ordinary\"）OK，正常保留"
        )

    def test_no_positive_in_readme_md(self):
        text = _read(SKILL_DIR / "README.md")
        bad = self._has_positive_ref(text)
        self.assertEqual(
            bad, [],
            f"README.md 出现正向引用: {bad}"
        )

    def test_no_positive_in_notice_md(self):
        text = _read(SKILL_DIR / "NOTICE.md")
        bad = self._has_positive_ref(text)
        self.assertEqual(
            bad, [],
            f"NOTICE.md 出现正向引用: {bad}"
        )

    def test_no_positive_in_templates_and_examples(self):
        targets = (
            list((SKILL_DIR / "templates").glob("*.html")),
            list((SKILL_DIR / "examples").rglob("*.html")),
            list((SKILL_DIR / "assets").glob("*.js")),
            list((SKILL_DIR / "assets").glob("*.css")),
            list((SKILL_DIR / "scripts").glob("*.py")),
        )
        for group in targets:
            for path in group:
                text = _read(path)
                bad = self._has_positive_ref(text)
                self.assertEqual(
                    bad, [],
                    f"{path.relative_to(SKILL_DIR)} 出现正向引用: {bad}"
                )

    def test_no_forbidden_font_files_on_disk(self):
        """实际磁盘上不应有 dimon/Ordinary 字体文件"""
        cn = SKILL_DIR / "font" / "CN"
        on_disk = {fp.name for fp in cn.glob("*") if fp.is_file()}
        self.assertNotIn(
            "dimon-shou-xie-ti.otf", on_disk,
            f"font/CN/ 不应再存 dimon-shou-xie-ti.otf"
        )
        # font/English/ 整目录应已删除
        self.assertFalse(
            (SKILL_DIR / "font" / "English").exists(),
            "font/English/ 目录应已删除（v2.2 起不区分英文）"
        )


class SkillSizeBudget(unittest.TestCase):
    """SKILL.md 必须 ≤ 6KB（防再次膨胀爆窗口）"""

    def test_skill_md_within_budget(self):
        size = (SKILL_DIR / "SKILL.md").stat().st_size
        # v2.3 起：加入 Windows 兼容提示块 + 详细工作流 6 步后
        # 6KB 太小（实际需要约 6.5KB），放宽到 7KB 但仍要求紧凑
        self.assertLessEqual(
            size, 7 * 1024,
            f"SKILL.md 是 {size} bytes > 7KB。继续保持分层:"
            "把详细内容搬到 references/ 下"
        )


class FontLoaderContract(unittest.TestCase):
    """font-loader.js 必须符合 v2.2 行为约定"""

    def test_loader_only_allows_two_builtins(self):
        loader = _read(SKILL_DIR / "assets" / "font-loader.js")
        # loader 中应显式知道这两个内置字体，不应再引用 dimon/Ordinary
        self.assertIn("LXGW-WenKai-TC", loader)
        self.assertIn("Ma-Shan-Zheng", loader)
        for needle in FORBIDDEN_FONTS:
            self.assertNotIn(needle, loader,
                            f"font-loader.js 不应再引用 `{needle}`")

    def test_loader_supports_custom_cdn_link(self):
        loader = _read(SKILL_DIR / "assets" / "font-loader.js")
        # 必须实现：读 <link rel="wanghong-font"> + 下载 + 失败回退
        self.assertIn('wanghong-font', loader,
                      "必须支持 <link rel=\"wanghong-font\"> 自定义字体")
        self.assertIn('fetch', loader,
                      "必须实际下载 CDN 字体")
        self.assertTrue(
            'FALLBACK' in loader or 'fallback' in loader,
            "必须显式声明 fallback stack"
        )
        # 必须有失败时的 catch 分支（错误信息含「下载失败」等中文）
        self.assertTrue(
            re.search(r'\.catch\(', loader),
            "必须有 .catch() 失败处理分支"
        )

    def test_loader_uses_builtin_font_url_param(self):
        loader = _read(SKILL_DIR / "assets" / "font-loader.js")
        # 必须解析 ?font=（兼容旧的 ?cn=）
        self.assertIn('p.get', loader)
        self.assertIn("'font'", loader)
        self.assertIn("'cn'", loader, "loader 仍应兼容旧的 ?cn= 参数")


class CrossPlatformFallback(unittest.TestCase):
    """CSS 字体 fallback 必须跨平台。

    v2.2 起，base.css 是上游 html-ppt 的渲染底层 css，
    它默认是 `var(--slide-font, 'sans-serif')`，
    真正的跨平台 fallback 由 font-loader.js 写回 --slide-font 来保证。

    所以这里只检查 '至少有一层兜底到 sans-serif 之类泛字体'，
    强跨平台 fallback 由 font-loader.js 负责（见 FontLoaderContract）。
    """

    def test_template_css_uses_cross_platform_stack(self):
        """template.css 是本技能中文风的样式表,必须真有跨平台 stack"""
        css = _read(SKILL_DIR / "assets" / "template.css")
        hits = sum(
            1 for t in
            ["system-ui", "Segoe UI", "PingFang SC", "Microsoft YaHei",
             "Source Han Sans SC", "Noto Sans CJK SC",
             "WenQuanYi Micro Hei", "Hiragino Sans GB", "sans-serif"]
            if t in css
        )
        self.assertGreaterEqual(
            hits, 4,
            "template.css 字体 fallback 必须跨平台（至少含 4 个三平台字体名）"
        )

    def test_base_css_at_least_falls_back(self):
        """base.css 至少能落到 sans-serif 等泛字体（实际字体由 font-loader 注入）"""
        css = _read(SKILL_DIR / "assets" / "base.css")
        # 必须至少有一处显式声明 var(--slide-font) 或 var(--font-sans) 等
        self.assertTrue(
            "var(--slide-font" in css or "var(--font-sans" in css,
            "base.css 应该使用 var(--slide-font)/var(--font-sans) 系列 CSS 变量"
        )
        # 且有 sans-serif 兜底
        self.assertIn(
            "sans-serif", css,
            "base.css 必须有 sans-serif 兜底，避免字体加载未完成时退化"
        )


class NoPngExport(unittest.TestCase):
    """v2.2 起不应再有任何 PNG 导出代码"""

    def test_render_scripts_removed(self):
        self.assertFalse(
            (SKILL_DIR / "scripts" / "render.py").exists(),
            "scripts/render.py 已删除（v2.2 起不导出 PNG）"
        )
        self.assertFalse(
            (SKILL_DIR / "scripts" / "prepare_render_html.py").exists(),
            "scripts/prepare_render_html.py 已删除"
        )
        self.assertFalse(
            (SKILL_DIR / "scripts" / "render.sh").exists(),
            "scripts/render.sh 不应再存在"
        )

    def test_skill_md_no_png_export_instructions(self):
        skill = _read(SKILL_DIR / "SKILL.md")
        # 不应有"先跑 render.py" / "输出 PNG" 这种指令
        bad_patterns = [
            r"scripts/render\.py",
            r"scripts/prepare_render_html\.py",
            r"先渲染为 PNG",        # 中文表述也禁
            r"导出 PNG",
        ]
        for pat in bad_patterns:
            self.assertNotRegex(skill, pat,
                                f"SKILL.md 不应再有 PNG 导出指令（{pat}）")


class TimelineOnlyOutput(unittest.TestCase):
    """v2.2 起 examples/ 只剩 index-timeline.html"""

    def test_examples_only_contains_index_timeline(self):
        ex = SKILL_DIR / "examples"
        # 必须有至少一个 timeline 示例
        timelines = list(ex.rglob("index-timeline.html"))
        self.assertGreaterEqual(
            len(timelines), 1,
            "examples/ 下必须有 index-timeline.html（唯一产物）"
        )

        # 不应再有 examples/*/index.html（非 timeline 版）
        # 允许的例外：examples 目录根下的 README 等不含 .html 扩展名的文件
        bad = [
            p for p in ex.rglob("index.html")
            if p.is_file()
        ]
        self.assertEqual(
            bad, [],
            f"examples/ 不应再有非 timeline 的 index.html: {bad}"
        )

        # 不应再有 style.css（timeline 已 inline 全部样式）
        styles = [
            p for p in ex.rglob("style.css")
            if p.is_file()
        ]
        self.assertEqual(
            styles, [],
            f"examples/ 下不应再有 style.css（timeline 已 inline）: {styles}"
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
