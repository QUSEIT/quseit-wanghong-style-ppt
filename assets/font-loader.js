/**
 * 字体加载器 v2.0 — 中英文字体分别选择
 *
 * 设计目标（参考 IMPROVEMENT.md）：
 *   1. 字体完全本地化（font/CN/, font/English/）
 *   2. 中文字体和英文字体**分别选择**
 *   3. URL 参数：
 *        ?cn=LXGW-WenKai-TC  → 选中文
 *        ?en=Ordinary-Man    → 选英文
 *   4. 不传则用 manifest 第一个
 *   5. 切换栏在右上角显示，点击切换
 *
 * 调用方式（在 HTML <head>）：
 *   <script src="../assets/font-loader.js" defer></script>
 *
 * 目录结构（相对技能包根）：
 *   font/CN/*.ttf
 *   font/English/*.ttf
 *   font/manifest.json
 */
(function () {
  'use strict';

  /** 解析相对路径：从 <link> 或 <script> 反推 font/ 目录 */
  function resolveFontBase() {
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      if (href.indexOf('assets/') !== -1) {
        var idx = href.indexOf('assets/');
        return href.substring(0, idx) + 'font/';
      }
    }
    return './font/';
  }

  /** 读取 manifest.json */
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

  /** 从 URL 解析 cn/en 参数 */
  function parseSelection() {
    var p = new URLSearchParams(window.location.search);
    return {
      cn: p.get('cn'),
      en: p.get('en'),
    };
  }

  /** 选一个字体：URL 指定 > manifest 第一个 */
  function pickOne(list, requestedStem) {
    if (requestedStem && list.length) {
      var hit = list.find(function (f) {
        return f.stem === requestedStem || f.file === requestedStem;
      });
      if (hit) return hit;
    }
    return list[0] || null;
  }

  /** 注入 @font-face 样式 */
  function injectFontFace(lang, font, basePath) {
    var subdir = (lang === 'cn') ? 'CN/' : 'English/';
    var url = basePath + subdir + font.file;
    var css = "@font-face {\n" +
              "  font-family: '" + font.family + "';\n" +
              "  src: url('" + url + "') format('" +
                  (font.file.toLowerCase().endsWith('.otf') ? 'opentype' : 'truetype') + "');\n" +
              "  font-display: swap;\n" +
              "}\n";
    var style = document.createElement('style');
    style.setAttribute('data-font-face', lang);
    style.textContent = css;
    document.head.appendChild(style);
    return document.fonts.load("16px '" + font.family + "'");
  }

  /** 替换所有元素的字体 */
  function applyFontFamily(family) {
    var els = document.querySelectorAll('body, .slide, h1, h2, .cover h1, .formula-summary, .hand-table, .notes-list, .flow-box, .result-box, .cover-meta, .slide-title, p, td, th, span, div');
    for (var i = 0; i < els.length; i++) {
      els[i].style.fontFamily = "'" + family + "'";
    }
  }

  /** 渲染右上角切换栏 */
  function renderSwitcher(cn, en, currentCN, currentEN, basePath) {
    var bar = document.createElement('div');
    bar.id = 'font-switcher';
    bar.style.cssText = 'position:fixed;top:12px;right:12px;z-index:99999;' +
                        'background:rgba(255,255,255,0.95);padding:10px 16px;' +
                        'border:1px solid #999;border-radius:6px;' +
                        'font-size:16px;line-height:1.6;font-family:sans-serif;' +
                        'box-shadow:0 2px 12px rgba(0,0,0,0.2);max-width:420px;';
    var linkCN = cn.map(function (f) {
      var sel = (f.file === currentCN.file) ? ' ◀' : '';
      return '<a href="?cn=' + encodeURIComponent(f.stem) +
             (currentEN ? '&en=' + encodeURIComponent(currentEN.stem) : '') +
             '" style="color:#06c;text-decoration:none;margin:0 4px;">' +
             f.family + sel + '</a>';
    }).join(' | ');
    var linkEN = en.map(function (f) {
      var sel = (f.file === currentEN.file) ? ' ◀' : '';
      return '<a href="?cn=' + encodeURIComponent(currentCN.stem) +
             '&en=' + encodeURIComponent(f.stem) +
             '" style="color:#c25;text-decoration:none;margin:0 4px;">' +
             f.family + sel + '</a>';
    }).join(' | ');
    bar.innerHTML =
      '<div style="margin-bottom:4px"><b>中</b>: ' + linkCN + '</div>' +
      '<div><b>英</b>: ' + linkEN + '</div>';
    document.body.appendChild(bar);
  }

  /** 入口 */
  getManifest().then(function (manifest) {
    var cn = (manifest && manifest.cn) || [];
    var en = (manifest && manifest.en) || [];
    if (!cn.length && !en.length) {
      console.warn('[z-wanghong-ppt] no fonts found in manifest');
      return;
    }
    var sel = parseSelection();
    var pickedCN = pickOne(cn, sel.cn);
    var pickedEN = pickOne(en, sel.en);
    var basePath = resolveFontBase();
    var promises = [];
    if (pickedCN) promises.push(injectFontFace('cn', pickedCN, basePath));
    if (pickedEN) promises.push(injectFontFace('en', pickedEN, basePath));
    return Promise.all(promises).then(function () {
      // 字体都加载好后，应用到元素
      // 1. 设置 CSS 变量 --slide-font（让所有 var(--slide-font) 引用生效）
      if (pickedCN) {
        document.documentElement.style.setProperty('--slide-font', "'" + pickedCN.family + "'");
        applyFontFamily(pickedCN.family);
      }
      if (pickedEN) {
        // 英文字体优先应用于拉丁字符
        document.documentElement.style.setProperty('--font-en', "'" + pickedEN.family + "'");
        document.body.style.fontFamily =
          "'" + pickedEN.family + "', '" + (pickedCN ? pickedCN.family : 'sans-serif') + "', sans-serif";
      }
      renderSwitcher(cn, en, pickedCN, pickedEN, basePath);
      console.log('[z-wanghong-ppt] fonts loaded:',
                  pickedCN ? 'CN=' + pickedCN.family : '(none)',
                  pickedEN ? 'EN=' + pickedEN.family : '(none)');
    });
  }).catch(function (err) {
    console.error('[z-wanghong-ppt] font load error:', err);
  });
})();
