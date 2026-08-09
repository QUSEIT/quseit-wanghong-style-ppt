# HTML 输出模板说明（output-template）

**这一节只有当你要修改 `templates/deck.html` 或调试现有 deck 的 HTML 结构时才读**

`templates/deck.html` 是所有 deck 的种子文件，已经写好：
- 必备 CSS 引用（base / template / neat-annotations）
- `font-loader.js` 与内联 manifest
- 一个 6 页的最小骨架（封面 + 4 类正文 + 致谢）

直接复制它来开工：

```bash
cp templates/deck.html mydeck/index.html
python3 scripts/inline_font_manifest.py mydeck/index.html   # 可选：手动重新注入 manifest
```

如果 `templates/deck.html` 不在，或你想做最小 deck，可以从零开始，**字段必须包含**：

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>...</title>
  <link rel="stylesheet" href="../assets/base.css">
  <link rel="stylesheet" href="../assets/template.css">
  <link rel="stylesheet" href="../assets/neat-annotations.css">
  <script>window.__FONT_MANIFEST__ = {...}</script>   <!-- 由 inline_font_manifest.py 注入 -->
  <script src="../assets/font-loader.js" defer></script>
</head>
<body>
  <main class="deck">
    <section class="slide cover is-active" data-title="封面">
      <h1>...</h1>
      <div class="cover-meta"><span>作者</span><span>场合</span><span>日期</span></div>
      <aside class="notes">...</aside>
    </section>
    <section class="slide" data-title="...">
      <h2 class="slide-title">这一页回答的问题</h2>
      ...
      <aside class="notes">演讲时补充的一句话。</aside>
    </section>
  </main>
</body>
</html>
```

每页都用同样的结构：`<section class="slide">` 包含 `<h2 class="slide-title">` 与 `<aside class="notes">`。框架会自动识别。

## 生成时间轴版

时间轴版把每一页拆成若干步骤（标题、每个框、每个箭头、每行文字、每张图），
手动逐条播放（空格 / 点击出下一条），可开启自动连播，效果接近 Office PPT。
默认输出到源 HTML 同目录的 `index-timeline.html`，单文件，不依赖外部资源。

```bash
# Linux / macOS
python3 scripts/build_timeline.py mydeck/index.html --out mydeck/index-timeline.html
# Windows PowerShell
py scripts\build_timeline.py mydeck\index.html --out mydeck\index-timeline.html
```

> `build_timeline.py` 读取 `assets/timeline.css` + `assets/timeline.js` 并 inline 到源 HTML 里，
> 同时移除原 runtime.js（避免键盘冲突）。源 HTML 不被改动。

## 文件清单

| 文件 | 角色 |
|---|---|
| `templates/deck.html` | 6 页骨架 |
| `examples/deepseek-v4-flash/index-timeline.html` | 19 页完整示例（只看这一个就够了） |
| `scripts/build_timeline.py` | 把任意 deck.html 转成 timeline 版 |
| `scripts/inline_font_manifest.py` | 把 manifest.json 注入 HTML `<head>`（让 file:// 协议下 fetch 不被阻拦） |
| `scripts/build_font_manifest.py` | 扫描 `font/CN/` 重新生成 manifest.json |
| `scripts/check_deck.py` | 检查最小结构（slide 数 = notes 数） |

## 页面版式

不强求，但常用这 7 种：

- **极简封面**：单行标题、细横线、作者/场合/日期、大片留白
- **左文右图**：3-5 行解释配一个手绘示意图
- **流程页**：三个框和箭头，最重要的一步用荧光色
- **坐标页**：两个轴解释成本/质量/速度/规模
- **对比页**：两列或三列或一张紧凑表格
- **结论页**：公式式收束 + 底部一条玫红结论框
- **结束页**：一句感谢 + 署名

## 颜色与线条

- 背景：淡暖白（`--paper`）
- 主文字：深蓝黑（`--ink`）
- 蓝（`--blue`）：标题下划线、坐标轴、推导主线
- 玫红（`--magenta`）：结论、警告、推荐框
- 绿（`--green`）：成立条件、推荐档
- 荧光黄（`--yellow`）：少量关键词
- 珊瑚粉（`--coral`）：例外、损失或剩余部分

避免圆角卡片、阴影、渐变、装饰图标、商业模板、照片背景、大面积色块。

## 字体切换（运行时）

不需要 LLM 参与。HTML 加载后用户用右上角切换栏选择，或直接传 URL 参数：

```
?font=LXGW-WenKai-TC       # 霞鹜文楷 TC（默认）
?font=Ma-Shan-Zheng        # 马善政毛笔楷书
```

### 自定义字体（CDN）

如需在 deck 里用第三方中文字体，在 `<head>` 加一行 `<link rel="wanghong-font" href="...">`。
loader 会尝试下载 TTF/OTF 并作为最优先字体；**下载失败时**会在页面顶部出现红色提示条，
并回退到内置 `LXGW WenKai TC`。

```html
<link rel="wanghong-font" href="https://your-cdn.example.com/MyFont.ttf">
```

注意：
- URL 必须 HTTPS 且 CORS 允许跨域
- TTF/OTF 文件大小应 > 256 字节（loader 拒绝空文件）
- 字体许可由原 CDN 提供方负责，本技能（MIT）不对其承担保证
