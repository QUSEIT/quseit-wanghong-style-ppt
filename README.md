# z-wanghong-handwritten-ppt

> 王虹学术手写风 HTML 幻灯片生成器 · 用户可独立选择中文字体和英文字体

把文章、讲稿或技术主题制作成 16:9 的 Notability 学术手写风 HTML 幻灯片。
中文字体和英文字体**分别选择**——呆萌手写体配 Ordinary Man？还是霞鹜文楷配其他英文？随你定。

![封面预览](assets/preview-cover.png)

## ✨ 特性

- 🖋 **手写学术风**：保留 Notability 数字手写页的工整和温度
- 🌏 **中英字体分别选择**：用户从列表里选，不用硬编码
- 📁 **字体本地化**：随技能包走，无系统级安装
- 🪟 **跨平台**：Windows / macOS / Linux 全支持
- 🎬 **时间轴动画版**：每页拆成多步，按空格逐步出现（接近 Office PPT）
- 🔄 **热插拔字体**：把 .ttf/.otf 拖进 `font/CN/` 或 `font/English/` 即可
- 🔠 **字号自适应**：CSS 字号 + slide padding 已针对 16:9 大屏调整

## 🚀 快速开始

```bash
# 1. 浏览器打开示例
open examples/deepseek-v4-flash/index.html
# 或在浏览器中打开 file:// 路径

# 2. 通过 URL 切换字体
# 中文用呆萌手写体 + 英文用 Ordinary Man（默认）
open examples/deepseek-v4-flash/index.html?cn=dimon-shou-xie-ti&en=Ordinary-Man

# 3. 用 LXGW 霞鹜文楷
open examples/deepseek-v4-flash/index.html?cn=LXGW-WenKai-TC
```

打开 HTML 后，**右上角会出现字体切换栏**，可以一键切换。

## 📁 目录

```
z-wanghong-handwritten-ppt/
├── SKILL.md                       # 完整执行流程（Hermes 技能规范）
├── README.md                      # 本文件
├── assets/                        # 公共样式、翻页、时间轴、字体加载器
│   ├── font-loader.js             # v2 字体加载器（中英两步选择）
│   ├── base.css / template.css    # 手写风样式
│   ├── neat-annotations.css       # 手写箭头标注
│   ├── runtime.js                 # 翻页运行时
│   ├── timeline.{css,js}          # 时间轴动画
│   └── preview-*.png              # 预览图
├── font/                          # ★ 字体本地化
│   ├── CN/                        # 中文字体
│   │   ├── dimon-shou-xie-ti.otf  # 呆萌手写体 (2.2MB)
│   │   ├── LXGW-WenKai-TC.ttf     # 霞鹜文楷 TC (13MB)
│   │   └── Ma-Shan-Zheng.ttf      # 马善政毛笔楷书 (5.7MB)
│   ├── English/                   # 英文字体
│   │   └── Ordinary-Man.ttf       # Ordinary Man (372KB, 个人使用)
│   └── manifest.json              # 字体清单
├── templates/deck.html            # 基础模板（含字体加载）
├── examples/deepseek-v4-flash/    # 19 页完整示例
│   ├── index.html                 # 静态翻页版
│   ├── index-timeline.html        # 时间轴动画版
│   └── style.css
├── scripts/                       # 工具脚本
│   ├── build_font_manifest.py     # 扫描 font/ 目录，生成 manifest.json
│   ├── inline_font_manifest.py    # 把 manifest 注入 HTML（兼容 file://）
│   ├── build_timeline.py          # 生成时间轴版
│   ├── check_deck.py              # 结构检查
│   ├── render.sh                  # macOS 渲染（已弃用，推荐用 headless Chrome）
│   └── prepare_render_html.py
├── references/                    # 风格拆解 + 提示词模板
├── tests/                         # 字体契约测试
└── evals/                         # 典型任务样例
```

## 🎨 添加新字体

```bash
# 1. 把字体文件拖进对应目录
cp my-font.ttf font/CN/

# 2. 重新生成清单
python3 scripts/build_font_manifest.py

# 3. 把清单注入到所有 HTML（兼容 file:// 协议）
python3 scripts/inline_font_manifest.py templates/deck.html examples/*/index.html

# 4. 刷新页面，右上角切换栏自动出现新字体
```

**字体命名规范**（参考 IMPROVEMENT.md）：
- 推荐 `字体名-英文标识.ttf/otf` 格式
- 例：`dimon-shou-xie-ti.otf`、`LXGW-WenKai-TC.ttf`、`Ordinary-Man.ttf`
- family 显示名 = 文件 stem，dash 替成空格
- 例：`dimon shou xie ti`、`LXGW WenKai TC`、`Ordinary Man`

## 🔍 典型触发词

- 王虹PPT风格
- 王虹手写PPT
- Notability学术手写幻灯片
- 手写网页PPT
- 数学家手写报告风
- 手写PPT时间轴版
- 手写演示动画

## 🛠 工作流

1. **整理故事线**：提取总问题、3-6 个核心判断、支撑证据
2. **两步字体选择**（Agent 调用时强制）：
   - 列出 `font/CN/` 候选，用户选
   - 列出 `font/English/` 候选，用户选
3. **选页面类型**：极简封面 / 左文右图 / 流程 / 坐标 / 对比 / 结论 / 结束
4. **写 HTML**（从 `templates/deck.html` 复制）
5. **注入 manifest**：`python3 scripts/inline_font_manifest.py your.html`
6. **生成时间轴版**：`python3 scripts/build_timeline.py index.html --out index-timeline.html`
7. **跨平台导出 PNG**（见下方）

## 📤 跨平台导出 PNG

**方式一：浏览器原生**（推荐）

在 Chrome / Edge 中打开 HTML → 开发者工具 → 截图 / "另存为 PDF"

**方式二：headless Chrome**

```bash
google-chrome --headless --disable-gpu --screenshot \
  --window-size=1920,1080 \
  "file:///path/to/index.html?cn=dimon-shou-xie-ti&en=Ordinary-Man"
```

**方式三：Puppeteer**（跨平台脚本化）

```bash
npm install puppeteer
node scripts/export_png.js /path/to/index.html /path/to/output/
```

## 📋 验证清单

```bash
# 结构检查
python3 scripts/check_deck.py examples/deepseek-v4-flash/index.html

# 字体契约测试
python3 -m pytest tests/
```

## 📜 许可

- **技能代码**：MIT License
- **中文字体**：
  - 呆萌手写体（dimon-shou-xie-ti）：npm `@fontpkg/dymon-shou-xie-ti`，请查阅其许可
  - 霞鹜文楷 TC：SIL Open Font License 1.1
- **英文字体**：
  - Ordinary Man：**个人使用免费**（Free for Personal Use），商用需联系作者 Noah Type 购买授权

## 🤝 贡献

欢迎 PR 改进字体、补充示例、修复 bug。提交前请运行 `scripts/check_deck.py`。
