// Lessons In Industrial Instrumentation (VI) — 2-Pane Independent-Scroll Bilingual Reader
(function () {
  const MODE_KEY = "liii_vi_bilingual";
  const RATIO_KEY = "liii_vi_split_ratio";
  const SWAP_KEY = "liii_vi_split_swap";
  const HIDE_IMG_KEY = "liii_vi_en_hide_imgs";
  const SYNC_KEY = "liii_vi_split_sync";

  let initialized = false;
  let viPane = null;
  let enPane = null;
  let enContent = null;
  let resizer = null;
  let viPageBadge = null;
  let viTitleText = null;
  let enTitleText = null;
  let loadedUid = "";
  let loading = false;
  let syncScroll = false;
  let ignoreScrollSource = "";
  let lastSyncTs = 0;

  function isContentUnit() {
    const uid = document.body.dataset.unitId || "";
    return uid && !["__home__", "search", "glossary", "roadmap", "labs", "book_index"].includes(uid);
  }

  function applyRatio(pct) {
    const clamped = Math.max(25, Math.min(75, parseFloat(pct) || 50));
    if (viPane && enPane && document.body.classList.contains("bilingual-mode")) {
      viPane.style.flex = `0 0 ${clamped}%`;
      enPane.style.flex = `0 0 ${100 - clamped}%`;
    }
    try { localStorage.setItem(RATIO_KEY, String(clamped)); } catch {}
  }

  function applySwap(swapped) {
    document.body.classList.toggle("bilingual-swap", !!swapped);
    try { localStorage.setItem(SWAP_KEY, swapped ? "1" : "0"); } catch {}
  }

  function applyHideImgs(hide) {
    if (enPane) enPane.classList.toggle("hide-imgs", !!hide);
    const btn = document.getElementById("btnEnImgs");
    if (btn) btn.textContent = hide ? "🖼 Hiện ảnh" : "🖼 Ẩn ảnh";
    try { localStorage.setItem(HIDE_IMG_KEY, hide ? "1" : "0"); } catch {}
  }

  function applySyncScroll(on) {
    syncScroll = !!on;
    const btn = document.getElementById("btnViSyncScroll");
    if (btn) {
      btn.classList.toggle("active", syncScroll);
      btn.textContent = syncScroll ? "🔗 Đang đồng bộ" : "🔗 Đồng bộ cuộn";
    }
    const modeLabel = syncScroll ? "Cuộn đồng bộ" : "Cuộn độc lập";
    if (viTitleText) viTitleText.textContent = `🇻🇳 Tiếng Việt (${modeLabel})`;
    if (enTitleText) enTitleText.textContent = `🇬🇧 Original English (${modeLabel})`;
    try { localStorage.setItem(SYNC_KEY, syncScroll ? "1" : "0"); } catch {}
  }

  function updateViPageBadge(pageNum) {
    if (viPageBadge) {
      viPageBadge.textContent = pageNum ? `Trang ${pageNum}` : "Trang —";
    }
  }

  function getCurrentViPage() {
    const markers = document.querySelectorAll(".vi-pane .page-marker, .reader-content .page-marker");
    if (!markers.length) return "";
    const topThreshold = (viPane && document.body.classList.contains("bilingual-mode")
      ? viPane.getBoundingClientRect().top + 110
      : 160);
    let best = "";
    for (const pm of markers) {
      const r = pm.getBoundingClientRect();
      if (r.top <= topThreshold) best = pm.id.replace(/^p/, "");
      else break;
    }
    if (!best) best = markers[0].id.replace(/^p/, "");
    return best;
  }

  function findEnPageTarget(pageNum) {
    if (!enPane || !pageNum) return null;
    const exact = enPane.querySelector(`[data-en-page="${pageNum}"]`);
    if (exact) return exact;
    const num = Number(pageNum);
    const all = Array.from(enPane.querySelectorAll("[data-en-page]"));
    if (!all.length) return null;
    let fallback = null;
    let bestNum = -Infinity;
    for (const el of all) {
      const n = Number(el.dataset.enPage);
      if (!isNaN(n) && n <= num && n > bestNum) {
        bestNum = n;
        fallback = el;
      }
    }
    return fallback || all[0];
  }

  function scrollEnToPage(pageNum, instant) {
    const target = findEnPageTarget(pageNum);
    if (!target || !enPane) return;
    const paneRect = enPane.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const offset = tRect.top - paneRect.top + enPane.scrollTop - 58;
    enPane.scrollTo({ top: Math.max(0, offset), behavior: instant ? "auto" : "smooth" });
    if (!instant) {
      target.classList.add("en-page-flash");
      setTimeout(() => target.classList.remove("en-page-flash"), 1600);
    }
  }

  function scrollViToPage(pageNum, instant) {
    if (!pageNum) return;
    const target = document.getElementById("p" + pageNum);
    if (!target) return;
    if (viPane && document.body.classList.contains("bilingual-mode")) {
      const paneRect = viPane.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const offset = tRect.top - paneRect.top + viPane.scrollTop - 58;
      viPane.scrollTo({ top: Math.max(0, offset), behavior: instant ? "auto" : "smooth" });
    } else {
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: Math.max(0, top), behavior: instant ? "auto" : "smooth" });
    }
  }

  function syncProportional(srcPane, dstPane, srcName, dstName) {
    if (!syncScroll || !document.body.classList.contains("bilingual-mode")) return;
    const now = Date.now();
    if (ignoreScrollSource === srcName && now - lastSyncTs < 120) return;
    const srcMax = srcPane.scrollHeight - srcPane.clientHeight;
    const dstMax = dstPane.scrollHeight - dstPane.clientHeight;
    if (srcMax <= 0 || dstMax <= 0) return;
    const ratio = srcPane.scrollTop / srcMax;
    ignoreScrollSource = dstName;
    lastSyncTs = now;
    dstPane.scrollTop = Math.round(ratio * dstMax);
  }

  function ensureSplitDOM() {
    if (initialized) return;
    const main = document.querySelector(".layout-main");
    const card = main && main.querySelector(".reader-card");
    if (!main || !card) return;

    viPane = document.createElement("div");
    viPane.className = "split-pane vi-pane";
    viPane.innerHTML =
      '<div class="vi-pane-bar">' +
      '  <div class="pane-bar-title"><span id="viPaneTitleText">🇻🇳 Tiếng Việt (Cuộn độc lập)</span><span class="vi-page-badge" id="viPageBadge">Trang —</span></div>' +
      '  <div class="pane-bar-actions">' +
      '    <button class="btn" id="btnViSyncScroll" type="button" title="Tùy chọn: đồng bộ thanh cuộn tương đối giữa 2 khung (mặc định Tắt để cuộn độc lập)">🔗 Đồng bộ cuộn</button>' +
      '  </div>' +
      '</div>';
    main.insertBefore(viPane, card);
    viPane.appendChild(card);

    viPageBadge = viPane.querySelector("#viPageBadge");
    viTitleText = viPane.querySelector("#viPaneTitleText");

    resizer = document.createElement("div");
    resizer.className = "split-resizer";
    resizer.title = "Kéo để điều chỉnh độ rộng 2 khung";
    main.appendChild(resizer);

    enPane = document.createElement("div");
    enPane.className = "split-pane en-pane";
    enPane.innerHTML =
      '<div class="en-pane-bar">' +
      '  <div class="pane-bar-title"><span id="enPaneTitleText">🇬🇧 Original English (Cuộn độc lập)</span></div>' +
      '  <div class="pane-bar-actions">' +
      '    <button class="btn" id="btnEnSync" type="button" title="Cuộn khung tiếng Anh tới trang đang đọc bên tiếng Việt">📍 Căn theo VI</button>' +
      '    <button class="btn" id="btnEnSwap" type="button" title="Đổi vị trí Trái / Phải">⇄ Đổi bên</button>' +
      '    <button class="btn" id="btnEnImgs" type="button" title="Ẩn/hiện hình minh họa bên khung tiếng Anh">🖼 Ẩn ảnh</button>' +
      '    <button class="btn" id="btnEnClose" type="button" title="Đóng chế độ song ngữ">✕</button>' +
      '  </div>' +
      '</div>' +
      '<div class="reader-card en-reader-card"><div class="reader-content en-content"><p style="color:var(--text-muted);">Đang tải bản tiếng Anh gốc…</p></div></div>';
    main.appendChild(enPane);
    enContent = enPane.querySelector(".en-content");
    enTitleText = enPane.querySelector("#enPaneTitleText");

    // Wire toolbar controls
    viPane.querySelector("#btnViSyncScroll")?.addEventListener("click", () => {
      applySyncScroll(!syncScroll);
    });
    enPane.querySelector("#btnEnSync")?.addEventListener("click", () => {
      const p = getCurrentViPage();
      if (p) scrollEnToPage(p, false);
    });
    enPane.querySelector("#btnEnSwap")?.addEventListener("click", () => {
      applySwap(!document.body.classList.contains("bilingual-swap"));
    });
    enPane.querySelector("#btnEnImgs")?.addEventListener("click", () => {
      applyHideImgs(!enPane.classList.contains("hide-imgs"));
    });
    enPane.querySelector("#btnEnClose")?.addEventListener("click", () => setBilingual(false));

    // Clicking any English Page marker scrolls Vietnamese pane to that exact page
    enContent.addEventListener("click", (e) => {
      const pm = e.target && e.target.closest ? e.target.closest("[data-en-page]") : null;
      if (pm && pm.dataset.enPage) {
        scrollViToPage(pm.dataset.enPage, false);
      }
    });

    // Notify listeners & update live page badge when viPane scrolls
    let badgeTimer = null;
    viPane.addEventListener("scroll", () => {
      window.dispatchEvent(new Event("liii-pane-scroll"));
      syncProportional(viPane, enPane, "vi", "en");
      if (!badgeTimer) {
        badgeTimer = setTimeout(() => {
          badgeTimer = null;
          updateViPageBadge(getCurrentViPage());
        }, 120);
      }
    }, { passive: true });

    enPane.addEventListener("scroll", () => {
      syncProportional(enPane, viPane, "en", "vi");
    }, { passive: true });

    // Draggable resizer (mouse + touch)
    let dragging = false;
    function onMove(clientX) {
      if (!dragging) return;
      const rect = main.getBoundingClientRect();
      if (rect.width <= 0) return;
      const swapped = document.body.classList.contains("bilingual-swap");
      let pct = ((clientX - rect.left) / rect.width) * 100;
      if (swapped) pct = 100 - pct;
      applyRatio(pct);
    }
    resizer.addEventListener("mousedown", (e) => {
      dragging = true;
      document.body.classList.add("is-resizing");
      e.preventDefault();
    });
    window.addEventListener("mousemove", (e) => onMove(e.clientX));
    window.addEventListener("mouseup", () => {
      if (dragging) { dragging = false; document.body.classList.remove("is-resizing"); }
    });
    resizer.addEventListener("touchstart", () => { dragging = true; }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (dragging && e.touches[0]) onMove(e.touches[0].clientX);
    }, { passive: true });
    window.addEventListener("touchend", () => { dragging = false; });

    // Apply persisted preferences (sync scroll defaults OFF)
    applySwap(localStorage.getItem(SWAP_KEY) === "1");
    applyHideImgs(localStorage.getItem(HIDE_IMG_KEY) === "1");
    applySyncScroll(localStorage.getItem(SYNC_KEY) === "1");

    initialized = true;
  }

  function loadEnglishData(uid, cb) {
    if (window.LIII_EN_DATA && window.LIII_EN_DATA[uid]) {
      cb(window.LIII_EN_DATA[uid]);
      return;
    }
    if (loading) return;
    loading = true;
    const s = document.createElement("script");
    s.src = `../assets/en/${encodeURIComponent(uid)}.js`;
    s.onload = () => {
      loading = false;
      const html = (window.LIII_EN_DATA && window.LIII_EN_DATA[uid]) || "<p>Không tìm thấy nội dung tiếng Anh gốc cho chương này.</p>";
      cb(html);
    };
    s.onerror = () => {
      loading = false;
      cb('<p style="color:#dc2626;">Không thể tải file <code>assets/en/' + uid + ".js</code>.</p>");
    };
    document.head.appendChild(s);
  }

  function setBilingual(on) {
    if (!isContentUnit()) return;
    const btn = document.getElementById("btnBilingual");
    if (!on) {
      const curPage = getCurrentViPage();
      document.documentElement.classList.remove("bilingual-lock");
      document.body.classList.remove("bilingual-mode");
      if (viPane) viPane.style.flex = "";
      if (enPane) enPane.style.flex = "";
      if (btn) btn.classList.remove("active");
      try { localStorage.setItem(MODE_KEY, "0"); } catch {}
      if (curPage) {
        requestAnimationFrame(() => scrollViToPage(curPage, true));
      }
      return;
    }

    // Capture current VI page before locking window scroll and switching layout
    const curPage = getCurrentViPage();
    ensureSplitDOM();

    // Auto-collapse left sidebar so both panes have comfortable width
    if (!document.body.classList.contains("sidebar-collapsed")) {
      document.body.classList.add("sidebar-collapsed");
    }

    document.documentElement.classList.add("bilingual-lock");
    document.body.classList.add("bilingual-mode");
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    applyRatio(localStorage.getItem(RATIO_KEY) || "50");
    updateViPageBadge(curPage);
    if (btn) btn.classList.add("active");
    try { localStorage.setItem(MODE_KEY, "1"); } catch {}

    const uid = document.body.dataset.unitId || "";
    if (loadedUid !== uid) {
      loadEnglishData(uid, (html) => {
        enContent.innerHTML = html;
        loadedUid = uid;
        if (curPage) {
          requestAnimationFrame(() => scrollEnToPage(curPage, true));
        }
      });
    } else if (curPage) {
      requestAnimationFrame(() => scrollEnToPage(curPage, true));
    }

    // Align VI pane instantaneously to the page it was showing
    if (curPage) {
      requestAnimationFrame(() => {
        scrollViToPage(curPage, true);
        updateViPageBadge(curPage);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("btnBilingual");
    if (!isContentUnit()) {
      if (btn) btn.style.display = "none";
      return;
    }
    btn?.addEventListener("click", () => {
      setBilingual(!document.body.classList.contains("bilingual-mode"));
    });
    if (localStorage.getItem(MODE_KEY) === "1") {
      setBilingual(true);
    }
  });
})();
