/* ============================================================
   审阅工具：文字编辑 + 评论模式
   独立 IIFE，不修改任何游戏逻辑；仅靠观察 DOM 并接管文字。
   ============================================================ */
(() => {
  "use strict";

  const STORE_KEY = "yuluo-bianjing-review-v1";
  const EDIT_SEL = "h1,h2,h3,h4,p,td,th,blockquote,span,b,strong,small,button,label,cite,li,em,i";
  const HUD_IDS = new Set(["place", "goal", "money", "hint", "book", "clues"]);
  const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "BR", "SPAN", "P", "SMALL", "BLOCKQUOTE", "DIV"]);

  /* ---------- 字符串指纹（稳定 key 用） ---------- */
  function hash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36).padStart(7, "0") + (h1 >>> 0).toString(36).padStart(7, "0");
  }

  /* ---------- 本地存储 ---------- */
  let textChanges = {}, comments = [], saveTimer;
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (stored.textChanges && typeof stored.textChanges === "object") textChanges = stored.textChanges;
    if (Array.isArray(stored.comments)) comments = stored.comments;
  } catch {}

  function snapshot() {
    return { version: 1, savedAt: Date.now(), textChanges, comments };
  }
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(snapshot()));
    } catch {}
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 300);
  }

  /* ---------- 构建 UI ---------- */
  const rvRoot = document.createElement("div");
  rvRoot.className = "rv-root in-game";
  rvRoot.innerHTML = `
    <div class="rv-bar">
      <button class="rv-bar-btn" id="rv-edit" type="button">✎ <span class="rv-edit-label">编辑文字</span></button>
      <button class="rv-bar-btn" id="rv-comment" type="button">💬 <span>评论</span><span class="rv-badge" hidden></span></button>
      <div class="rv-sep"></div>
      <button class="rv-bar-btn" id="rv-export" type="button">⇧ 导出</button>
      <button class="rv-bar-btn" id="rv-import" type="button">⇩ 合并</button>
    </div>
    <div class="rv-sheet" id="rv-sheet">
      <div class="rv-sheet-head">
        <h3 class="rv-sheet-title">评论与修改意见</h3>
        <button class="rv-close panel-close" id="rv-sheet-close" type="button" aria-label="关闭评论">×</button>
      </div>
      <div class="rv-ctx-line">当前位置：<b id="rv-ctx-name"></b></div>
      <div class="rv-tabs">
        <button class="rv-tab on" data-view="ctx" type="button">本处评论</button>
        <button class="rv-tab" data-view="all" type="button">全部评论</button>
      </div>
      <div class="rv-form-row">
        <label class="rv-form-label" for="rv-author">署名</label>
        <input class="rv-input" id="rv-author" placeholder="审阅者姓名">
      </div>
      <div class="rv-anchor" id="rv-anchor">
        <blockquote></blockquote>
        <button id="rv-clear-anchor" type="button">移除引用</button>
      </div>
      <div class="rv-form-row rv-form-top">
        <label class="rv-form-label" for="rv-text">意见</label>
        <textarea class="rv-textarea" id="rv-text" placeholder="写下对这里的意见…"></textarea>
      </div>
      <div class="rv-row-actions">
        <button class="rv-btn primary" id="rv-add" type="button">添加评论</button>
      </div>
      <div class="rv-list" id="rv-list"></div>
      <p class="rv-hint">修改与评论自动保存在当前浏览器；可导出 JSON 分享，他人用「合并」导入。</p>
    </div>
    <button class="rv-sel-btn" id="rv-sel-btn" type="button">评论所选文字</button>
    <div class="rv-toast" id="rv-toast"></div>
    <input type="file" id="rv-file" accept="application/json,.json" hidden>`;
  document.body.append(rvRoot);

  const $ = id => rvRoot.querySelector(id);
  const sheet = $("#rv-sheet"), listEl = $("#rv-list"), anchorBox = $("#rv-anchor");
  let editing = false, showAll = false, pendingAnchor = null, lastCtxKey = null;

  function toast(msg) {
    const t = $("#rv-toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2500);
  }

  /* ---------- 挂载位置（弹窗内 / 主界面内） ---------- */
  const bar = rvRoot.querySelector(".rv-bar");
  function remount() {
    const dlg = document.querySelector("dialog");
    const inDialog = !!(dlg && dlg.open);
    const target = inDialog ? dlg : document.getElementById("game");
    rvRoot.classList.toggle("in-dialog", inDialog);
    rvRoot.classList.toggle("in-game", !inDialog);
    if (rvRoot.parentElement !== target) target.append(rvRoot);
    positionBar();
  }

  /* 工具条定位：弹窗打开时贴在弹窗边缘外部（上方放不下就放下方） */
  function positionBar() {
    const dlg = document.querySelector("dialog");
    const br = bar.getBoundingClientRect();
    if (dlg?.open && dlg.classList.contains("speech")) {
      const game = document.getElementById("game").getBoundingClientRect();
      bar.style.top = (game.bottom - br.height - game.height * .022) + "px";
      bar.style.left = "50%";
      bar.style.bottom = "auto";
      bar.style.transform = "translateX(-50%)";
    } else if (dlg && dlg.open) {
      const r = dlg.getBoundingClientRect();
      const gap = 8;
      let top = r.top - br.height - gap;
      if (top < 8) top = r.bottom + gap;
      bar.style.top = top + "px";
      bar.style.left = (r.left + r.width / 2) + "px";
      bar.style.bottom = "auto";
      bar.style.right = "auto";
      bar.style.transform = "translateX(-50%)";
    } else {
      bar.style.top = "auto";
      bar.style.left = "50%";
      bar.style.bottom = "2.2%";
      bar.style.right = "auto";
      bar.style.transform = "translateX(-50%)";
    }
  }

  /* ---------- 意见框随内容自动增高 ---------- */
  const ta = $("#rv-text");
  function autoGrow() {
    ta.style.height = "auto";
    const max = parseFloat(getComputedStyle(ta).maxHeight);
    const h = ta.scrollHeight;
    if (h >= max) {
      ta.style.height = max + "px";
      ta.style.overflowY = "auto";
    } else {
      ta.style.height = h + "px";
      ta.style.overflowY = "hidden";
    }
  }
  ta.addEventListener("input", autoGrow);

  /* ---------- 当前上下文 ---------- */
  function dlgInfo(dlg) {
    const name = dlg.querySelector("#heading")?.textContent.trim() || "弹窗";
    return { root: dlg, name, key: "d|" + (dlg.className || "_") + "|" + hash(name) };
  }
  function getCtx() {
    const dlg = document.querySelector("dialog");
    if (dlg && dlg.open) return dlgInfo(dlg);
    const cover = document.getElementById("cover");
    if (!cover.hidden) return { root: cover, key: "cover", name: "封面" };
    const loc = Game.route[Game.state.location];
    return { root: document.getElementById("world"), key: "scene|" + loc, name: Game.scenes[loc].name };
  }

  /* ---------- 安全恢复（白名单标签，剥掉脚本/属性） ---------- */
  function applyValue(el, val) {
    if (!val || typeof val.html !== "string") return;
    const tpl = document.createElement("template");
    tpl.innerHTML = val.html;
    el.replaceChildren();
    function build(parent, node) {
      if (node.nodeType === Node.TEXT_NODE) { parent.append(node.textContent); return; }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const wrap = ALLOWED_TAGS.has(node.tagName) ? document.createElement(node.tagName) : null;
      if (wrap) parent.append(wrap);
      node.childNodes.forEach(ch => build(wrap || parent, ch));
    }
    tpl.content.childNodes.forEach(n => build(el, n));
  }

  /* ---------- 扫描并接管文字 ---------- */
  function wrapFragments(root, seq, rootKey) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || p.closest("script,style,.rv-root,[data-rv-key],[data-rv-ignore],.exit") || p.id === "help")
          return NodeFilter.FILTER_REJECT;
        return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const sp = document.createElement("span");
      sp.className = "rv-frag";
      const key = rootKey + "#" + (seq.value++) + "|" + hash(node.nodeValue);
      sp.dataset.rvKey = key;
      node.replaceWith(sp);
      sp.append(node);
      const saved = textChanges[key];
      if (saved) applyValue(sp, saved);
      if (editing) sp.setAttribute("contenteditable", "true");
    }
  }

  function scanRoot(root, rootKey) {
    const seq = { value: 0 };
    // 阶段 1：语义标签叶子
    for (const el of root.querySelectorAll(EDIT_SEL)) {
      if (el.closest(".rv-root,script,style,[data-rv-ignore]") || el.classList.contains("exit") ||
          el.id === "help" || el.classList.contains("corner") ||
          el.closest("[data-rv-key]") || el.querySelector(EDIT_SEL) ||
          el.querySelector("img,svg,video,canvas") || !el.textContent.trim()) continue;
      if (!el.dataset.rvKey) {
        const key = HUD_IDS.has(el.id) ?
          "h|" + el.id + "|" + hash(el.textContent) :
          rootKey + "#" + seq.value + "|" + hash(el.textContent);
        seq.value++;
        el.dataset.rvKey = key;
      }
      const key = el.dataset.rvKey, saved = textChanges[key];
      if (saved && document.activeElement !== el &&
          el.innerHTML !== saved.html) applyValue(el, saved);
      el.toggleAttribute("contenteditable", editing);
    }
    // 阶段 2：剩余游离文本（混合按钮、div 内文字等）
    wrapFragments(root, seq, rootKey);
  }

  function scanAll() {
    const dlg = document.querySelector("dialog");
    if (dlg) scanRoot(dlg, dlgInfo(dlg).key);
    scanRoot(document.getElementById("cover"), "c");
    scanRoot(document.getElementById("world"), "w");
  }

  /* ---------- 编辑模式 ---------- */
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle("rv-editing", on);
    $("#rv-edit").classList.toggle("on", on);
    $(".rv-edit-label").textContent = on ? "完成编辑" : "编辑文字";
    document.querySelectorAll("[data-rv-key]").forEach(el =>
      el.toggleAttribute("contenteditable", on));
  }
  $("#rv-edit").addEventListener("click", () => {
    setEditing(!editing);
    toast(editing ? "点击文字即可编辑，修改自动保存在本机" : "已退出编辑；可导出 JSON 分享");
  });

  // 编辑模式拦截游戏交互
  document.addEventListener("click", e => {
    if (editing && e.target.closest("#game") && !e.target.closest(".rv-root")) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  document.addEventListener("keydown", e => {
    if (!editing) return;
    const field = e.target.closest("[contenteditable][data-rv-key]");
    if (field) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        document.execCommand("bold");
        textChanges[field.dataset.rvKey] = { html: field.innerHTML };
        scheduleSave();
      }
      return;
    }
    if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  document.addEventListener("dragstart", e => {
    if (editing) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("paste", e => {
    if (!e.target.closest("[contenteditable][data-rv-key]")) return;
    e.preventDefault();
    document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
  });

  /* ---------- 文字修改自动保存（事件委托） ---------- */
  document.addEventListener("input", e => {
    const el = e.target.closest?.("[data-rv-key]");
    if (!el) return;
    textChanges[el.dataset.rvKey] = { html: el.innerHTML };
    scheduleSave();
  });

  /* ---------- 评论面板 ---------- */
  function openSheet(open) {
    sheet.classList.toggle("open", open);
    document.body.classList.toggle("rv-commenting", open);
    if (!open) {
      setSelButton(false);
      setAnchor(null);
    }
  }
  $("#rv-comment").addEventListener("click", () => {
    const open = !sheet.classList.contains("open");
    openSheet(open);
    if (open) renderComments();
  });
  $("#rv-sheet-close").addEventListener("click", () => openSheet(false));

  rvRoot.querySelectorAll(".rv-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      showAll = tab.dataset.view === "all";
      rvRoot.querySelectorAll(".rv-tab").forEach(t => t.classList.toggle("on", t === tab));
      renderComments();
    });
  });

  function setAnchor(anchor) {
    pendingAnchor = anchor;
    anchorBox.classList.toggle("open", !!anchor);
    anchorBox.querySelector("blockquote").textContent = anchor?.quote.trim() || "";
    $("#rv-text").placeholder = anchor ? "评论所选文字…" : "写下对这里的意见…";
  }
  $("#rv-clear-anchor").addEventListener("click", () => setAnchor(null));

  function renderComments() {
    const ctx = getCtx();
    $("#rv-ctx-name").textContent = ctx.name;
    listEl.replaceChildren();
    const items = showAll ? comments : comments.filter(c => c.ctx === ctx.key);
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "rv-empty";
      empty.textContent = showAll ? "还没有任何评论" : "这里还没有评论";
      listEl.append(empty);
    }
    for (const c of items) {
      // 用 div 而非 article：游戏 panels.css 对 article 有 min-height/border 全局样式
      const item = document.createElement("div");
      item.className = "rv-comment" + (c.resolved ? " resolved" : "");
      const meta = document.createElement("div");
      meta.className = "rv-comment-meta";
      const who = document.createElement("b");
      who.textContent = c.author || "审阅者";
      const when = document.createElement("span");
      when.textContent = new Date(c.time).toLocaleString("zh-CN") +
        (showAll ? " · " + (c.ctxName || "") : "");
      meta.append(who, when);
      const text = document.createElement("p");
      text.className = "rv-comment-text";
      text.textContent = c.text;
      const acts = document.createElement("div");
      acts.className = "rv-comment-acts";
      const resolve = document.createElement("button");
      resolve.className = "rv-mini-btn";
      resolve.type = "button";
      resolve.textContent = c.resolved ? "重新打开" : "标记已解决";
      resolve.addEventListener("click", () => {
        c.resolved = !c.resolved;
        scheduleSave();
        renderComments();
      });
      const del = document.createElement("button");
      del.className = "rv-mini-btn";
      del.type = "button";
      del.textContent = "删除";
      del.addEventListener("click", () => {
        comments = comments.filter(x => x.id !== c.id);
        scheduleSave();
        renderComments();
      });
      acts.append(resolve, del);
      // 顺序：署名时间 → 引用原文（若有）→ 意见正文 → 操作按钮
      item.append(meta);
      if (c.anchor?.quote && c.ctx === ctx.key) {
        const quote = document.createElement("button");
        quote.className = "rv-comment-quote";
        quote.type = "button";
        quote.title = "定位到原文";
        quote.textContent = c.anchor.quote.trim();
        quote.addEventListener("click", () => locate(c.anchor));
        item.append(quote);
      }
      item.append(text, acts);
      listEl.append(item);
    }
    const openN = comments.filter(c => !c.resolved).length;
    const badge = $(".rv-badge");
    badge.hidden = openN === 0;
    badge.textContent = openN;
  }

  $("#rv-add").addEventListener("click", () => {
    const t = $("#rv-text");
    const text = t.value.trim();
    if (!text) return;
    const ctx = getCtx();
    comments.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      ctx: ctx.key, ctxName: ctx.name,
      author: $("#rv-author").value.trim(),
      text, time: Date.now(), resolved: false,
      ...(pendingAnchor ? { anchor: pendingAnchor } : {})
    });
    t.value = "";
    autoGrow();
    setAnchor(null);
    save();
    renderComments();
  });

  /* ---------- 选中文字评论 ---------- */
  const selBtn = $("#rv-sel-btn");
  function setSelButton(show) {
    selBtn.classList.toggle("open", show);
  }
  function scopeTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || p.closest("script,style,.rv-root,.exit")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }
  function selectedAnchor() {
    const sel = getSelection(), ctx = getCtx(), root = ctx.root;
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
    let cursor = 0, start = null, quote = "";
    for (const node of scopeTextNodes(root)) {
      if (range.intersectsNode(node)) {
        const from = range.startContainer === node ? range.startOffset : 0;
        const to = range.endContainer === node ? range.endOffset : node.length;
        if (to > from) {
          start ??= cursor + from;
          quote += node.data.slice(from, to);
        }
      }
      cursor += node.length;
    }
    return quote.trim() ? { start, quote } : null;
  }

  document.addEventListener("selectionchange", () => {
    if (!sheet.classList.contains("open")) { setSelButton(false); return; }
    const sel = getSelection(), ctx = getCtx();
    const ok = sel && !sel.isCollapsed &&
      ctx.root.contains(sel.anchorNode) && ctx.root.contains(sel.focusNode) &&
      sel.toString().trim();
    if (ok) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      const hostRect = rvRoot.getBoundingClientRect();
      let left = rect.left - hostRect.left;
      const top = rect.bottom - hostRect.top + 6;
      selBtn.style.left = Math.max(0, Math.min(left, hostRect.width - 120)) + "px";
      selBtn.style.top = top + "px";
      setSelButton(true);
    } else setSelButton(false);
  });
  selBtn.addEventListener("mousedown", e => e.preventDefault());
  selBtn.addEventListener("click", () => {
    const anchor = selectedAnchor();
    if (!anchor) return;
    setAnchor(anchor);
    setSelButton(false);
    $("#rv-text").focus();
  });

  /* ---------- 引用定位 ---------- */
  function locate(anchor) {
    const ctx = getCtx(), root = ctx.root;
    const nodes = scopeTextNodes(root);
    const text = nodes.map(n => n.data).join("");
    let start = Number.isInteger(anchor.start) && anchor.start >= 0 ? anchor.start : -1;
    if (start < 0 || text.slice(start, start + anchor.quote.length) !== anchor.quote) {
      start = text.indexOf(anchor.quote);
      if (start < 0 || text.indexOf(anchor.quote, start + 1) >= 0) {
        toast("当前位置未能定位这段原文");
        return;
      }
    }
    const range = document.createRange();
    const end = start + anchor.quote.length;
    let cursor = 0;
    for (const node of nodes) {
      const next = cursor + node.length;
      if (cursor <= start && start < next) range.setStart(node, start - cursor);
      if (cursor < end && end <= next) { range.setEnd(node, end - cursor); break; }
      cursor = next;
    }
    if (globalThis.CSS?.highlights && typeof Highlight === "function") {
      CSS.highlights.set("rv-location", new Highlight(range));
    } else {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
  document.addEventListener("pointerdown", e => {
    if (e.target.closest(".rv-sheet")) return;
    globalThis.CSS?.highlights?.delete("rv-location");
  });

  /* ---------- 导出 / 合并 ---------- */
  function download(name, data, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  $("#rv-export").addEventListener("click", () => {
    save();
    download("雨落汴京-审阅数据.json", JSON.stringify(snapshot(), null, 2), "application/json");
  });
  $("#rv-import").addEventListener("click", () => $("#rv-file").click());
  $("#rv-file").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.comments) || !data.textChanges || typeof data.textChanges !== "object")
        throw Error("bad format");
      for (const c of data.comments) {
        if (c && typeof c.id === "string" && typeof c.text === "string" &&
            !comments.some(old => old.id === c.id)) comments.push(c);
      }
      Object.assign(textChanges, data.textChanges);
      save();
      scanAll();
      renderComments();
      toast("已合并评论与文字修改");
    } catch {
      toast("文件格式不正确");
    }
    e.target.value = "";
  });

  /* ---------- 观察游戏 DOM 变化 ---------- */
  let workTimer;
  function scheduleWork() {
    clearTimeout(workTimer);
    workTimer = setTimeout(() => {
      remount();
      scanAll();
      const ctx = getCtx();
      if (ctx.key !== lastCtxKey) {
        lastCtxKey = ctx.key;
        setSelButton(false);
        setAnchor(null);
        if (sheet.classList.contains("open")) renderComments();
      }
    }, 60);
  }
  const observer = new MutationObserver(scheduleWork);
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributeFilter: ["open", "hidden"]
  });

  /* 窗口尺寸变化时重新定位工具条 */
  window.addEventListener("resize", positionBar);

  /* ---------- 初始化 ---------- */
  remount();
  scanAll();
  autoGrow();
  lastCtxKey = getCtx().key;
  renderComments();
})();
