// Lessons In Industrial Instrumentation (VI) — Offline Highlight & Inline Note System
(function () {
  const HL_KEY = "liii_vi_highlights";
  const COLORS = [
    { id: "yellow", label: "Vàng" },
    { id: "green", label: "Xanh lá" },
    { id: "blue", label: "Xanh dương" },
    { id: "pink", label: "Hồng" },
  ];

  function loadHighlights() {
    try {
      const arr = JSON.parse(localStorage.getItem(HL_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function saveHighlights(arr) {
    try { localStorage.setItem(HL_KEY, JSON.stringify(arr)); } catch {}
    if (typeof window.LIII_updateStudyBadge === "function") window.LIII_updateStudyBadge();
  }
  function norm(s) {
    return typeof window.LIII_normalizeVi === "function"
      ? window.LIII_normalizeVi(s)
      : String(s || "").toLowerCase();
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }
  function rootPrefix() {
    return document.body.dataset.rootPrefix === "./" ? "" : "../";
  }

  function isContentUnit() {
    const uid = document.body.dataset.unitId || "";
    return uid && !["__home__", "search", "glossary", "roadmap", "labs"].includes(uid);
  }

  function getBlocks() {
    const root = document.querySelector(".reader-content");
    if (!root) return [];
    return Array.from(root.querySelectorAll("p, li, aside, h2, h3, h4, td, blockquote")).filter((el) => {
      if (el.closest(".sim-widget, .anim-player, .chapter-nav, pre")) return false;
      // Prefer innermost block element (skip wrapper <li> or <aside> containing <p>)
      if ((el.tagName === "LI" || el.tagName === "ASIDE" || el.tagName === "BLOCKQUOTE") && el.querySelector("p")) return false;
      return true;
    });
  }

  function getTextNodes(block) {
    const nodes = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest(".katex, script, style, .page-marker")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function getBlockPlainText(block) {
    return getTextNodes(block).map((n) => n.nodeValue).join("");
  }

  function nodeOffsetToBlockOffset(block, targetNode, targetOffset) {
    const nodes = getTextNodes(block);
    let acc = 0;
    for (const n of nodes) {
      if (n === targetNode) return acc + targetOffset;
      acc += n.nodeValue.length;
    }
    return -1;
  }

  function rangeToHighlightMeta(range) {
    if (!range || range.collapsed) return null;
    const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    if (!startEl || !startEl.closest(".reader-content")) return null;
    if (startEl.closest(".sim-widget, .anim-player, .chapter-nav, pre, .katex, #hlPopover, .study-drawer")) return null;

    const blocks = getBlocks();
    let block = null;
    let blockIdx = -1;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].contains(range.startContainer) && blocks[i].contains(range.endContainer)) {
        block = blocks[i];
        blockIdx = i;
        break;
      }
    }
    if (!block) {
      // Fallback: anchor to start block if selection crosses slightly
      for (let i = 0; i < blocks.length; i++) {
        if (blocks[i].contains(range.startContainer)) {
          block = blocks[i];
          blockIdx = i;
          break;
        }
      }
    }
    if (!block) return null;

    const startOffset = nodeOffsetToBlockOffset(block, range.startContainer, range.startOffset);
    let endOffset = blocks[blockIdx].contains(range.endContainer)
      ? nodeOffsetToBlockOffset(block, range.endContainer, range.endOffset)
      : getBlockPlainText(block).length;
    if (startOffset < 0 || endOffset <= startOffset) return null;

    const plain = getBlockPlainText(block);
    const quote = plain.slice(startOffset, endOffset).trim();
    if (quote.length < 2) return null;

    // Trim leading/trailing whitespace from offsets
    const rawSlice = plain.slice(startOffset, endOffset);
    const lead = rawSlice.length - rawSlice.trimStart().length;
    const trail = rawSlice.length - rawSlice.trimEnd().length;
    const finalStart = startOffset + lead;
    const finalEnd = endOffset - trail;

    // Nearest heading & page marker
    const rect = range.getBoundingClientRect();
    const absY = rect.top + window.scrollY + 20;
    let heading = { id: "", text: "" };
    document.querySelectorAll(".reader-content h2[id], .reader-content h3[id]").forEach((h) => {
      if (h.getBoundingClientRect().top + window.scrollY <= absY) {
        heading = { id: h.id, text: h.textContent.trim().slice(0, 70) };
      }
    });
    let page = "";
    document.querySelectorAll(".page-marker").forEach((pm) => {
      if (pm.getBoundingClientRect().top + window.scrollY <= absY) {
        page = pm.id.replace(/^p/, "");
      }
    });

    return {
      uid: document.body.dataset.unitId || "",
      file: document.body.dataset.unitFile || "",
      title: document.body.dataset.unitTitle || "",
      page,
      section: heading.text,
      anchor: heading.id,
      blockIdx,
      startOffset: finalStart,
      endOffset: finalEnd,
      quote: plain.slice(finalStart, finalEnd),
    };
  }

  function unwrapAllHighlights() {
    document.querySelectorAll("mark.user-hl").forEach((mk) => {
      const parent = mk.parentNode;
      if (!parent) return;
      while (mk.firstChild) parent.insertBefore(mk.firstChild, mk);
      parent.removeChild(mk);
      parent.normalize();
    });
  }

  function wrapBlockRange(block, startOffset, endOffset, hl) {
    const nodes = getTextNodes(block);
    let acc = 0;
    const slices = [];
    for (const n of nodes) {
      const nStart = acc;
      const nEnd = acc + n.nodeValue.length;
      if (nEnd > startOffset && nStart < endOffset) {
        const s = Math.max(0, startOffset - nStart);
        const e = Math.min(n.nodeValue.length, endOffset - nStart);
        if (e > s) slices.push({ node: n, s, e });
      }
      acc = nEnd;
    }
    if (!slices.length) return false;
    // Wrap in reverse order to avoid mutating earlier node offsets
    for (let i = slices.length - 1; i >= 0; i--) {
      const { node, s, e } = slices[i];
      let target = node;
      if (e < target.nodeValue.length) target.splitText(e);
      if (s > 0) target = target.splitText(s);
      const mark = document.createElement("mark");
      const hasNote = Boolean(hl.note && hl.note.trim());
      mark.className = "user-hl hl-" + (hl.color || "yellow") + (hasNote && i === slices.length - 1 ? " has-note" : "");
      mark.dataset.hlId = hl.id;
      if (hasNote) mark.title = "Ghi chú: " + hl.note.trim();
      target.parentNode.insertBefore(mark, target);
      mark.appendChild(target);
    }
    return true;
  }

  function applyUnitHighlights() {
    if (!isContentUnit()) return;
    unwrapAllHighlights();
    const uid = document.body.dataset.unitId || "";
    const blocks = getBlocks();
    const list = loadHighlights().filter((h) => h.uid === uid);
    for (const hl of list) {
      let block = blocks[hl.blockIdx];
      let s = hl.startOffset;
      let e = hl.endOffset;
      let ok = false;
      if (block) {
        const plain = getBlockPlainText(block);
        if (plain.slice(s, e) === hl.quote) {
          ok = wrapBlockRange(block, s, e, hl);
        } else {
          const found = plain.indexOf(hl.quote);
          if (found !== -1) ok = wrapBlockRange(block, found, found + hl.quote.length, hl);
        }
      }
      if (!ok) {
        for (let i = 0; i < blocks.length; i++) {
          const plain = getBlockPlainText(blocks[i]);
          const found = plain.indexOf(hl.quote);
          if (found !== -1) {
            wrapBlockRange(blocks[i], found, found + hl.quote.length, hl);
            break;
          }
        }
      }
    }
  }

  // Floating Popover (Create & Edit modes)
  let popover = null;
  let pendingMeta = null;
  let editingId = null;
  let noteOpen = false;
  let selectedColor = "yellow";

  function ensurePopover() {
    if (popover) return popover;
    popover = document.createElement("div");
    popover.id = "hlPopover";
    popover.className = "hl-popover";
    document.body.appendChild(popover);
    return popover;
  }

  function hidePopover() {
    if (popover) popover.classList.remove("open");
    pendingMeta = null;
    editingId = null;
    noteOpen = false;
  }

  function positionPopover(rect) {
    const pop = ensurePopover();
    pop.style.left = "0px";
    pop.style.top = "0px";
    pop.classList.add("open");
    const pw = pop.offsetWidth || 260;
    const ph = pop.offsetHeight || 44;
    let left = rect.left + window.scrollX + rect.width / 2 - pw / 2;
    let top = rect.top + window.scrollY - ph - 10;
    left = Math.max(10, Math.min(window.scrollX + window.innerWidth - pw - 10, left));
    if (top < window.scrollY + 62) top = rect.bottom + window.scrollY + 10;
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function renderPopoverContent(rect, existing) {
    const pop = ensurePopover();
    const curColor = existing ? (existing.color || "yellow") : selectedColor;
    const dots = COLORS.map((c) => {
      const act = curColor === c.id ? " active" : "";
      return `<button type="button" class="hl-color-dot dot-${c.id}${act}" data-color="${c.id}" title="Tô màu ${c.label}"></button>`;
    }).join("");

    let html = `<div class="hl-pop-row">${dots}`;
    if (existing) {
      html += `<button type="button" class="btn hl-pop-btn" id="hlPopNote">${noteOpen ? "Ẩn" : "📝 Ghi chú"}</button>`;
      html += `<button type="button" class="btn hl-pop-btn hl-pop-del" id="hlPopDel" title="Xóa highlight">🗑</button>`;
    } else {
      html += `<button type="button" class="btn hl-pop-btn" id="hlPopNote">📝 Ghi chú</button>`;
    }
    html += `</div>`;

    if (noteOpen) {
      const val = existing ? (existing.note || "") : "";
      html += `<div class="hl-note-editor">`;
      html += `<textarea class="hl-textarea" id="hlNoteText" rows="3" placeholder="Nhập ghi chú cá nhân cho đoạn này…">${esc(val)}</textarea>`;
      html += `<div class="hl-note-actions"><button type="button" class="btn" id="hlNoteCancel">Hủy</button><button type="button" class="btn btn-primary" id="hlNoteSave">Lưu</button></div>`;
      html += `</div>`;
    }
    pop.innerHTML = html;

    pop.querySelectorAll(".hl-color-dot").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const col = btn.dataset.color;
        if (existing) {
          const all = loadHighlights();
          const item = all.find((x) => x.id === existing.id);
          if (item) {
            item.color = col;
            saveHighlights(all);
            applyUnitHighlights();
            renderDrawerList();
          }
          if (!noteOpen) hidePopover();
          else renderPopoverContent(rect, item || existing);
        } else {
          selectedColor = col;
          if (!noteOpen) {
            commitNewHighlight(col, "");
          } else {
            renderPopoverContent(rect, null);
          }
        }
      });
    });

    pop.querySelector("#hlPopNote")?.addEventListener("click", (e) => {
      e.stopPropagation();
      noteOpen = !noteOpen;
      renderPopoverContent(rect, existing);
      if (noteOpen) pop.querySelector("#hlNoteText")?.focus();
    });

    pop.querySelector("#hlPopDel")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!existing) return;
      const next = loadHighlights().filter((x) => x.id !== existing.id);
      saveHighlights(next);
      applyUnitHighlights();
      renderDrawerList();
      hidePopover();
    });

    pop.querySelector("#hlNoteCancel")?.addEventListener("click", (e) => {
      e.stopPropagation();
      hidePopover();
    });

    pop.querySelector("#hlNoteSave")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const text = (pop.querySelector("#hlNoteText")?.value || "").trim();
      if (existing) {
        const all = loadHighlights();
        const item = all.find((x) => x.id === existing.id);
        if (item) {
          item.note = text;
          item.color = selectedColor || item.color;
          saveHighlights(all);
          applyUnitHighlights();
          renderDrawerList();
        }
        hidePopover();
      } else {
        commitNewHighlight(selectedColor, text);
      }
    });

    positionPopover(rect);
  }

  function commitNewHighlight(color, note) {
    if (!pendingMeta) return;
    const all = loadHighlights();
    const hl = Object.assign({}, pendingMeta, {
      id: "hl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      color: color || "yellow",
      note: (note || "").trim(),
      ts: Date.now(),
    });
    all.push(hl);
    saveHighlights(all);
    window.getSelection()?.removeAllRanges();
    applyUnitHighlights();
    renderDrawerList();
    hidePopover();
  }

  // Drawer List + Filter + Search + Markdown Export
  function renderDrawerList() {
    const listEl = document.getElementById("hlList");
    if (!listEl) return;
    const scope = document.getElementById("hlScopeSel")?.value || "all";
    const q = norm(document.getElementById("hlSearchInput")?.value || "").trim();
    const uid = document.body.dataset.unitId || "";
    const all = loadHighlights();
    const filtered = all.filter((h) => {
      if (scope === "current" && isContentUnit() && h.uid !== uid) return false;
      if (q && !norm((h.quote || "") + " " + (h.note || "") + " " + (h.title || "")).includes(q)) return false;
      return true;
    }).slice().reverse();

    if (!filtered.length) {
      listEl.innerHTML = '<li style="font-size:0.82rem;color:var(--text-muted);">Chưa có highlight hoặc ghi chú nào. Bôi đen đoạn văn bất kỳ trong chương để đánh dấu!</li>';
      return;
    }
    const pfx = rootPrefix();
    listEl.innerHTML = filtered.map((h) => {
      const href = `${pfx}chapters/${encodeURIComponent(h.file)}?hl=${encodeURIComponent(h.id)}`;
      const meta = [h.title, h.page ? "Trang " + h.page : ""].filter(Boolean).join(" · ");
      const quoteShort = h.quote.length > 130 ? h.quote.slice(0, 130) + "…" : h.quote;
      const noteHtml = h.note ? `<div class="bm-note">📝 ${esc(h.note)}</div>` : "";
      return (
        `<li class="bm-item hl-item hl-border-${esc(h.color || "yellow")}">` +
        `  <div style="flex:1;min-width:0;">` +
        `    <a href="${href}">“${esc(quoteShort)}”</a>` +
        `    <div class="bm-meta">${esc(meta)}</div>${noteHtml}` +
        `  </div>` +
        `  <button class="bm-del hl-list-del" type="button" data-id="${esc(h.id)}" title="Xóa highlight">×</button>` +
        `</li>`
      );
    }).join("");

    listEl.querySelectorAll(".hl-list-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        saveHighlights(loadHighlights().filter((x) => x.id !== id));
        applyUnitHighlights();
        renderDrawerList();
      });
    });
  }

  function exportMarkdown() {
    const all = loadHighlights();
    if (!all.length) {
      alert("Chưa có highlight hay ghi chú nào để xuất.");
      return;
    }
    const groups = new Map();
    for (const h of all) {
      const key = h.uid || h.title || "Khác";
      if (!groups.has(key)) groups.set(key, { title: h.title || key, items: [] });
      groups.get(key).items.push(h);
    }
    let md = "# Ghi chú & Highlight — Bài học về Đo lường & Điều khiển Công nghiệp\n\n";
    md += `> Xuất lúc: ${new Date().toLocaleString("vi-VN")} · Tổng cộng: **${all.length}** mục\n\n`;
    for (const grp of groups.values()) {
      md += `## ${grp.title}\n\n`;
      for (const h of grp.items) {
        const pg = h.page ? ` *(Trang ${h.page})*` : "";
        const col = h.color ? `[${h.color.toUpperCase()}] ` : "";
        md += `- ${col}> ${h.quote.replace(/\n+/g, " ")}${pg}\n`;
        if (h.note) md += `  - **Ghi chú:** ${h.note.replace(/\n+/g, "\n    ")}\n`;
      }
      md += "\n";
    }
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Lessons_In_Industrial_Instrumentation_Notes.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function focusHighlightFromUrl() {
    const id = new URLSearchParams(window.location.search).get("hl");
    if (!id) return;
    const mark = document.querySelector(`mark.user-hl[data-hl-id="${CSS.escape ? CSS.escape(id) : id}"]`);
    if (!mark) return;
    mark.scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelectorAll(`mark.user-hl[data-hl-id="${CSS.escape ? CSS.escape(id) : id}"]`).forEach((m) => {
      m.classList.add("hl-pulse");
      setTimeout(() => m.classList.remove("hl-pulse"), 2200);
    });
  }

  function initEvents() {
    // Text selection popover
    document.addEventListener("mouseup", (e) => {
      if (!isContentUnit()) return;
      if (e.target && e.target.closest && e.target.closest("#hlPopover, .study-drawer, .topbar, .sidebar, .sim-widget, .anim-player")) return;
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const meta = rangeToHighlightMeta(range);
        if (!meta) return;
        pendingMeta = meta;
        editingId = null;
        noteOpen = false;
        selectedColor = "yellow";
        renderPopoverContent(range.getBoundingClientRect(), null);
      }, 15);
    });

    // Click existing highlight to edit/delete
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (target && target.closest && target.closest("#hlPopover")) return;
      const mark = target && target.closest ? target.closest("mark.user-hl") : null;
      if (mark && mark.dataset.hlId) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return; // user is dragging a new selection
        const existing = loadHighlights().find((x) => x.id === mark.dataset.hlId);
        if (!existing) return;
        editingId = existing.id;
        pendingMeta = null;
        selectedColor = existing.color || "yellow";
        noteOpen = Boolean(existing.note && existing.note.trim());
        renderPopoverContent(mark.getBoundingClientRect(), existing);
        return;
      }
      if (popover && popover.classList.contains("open")) {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) hidePopover();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hidePopover();
    });
    window.addEventListener("liii-pane-scroll", () => {
      if (popover && popover.classList.contains("open") && !noteOpen) hidePopover();
    });

    document.getElementById("hlScopeSel")?.addEventListener("change", renderDrawerList);
    document.getElementById("hlSearchInput")?.addEventListener("input", renderDrawerList);
    document.getElementById("btnExportMd")?.addEventListener("click", exportMarkdown);
  }

  window.LIII_refreshHighlightsUI = function () {
    applyUnitHighlights();
    renderDrawerList();
    if (typeof window.LIII_updateStudyBadge === "function") window.LIII_updateStudyBadge();
  };

  document.addEventListener("DOMContentLoaded", () => {
    const scopeSel = document.getElementById("hlScopeSel");
    if (scopeSel && !isContentUnit()) {
      scopeSel.value = "all";
      const curOpt = scopeSel.querySelector('option[value="current"]');
      if (curOpt) curOpt.disabled = true;
    }
    initEvents();
    // Wait briefly so KaTeX finishes replacing math nodes before applying text offsets
    setTimeout(() => {
      applyUnitHighlights();
      renderDrawerList();
      focusHighlightFromUrl();
    }, 80);
  });
})();
