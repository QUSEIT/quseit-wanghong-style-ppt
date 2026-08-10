# z-wanghong-handwritten-ppt

> 王虹学术手写风 HTML 幻灯片。**唯一产物**：HTML 时间轴版。字体由运行时切换栏管。

把文章、讲稿或技术主题做成 16:9 的 Notability 学术手写风 HTML 时间轴幻灯片。
**v2.2 起**：只内置 2 款中文字体（LXGW-WenKai-TC、Ma-Shan-Zheng），运行时切换栏处理字体选择；不再有英文单独字体。

![封面预览](assets/preview-cover.png)

## ✨ 特性

- 🖋 **手写学术风**：保留 Notability 数字手写页的工整和温度
- 🎬 **时间轴动画版**（唯一产物）：每页拆成多步，按空格逐步出现（接近 Office PPT）
- ⚡ **单文件交付**：`index-timeline.html` 内联全部 CSS/JS，不依赖外部资源
- 🪟 **跨平台**：Windows / macOS / Linux 全支持（路径统一用 `pathlib.Path`）
- 🔁 **CDN 自定义字体**：`<link rel="wanghong-font">` 接入第三方字体；下载失败会红条 + 自动回退

## 🚀 快速开始

```console
# 1. 复制模板到 mydeck/（三端通用，无 cp/mv 命令）
python -c "import shutil, sys; shutil.copy('templates/deck.html', 'mydeck/index.html'); sys.stdout.flush()"
# 或者直接打开 examples/（无需复制）：
python -m http.server -d examples   # 浏览器访问 http://localhost:8000/

# 2. 通过 URL 切换字体
...?font=LXGW-WenKai-TC      # 霞鹜文楷 TC（默认）
...?font=Ma-Shan-Zheng       # 马善政毛笔楷书
```

打开 HTML 后，**右上角会出现字体切换栏**，一键切换。

> **⚠️ Windows 用户**：所有命令统一用 `python`（Linux 通用别名也行）。不需要 `cp`/`mv`。`pathlib` 自动处理正反斜杠。

## 📁 目录

```
z-wanghong-handwritten-ppt/
├── SKILL.md                       # 总览（≤6KB，Hermes 加载时读）
├── README.md                      # 本文件
├── assets/                        # 公共样式、字体加载器、时间轴 runtime
│   ├── font-loader.js             # v3 字体加载器
│   ├── base.css                   # 通用底层
│   ├── template.css               # 王虹手写风
│   ├── timeline.{css,js}          # 时间轴动画
│   └── runtime.js                 # 翻页 runtime
├── font/
│   ├── CN/
│   │   ├── LXGW-WenKai-TC.ttf     # 霞鹜文楷 TC（13MB）
│   │   └── Ma-Shan-Zheng.ttf      # 马善政毛笔楷书（5.7MB）
│   └── manifest.json              # 字体清单
├── references/
│   ├── style-guide.md             # 视觉规范（颜色、版式、提示词）
│   ├── output-template.md         # HTML 模板说明
│   ├── pitfalls.md                # 踩坑集
│   └── prompts.md                 # GPT 提示词
├── templates/deck.html            # 6 页骨架模板（含字体加载）
├── examples/deepseek-v4-flash/
│   └── index-timeline.html        # 19 页完整示例（时间轴版）
├── scripts/
│   ├── build_font_manifest.py     # 扫描 font/CN/ → manifest.json
│   ├── inline_font_manifest.py    # 注入 manifest 到 HTML（兼容 file://）
│   ├── build_timeline.py          # 生成时间轴版
│   └── check_deck.py              # 结构检查
├── tests/
│   └── test_font_contract.py      # 17 项契约测试
├── evals/                         # 典型任务样例
├── LICENSE
└── NOTICE.md
```

## 🛠 工作流（6 步）

1. **整理故事线**：总问题 → 3-6 个核心判断 → 证据 → 一句收束；拆 12-24 页
2. **读视觉规范**：调出 `references/style-guide.md`（颜色、版式、字体策略）
3. **复制模板**（三端通用）：
   ```console
   python -c "import shutil, sys; shutil.copy('templates/deck.html', 'mydeck/index.html'); sys.stdout.flush()"
   ```
4. **写正文**：每页 `<section class="slide">` + `<aside class="notes">`
5. **生成时间轴版**（三端通用，正斜杠路径在 Windows 上同样可解析）：
   ```console
   python scripts/build_timeline.py --source mydeck/index.html --out mydeck/index-timeline.html
   ```
6. **校验 + 实际打开**：
   ```console
   python scripts/check_deck.py mydeck/index-timeline.html
   ```

详见 `SKILL.md`。

## 🎯 典型触发词

- 王虹 PPT 风格 / 王虹手写 PPT
- Notability 学术手写幻灯片
- 手写网页 PPT
- 数学家手写报告风
- 手写 PPT 时间轴版
- 手写演示动画

## 🌐 跨平台字体回退栈（v2.2）

```
system-ui → Segoe UI → PingFang SC → Microsoft YaHei →
Source Han Sans SC → Noto Sans CJK SC → WenQuanYi Micro Hei →
Hiragino Sans GB → sans-serif
```

即使 `--slide-font` 还没加载完，页面也不会"中文变方框"。

## 🧪 自定义字体（CDN）

在 deck `<head>` 加：

```html
<link rel="wanghong-font" href="https://your-cdn.example.com/MyFont.ttf">
```

- 成功 → 该字体为首选
- 失败 → 页面顶部红条 `[z-wanghong-ppt] 自定义字体下载失败 ...` + 落回 LXGW WenKai TC

注意：
- URL 必须 HTTPS 且 CDN 响应头含 `Access-Control-Allow-Origin: *`（CORS）
- TTF/OTF 文件大小应 > 256 字节
- 字体许可由 CDN 提供方负责

## 📋 验证清单

```console
# 17 项契约测试（manifest / loader / CSS 跨平台 stack / PNG 删除确认 等）
python tests/test_font_contract.py

# 结构检查
python scripts/check_deck.py examples/deepseek-v4-flash/index-timeline.html
```

## 📜 许可

- **技能代码**：MIT License
- **中文字体**：
  - 霞鹜文楷 TC（LXGW-WenKai-TC）：SIL Open Font License 1.1
  - 马善政毛笔楷书（Ma-Shan-Zheng）：SIL Open Font License 1.1
- **自定义字体（CDN）**：由 CDN 提供方许可负责

## 🤝 贡献

欢迎 PR 改进样式、补充示例、修 bug。提交前请跑 `tests/test_font_contract.py` 和 `scripts/check_deck.py`。
