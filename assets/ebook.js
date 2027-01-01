// Lessons In Industrial Instrumentation (VI) — Reader Interactions & Study Utilities
(function () {
  const THEME_KEY = "liii_vi_theme";
  const FONT_KEY = "liii_vi_font";
  const KW_KEY = "liii_vi_kw";
  const SIDEBAR_KEY = "liii_vi_sidebar";
  const LAST_READ_KEY = "liii_vi_last_read";
  const DONE_UNITS_KEY = "liii_vi_done_units";
  const BOOKMARKS_KEY = "liii_vi_bookmarks";

  const themes = ["light", "sepia", "dark"];

  // Vietnamese diacritic folding for accent-insensitive search
  function normalizeVi(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "d");
  }
  window.LIII_normalizeVi = normalizeVi;

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch {
      return fallback;
    }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function rootPrefix() {
    return document.body.dataset.rootPrefix === "./" ? "" : "../";
  }

  function applyTheme(t) {
    document.body.classList.remove("theme-sepia", "theme-dark");
    if (t === "sepia") document.body.classList.add("theme-sepia");
    if (t === "dark") document.body.classList.add("theme-dark");
    const btn = document.getElementById("btnTheme");
    if (btn) btn.textContent = t === "light" ? "☀ Sáng" : t === "sepia" ? "📜 Sepia" : "🌙 Tối";
    localStorage.setItem(THEME_KEY, t);
    window.dispatchEvent(new Event("liii-theme-change"));
  }

  function applyFont(px) {
    const clamped = Math.max(13, Math.min(24, px));
    document.documentElement.style.setProperty("--font-size", clamped + "px");
    localStorage.setItem(FONT_KEY, String(clamped));
  }

  function applyKw(on) {
    document.body.classList.toggle("highlight-kw", !!on);
    const btn = document.getElementById("btnKw");
    if (btn) btn.classList.toggle("active", !!on);
    localStorage.setItem(KW_KEY, on ? "1" : "0");
  }

  function annotateKeywords() {
    const container = document.querySelector(".reader-content");
    if (!container || ["search", "glossary", "roadmap", "labs"].includes(document.body.dataset.unitId || "")) return;
    const kwRegex = /\(([A-Za-z][A-Za-z0-9\s\-/,.&]{1,68})\)/g;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest(".katex, pre, code, .anim-player, figcaption, .page-marker, table, .sim-widget")) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.includes("(")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue;
      if (text.includes("\\(") || text.includes("\\[")) continue;
      if (!kwRegex.test(text)) continue;
      kwRegex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = kwRegex.exec(text)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const span = document.createElement("span");
        span.className = "en-kw";
        span.textContent = m[0];
        frag.appendChild(span);
        last = kwRegex.lastIndex;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    }
  }

  function getNearestAnchorAndPage() {
    const threshold = window.scrollY + 130;
    let nearestHeading = { id: "", text: "" };
    document.querySelectorAll(".reader-content h2[id], .reader-content h3[id]").forEach((h) => {
      const top = h.getBoundingClientRect().top + window.scrollY;
      if (top <= threshold) {
        nearestHeading = { id: h.id, text: h.textContent.trim().slice(0, 70) };
      }
    });
    let nearestPage = "";
    document.querySelectorAll(".page-marker").forEach((pm) => {
      const top = pm.getBoundingClientRect().top + window.scrollY;
      if (top <= threshold) nearestPage = pm.id.replace(/^p/, "");
    });
    return { heading: nearestHeading, page: nearestPage };
  }

  function initReadingTracker() {
    const uid = document.body.dataset.unitId || "";
    const file = document.body.dataset.unitFile || "";
    const title = document.body.dataset.unitTitle || "";
    const isContentUnit = uid && !["__home__", "search", "glossary", "roadmap", "labs"].includes(uid);

    // Populate resume banner on home page
    const resumeBanner = document.getElementById("resumeBanner");
    if (resumeBanner) {
      const last = loadJson(LAST_READ_KEY, null);
      if (last && last.file && last.title) {
        const pgLabel = last.page ? ` — Trang ${last.page}` : "";
        const secLabel = last.section ? ` · ${last.section}` : "";
        resumeBanner.innerHTML =
          `<div><strong>📖 Tiếp tục đọc:</strong> ${escapeHtml(last.title)}${escapeHtml(pgLabel)}${escapeHtml(secLabel)}</div>` +
          `<a class="btn btn-primary" href="chapters/${encodeURIComponent(last.file)}?resume=1">Mở lại đúng vị trí →</a>`;
        resumeBanner.classList.add("visible");
      }
    }

    if (!isContentUnit) return;

    // Restore scroll position if requested
    const params = new URLSearchParams(window.location.search);
    if (params.get("scroll")) {
      const y = parseInt(params.get("scroll"), 10);
      if (!isNaN(y) && y > 0) setTimeout(() => window.scrollTo({ top: y, behavior: "smooth" }), 220);
    } else if (params.get("resume") === "1") {
      const last = loadJson(LAST_READ_KEY, null);
      if (last && last.uid === uid && last.scrollY > 0) {
        setTimeout(() => window.scrollTo({ top: last.scrollY, behavior: "smooth" }), 250);
      }
    }

    // Save reading position on scroll (throttled)
    let timer = null;
    function savePos() {
      const info = getNearestAnchorAndPage();
      saveJson(LAST_READ_KEY, {
        uid,
        file,
        title,
        scrollY: Math.round(window.scrollY),
        page: info.page,
        section: info.heading.text,
        anchor: info.heading.id,
        ts: Date.now(),
      });
    }
    window.addEventListener("scroll", () => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; savePos(); }, 700);
    }, { passive: true });
    window.addEventListener("liii-pane-scroll", () => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; savePos(); }, 700);
    });
    savePos();
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function initDoneUnits() {
    const uid = document.body.dataset.unitId || "";
    const totalStudyable = document.querySelectorAll(".unit-card[data-unit-id]").length || 43;

    function renderDoneUI() {
      const doneList = loadJson(DONE_UNITS_KEY, []);
      const doneSet = new Set(Array.isArray(doneList) ? doneList : []);

      // Update chapter button
      const btn = document.getElementById("btnMarkDone");
      if (btn && uid) {
        const isDone = doneSet.has(uid);
        btn.textContent = isDone ? "✅ Đã học xong" : "☐ Đánh dấu đã học xong";
        btn.classList.toggle("btn-done-active", isDone);
      }

      // Update sidebar badges
      document.querySelectorAll(".toc-unit[data-unit-id]").forEach((li) => {
        const id = li.dataset.unitId;
        const studied = doneSet.has(id);
        li.classList.toggle("studied", studied);
        const badge = li.querySelector(".toc-badge");
        if (badge) {
          if (studied) {
            badge.textContent = "Đã học";
            badge.className = "toc-badge studied-pill";
          } else {
            badge.textContent = "✓";
            badge.className = "toc-badge done";
          }
        }
      });

      // Update home cards & progress bar
      document.querySelectorAll(".unit-card[data-unit-id]").forEach((card) => {
        const id = card.dataset.unitId;
        const studied = doneSet.has(id);
        card.classList.toggle("studied", studied);
        const badge = card.querySelector(".toc-badge");
        if (badge) {
          badge.textContent = studied ? "Đã học" : "Hoàn tất";
          badge.className = "toc-badge " + (studied ? "studied-pill" : "done");
        }
      });
      const studiedText = document.getElementById("studiedCountText");
      const studiedBar = document.getElementById("studyProgressFill");
      if (studiedText) {
        const cnt = doneSet.size;
        const pct = totalStudyable ? (cnt / totalStudyable * 100).toFixed(1) : "0.0";
        studiedText.textContent = `Tiến độ tự học: ${cnt}/${totalStudyable} phần (${pct}%)`;
        if (studiedBar) studiedBar.style.width = pct + "%";
      }
    }

    const btn = document.getElementById("btnMarkDone");
    if (btn && uid) {
      btn.addEventListener("click", () => {
        const doneList = loadJson(DONE_UNITS_KEY, []);
        const doneSet = new Set(Array.isArray(doneList) ? doneList : []);
        if (doneSet.has(uid)) doneSet.delete(uid);
        else doneSet.add(uid);
        saveJson(DONE_UNITS_KEY, Array.from(doneSet));
        renderDoneUI();
      });
    }
    window.LIII_refreshDoneUI = renderDoneUI;
    renderDoneUI();
  }

  function initBookmarksDrawer() {
    const btnOpen = document.getElementById("btnBookmarks");
    const btnClose = document.getElementById("btnCloseDrawer");
    const drawer = document.getElementById("studyDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const btnAdd = document.getElementById("btnAddBookmark");
    const listEl = document.getElementById("bmList");
    const badge = document.getElementById("bmBadge");
    const btnExport = document.getElementById("btnExportStudy");
    const inpImport = document.getElementById("inpImportStudy");
    const uid = document.body.dataset.unitId || "";
    const file = document.body.dataset.unitFile || "";
    const title = document.body.dataset.unitTitle || "";
    const isContentUnit = uid && !["__home__", "search", "glossary", "roadmap", "labs"].includes(uid);

    if (btnAdd && !isContentUnit) btnAdd.style.display = "none";

    function updateStudyBadge() {
      const bms = loadJson(BOOKMARKS_KEY, []);
      const hls = loadJson("liii_vi_highlights", []);
      if (badge) badge.textContent = String((Array.isArray(bms) ? bms.length : 0) + (Array.isArray(hls) ? hls.length : 0));
    }
    window.LIII_updateStudyBadge = updateStudyBadge;

    function renderBookmarks() {
      const bms = loadJson(BOOKMARKS_KEY, []);
      updateStudyBadge();
      if (!listEl) return;
      if (!bms.length) {
        listEl.innerHTML = '<li style="font-size:0.84rem;color:var(--text-muted);">Chưa có đánh dấu nào. Mở một chương bất kỳ và bấm "+ Lưu vị trí hiện tại".</li>';
        return;
      }
      const pfx = rootPrefix();
      listEl.innerHTML = bms
        .slice()
        .reverse()
        .map((bm, revIdx) => {
          const origIdx = bms.length - 1 - revIdx;
          const hash = bm.anchor ? `#${encodeURIComponent(bm.anchor)}` : "";
          const href = `${pfx}chapters/${encodeURIComponent(bm.file)}?scroll=${bm.scrollY || 0}${hash}`;
          const pg = bm.page ? `Trang ${bm.page}` : "";
          const sec = bm.section ? bm.section : "";
          const meta = [pg, sec].filter(Boolean).join(" · ");
          const noteHtml = bm.note ? `<div class="bm-note">📝 ${escapeHtml(bm.note)}</div>` : "";
          return (
            `<li class="bm-item">` +
            `  <div style="flex:1;min-width:0;">` +
            `    <a href="${href}">${escapeHtml(bm.title)}</a>` +
            `    <div class="bm-meta">${escapeHtml(meta)}</div>${noteHtml}` +
            `  </div>` +
            `  <button class="bm-del" type="button" data-idx="${origIdx}" title="Xóa bookmark">×</button>` +
            `</li>`
          );
        })
        .join("");
      listEl.querySelectorAll(".bm-del").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = parseInt(b.dataset.idx, 10);
          const arr = loadJson(BOOKMARKS_KEY, []);
          arr.splice(idx, 1);
          saveJson(BOOKMARKS_KEY, arr);
          renderBookmarks();
        });
      });
    }

    function openDrawer() {
      drawer?.classList.add("open");
      backdrop?.classList.add("open");
      renderBookmarks();
    }
    function closeDrawer() {
      drawer?.classList.remove("open");
      backdrop?.classList.remove("open");
    }

    btnOpen?.addEventListener("click", () => (drawer?.classList.contains("open") ? closeDrawer() : openDrawer()));
    btnClose?.addEventListener("click", closeDrawer);
    backdrop?.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

    btnAdd?.addEventListener("click", () => {
      if (!isContentUnit) return;
      const info = getNearestAnchorAndPage();
      const note = window.prompt("Ghi chú ngắn cho vị trí này (có thể bỏ trống):", "");
      if (note === null) return;
      const bms = loadJson(BOOKMARKS_KEY, []);
      bms.push({
        uid,
        file,
        title,
        scrollY: Math.round(window.scrollY),
        page: info.page,
        section: info.heading.text,
        anchor: info.heading.id,
        note: note.trim(),
        ts: Date.now(),
      });
      saveJson(BOOKMARKS_KEY, bms);
      renderBookmarks();
    });

    btnExport?.addEventListener("click", () => {
      const payload = {
        app: "Lessons_In_Industrial_Instrumentation_VI",
        exportedAt: new Date().toISOString(),
        lastRead: loadJson(LAST_READ_KEY, null),
        doneUnits: loadJson(DONE_UNITS_KEY, []),
        bookmarks: loadJson(BOOKMARKS_KEY, []),
        highlights: loadJson("liii_vi_highlights", []),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "liii_vi_study_progress.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    inpImport?.addEventListener("change", () => {
      const f = inpImport.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || "{}"));
          if (data.lastRead) saveJson(LAST_READ_KEY, data.lastRead);
          if (Array.isArray(data.doneUnits)) saveJson(DONE_UNITS_KEY, data.doneUnits);
          if (Array.isArray(data.bookmarks)) saveJson(BOOKMARKS_KEY, data.bookmarks);
          if (Array.isArray(data.highlights)) saveJson("liii_vi_highlights", data.highlights);
          renderBookmarks();
          if (typeof window.LIII_refreshDoneUI === "function") window.LIII_refreshDoneUI();
          if (typeof window.LIII_refreshHighlightsUI === "function") window.LIII_refreshHighlightsUI();
          alert("Đã nhập dữ liệu tiến độ học tập thành công!");
        } catch {
          alert("File JSON không hợp lệ.");
        }
      };
      reader.readAsText(f);
      inpImport.value = "";
    });

    renderBookmarks();
  }

  function initTopSearch() {
    const form = document.getElementById("topSearchForm");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("topSearchInput");
      const q = (inp?.value || "").trim();
      const pfx = rootPrefix();
      window.location.href = `${pfx}chapters/search.html${q ? "?q=" + encodeURIComponent(q) : ""}`;
    });
  }

  function initLightbox() {
    let lb = document.getElementById("lightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "lightbox";
      lb.className = "lightbox";
      lb.innerHTML = '<img alt="Zoomed figure" />';
      document.body.appendChild(lb);
    }
    const lbImg = lb.querySelector("img");
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (target && target.matches(".ebook-figure img, .anim-stage img")) {
        lbImg.src = target.src;
        lb.classList.add("open");
      } else if (target === lb || target === lbImg) {
        lb.classList.remove("open");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lb.classList.remove("open");
    });
  }

  function initSidebar() {
    const btn = document.getElementById("btnSidebar");
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved === "collapsed") document.body.classList.add("sidebar-collapsed");
    if (btn) {
      btn.addEventListener("click", () => {
        if (window.innerWidth <= 900) {
          document.body.classList.toggle("sidebar-open-mobile");
        } else {
          document.body.classList.toggle("sidebar-collapsed");
          localStorage.setItem(SIDEBAR_KEY, document.body.classList.contains("sidebar-collapsed") ? "collapsed" : "open");
        }
      });
    }
    const search = document.getElementById("tocSearch");
    if (search) {
      search.addEventListener("input", () => {
        const q = normalizeVi(search.value.trim());
        document.querySelectorAll(".toc-unit").forEach((unitEl) => {
          const text = normalizeVi(unitEl.textContent);
          unitEl.style.display = !q || text.includes(q) ? "" : "none";
        });
      });
    }
    const active = document.querySelector(".toc-unit.active");
    if (active) active.scrollIntoView({ block: "center" });
  }

  function initPageJump() {
    const form = document.getElementById("pageJumpForm");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("pageJumpInput");
      const val = parseInt(input.value, 10);
      if (isNaN(val) || !window.LIII_PAGE_MAP) return;
      const target = window.LIII_PAGE_MAP[String(val)];
      if (!target) {
        alert("Không tìm thấy trang sách " + val + " (phạm vi hợp lệ: 1–3284).");
        return;
      }
      window.location.href = rootPrefix() + target;
    });
  }

  function initAnimPlayers() {
    document.querySelectorAll(".anim-player").forEach((player) => {
      const framesAttr = player.getAttribute("data-frames");
      if (!framesAttr) return;
      let frames;
      try { frames = JSON.parse(framesAttr); } catch { return; }
      if (!frames.length) return;
      const img = player.querySelector(".anim-stage img");
      const btnPlay = player.querySelector(".anim-play");
      const btnPrev = player.querySelector(".anim-prev");
      const btnNext = player.querySelector(".anim-next");
      const slider = player.querySelector(".anim-scrubber");
      const fpsSlider = player.querySelector(".anim-fps");
      const label = player.querySelector(".anim-meta");
      let idx = 0;
      let timer = null;

      function show(i) {
        idx = ((i % frames.length) + frames.length) % frames.length;
        img.src = frames[idx];
        slider.value = String(idx);
        label.textContent = "Khung " + (idx + 1) + " / " + frames.length + " (" + fpsSlider.value + " FPS)";
      }
      function stop() {
        if (timer) { clearInterval(timer); timer = null; }
        btnPlay.textContent = "▶ Phát";
      }
      function start() {
        stop();
        const ms = Math.max(40, Math.round(1000 / Math.max(1, parseInt(fpsSlider.value, 10))));
        timer = setInterval(() => show(idx + 1), ms);
        btnPlay.textContent = "⏸ Tạm dừng";
      }
      btnPlay.addEventListener("click", () => (timer ? stop() : start()));
      btnPrev.addEventListener("click", () => { stop(); show(idx - 1); });
      btnNext.addEventListener("click", () => { stop(); show(idx + 1); });
      slider.max = String(frames.length - 1);
      slider.addEventListener("input", () => { stop(); show(parseInt(slider.value, 10)); });
      fpsSlider.addEventListener("input", () => {
        label.textContent = "Khung " + (idx + 1) + " / " + frames.length + " (" + fpsSlider.value + " FPS)";
        if (timer) start();
      });
      show(0);
    });
  }

  function initIndexSearch() {
    const inp = document.getElementById("indexSearch");
    if (!inp) return;
    inp.addEventListener("input", () => {
      const q = normalizeVi(inp.value.trim());
      document.querySelectorAll(".index-entry").forEach((el) => {
        el.style.display = !q || normalizeVi(el.textContent).includes(q) ? "" : "none";
      });
    });
  }

  function rewriteReleaseLinksOnline() {
    if (window.location.protocol === "file:") return;
    const base = "https://github.com/RoyEngineer/Lessons-In-Industrial-Instrumentation-VI/releases/download/v1.0/";
    document.querySelectorAll('a[href$="Lessons_In_Industrial_Instrumentation_VI.epub"]').forEach((a) => {
      a.href = base + "Lessons_In_Industrial_Instrumentation_VI.epub";
    });
    document.querySelectorAll('a[href*="../liii.pdf"]').forEach((a) => {
      const href = a.getAttribute("href") || "";
      const hashIdx = href.indexOf("#");
      const hash = hashIdx !== -1 ? href.slice(hashIdx) : "";
      a.href = base + "liii.pdf" + hash;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    rewriteReleaseLinksOnline();
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(savedTheme);
    const savedFont = parseFloat(localStorage.getItem(FONT_KEY) || "16.5");
    applyFont(savedFont);
    annotateKeywords();
    const savedKw = localStorage.getItem(KW_KEY);
    applyKw(savedKw === null ? true : savedKw === "1");

    document.getElementById("btnTheme")?.addEventListener("click", () => {
      const cur = localStorage.getItem(THEME_KEY) || "light";
      applyTheme(themes[(themes.indexOf(cur) + 1) % themes.length]);
    });
    document.getElementById("btnFontDown")?.addEventListener("click", () => {
      applyFont(parseFloat(localStorage.getItem(FONT_KEY) || "16.5") - 1);
    });
    document.getElementById("btnFontUp")?.addEventListener("click", () => {
      applyFont(parseFloat(localStorage.getItem(FONT_KEY) || "16.5") + 1);
    });
    document.getElementById("btnKw")?.addEventListener("click", () => {
      applyKw(!document.body.classList.contains("highlight-kw"));
    });

    initSidebar();
    initTopSearch();
    initLightbox();
    initPageJump();
    initAnimPlayers();
    initIndexSearch();
    initDoneUnits();
    initBookmarksDrawer();

    if (typeof renderMathInElement === "function") {
      renderMathInElement(document.body, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
      });
    }

    initReadingTracker();
  });
})();
