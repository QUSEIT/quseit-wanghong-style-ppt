---
name: z-wanghong-handwritten-ppt
description: 生成 16:9 王虹手写学术风 HTML 幻灯片；时间轴版一步步逐步出现；字体由内置 LXGW/Ma-Shan-Zheng 与运行时切换栏管，**不与用户对话选字体**
version: 2.2.0
author: Tricro968
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [ppt, presentation, handwritten, html, slides, notability, chinese, design, font-selector]
    related_skills: [powerpoint, architecture-diagram]
    cross_platform_changelog: |
      v2.2.0 (breaking):
        - 删 PNG 导出（render.py / prepare_render_html.py 已删）
        - 仅保留 2 款内置字体：LXGW-WenKai-TC + Ma-Shan-Zheng（其他被删）
        - 删对话流程字体选择；字体切换完全交给 HTML 右上角切换栏
        - 字体加载器支持 CDN 自定义字体（<link rel="wanghong-font">），失败有红条 + 回退
        - 拆 SKILL.md 为总览（≤6KB）+ 3 个 references/ 文件
      v2.1.0: 删 render.sh / HanziPen 校验 / 跨平台 fallback stack
---

---

> **⚠️ 三平台兼容**：三端均使用 `python` 命令（Windows 装 Python 时勾「Add to PATH」）；文件操作用 Python `shutil`，无 `cp`/`mv`；路径用 `pathlib.Path` 自动适配正反斜杠。详见 `references/pitfalls.md` P9。

---

# 王虹学术手写风 HTML 幻灯片

把内容做成一套安静、工整、逻辑清楚、信息密度高的手写学术报告。视觉接近 Notability 数字手写页，强调「一页一个问题」与连续推导。**唯一产物**：HTML 时间轴版。

## 适用场景

- 技术文章转演示文稿；论文 / 模型 / 工具的原理讲解
- 中文为主，英文为辅（中文字体同时覆盖拉丁字符）
- 不要 PNG/PDF —— 本技能只生成 HTML；如需导出用户自行截图

## 字体约定（v2.2 起严格）

**对话期间不与用户商量字体** —— deck 生成后由 HTML 右上角切换栏处理。

内置两款字体，全在 `font/CN/`：

| 字体 | 用途 |
|---|---|
| `LXGW-WenKai-TC.ttf` | 霞鹜文楷 TC，默认；清晰工整，正文阅读 |
| `Ma-Shan-Zheng.ttf` | 马善政毛笔楷书；标题/封面/重点强调 |

**用户指定字体**：在 deck head 加 `<link rel="wanghong-font" href="https://cdn.../MyFont.ttf">`。
成功 → 该字体为首选；失败 → 顶部红条 `[z-wanghong-ppt] 自定义字体下载失败 ...` + 落回 LXGW WenKai TC。

禁止：把 dimon / Ordinary / 任何其他字体加回 manifest 或 deck。

## 工作流（强制 6 步）

### 1. 整理故事线

原文 → 总问题 → 3-6 个核心判断 → 证据 → 一句收束。拆 12-24 页（封面 → 变化 → 证据 → 怎么做 → 陷阱 → 结论）。每页 3-6 行关键文字；复杂信息转图、表、坐标轴或公式。

### 2. 读视觉规范

调出 `references/style-guide.md`（颜色、版式、字体策略、提示词，一份就够）。

### 3. 复制模板

三端通用（`cp` 在 Windows 上不存在，用 Python `shutil` 替代）：

```console
python -c "import shutil, sys; shutil.copy('templates/deck.html', 'mydeck/index.html'); sys.stdout.flush()"
```

模板已含：CSS 引用、内联 manifest、font-loader.js、6 页骨架。HTML 字段约定见 `references/output-template.md`。

### 4. 写正文

每页同样结构：

```html
<section class="slide" data-title="页面名">
  <h2 class="slide-title">这一页回答的问题</h2>
  <!-- 3-6 行 + SVG 图/表 -->
  <aside class="notes">演讲时补充的一句话。</aside>
</section>
```

按 `style-guide.md` 选版式与配色。图表用 SVG，`stroke-linecap="round"`，加轻微 wobble 滤镜。

### 5. 生成时间轴版（唯一产物）

三端通用命令（统一用 `python`，正斜杠路径在 Windows 上同样可解析）：

```console
python scripts/build_timeline.py --source mydeck/index.html --out mydeck/index-timeline.html
```

> Windows 用户也可以用 `py scripts\build_timeline.py --source mydeck\index.html --out mydeck\index-timeline.html`（Python Launcher 推荐用法），效果相同。

时间轴版把每页拆多步（标题、每个框、每行文字、每张图），按空格逐条出现，接近 Office PPT。**单文件、内联全部样式 + runtime，不依赖外部资源**。

### 6. 校验 + 打开

```console
python scripts/check_deck.py mydeck/index-timeline.html
```

浏览器打开后确认：中文正常显示、切换栏可切换、左右键/空格翻页、F 全屏、无溢出。发现问题改 mydeck/index.html，重跑 #5。

死循环或字体异常：**先查 `references/pitfalls.md`**（已分门别类）。

## 字体 URL 参数（运行时）

- `?font=LXGW-WenKai-TC`（默认）/ `?font=Ma-Shan-Zheng` —— 切换
- 旧 `?cn=...` 自动兼容

## 输出目录

```text
mydeck/
  index.html              # 静态版（可选保留）
  index-timeline.html     # ★ 主产物
  notes.md                # 给 LLM 看的讲稿备份
```

不需要 `style.css` —— timeline 版已 inline。

## 导出门路（PNG/PDF，本技能不内置）

1. Chrome / Edge 打开 → 打印 → 另存为 PDF
2. 开发者工具 → Capture full size screenshot
3. 外部 Puppeteer 脚本（与本技能无关）

## 跨平台兼容

- 路径：`pathlib.Path`（Win 反斜杠/Linux 正斜杠皆可）
- 临时目录：`tempfile.gettempdir()`
- HTML 跨 `file://`：manifest 必须 inline
- 字体 fallback：`system-ui → Segoe UI → PingFang SC → Microsoft YaHei → Source Han Sans SC → Noto Sans CJK SC → WenQuanYi Micro Hei → Hiragino Sans GB → sans-serif`

## Pitfalls（速查；详见 references/pitfalls.md）

1. **对话里反复问用户字体**：跳过，HTML 切换栏处理
2. **没跑 `inline_font_manifest.py`** → `file://` 字体不显示
3. **每页忘 `<aside class="notes">`** → `check_deck.py` 会拒
4. **CDN CORS / HTTPS 失败** → loader 已自动回退，不再手动处理
5. **加 dimon/Ordinary 字体回来** —— v2.2 后禁止

## Verification Checklist

- [ ] 已读 `references/style-guide.md`
- [ ] 已复制 `templates/deck.html` 作种子
- [ ] manifest.json 仅含 `LXGW-WenKai-TC` + `Ma-Shan-Zheng`
- [ ] 每页都有 `<aside class="notes">`
- [ ] `check_deck.py` 通过
- [ ] 浏览器打开后中文正常、切换栏可切换
- [ ] 无溢出 / 滚动条
