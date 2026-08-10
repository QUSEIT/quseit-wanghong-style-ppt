# 王虹手写 PPT —— 踩坑集（pitfalls）

**读这页的场景**：deck 生成出来有问题，先来这里查一下。

## 字体

### P1. 切换栏只在第一次加载时出现，之后页面刷新就没有了

- 原因：`window.__FONT_MANIFEST__` 没被 inline。
- 排查：HTML head 里有没有 `<script>window.__FONT_MANIFEST__ = ...</script>`？如果没有，跑 `python scripts/inline_font_manifest.py <html>`。
- 根因：`file://` 协议下 `fetch('manifest.json')` 会被浏览器阻拦，必须 inline。

### P2. 切换字体后页面没变化

- 排查：浏览器控制台是否有 `[z-wanghong-ppt] font loaded: ...` 日志？
- 如果日志说 `no fonts found in manifest` —— manifest 是空的。把字体放进 `font/CN/` 后跑 `python scripts/build_font_manifest.py`。
- 如果控制台是 `--font-loader-error` 红条 —— 看红条文本。

### P3. 中文字符显示为方框（□）或退化成 sans-serif

- 自检：浏览器控制台跑 `document.fonts.check('16px "LXGW WenKai TC"', '中')` —— true 表示字体可用
- 如果 false 但 `__FONT_MANIFEST__` 是 inline 状态 —— **可能 Chromium 不允许从 file:// 加载本地 TTF**
  - 解：起一个本地 HTTP 服务（`python -m http.server`），走 `http://localhost:8000/`

### P3a. 页面顶部显示"字体加载异常：A network error occurred"红条

- 表现：字体实际生效（切换栏也对），但顶部有红条
- 原因：v2.2 起 `document.fonts.load("16px ...")` 在某些 chromium / 字体组合下会 reject
- 处置：v2.2 loader 已加全局静默 catch，**刷新页面**就好；切换栏对照 HTML 检查渲染

### P4. 想用 CD 上的字体但下载失败

- 表现：页面顶部有红色提示条 `[z-wanghong-ppt] 自定义字体下载失败 ...`
- 已自动回退到 LXGW WenKai TC
- 自己排查：
  1. URL 能否用 `curl -I <url>` 拿到 200
  2. 响应头是否含 `Access-Control-Allow-Origin: *`（CDN 必须开 CORS）
  3. 内容是不是真 TTF（前 4 字节是 `\x00\x01\x00\x00` 或 `OTTO`）

### P5. 字体生效但切换得很慢

- 原因：内置字体体积（13MB + 5.7MB = ~19MB）一次性加载
- 不需要立即显示完整字形，可以接受延迟；
- 想要更快切换：注释掉 `assets/font-loader.js` 里的 `document.fonts.load(...)` 调用（不阻塞切换）

## HTML 生成

### P6. 模板里的旧中英切换链接还在工作

- v2.2 起：链接用 `?font=<stem>`，旧的 `?cn=` / `?en=` 也向下兼容
- 如果用户给的 deck 用了 `?cn=Ma-Shan-Zheng`，loader 会自动转到 `?font=Ma-Shan-Zheng`

### P7. `scripts/build_timeline.py` 找不到 `examples/deepseek-v4-flash/index.html`

- v2.2 起：examples/ 只剩 `index-timeline.html`。脚本默认从 examples 读，但**会用 templates/deck.html 或自定义路径**。
- 总是把 `--source` 显式指定：`python scripts/build_timeline.py --source mydeck/index.html --out mydeck/index-timeline.html`

### P8. deck 没有 `<aside class="notes">` 会被 `check_deck.py` 拒

- 每页都要有 notes，否则 `ok: N slides but M notes` 报错
- 不需要笔记就放空 `<aside class="notes"></aside>`

## 跨平台

### P9. 在 Windows 上 `python` 不在 PATH

- 装 Python 时勾选「Add Python to PATH」即可（3.3+ 的 Windows installer 默认勾）
- 没勾的话：可手动设 `setx PATH "%PATH%;C:\Users\<user>\AppData\Local\Programs\Python\Python311"`，或者用 `py` launcher
- 反斜杠 / 正斜杠都行：`pathlib.Path` 自动适配

### P9a. 跨平台文件操作（替代 cp/mv）

- 不依赖 `cp` / `mv` / `copy` / `Copy-Item` 等各平台专用命令
- 统一用 Python `shutil.copy` / `shutil.move`：
  ```python
  import shutil, sys
  shutil.copy('templates/deck.html', 'mydeck/index.html')
  sys.stdout.flush()    # Windows 下避免缓冲导致工具捕获空结果
  ```
- `sys.stdout.flush()` 是关键 —— Windows 的 Python 默认缓冲比 Linux 大，
  Hermes / 终端 / CI 工具可能捕获不到任何输出，从而误判命令"失败"

### P9b. .gitattributes 已强制 LF

- 仓库根有 `.gitattributes`，`*.py / *.md / *.html / *.css / *.js / *.json` 全部 eol=lf
- 即使 Windows 协作也不会产生 CRLF 污染
- 旧文件已经被 commit 进仓库的话，需要 `git rm --cached <file>` + `git add <file>` 触发属性应用

### P10. SKILL.md 的大小爆窗口

- SKILL.md 已经被切成 ≤5KB 的总览。详细说明在 references/ 里
- LLM 只在出错时才 `skill_view` 加载 references/pitfalls.md，正常流程不需要

## 字体本身

### P11. dimon-shou-xie-ti.otf / Ordinary-Man.ttf 找不到

- v2.2 起这两个字体已经删除。不要再加回 manifest 或代码里
- 风格替代：
  - dimon-shou-xie-ti（呆萌手写体）→ 用 `Ma-Shan-Zheng`（马善政毛笔楷书）替代
  - Ordinary-Man（手写英文）→ 现在所有英文字符统一走 LXGW WenKai TC，不区分英文

## PNG 导出（已删除）

### P12. "我想把 deck 导出成 PNG"

- v2.2 起：本技能不提供 PNG 导出。如需 PNG：
  - 用户在 Chrome / Edge 里用 `打印 → 另存为 PDF` 或截图工具
  - 或借助外部 Puppeteer / Playwright 脚本（与本技能无关）
- 见 SKILL.md「跨平台导出门路」一节
