// Lessons In Industrial Instrumentation (VI) — Interactive Simulation Core (100% offline, zero dependencies)
(function () {
  const registry = {};
  const themeListeners = [];

  function colors() {
    const cs = getComputedStyle(document.body);
    const dark = document.body.classList.contains("theme-dark");
    const sepia = document.body.classList.contains("theme-sepia");
    return {
      dark,
      sepia,
      bg: cs.getPropertyValue("--bg").trim() || "#f8fafc",
      surface: cs.getPropertyValue("--surface").trim() || "#ffffff",
      surfaceAlt: cs.getPropertyValue("--surface-alt").trim() || "#f1f5f9",
      border: cs.getPropertyValue("--border").trim() || "#cbd5e1",
      text: cs.getPropertyValue("--text").trim() || "#1e293b",
      muted: cs.getPropertyValue("--text-muted").trim() || "#64748b",
      accent: cs.getPropertyValue("--accent").trim() || "#0f4c81",
      grid: dark ? "rgba(148,163,184,0.16)" : sepia ? "rgba(120,102,78,0.16)" : "rgba(15,23,42,0.09)",
      cBlue: dark ? "#38bdf8" : "#0284c7",
      cGreen: dark ? "#4ade80" : "#16a34a",
      cOrange: dark ? "#fb923c" : "#ea580c",
      cRed: dark ? "#f87171" : "#dc2626",
      cPurple: dark ? "#c084fc" : "#7c3aed",
      cYellow: dark ? "#facc15" : "#ca8a04",
      cTeal: dark ? "#2dd4bf" : "#0d9488",
      canvasBg: dark ? "#0f172a" : sepia ? "#fffdf5" : "#ffffff",
    };
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k === "html") node.innerHTML = v;
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
        else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v === true ? "" : String(v));
      }
    }
    if (children) {
      for (const ch of Array.isArray(children) ? children : [children]) {
        if (ch === null || ch === undefined) continue;
        node.appendChild(typeof ch === "string" ? document.createTextNode(ch) : ch);
      }
    }
    return node;
  }

  function setupCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = "100%";
    canvas.style.maxWidth = cssW + "px";
    canvas.style.height = "auto";
    canvas.style.aspectRatio = cssW + " / " + cssH;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function drawGrid(ctx, x, y, w, h, nx, ny, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= nx; i++) {
      const px = x + (w * i) / nx;
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
    }
    for (let j = 0; j <= ny; j++) {
      const py = y + (h * j) / ny;
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function slider(opts) {
    const id = "s_" + Math.random().toString(36).slice(2, 9);
    const valSpan = el("span", { class: "sim-val", text: formatVal(opts.value, opts) });
    const inp = el("input", {
      type: "range",
      id,
      min: opts.min,
      max: opts.max,
      step: opts.step != null ? opts.step : 0.1,
      value: opts.value,
    });
    inp.addEventListener("input", () => {
      const v = parseFloat(inp.value);
      valSpan.textContent = formatVal(v, opts);
      if (opts.onInput) opts.onInput(v);
    });
    const wrap = el("div", { class: "sim-control" }, [
      el("label", { for: id }, [opts.label, valSpan]),
      inp,
    ]);
    return {
      el: wrap,
      input: inp,
      get value() { return parseFloat(inp.value); },
      setValue(v, silent) {
        inp.value = String(v);
        valSpan.textContent = formatVal(parseFloat(inp.value), opts);
        if (!silent && opts.onInput) opts.onInput(parseFloat(inp.value));
      },
    };
  }

  function formatVal(v, opts) {
    const dec = opts.dec != null ? opts.dec : (String(opts.step || 1).includes(".") ? String(opts.step).split(".")[1].length : 0);
    const num = typeof opts.format === "function" ? opts.format(v) : Number(v).toFixed(dec);
    return opts.unit ? num + " " + opts.unit : num;
  }

  function select(opts) {
    const sel = el("select", {});
    for (const o of opts.options) {
      const opt = el("option", { value: o.value, text: o.label });
      if (String(o.value) === String(opts.value)) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", () => { if (opts.onChange) opts.onChange(sel.value); });
    const wrap = el("div", { class: "sim-control" }, [
      el("label", { text: opts.label }),
      sel,
    ]);
    return {
      el: wrap,
      select: sel,
      get value() { return sel.value; },
      setValue(v) { sel.value = String(v); if (opts.onChange) opts.onChange(sel.value); },
    };
  }

  function toggle(opts) {
    const inp = el("input", { type: "checkbox" });
    inp.checked = !!opts.checked;
    inp.addEventListener("change", () => { if (opts.onChange) opts.onChange(inp.checked); });
    const lbl = el("label", { class: "sim-toggle" }, [inp, el("span", { text: opts.label })]);
    return {
      el: lbl,
      input: inp,
      get checked() { return inp.checked; },
      setChecked(b, silent) { inp.checked = !!b; if (!silent && opts.onChange) opts.onChange(inp.checked); },
    };
  }

  function btn(label, onClick, cls) {
    return el("button", { type: "button", class: "btn " + (cls || ""), text: label, onclick: onClick });
  }

  function stat(label, initVal) {
    const val = el("div", { class: "sim-stat-val", text: initVal != null ? String(initVal) : "—" });
    const box = el("div", { class: "sim-stat" }, [
      el("div", { class: "sim-stat-lbl", text: label }),
      val,
    ]);
    return {
      el: box,
      set(text, color) {
        val.textContent = text;
        val.style.color = color || "";
      },
    };
  }

  function observeVisibility(host, onChange) {
    if (typeof IntersectionObserver !== "function") {
      onChange(true);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) onChange(e.isIntersecting);
    }, { threshold: 0.02 });
    io.observe(host);
  }

  function register(id, initFn) {
    registry[id] = initFn;
  }

  function mountAll() {
    document.querySelectorAll(".sim-widget[data-sim]").forEach((host) => {
      if (host.dataset.simMounted === "1") return;
      const simId = host.dataset.sim;
      const fn = registry[simId];
      if (!fn) return;
      const body = host.querySelector(".sim-body") || host;
      body.innerHTML = "";
      try {
        const handle = fn(body, host);
        host.dataset.simMounted = "1";
        if (handle && typeof handle.render === "function") {
          themeListeners.push(() => handle.render());
        } else if (typeof handle === "function") {
          themeListeners.push(handle);
        }
      } catch (err) {
        body.innerHTML = '<div style="color:#dc2626;font-size:0.85rem;">Lỗi khởi tạo mô phỏng: ' + String(err) + "</div>";
      }
    });
  }

  window.addEventListener("liii-theme-change", () => {
    for (const fn of themeListeners) {
      try { fn(); } catch {}
    }
  });

  window.LIII_SIMS = {
    register,
    colors,
    el,
    setupCanvas,
    drawGrid,
    slider,
    select,
    toggle,
    btn,
    stat,
    observeVisibility,
    mountAll,
    list: () => Object.keys(registry),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    setTimeout(mountAll, 0);
  }
})();
