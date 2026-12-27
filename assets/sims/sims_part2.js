// Interactive Simulations Part 2: Sims 8–14 (Ch.12, Ch.13, Ch.14, Ch.15, Ch.18, Ch.20, Ch.21)
(function () {
  const S = window.LIII_SIMS;
  if (!S) return;

  // 8. Ch.12 — PLC Ladder Logic (Seal-in + TON Timer + CTU Counter)
  S.register("plc_ladder", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 280;
    const ctx = S.setupCanvas(canvas, W, H);
    let b3 = false, startIn = false, stopIn = false, proxPrev = false, acc = 0, cnt = 0, dn = false, tt = false;
    let visible = false, lastTs = 0, raf = null;

    const preSlider = S.slider({ label: "TON Preset (PRE)", min: 1, max: 10, step: 0.5, value: 3.0, unit: "giây", onInput: render });
    const btnStart = S.btn("▶ I:0/0 START (NO)", () => { startIn = true; setTimeout(() => { startIn = false; }, 220); }, "btn-primary");
    const btnStop = S.btn("■ I:0/1 STOP (NC)", () => { stopIn = true; setTimeout(() => { stopIn = false; }, 220); });
    const btnPulse = S.btn("⚡ Xung cảm biến I:0/2 (+1 đếm)", () => { cnt++; render(); });
    const btnRst = S.btn("↺ Reset bộ đếm (CTU)", () => { cnt = 0; render(); });

    const stB3 = S.stat("Bit nhớ B3:0/0", "0");
    const stTon = S.stat("TON ACC / PRE", "0.0 / 3.0 s");
    const stOut = S.stat("Ngõ ra O:0/0 (DN)", "0");
    const stCtu = S.stat("Bộ đếm CTU", "0 / 5");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [preSlider.el]));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnStart, btnStop, btnPulse, btnRst]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stB3.el, stTon.el, stOut.el, stCtu.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Mô phỏng chu kỳ quét PLC thời gian thực: Rung 0 tự giữ bit B3:0/0 → Rung 1 kích bộ định thời TON (sau PRE giây bật O:0/0) → Rung 2 đếm sườn lên xung cảm biến I:0/2." }));

    function box(x, y, w, h, title, lines, active, c) {
      ctx.fillStyle = active ? (c.dark ? "rgba(74,222,128,0.18)" : "rgba(22,163,74,0.14)") : c.surface;
      ctx.strokeStyle = active ? c.cGreen : c.text;
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = c.text; ctx.font = "bold 11px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(title, x + w / 2, y + 14);
      ctx.font = "10.5px Consolas, monospace"; ctx.fillStyle = c.muted;
      lines.forEach((ln, i) => ctx.fillText(ln, x + w / 2, y + 29 + i * 13));
      ctx.textAlign = "left";
    }
    function xic(x, y, lbl, on, c) {
      ctx.strokeStyle = on ? c.cGreen : c.text; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 8, y - 12); ctx.lineTo(x - 8, y + 12); ctx.moveTo(x + 8, y - 12); ctx.lineTo(x + 8, y + 12); ctx.stroke();
      if (on) { ctx.fillStyle = c.dark ? "rgba(74,222,128,0.28)" : "rgba(22,163,74,0.22)"; ctx.fillRect(x - 8, y - 11, 16, 22); }
      ctx.fillStyle = c.text; ctx.font = "bold 10.5px Consolas, monospace"; ctx.textAlign = "center";
      ctx.fillText(lbl, x, y - 17); ctx.textAlign = "left";
    }
    function ote(x, y, lbl, on, c) {
      ctx.strokeStyle = on ? c.cGreen : c.text; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(x, y, 13, 0.7, Math.PI - 0.7, true); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 13, -0.7, Math.PI + 0.7, false); ctx.stroke();
      if (on) { ctx.fillStyle = c.dark ? "rgba(74,222,128,0.35)" : "rgba(22,163,74,0.30)"; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = c.text; ctx.font = "bold 10.5px Consolas, monospace"; ctx.textAlign = "center";
      ctx.fillText(lbl, x, y - 18); ctx.textAlign = "left";
    }

    function render() {
      const c = S.colors();
      const pre = preSlider.value;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Left / Right virtual rails
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(42, 20); ctx.lineTo(42, H - 18); ctx.stroke();
      ctx.strokeStyle = c.muted;
      ctx.beginPath(); ctx.moveTo(W - 42, 20); ctx.lineTo(W - 42, H - 18); ctx.stroke();

      // Rung 0: Start/Stop -> B3:0/0
      const y0 = 60, y0b = 104;
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(42, y0); ctx.lineTo(140, y0); ctx.moveTo(95, y0); ctx.lineTo(95, y0b); ctx.lineTo(140, y0b); ctx.stroke();
      xic(150, y0, "I:0/0", startIn, c);
      xic(150, y0b, "B3:0/0", b3, c);
      const r0Mid = startIn || b3;
      ctx.strokeStyle = r0Mid ? c.cGreen : c.muted;
      ctx.beginPath(); ctx.moveTo(160, y0); ctx.lineTo(290, y0); ctx.moveTo(160, y0b); ctx.lineTo(210, y0b); ctx.lineTo(210, y0); ctx.stroke();
      xic(300, y0, "I:0/1 NC", !stopIn, c);
      ctx.strokeStyle = b3 ? c.cGreen : c.muted;
      ctx.beginPath(); ctx.moveTo(310, y0); ctx.lineTo(547, y0); ctx.moveTo(573, y0); ctx.lineTo(W - 42, y0); ctx.stroke();
      ote(560, y0, "B3:0/0", b3, c);

      // Rung 1: B3:0/0 -> TON -> O:0/0
      const y1 = 165;
      ctx.strokeStyle = c.cGreen; ctx.beginPath(); ctx.moveTo(42, y1); ctx.lineTo(140, y1); ctx.stroke();
      xic(150, y1, "B3:0/0", b3, c);
      ctx.strokeStyle = b3 ? c.cGreen : c.muted;
      ctx.beginPath(); ctx.moveTo(160, y1); ctx.lineTo(260, y1); ctx.stroke();
      box(260, y1 - 24, 150, 56, "TON T4:0", ["PRE=" + pre.toFixed(1) + "s  ACC=" + acc.toFixed(1) + "s", "EN=" + (b3 ? 1 : 0) + " TT=" + (tt ? 1 : 0) + " DN=" + (dn ? 1 : 0)], b3, c);
      ctx.strokeStyle = dn ? c.cGreen : c.muted;
      ctx.beginPath(); ctx.moveTo(410, y1); ctx.lineTo(547, y1); ctx.moveTo(573, y1); ctx.lineTo(W - 42, y1); ctx.stroke();
      ote(560, y1, "O:0/0", dn, c);

      // Rung 2: I:0/2 -> CTU
      const y2 = 240;
      ctx.strokeStyle = c.cGreen; ctx.beginPath(); ctx.moveTo(42, y2); ctx.lineTo(140, y2); ctx.stroke();
      xic(150, y2, "I:0/2", proxPrev, c);
      ctx.strokeStyle = c.muted; ctx.beginPath(); ctx.moveTo(160, y2); ctx.lineTo(260, y2); ctx.moveTo(410, y2); ctx.lineTo(W - 42, y2); ctx.stroke();
      box(260, y2 - 22, 150, 48, "CTU C5:0", ["PRE=5  ACC=" + cnt + "  DN=" + (cnt >= 5 ? 1 : 0)], cnt >= 5, c);

      stB3.set(b3 ? "1 (RUN)" : "0", b3 ? c.cGreen : c.muted);
      stTon.set(acc.toFixed(1) + " / " + pre.toFixed(1) + " s", tt ? c.cOrange : dn ? c.cGreen : c.muted);
      stOut.set(dn ? "1 (ON)" : "0 (OFF)", dn ? c.cGreen : c.muted);
      stCtu.set(cnt + " / 5" + (cnt >= 5 ? " (DN)" : ""), cnt >= 5 ? c.cGreen : c.accent);
    }

    function loop(ts) {
      if (!visible) { raf = null; return; }
      const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      b3 = !stopIn && (startIn || b3);
      const pre = preSlider.value;
      if (b3) {
        acc = Math.min(pre, acc + dt);
        dn = acc >= pre;
        tt = !dn;
      } else {
        acc = 0; dn = false; tt = false;
      }
      render();
      raf = requestAnimationFrame(loop);
    }
    S.observeVisibility(body, (v) => { visible = v; if (v && !raf) { lastTs = 0; raf = requestAnimationFrame(loop); } });
    render();
    return { render };
  });

  // 9. Ch.13 — 4-20 mA Current Loop & Load Budget
  S.register("loop_4_20ma", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 240;
    const ctx = S.setupCanvas(canvas, W, H);
    const pvS = S.slider({ label: "Giá trị đo PV (0–1000 PSI)", min: 0, max: 1000, step: 5, value: 500, unit: "PSI", onInput: render });
    const vsS = S.slider({ label: "Nguồn cấp vòng Vs", min: 12, max: 30, step: 0.5, value: 24, unit: "V DC", onInput: render });
    const rS = S.slider({ label: "Tổng trở vòng R_loop", min: 100, max: 1200, step: 10, value: 250, unit: "Ω", onInput: render });
    const warnBox = S.el("div", { class: "sim-ok-box", text: "" });
    const stMa = S.stat("Dòng vòng I", "—");
    const stPct = S.stat("% Dải đo", "—");
    const stV250 = S.stat("Áp trên 250 Ω", "—");
    const stVtx = S.stat("Áp đầu Transmitter", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(warnBox);
    body.appendChild(S.el("div", { class: "sim-controls" }, [pvS.el, vsS.el, rS.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stMa.el, stPct.el, stV250.el, stVtx.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Kiểm tra giới hạn sụt áp: V_tx = Vs − (I · R_loop). Đa số transmitter 2 dây yêu cầu tối thiểu 12 V để hoạt động ổn định tại 20 mA (với nguồn 24 V: R_max = (24−12)/0.02 = 600 Ω)." }));

    function render() {
      const c = S.colors();
      const pv = pvS.value, Vs = vsS.value, R = rS.value;
      const frac = pv / 1000;
      const mA = 4 + 16 * frac;
      const iA = mA / 1000;
      const vLoad = iA * R;
      const vTx = Vs - vLoad;
      const v250 = iA * 250;
      const rMax = (Vs - 12) / 0.02;
      const ok = vTx >= 12;

      warnBox.className = ok ? "sim-ok-box" : "sim-warn-box";
      warnBox.textContent = ok
        ? "✓ Đủ điện áp nuôi Transmitter (V_tx = " + vTx.toFixed(2) + " V ≥ 12 V). R_loop tối đa tại 20 mA: " + rMax.toFixed(0) + " Ω."
        : "⚠ SỤT ÁP QUÁ MỨC! V_tx = " + vTx.toFixed(2) + " V < 12 V — Transmitter bị ngắt nguồn / bão hòa sai lệch khi dòng cao! Giảm R_loop ≤ " + rMax.toFixed(0) + " Ω hoặc tăng Vs.";

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Loop schematic
      ctx.strokeStyle = ok ? c.cGreen : c.cRed; ctx.lineWidth = 3;
      ctx.strokeRect(110, 48, 480, 140);

      // PSU box
      ctx.fillStyle = c.surface; ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5;
      ctx.fillRect(65, 92, 90, 56); ctx.strokeRect(65, 92, 90, 56);
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("PSU", 110, 116); ctx.fillText(Vs.toFixed(1) + " V", 110, 134);

      // Transmitter box
      ctx.fillStyle = c.surface; ctx.strokeStyle = ok ? c.cBlue : c.cRed;
      ctx.fillRect(545, 92, 100, 56); ctx.strokeRect(545, 92, 100, 56);
      ctx.fillStyle = c.text; ctx.fillText("TX (2-wire)", 595, 114);
      ctx.fillStyle = ok ? c.cGreen : c.cRed; ctx.fillText(vTx.toFixed(1) + " V", 595, 134);

      // Top resistor load
      ctx.fillStyle = c.surface; ctx.strokeStyle = c.cOrange;
      ctx.fillRect(285, 28, 130, 40); ctx.strokeRect(285, 28, 130, 40);
      ctx.fillStyle = c.text; ctx.fillText("R_loop = " + R + " Ω (" + vLoad.toFixed(1) + " V)", 350, 52);

      // Current readout inside loop
      ctx.fillStyle = ok ? c.cGreen : c.cRed; ctx.font = "bold 20px Segoe UI, sans-serif";
      ctx.fillText("I = " + mA.toFixed(2) + " mA (" + (frac * 100).toFixed(1) + "%)", 350, 126);
      ctx.fillStyle = c.muted; ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText("Áp trên điện trở mẫu 250 Ω (PLC AI) = " + v250.toFixed(2) + " V", 350, 150);
      ctx.textAlign = "left";

      stMa.set(mA.toFixed(2) + " mA", ok ? c.cGreen : c.cRed);
      stPct.set((frac * 100).toFixed(1) + " %", c.accent);
      stV250.set(v250.toFixed(2) + " V", c.cBlue);
      stVtx.set(vTx.toFixed(2) + " V", ok ? c.cGreen : c.cRed);
    }
    render();
    return { render };
  });

  // 10. Ch.14 — Baffle/Nozzle & Force-Balance Linearization
  S.register("baffle_nozzle", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    const xS = S.slider({ label: "Khoảng hở cánh chắn x (Open-loop) / Tín hiệu vào", min: 0, max: 10, step: 0.1, value: 3.0, unit: "mils", onInput: render });
    const fbTog = S.toggle({ label: "Bật hồi tiếp âm cân bằng lực (Force-Balance 3–15 PSI)", checked: false, onChange: render });
    const stP = S.stat("Áp suất ngược P", "—");
    const stSlope = S.stat("Độ nhạy dP/dx", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [xS.el, fbTog.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stP.el, stSlope.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Ở vòng hở (Open-loop), cơ cấu cánh chắn – vòi phun cực kỳ phi tuyến (độ dốc rất lớn quanh 1–3 mils). Khi bật hồi tiếp âm cân bằng lực, đường cong trở nên tuyến tính hoàn hảo 3–15 PSI." }));

    function pOpen(x) { return 3 + 17 * Math.exp(-x * 0.68); }
    function pClosed(x) { return 3 + 1.2 * x; }

    function render() {
      const c = S.colors();
      const x = xS.value, closed = fbTog.checked;
      const pCur = closed ? pClosed(x) : pOpen(x);
      const slope = closed ? 1.2 : -17 * 0.68 * Math.exp(-x * 0.68);

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Left: Baffle/Nozzle diagram
      ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      // Nozzle pipe
      ctx.fillStyle = c.surfaceAlt;
      ctx.fillRect(40, 120, 120, 26); ctx.strokeRect(40, 120, 120, 26);
      // Baffle beam pivoted at bottom
      const gapPx = 4 + (x / 10) * 32;
      const bx = 160 + gapPx;
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(bx, 60); ctx.lineTo(bx + (closed ? 4 : 0), 215); ctx.stroke();
      ctx.fillStyle = c.text; ctx.beginPath(); ctx.arc(bx, 215, 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillText("Cấp khí 20 PSI", 42, 110);
      ctx.fillText("Vòi phun", 96, 164);
      ctx.fillText("Cánh chắn", bx - 20, 50);
      ctx.fillStyle = c.cBlue;
      ctx.fillText("x = " + x.toFixed(1) + " mils", 150, 200);
      if (closed) {
        ctx.fillStyle = c.cGreen;
        ctx.fillText("↺ Bellows hồi tiếp âm", 60, 238);
      }

      // Right: Curve
      const gx = 290, gy = 30, gw = 400, gh = 195;
      S.drawGrid(ctx, gx, gy, gw, gh, 10, 4, c.grid);
      // Open-loop curve
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = closed ? 1.5 : 2.8; ctx.setLineDash(closed ? [5, 4] : []);
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const xi = i / 10;
        const px = gx + (xi / 10) * gw, py = gy + gh - (pOpen(xi) / 20) * gh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke(); ctx.setLineDash([]);

      // Closed-loop curve
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = closed ? 2.8 : 1.5; ctx.setLineDash(closed ? [] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh - (pClosed(0) / 20) * gh);
      ctx.lineTo(gx + gw, gy + gh - (pClosed(10) / 20) * gh);
      ctx.stroke(); ctx.setLineDash([]);

      // Current marker
      ctx.fillStyle = closed ? c.cGreen : c.cOrange;
      ctx.beginPath(); ctx.arc(gx + (x / 10) * gw, gy + gh - (pCur / 20) * gh, 6, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Đặc tính P(x): Vòng hở (cam) vs Hồi tiếp âm (lục)", gx, 18);
      ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = c.muted;
      ctx.fillText("20 PSI", gx - 38, gy + 8); ctx.fillText("0 PSI", gx - 32, gy + gh + 4);
      ctx.fillText("0", gx - 3, gy + gh + 16); ctx.fillText("10 mils", gx + gw - 28, gy + gh + 16);

      stP.set(pCur.toFixed(2) + " PSI", closed ? c.cGreen : c.cOrange);
      stSlope.set(slope.toFixed(2) + " PSI/mil", c.accent);
    }
    render();
    return { render };
  });

  // 11. Ch.15 — ADC Sampling, Quantization & Aliasing
  S.register("adc_aliasing", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    const fSigS = S.slider({ label: "Tần số tín hiệu gốc f_sig", min: 1, max: 15, step: 0.5, value: 3.0, unit: "Hz", onInput: render });
    const fsS = S.slider({ label: "Tần số lấy mẫu f_s", min: 2, max: 40, step: 1, value: 12, unit: "Hz", onInput: render });
    const bitSel = S.select({
      label: "Độ phân giải ADC",
      value: "4",
      options: [
        { value: "3", label: "3-bit (8 mức)" },
        { value: "4", label: "4-bit (16 mức)" },
        { value: "6", label: "6-bit (64 mức)" },
        { value: "10", label: "10-bit (1024 mức)" },
      ],
      onChange: render,
    });
    const statusBox = S.el("div", { class: "sim-ok-box", text: "" });
    const stStep = S.stat("Bước lượng tử ΔV (0–10 V)", "—");
    const stAlias = S.stat("Tần số khôi phục", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(statusBox);
    body.appendChild(S.el("div", { class: "sim-controls" }, [fSigS.el, fsS.el, bitSel.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stStep.el, stAlias.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Theo định lý Nyquist–Shannon, cần f_s > 2·f_sig để tránh hiện tượng chồng phổ (Aliasing). Hạ f_s xuống dưới 2·f_sig để thấy sóng giả màu đỏ!" }));

    function render() {
      const c = S.colors();
      const fSig = fSigS.value, fs = fsS.value, bits = parseInt(bitSel.value, 10);
      const levels = Math.pow(2, bits);
      const stepV = 10 / (levels - 1);
      const isAlias = fs < 2 * fSig;
      // Folded alias frequency
      let fAlias = Math.abs(fSig - Math.round(fSig / fs) * fs);

      statusBox.className = isAlias ? "sim-warn-box" : "sim-ok-box";
      statusBox.textContent = isAlias
        ? "⚠ HIỆN TƯỢNG ALIASING! f_s (" + fs + " Hz) < 2·f_sig (" + (2 * fSig).toFixed(1) + " Hz) → Tín hiệu giả tái tạo ở " + fAlias.toFixed(2) + " Hz."
        : "✓ Đạt chuẩn Nyquist: f_s (" + fs + " Hz) ≥ 2·f_sig (" + (2 * fSig).toFixed(1) + " Hz).";

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const gx = 50, gy = 28, gw = W - 75, gh = 195;
      S.drawGrid(ctx, gx, gy, gw, gh, 10, 4, c.grid);

      const T = 1.0; // 1 second window
      const toY = (v) => gy + gh - (v / 10) * gh;
      const quant = (v) => Math.round(v / stepV) * stepV;

      // Original wave
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 320; i++) {
        const t = (i / 320) * T;
        const v = 5 + 4.4 * Math.sin(2 * Math.PI * fSig * t);
        if (i === 0) ctx.moveTo(gx + (t / T) * gw, toY(v)); else ctx.lineTo(gx + (t / T) * gw, toY(v));
      }
      ctx.stroke();

      // Reconstructed alias wave when aliasing
      if (isAlias) {
        const sgn = Math.sin(2 * Math.PI * fSig * (1 / fs)) < 0 && fAlias > 0 ? -1 : 1;
        ctx.strokeStyle = c.cRed; ctx.lineWidth = 2.4; ctx.setLineDash([6, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 320; i++) {
          const t = (i / 320) * T;
          const v = 5 + 4.4 * sgn * Math.sin(2 * Math.PI * fAlias * t);
          if (i === 0) ctx.moveTo(gx + (t / T) * gw, toY(v)); else ctx.lineTo(gx + (t / T) * gw, toY(v));
        }
        ctx.stroke(); ctx.setLineDash([]);
      }

      // Sampled & quantized points + stair-step
      const nSamp = Math.floor(fs * T);
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k <= nSamp; k++) {
        const t = k / fs;
        if (t > T) break;
        const qv = quant(5 + 4.4 * Math.sin(2 * Math.PI * fSig * t));
        const sx = gx + (t / T) * gw, sy = toY(qv);
        const nextX = gx + Math.min(1, (k + 1) / (fs * T)) * gw;
        if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        ctx.lineTo(nextX, sy);
      }
      ctx.stroke();

      ctx.fillStyle = c.cOrange;
      for (let k = 0; k <= nSamp; k++) {
        const t = k / fs;
        if (t > T) break;
        const qv = quant(5 + 4.4 * Math.sin(2 * Math.PI * fSig * t));
        ctx.beginPath(); ctx.arc(gx + (t / T) * gw, toY(qv), 4, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Tín hiệu gốc (xanh) · Mẫu ADC lượng tử (lục/cam)" + (isAlias ? " · Sóng Alias (đỏ đứt)" : ""), gx, 16);
      stStep.set(stepV.toFixed(bits >= 10 ? 4 : 3) + " V", c.accent);
      stAlias.set(isAlias ? fAlias.toFixed(2) + " Hz (ALIAS)" : fSig.toFixed(1) + " Hz (ĐÚNG)", isAlias ? c.cRed : c.cGreen);
    }
    render();
    return { render };
  });

  // 12. Ch.18 — 5-Point Calibration Error (Zero, Span, Linearity, Hysteresis)
  S.register("calibration_err", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 250;
    const ctx = S.setupCanvas(canvas, W, H);
    const zS = S.slider({ label: "Lệch điểm không (Zero shift)", min: -8, max: 8, step: 0.2, value: 2.0, unit: "%", onInput: render });
    const spS = S.slider({ label: "Lệch dải đo (Span error)", min: -10, max: 10, step: 0.2, value: -3.0, unit: "%", onInput: render });
    const nlS = S.slider({ label: "Phi tuyến (Non-linearity)", min: -6, max: 6, step: 0.2, value: 1.5, unit: "%", onInput: render });
    const hyS = S.slider({ label: "Độ trễ (Hysteresis)", min: 0, max: 4, step: 0.1, value: 0.6, unit: "%", onInput: render });
    const tblWrap = S.el("div");
    const btnZero = S.btn("↺ Lý tưởng (0 lỗi)", () => {
      zS.setValue(0, true); spS.setValue(0, true); nlS.setValue(0, true); hyS.setValue(0, true); render();
    });

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [zS.el, spS.el, nlS.el, hyS.el]));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnZero]));
    body.appendChild(tblWrap);

    function calc(x, dir) {
      const z = zS.value, sp = spS.value / 100, nl = nlS.value, hy = hyS.value;
      const bow = nl * 4 * (x / 100) * (1 - x / 100);
      return x * (1 + sp) + z + bow + dir * (hy / 2);
    }

    function render() {
      const c = S.colors();
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const gx = 72, gy = 26, gw = 580, gh = 190;
      S.drawGrid(ctx, gx, gy, gw, gh, 4, 4, c.grid);
      const px = (v) => gx + (v / 100) * gw;
      const py = (v) => gy + gh - (Math.max(-5, Math.min(105, v)) / 100) * gh;

      // Ideal diagonal
      ctx.strokeStyle = c.muted; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(px(0), py(0)); ctx.lineTo(px(100), py(100)); ctx.stroke(); ctx.setLineDash([]);

      // Up curve
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 100; i += 2) { if (i === 0) ctx.moveTo(px(i), py(calc(i, -1))); else ctx.lineTo(px(i), py(calc(i, -1))); }
      ctx.stroke();
      // Down curve
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 100; i += 2) { if (i === 0) ctx.moveTo(px(i), py(calc(i, 1))); else ctx.lineTo(px(i), py(calc(i, 1))); }
      ctx.stroke();

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Đường đặc tuyến hiệu chuẩn 5 điểm: Lý tưởng (xám đứt) · Tăng (xanh) · Giảm (cam)", gx, 16);

      const pts = [0, 25, 50, 75, 100];
      let html = '<table class="sim-table"><thead><tr><th>Điểm (%)</th><th>Chuẩn (mA)</th><th>Đo lên (mA)</th><th>Đo xuống (mA)</th><th>Sai số lớn nhất (%)</th><th>Đánh giá (±0.5%)</th></tr></thead><tbody>';
      for (const p of pts) {
        const idealMa = 4 + 0.16 * p;
        const upPct = calc(p, -1), dnPct = calc(p, 1);
        const maxErr = Math.max(Math.abs(upPct - p), Math.abs(dnPct - p));
        const pass = maxErr <= 0.5;
        html += `<tr><td>${p}%</td><td>${idealMa.toFixed(2)}</td><td>${(4 + 0.16 * upPct).toFixed(2)}</td><td>${(4 + 0.16 * dnPct).toFixed(2)}</td><td>${maxErr.toFixed(2)}%</td><td class="${pass ? "sim-pass" : "sim-fail"}">${pass ? "ĐẠT" : "LỖI"}</td></tr>`;
      }
      html += "</tbody></table>";
      tblWrap.innerHTML = html;
    }
    render();
    return { render };
  });

  // 13. Ch.20 — Hydrostatic DP Level (Open / Dry Leg / Wet Leg)
  S.register("level_dp", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    const modeSel = S.select({
      label: "Kiểu lắp đặt bình",
      value: "wet",
      options: [
        { value: "open", label: "Bồn hở (Open Tank)" },
        { value: "dry", label: "Bồn kín — Ống khô (Dry Leg)" },
        { value: "wet", label: "Bồn kín — Ống ướt (Wet Leg)" },
      ],
      onChange: render,
    });
    const lvlS = S.slider({ label: "Mức lỏng (%)", min: 0, max: 100, step: 1, value: 45, unit: "%", onInput: render });
    const sgS = S.slider({ label: "Tỷ trọng chất lỏng SG", min: 0.5, max: 2.0, step: 0.05, value: 0.9, dec: 2, onInput: render });
    const legS = S.slider({ label: "Chiều cao bồn (H_span)", min: 20, max: 300, step: 10, value: 100, unit: "in", onInput: render });

    const stLrv = S.stat("LRV (0%)", "—");
    const stUrv = S.stat("URV (100%)", "—");
    const stDp = S.stat("ΔP thực tế (H−L)", "—");
    const stMa = S.stat("Ngõ ra 4–20 mA", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [modeSel.el, lvlS.el, sgS.el, legS.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stLrv.el, stUrv.el, stDp.el, stMa.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Bồn kín ống ướt (Wet Leg, SG_fill = 1.0) luôn có áp suất nhánh L lớn hơn nhánh H nên cần nâng điểm không (Zero Elevation) với LRV âm!" }));

    function render() {
      const c = S.colors();
      const mode = modeSel.value, lvl = lvlS.value / 100, sg = sgS.value, Hspan = legS.value;
      const pGas = mode === "open" ? 0 : 100; // simulated vapor pressure 100 inH2O
      const sgFill = 1.0;
      const lrv = mode === "wet" ? -(Hspan * sgFill) : 0;
      const urv = mode === "wet" ? (Hspan * sg - Hspan * sgFill) : (Hspan * sg);
      const pH = pGas + lvl * Hspan * sg;
      const pL = mode === "open" ? 0 : mode === "dry" ? pGas : (pGas + Hspan * sgFill);
      const dp = pH - pL;
      const mA = 4 + 16 * ((dp - lrv) / (urv - lrv));

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const tx = 140, ty = 34, tw = 160, th = 180;
      ctx.fillStyle = c.dark ? "rgba(56,189,248,0.35)" : "rgba(14,165,233,0.35)";
      ctx.fillRect(tx, ty + th * (1 - lvl), tw, th * lvl);
      ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      if (mode === "open") {
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.lineTo(tx + tw, ty); ctx.stroke();
      } else {
        ctx.strokeRect(tx, ty, tw, th);
      }
      // Impulse lines to DP TX
      const dpx = 450, dpy = 210;
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx + tw, ty + th - 6); ctx.lineTo(dpx - 36, ty + th - 6); ctx.stroke();
      if (mode !== "open") {
        ctx.strokeStyle = mode === "wet" ? c.cPurple : c.muted;
        ctx.beginPath(); ctx.moveTo(tx + tw, ty + 10); ctx.lineTo(dpx + 36, ty + 10); ctx.lineTo(dpx + 36, dpy - 16); ctx.stroke();
      }
      ctx.fillStyle = c.surface; ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(dpx, dpy, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("LT (DP)", dpx, dpy + 4);
      ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = c.muted;
      ctx.fillText("H: " + pH.toFixed(1), dpx - 68, dpy - 12);
      ctx.fillText("L: " + pL.toFixed(1), dpx + 68, dpy - 12);
      ctx.fillStyle = c.cGreen; ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.fillText("ΔP = " + dp.toFixed(1) + " inH₂O", dpx + 135, dpy + 4);
      ctx.fillText(mA.toFixed(2) + " mA", dpx + 135, dpy + 22);
      ctx.fillStyle = c.text;
      ctx.fillText((lvl * 100).toFixed(0) + "%", tx + tw / 2, ty + th / 2);
      ctx.textAlign = "left";

      stLrv.set(lrv.toFixed(1) + " inH₂O", c.cPurple);
      stUrv.set(urv.toFixed(1) + " inH₂O", c.accent);
      stDp.set(dp.toFixed(1) + " inH₂O", c.cBlue);
      stMa.set(mA.toFixed(2) + " mA", c.cGreen);
    }
    render();
    return { render };
  });

  // 14. Ch.21 — Temperature Sensors (Thermocouple CJC & Pt100 RTD 2/3-wire)
  S.register("temp_rtd_tc", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 220;
    const ctx = S.setupCanvas(canvas, W, H);
    const modeSel = S.select({
      label: "Chế độ cảm biến",
      value: "tc",
      options: [
        { value: "tc", label: "Cặp nhiệt điện (Thermocouple Type K + CJC)" },
        { value: "rtd", label: "Nhiệt điện trở Pt100 (2 dây vs 3 dây)" },
      ],
      onChange: render,
    });
    const tmS = S.slider({ label: "Nhiệt độ đầu đo T_m", min: 0, max: 500, step: 5, value: 250, unit: "°C", onInput: render });
    const trefS = S.slider({ label: "Nhiệt độ đầu lạnh T_ref (TC) / R_dây ×10 (RTD)", min: 0, max: 60, step: 1, value: 25, onInput: render });
    const compTog = S.toggle({ label: "Bật bù đầu lạnh CJC (TC) / Đấu 3 dây (RTD)", checked: true, onChange: render });
    const stTrue = S.stat("Giá trị thực", "—");
    const stRead = S.stat("Giá trị hiển thị", "—");
    const stErr = S.stat("Sai số", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [modeSel.el, tmS.el, trefS.el, compTog.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stTrue.el, stRead.el, stErr.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Tắt bù đầu lạnh (CJC) trên Type K để thấy sai số bằng chính T_ref. Chuyển sang RTD Pt100 2 dây để thấy điện trở dây dẫn làm nhiệt độ đo cao giả tạo (~2.6 °C / 1 Ω)." }));

    function render() {
      const c = S.colors();
      const mode = modeSel.value, Tm = tmS.value, p2 = trefS.value, comp = compTog.checked;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      let readT = Tm, errT = 0, labelExtra = "";
      if (mode === "tc") {
        // Type K approx ~40.9 µV/°C
        const mvMeas = (Tm - p2) * 0.0409;
        const mvRef = p2 * 0.0409;
        readT = comp ? (mvMeas + mvRef) / 0.0409 : mvMeas / 0.0409;
        errT = readT - Tm;
        labelExtra = "Type K (~40.9 µV/°C) · EMF mạch = " + mvMeas.toFixed(2) + " mV" + (comp ? " + CJC " + mvRef.toFixed(2) + " mV" : " (KHÔNG CJC)");
      } else {
        const rWire = p2 / 10; // 0–6 Ω each wire
        const rRtd = 100 * (1 + 0.00385 * Tm);
        const rSeen = comp ? rRtd : (rRtd + 2 * rWire);
        readT = (rSeen / 100 - 1) / 0.00385;
        errT = readT - Tm;
        labelExtra = "Pt100 (" + (comp ? "3 dây bù cáp" : "2 dây không bù") + ") · R_dây = " + rWire.toFixed(1) + " Ω/sợi · R_thực = " + rRtd.toFixed(2) + " Ω";
      }

      // Draw temperature bar comparison
      ctx.fillStyle = c.text; ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.fillText(labelExtra, 36, 36);

      const bx = 140, bw = 480;
      const drawBar = (y, lbl, val, col) => {
        ctx.fillStyle = c.muted; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.fillText(lbl, 36, y + 20);
        ctx.fillStyle = c.surfaceAlt; ctx.fillRect(bx, y, bw, 30);
        ctx.fillStyle = col; ctx.fillRect(bx, y, Math.max(0, Math.min(1, val / 520)) * bw, 30);
        ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
        ctx.fillText(val.toFixed(1) + " °C", bx + bw + 12, y + 20);
      };
      drawBar(75, "Nhiệt thực", Tm, c.cGreen);
      drawBar(130, "Đồng hồ đọc", readT, Math.abs(errT) < 0.2 ? c.cBlue : c.cRed);

      ctx.fillStyle = Math.abs(errT) < 0.2 ? c.cGreen : c.cRed;
      ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.fillText(Math.abs(errT) < 0.2 ? "✓ ĐÃ BÙ CHÍNH XÁC — Sai số = 0.0 °C" : "⚠ SAI SỐ ĐO: " + (errT > 0 ? "+" : "") + errT.toFixed(1) + " °C", 36, 192);

      stTrue.set(Tm.toFixed(1) + " °C", c.cGreen);
      stRead.set(readT.toFixed(1) + " °C", Math.abs(errT) < 0.2 ? c.cBlue : c.cRed);
      stErr.set((errT >= 0 ? "+" : "") + errT.toFixed(1) + " °C", Math.abs(errT) < 0.2 ? c.cGreen : c.cRed);
    }
    render();
    return { render };
  });
})();
