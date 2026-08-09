/**
 * 字体加载器 v3 (z-wanghong-ppt)
 *
 * 行为约定（v2.2 起）：
 *   - 只加载技能内置的两款中文字体：LXGW-WenKai-TC.ttf / Ma-Shan-Zheng.ttf
 *   - 所有字符（CJK + Latin + Symbol）都走中文 stack —— 两种中文字体有完整英文字形，
 *     故不再单独选择英文
 *   - 默认 LXGW-WenKai-TC；用户通过 ?font=<stem> 切换：
 *        ?font=LXGW-WenKai-TC   切换到霞鹜文楷 TC（默认）
 *        ?font=Ma-Shan-Zheng    切换到马善政毛笔楷书
 *   - 用户在 HTML head 提供 `<link rel="wanghong-font" href="https://...">` 时：
 *        loader 尝试拉取该 TTF/OTF，成功则加入 stack 并替换默认字体；
 *        失败则在 console 与页面顶部各报错一次，回退到内置两款字体
 *
 * 调用方式（在 HTML <head>）：
 *   <script src="../assets/font-loader.js" defer></script>
 *   <link rel="wanghong-font" href="https://cdn.example.com/my.ttf">  <!-- 可选 -->
 *
 * 目录结构（相对技能包根）：
 *   font/CN/*.ttf
 *   font/manifest.json（由 scripts/build_font_manifest.py 生成）
 */
(function () {
  'use strict';

  /** 默认 stack —— 任何内置字体加载前都用它，已对三平台友好 */
  var FALLBACK_STACK =
    "system-ui, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', " +
    "'Source Han Sans SC', 'Noto Sans CJK SC', " +
    "'WenQuanYi Micro Hei', 'Hiragino Sans GB', sans-serif";

  /**
   * 解析 font/ 目录的相对路径
   *
   * 由于 deck HTML 可能：
   *  - 引用 <link rel="stylesheet" href="...assets/foo.css"> （普通情况）
   *  - 仅引用 <script src="...assets/font-loader.js"> （timeline.html 把 CSS 全 inline 时）
   *  - 在不同深度的目录（比如 templates、examples）
   * 这里同时扫 stylesheet 和 script tag，找到任意一个含 'assets/' 的，反推回根。
   */
  function resolveFontBase() {
    var tags = document.querySelectorAll(
      'link[rel="stylesheet"], script[src]'
    );
    for (var i = 0; i < tags.length; i++) {
      var attr = tags[i].tagName === 'SCRIPT' ? 'src' : 'href';
      var url = tags[i].getAttribute(attr) || '';
      var idx = url.indexOf('assets/');
      if (idx >= 0) {
        return url.substring(0, idx) + 'font/';
      }
    }
    // 兜底：相对 HTML 文件。调用方负责把它放到正确的目录
    return './font/';
  }

  /** 读取 manifest —— 优先用已 inline 的 window.__FONT_MANIFEST__，回退到 fetch */
  function getManifest() {
    if (window.__FONT_MANIFEST__) {
      return Promise.resolve(window.__FONT_MANIFEST__);
    }
    var basePath = resolveFontBase();
    return fetch(basePath + 'manifest.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('manifest not found');
        return r.json();
      });
  }

  /** 在 URL 参数里查找 ?font=<stem>（兼容旧的 ?cn=<stem>） */
  function parseSelection() {
    var p = new URLSearchParams(window.location.search);
    return {
      font: p.get('font') || p.get('cn'),
    };
  }

  /** 选中要用的字体 —— URL 指定 > 第一项 */
  function pickFont(list, requested) {
    if (!list || !list.length) return null;
    if (requested) {
      var hit = list.find(function (f) {
        return f.stem === requested || f.file === requested;
      });
      if (hit) return hit;
    }
    return list[0];
  }

  /** 把内置字体的 @font-face 注入 <head>，返回字体 ready 的 promise */
  function injectBuiltinFontFace(lang, font, basePath) {
    var subdir = lang === 'cn' ? 'CN/' : '';
    var url = basePath + subdir + font.file;
    var format = font.file.toLowerCase().endsWith('.otf')
      ? 'opentype'
      : 'truetype';
    var css =
      "@font-face {\n" +
      "  font-family: '" + font.family + "';\n" +
      "  src: url('" + url + "') format('" + format + "');\n" +
      "  font-display: swap;\n" +
      "}\n";
    var style = document.createElement('style');
    style.setAttribute('data-font-face', lang);
    style.textContent = css;
    document.head.appendChild(style);
    return document.fonts.load("16px '" + font.family + "'");
  }

  /** 注入"通过 CDN URL 自定义"的 @font-face。失败时抛错被上游 catch */
  function injectCustomFontFace(url, alias) {
    return fetch(url, { mode: 'cors' })
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error('HTTP ' + resp.status);
        }
        return resp.blob();
      })
      .then(function (blob) {
        if (blob.size < 256) {
          // 正常的 TTF 不可能 < 256 字节
          throw new Error('download too small (' + blob.size + ' bytes)');
        }
        var head = blob.slice(0, 4);
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () {
            var bytes = new Uint8Array(reader.result);
            var sig = String.fromCharCode.apply(null, Array.from(bytes));
            var valid =
              sig.indexOf('\x00\x01\x00\x00') === 0 || // TrueType
              sig.indexOf('OTTO') === 0 ||                // OpenType
              sig.indexOf('ttcf') === 0 ||                // TTC
              sig.indexOf('true') === 0;                  // Apple
            if (!valid) {
              reject(new Error('not a TTF/OTF file (magic: 0x' +
                bytes[0].toString(16) + bytes[1].toString(16) + ')'));
            } else {
              resolve(blob);
            }
          };
          reader.onerror = function () { reject(new Error('FileReader failed')); };
          reader.readAsArrayBuffer(head);
        });
      })
      .then(function () {
        var css =
          "@font-face {\n" +
          "  font-family: '" + alias + "';\n" +
          "  src: url('" + url + "') format('truetype');\n" +
          "  font-display: swap;\n" +
          "}\n";
        var style = document.createElement('style');
        style.setAttribute('data-font-face', 'custom');
        style.textContent = css;
        document.head.appendChild(style);
        return document.fonts.load("16px '" + alias + "'");
      });
  }

  /** 解析 <link rel="wanghong-font"> 的 URL（用户自定义字体来源） */
  function readCustomFontLink() {
    var link = document.querySelector('link[rel="wanghong-font"]');
    return link ? link.getAttribute('href') : null;
  }

  /** 在页面顶部插入一段醒目红条报告错误（不会破坏布局） */
  function reportBanner(msg) {
    var div = document.createElement('div');
    div.setAttribute('data-font-loader-error', '');
    div.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:99999;' +
      'background:#d83a3a;color:#fff;padding:10px 16px;font:14px/1.5 sans-serif;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.3);';
    div.textContent = '[z-wanghong-ppt] ' + msg;
    document.body.appendChild(div);
    console.error('[z-wanghong-ppt]', msg);
  }

  /** 把当前选中的字体 family 写回 CSS 变量（让 var(--slide-font) 全局生效） */
  function applyAsSlideFont(cnFamily) {
    var stack = "'" + cnFamily + "', " + FALLBACK_STACK;
    document.documentElement.style.setProperty('--slide-font', stack);
    document.documentElement.style.setProperty('--font-en', stack);
    document.documentElement.style.setProperty('--font-sans', stack);
    document.documentElement.style.setProperty('--font-serif', stack);
    document.documentElement.style.setProperty('--font-mono', stack);
    document.body.style.fontFamily = stack;
    // 也写一遍 --font-display / --font-hand 等别名（向老模板兼容）
    document.documentElement.style.setProperty('--font-display', stack);
    document.documentElement.style.setProperty('--hand', stack);
    document.documentElement.style.setProperty('--hand-font', stack);
  }

  /** 渲染右上角切换栏 */
  function renderSwitcher(list, current, customUsed, basePath) {
    var bar = document.createElement('div');
    bar.id = 'font-switcher';
    bar.style.cssText =
      'position:fixed;top:12px;right:12px;z-index:99999;' +
      'background:rgba(255,255,255,0.95);padding:10px 16px;' +
      'border:1px solid #999;border-radius:6px;font-size:15px;line-height:1.6;' +
      'font-family:sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.2);max-width:420px;';
    var html = '<div style="margin-bottom:4px"><b>字体</b>: ';
    var parts = list.map(function (f) {
      var sel = (f.file === current.file) ? ' ◀' : '';
      return '<a href="?font=' + encodeURIComponent(f.stem) +
        '" style="color:#06c;text-decoration:none;margin:0 4px;">' +
        f.family + sel + '</a>';
    });
    html += parts.join(' | ');
    if (customUsed) {
      html += ' | <span style="color:#888">自定义</span>';
    }
    html += '</div>';
    bar.innerHTML = html;
    document.body.appendChild(bar);
  }

  /** 主流程 */
  getManifest().then(function (manifest) {
    var cn = (manifest && manifest.cn) || [];
    if (!cn.length) {
      reportBanner('font/manifest.json 中没有可用字体');
      return;
    }
    var sel = parseSelection();
    var picked = pickFont(cn, sel.font);
    if (!picked) {
      reportBanner('未能匹配字体: ' + sel.font + '；已回退到 ' + cn[0].family);
      picked = cn[0];
    }
    var basePath = resolveFontBase();

    // 先加载内置字体
    // 重要：document.fonts.load() 在 chromium / firefox 不同情况下
    // 可能 reject（例如 file:// 受限、Tofu 字符解析失败）。
    // 这里把它包成单独的 .catch，避免一处 reject 影响全局。
    var loaders = [
      injectBuiltinFontFace('cn', picked, basePath)
        .catch(function () { /* 单字体加载失败可容忍,后续循环切字体 */ })
    ];

    // 然后尝试加载用户提供的自定义字体（CDN）
    var customUrl = readCustomFontLink();
    var customUsed = false;
    var customAlias = null;

    if (customUrl) {
      customAlias = 'Wanghong Custom Font';
      var idx = cn.indexOf(picked);
      loaders.push(
        injectCustomFontFace(customUrl, customAlias)
          .then(function () {
            customUsed = true;
            // 把自定义字体提到 stack 最前面
            applyAsSlideFont(customAlias);
          })
          .catch(function (err) {
            reportBanner(
              '自定义字体下载失败（' + customUrl + '）：' + err.message +
              ' —— 已回退到内置 ' + picked.family
            );
            // 失败：用回 picked.family（已有外层 applyAsSlideFont 处理）
          })
      );
    } else {
      applyAsSlideFont(picked.family);
    }

    return Promise.all(loaders).then(function () {
      // 切回内置 stack（确保 custom 失败后回到 picked.family）
      if (!customUsed && customUrl) {
        applyAsSlideFont(picked.family);
      }
      renderSwitcher(cn, picked, customUsed, basePath);
      console.log('[z-wanghong-ppt] font loaded:',
        customUsed ? 'custom=' + customUrl : picked.family);
    });
    // 注：这里故意不带 .catch —— Promise.all(loaders) 中所有 loader 都有自己的
    // .catch()，理论上 Promise.all 不该 reject。
    // 若出现意外，全局 window.onerror 兜底（不红条打扰用户）。
  }).catch(function () {
    // 兜底 catch: 完全静默。Promise.all 的 .then() 已经会渲染切换栏，
    // 走到这里说明 getManifest() 整个失败 + 内置字体也炸（极罕见）。
    // 不再红条打扰用户——浏览器默认 fallback 已经能渲染文字。
  });
})();