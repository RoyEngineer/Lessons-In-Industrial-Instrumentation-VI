// Interactive Simulations Part 3: Sims 15–20 (Ch.22, Ch.24, Ch.27, Ch.28, Ch.29/30, Ch.32)
(function () {
  const S = window.LIII_SIMS;
  if (!S) return;

  // 15. Ch.22 — Orifice Plate Flow, Vena Contracta & Square-Root Extraction
  S.register("orifice_flow", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    const qS = S.slider({ label: "Lưu lượng thực Q (%)", min: 0, max: 100, step: 1, value: 50, unit: "%", onInput: render });
    const betaS = S.slider({ label: "Tỷ số đường kính β = d/D", min: 0.3, max: 0.75, step: 0.05, value: 0.55, dec: 2, onInput: render });
    const stDp = S.stat("Chênh áp ΔP (%)", "—");
    const stSqrt = S.stat("Sau trích căn √ΔP", "—");
    const stLoss = S.stat("Tổn thất áp vĩnh viễn", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [qS.el, betaS.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stDp.el, stSqrt.el, stLoss.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Quan hệ phi tuyến ΔP ∝ Q² khiến lưu lượng 50% chỉ tạo ra 25% chênh áp! Bộ trích căn bậc hai (square-root extractor) giúp đưa tín hiệu trở về tuyến tính với lưu lượng." }));

    function render() {
      const c = S.colors();
      const q = qS.value / 100, beta = betaS.value;
      const dpPct = q * q * 100;
      const permLossPct = (1 - beta * beta * 0.95) * dpPct;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Left: Pipe & Orifice Plate + Pressure Profile
      const px = 30, py = 46, pw = 320, ph = 92;
      ctx.fillStyle = c.dark ? "rgba(56,189,248,0.16)" : "rgba(14,165,233,0.14)";
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py); ctx.moveTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();

      // Orifice restriction
      const ox = px + 115, gap = ph * beta;
      ctx.fillStyle = c.muted;
      ctx.fillRect(ox - 5, py, 10, (ph - gap) / 2);
      ctx.fillRect(ox - 5, py + ph - (ph - gap) / 2, 10, (ph - gap) / 2);

      // Streamlines
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 1.6;
      [-0.65, 0, 0.65].forEach((f) => {
        const y0 = py + ph / 2 + f * (ph * 0.36);
        const yMid = py + ph / 2 + f * (gap * 0.34);
        ctx.beginPath();
        ctx.moveTo(px + 8, y0);
        ctx.bezierCurveTo(ox - 30, y0, ox - 10, yMid, ox + 38, yMid);
        ctx.bezierCurveTo(ox + 90, yMid, ox + 120, y0, px + pw - 10, y0);
        ctx.stroke();
      });

      // Pressure profile graph below pipe
      const pgy = 165, pgh = 70;
      S.drawGrid(ctx, px, pgy, pw, pgh, 6, 3, c.grid);
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 2.4;
      ctx.beginPath();
      const dip = 0.78 * (0.25 + q * 0.75);
      const pts = [[0, 0.18], [0.3, 0.15], [0.36, 0.12], [0.46, 0.18 + dip], [0.68, 0.18 + dip * 0.72], [1, 0.18 + dip * (1 - beta * 0.7)]];
      pts.forEach(([fx, fy], i) => {
        const x = px + fx * pw, y = pgy + fy * pgh;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.fillText("Tấm tiết lưu (Orifice) & Vena Contracta", px, 34);
      ctx.fillStyle = c.muted; ctx.fillText("Biên dạng áp suất dọc đường ống", px, pgy - 6);

      // Right: Quadratic vs Linearized Curve
      const gx = 405, gy = 38, gw = 285, gh = 195;
      S.drawGrid(ctx, gx, gy, gw, gh, 5, 5, c.grid);
      // Linear √ΔP
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy); ctx.stroke(); ctx.setLineDash([]);
      // Quadratic ΔP
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const f = i / 50;
        const x = gx + f * gw, y = gy + gh - f * f * gh;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = c.cOrange;
      ctx.beginPath(); ctx.arc(gx + q * gw, gy + gh - q * q * gh, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.cGreen;
      ctx.beginPath(); ctx.arc(gx + q * gw, gy + gh - q * gh, 6, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = c.text; ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.fillText("ΔP = Q² (cam) vs √ΔP (lục đứt)", gx, 24);

      stDp.set(dpPct.toFixed(1) + "%", c.cOrange);
      stSqrt.set((q * 100).toFixed(1) + "%", c.cGreen);
      stLoss.set("~" + permLossPct.toFixed(1) + "% ΔP_max", c.cRed);
    }
    render();
    return { render };
  });

  // 16. Ch.24 — Machine Vibration: Time Waveform & FFT Spectrum
  S.register("vibration_fft", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 280;
    const ctx = S.setupCanvas(canvas, W, H);
    const rpmS = S.slider({ label: "Tốc độ quay", min: 600, max: 3600, step: 60, value: 1800, unit: "RPM", onInput: render });
    const a1S = S.slider({ label: "1X Mất cân bằng (Unbalance)", min: 0, max: 10, step: 0.2, value: 5.0, unit: "mm/s", onInput: render });
    const a2S = S.slider({ label: "2X Lệch trục (Misalignment)", min: 0, max: 10, step: 0.2, value: 2.0, unit: "mm/s", onInput: render });
    const brS = S.slider({ label: "Mòn ổ bi (Bearing fault ~6.5X)", min: 0, max: 8, step: 0.2, value: 1.0, unit: "mm/s", onInput: render });
    let phase = 0, visible = false, raf = null;

    const stF1 = S.stat("Tần số 1X", "—");
    const stRms = S.stat("Vận tốc tổng RMS", "—");
    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [rpmS.el, a1S.el, a2S.el, brS.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stF1.el, stRms.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Đỉnh 1X cao → nghi ngờ mất cân bằng (unbalance). Đỉnh 2X cao → nghi ngờ lệch trục (misalignment). Năng lượng cao ở tần số cao (5X–10X) → cảnh báo hư hỏng ổ bi." }));

    function render() {
      const c = S.colors();
      const f1 = rpmS.value / 60, a1 = a1S.value, a2 = a2S.value, br = brS.value;
      const rms = Math.hypot(a1, a2, br) / Math.SQRT2;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Top: Time waveform
      const gx = 48, gy = 26, gw = W - 72, gh = 100;
      S.drawGrid(ctx, gx, gy, gw, gh, 8, 4, c.grid);
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 260; i++) {
        const t = (i / 260) * 0.1;
        const yVal = a1 * Math.sin(2 * Math.PI * f1 * t + phase) + a2 * Math.sin(2 * Math.PI * 2 * f1 * t + phase) + br * Math.sin(2 * Math.PI * 6.5 * f1 * t + phase);
        const y = gy + gh / 2 - (yVal / 22) * (gh * 0.45);
        if (i === 0) ctx.moveTo(gx + (i / 260) * gw, y); else ctx.lineTo(gx + (i / 260) * gw, y);
      }
      ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 11.5px Segoe UI, sans-serif";
      ctx.fillText("Dạng sóng thời gian (Time Waveform)", gx, 16);

      // Bottom: FFT Spectrum
      const sy = 162, sh = 94;
      S.drawGrid(ctx, gx, sy, gw, sh, 10, 4, c.grid);
      const maxFreq = 450;
      const peaks = [
        { f: f1, a: a1, col: c.cGreen, lbl: "1X" },
        { f: 2 * f1, a: a2, col: c.cOrange, lbl: "2X" },
        { f: 6.5 * f1, a: br, col: c.cRed, lbl: "Bearing" },
      ];
      peaks.forEach((pk) => {
        if (pk.f > maxFreq || pk.a <= 0.05) return;
        const bx = gx + (pk.f / maxFreq) * gw;
        const bh = (pk.a / 10) * sh;
        ctx.fillStyle = pk.col;
        ctx.fillRect(bx - 7, sy + sh - bh, 14, bh);
        ctx.fillStyle = c.text; ctx.font = "bold 10.5px Segoe UI, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(pk.lbl, bx, sy + sh - bh - 5);
      });
      ctx.textAlign = "left";
      ctx.fillStyle = c.text; ctx.font = "bold 11.5px Segoe UI, sans-serif";
      ctx.fillText("Phổ tần số FFT (0 – " + maxFreq + " Hz)", gx, sy - 8);

      stF1.set(f1.toFixed(1) + " Hz", c.accent);
      stRms.set(rms.toFixed(2) + " mm/s", rms > 4.5 ? c.cRed : rms > 2.8 ? c.cOrange : c.cGreen);
    }
    function loop() {
      if (!visible) { raf = null; return; }
      phase += 0.08;
      render();
      raf = requestAnimationFrame(loop);
    }
    S.observeVisibility(body, (v) => { visible = v; if (v && !raf) loop(); });
    render();
    return { render };
  });

  // 17. Ch.27 — Control Valve Characteristics: Inherent vs Installed
  S.register("valve_char", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 265;
    const ctx = S.setupCanvas(canvas, W, H);
    const stemS = S.slider({ label: "Độ mở ty van (Stem)", min: 0, max: 100, step: 1, value: 50, unit: "%", onInput: render });
    const authS = S.slider({ label: "Hệ số áp van (Authority N)", min: 0.05, max: 1.0, step: 0.05, value: 0.25, dec: 2, onInput: render });
    const stQ = S.stat("Linear (lắp đặt)", "—");
    const stEq = S.stat("Equal-% (lắp đặt)", "—");
    const stQo = S.stat("Quick-Open (lắp đặt)", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [stemS.el, authS.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stQ.el, stEq.el, stQo.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Đường nét đứt = Đặc tính nội tại (Inherent, ΔP cố định). Đường liền = Đặc tính lắp đặt thực tế (Installed). Khi sụt áp đường ống lớn (N nhỏ), van Equal-Percentage tự bù lại thành gần tuyến tính!" }));

    const R = 50;
    const inhLinear = (x) => x;
    const inhEq = (x) => (Math.pow(R, x) - 1) / (R - 1);
    const inhQo = (x) => Math.sqrt(x);
    const installed = (f, N) => f / Math.sqrt(N + (1 - N) * f * f);

    function render() {
      const c = S.colors();
      const xCur = stemS.value / 100, N = authS.value;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      const gx = 60, gy = 30, gw = 430, gh = 200;
      S.drawGrid(ctx, gx, gy, gw, gh, 5, 5, c.grid);

      const plot = (fn, col, dash) => {
        ctx.strokeStyle = col; ctx.lineWidth = dash ? 1.5 : 2.6; ctx.setLineDash(dash || []);
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = i / 100, y = fn(x);
          const px = gx + x * gw, py = gy + gh - y * gh;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke(); ctx.setLineDash([]);
      };
      plot(inhQo, c.cOrange, [5, 4]);
      plot(inhLinear, c.cBlue, [5, 4]);
      plot(inhEq, c.cGreen, [5, 4]);
      plot((x) => installed(inhQo(x), N), c.cOrange);
      plot((x) => installed(inhLinear(x), N), c.cBlue);
      plot((x) => installed(inhEq(x), N), c.cGreen);

      // Vertical marker
      const mx = gx + xCur * gw;
      ctx.strokeStyle = c.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx, gy + gh); ctx.stroke(); ctx.setLineDash([]);

      const qL = installed(inhLinear(xCur), N), qE = installed(inhEq(xCur), N), qQ = installed(inhQo(xCur), N);
      [[qQ, c.cOrange], [qL, c.cBlue], [qE, c.cGreen]].forEach(([v, col]) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mx, gy + gh - v * gh, 5.5, 0, Math.PI * 2); ctx.fill();
      });

      // Legend on right
      const lx = 515;
      ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.fillStyle = c.text;
      ctx.fillText("Chú thích (N = " + N.toFixed(2) + ")", lx, 52);
      [[c.cOrange, "Quick-Opening"], [c.cBlue, "Linear"], [c.cGreen, "Equal-Percentage"]].forEach(([col, txt], i) => {
        ctx.fillStyle = col; ctx.fillRect(lx, 74 + i * 26, 16, 4);
        ctx.fillStyle = c.text; ctx.font = "12px Segoe UI, sans-serif"; ctx.fillText(txt, lx + 24, 80 + i * 26);
      });
      ctx.fillStyle = c.muted; ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillText("── Lắp đặt (Installed)", lx, 168);
      ctx.fillText("- - - Nội tại (Inherent)", lx, 188);
      ctx.fillText("Độ mở van: " + (xCur * 100).toFixed(0) + "%", lx, 215);

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Đặc tính lưu lượng van (%Q theo % độ mở)", gx, 18);

      stQ.set((qL * 100).toFixed(1) + "%", c.cBlue);
      stEq.set((qE * 100).toFixed(1) + "%", c.cGreen);
      stQo.set((qQ * 100).toFixed(1) + "%", c.cOrange);
    }
    render();
    return { render };
  });

  // 18. Ch.28 — VFD PWM & V/Hz Control
  S.register("vfd_pwm", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 250;
    const ctx = S.setupCanvas(canvas, W, H);
    const fS = S.slider({ label: "Tần số đầu ra biến tần", min: 5, max: 90, step: 1, value: 35, unit: "Hz", onInput: render });
    const poleSel = S.select({
      label: "Số cực động cơ",
      value: "4",
      options: [
        { value: "2", label: "2 cực (3000 RPM @ 50Hz)" },
        { value: "4", label: "4 cực (1500 RPM @ 50Hz)" },
        { value: "6", label: "6 cực (1000 RPM @ 50Hz)" },
      ],
      onChange: render,
    });
    let angle = 0, visible = false, raf = null;
    const stV = S.stat("Điện áp ra V", "—");
    const stNs = S.stat("Tốc độ đồng bộ Ns", "—");
    const stZone = S.stat("Vùng mô-men", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [fS.el, poleSel.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stV.el, stNs.el, stZone.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Giữ tỷ số V/f không đổi đến tần số cơ bản (50 Hz → 380 V) để duy trì mô-men định mức. Trên 50 Hz, biến tần giữ áp 380 V (vùng giảm từ thông / công suất không đổi)." }));

    function render() {
      const c = S.colors();
      const f = fS.value, P = parseInt(poleSel.value, 10);
      const Vout = f <= 50 ? (380 * f) / 50 : 380;
      const Ns = (120 * f) / P;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Panel 1: PWM & sine current
      const px = 24, py = 34, pw = 250, ph = 180;
      S.drawGrid(ctx, px, py, pw, ph, 6, 4, c.grid);
      const mid = py + ph / 2;
      const amp = Math.min(1, f / 50) * 0.42;
      // PWM pulses
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 1.4;
      ctx.beginPath();
      const nPulses = 24;
      for (let k = 0; k < nPulses; k++) {
        const x0 = px + (k / nPulses) * pw, xW = pw / nPulses;
        const sVal = Math.sin((k / nPulses) * Math.PI * 2 + angle * 0.35);
        const duty = Math.abs(sVal) * Math.min(1, f / 50) * 0.85;
        const hi = sVal >= 0 ? mid - ph * 0.44 : mid + ph * 0.44;
        ctx.moveTo(x0, mid); ctx.lineTo(x0, hi); ctx.lineTo(x0 + xW * duty, hi); ctx.lineTo(x0 + xW * duty, mid); ctx.lineTo(x0 + xW, mid);
      }
      ctx.stroke();
      // Smoothed sine current
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x = px + (i / 100) * pw;
        const y = mid - Math.sin((i / 100) * Math.PI * 2 + angle * 0.35) * ph * amp;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 11.5px Segoe UI, sans-serif";
      ctx.fillText("Xung PWM & Dòng sin", px, 20);

      // Panel 2: V/f curve
      const gx = 308, gy = 34, gw = 200, gh = 180;
      S.drawGrid(ctx, gx, gy, gw, gh, 5, 4, c.grid);
      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx + (50 / 90) * gw, gy + 18);
      ctx.lineTo(gx + gw, gy + 18);
      ctx.stroke();
      ctx.fillStyle = c.cGreen;
      ctx.beginPath(); ctx.arc(gx + (f / 90) * gw, gy + gh - (Vout / 380) * (gh - 18), 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.text; ctx.font = "bold 11.5px Segoe UI, sans-serif";
      ctx.fillText("Đặc tuyến V / Hz", gx, 20);
      ctx.fillStyle = c.muted; ctx.font = "10.5px Segoe UI, sans-serif";
      ctx.fillText("0", gx - 8, gy + gh + 14); ctx.fillText("50Hz", gx + (50 / 90) * gw - 12, gy + gh + 14); ctx.fillText("90Hz", gx + gw - 18, gy + gh + 14);

      // Panel 3: Rotating rotor
      const rx = 615, ry = 124, rr = 62;
      ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(rx - Math.cos(angle) * (rr - 12), ry - Math.sin(angle) * (rr - 12)); ctx.lineTo(rx + Math.cos(angle) * (rr - 12), ry + Math.sin(angle) * (rr - 12)); ctx.stroke();
      ctx.fillStyle = c.cRed; ctx.beginPath(); ctx.arc(rx + Math.cos(angle) * (rr - 12), ry + Math.sin(angle) * (rr - 12), 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.text; ctx.font = "bold 11.5px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Từ trường quay", rx, 20);
      ctx.fillText(Ns.toFixed(0) + " RPM", rx, ry + rr + 22);
      ctx.textAlign = "left";

      stV.set(Vout.toFixed(0) + " V", c.cGreen);
      stNs.set(Ns.toFixed(0) + " RPM", c.accent);
      stZone.set(f <= 50 ? "Mô-men không đổi" : "Giảm từ thông (HP const)", f <= 50 ? c.cGreen : c.cOrange);
    }

    function loop() {
      if (!visible) { raf = null; return; }
      angle += 0.0025 * fS.value;
      render();
      raf = requestAnimationFrame(loop);
    }
    S.observeVisibility(body, (v) => { visible = v; if (v && !raf) loop(); });
    render();
    return { render };
  });

  // 19. Ch.29 & Ch.30 — FLAGSHIP Real-Time FOPDT Closed-Loop PID Simulator
  S.register("pid_loop", function (body) {
    const canvas = S.el("canvas");
    const W = 740, H = 290;
    const ctx = S.setupCanvas(canvas, W, H);

    const spS = S.slider({ label: "Setpoint (SP)", min: 10, max: 90, step: 1, value: 60, unit: "%", onInput: () => { maxOs = 0; } });
    const kpS = S.slider({ label: "Độ lợi Kp", min: 0.1, max: 8, step: 0.1, value: 1.8, dec: 1 });
    const tiS = S.slider({ label: "Tích phân τi (0 = Tắt I)", min: 0, max: 30, step: 0.5, value: 6.0, dec: 1, unit: "s" });
    const tdS = S.slider({ label: "Vi phân τd (0 = Tắt D)", min: 0, max: 8, step: 0.2, value: 0.8, dec: 1, unit: "s" });
    const lagS = S.slider({ label: "Quán tính quá trình τ", min: 1, max: 20, step: 0.5, value: 6.0, dec: 1, unit: "s" });
    const dtS = S.slider({ label: "Thời gian chết θd", min: 0, max: 8, step: 0.5, value: 1.5, dec: 1, unit: "s" });
    const procSel = S.select({
      label: "Kiểu quá trình",
      value: "self",
      options: [
        { value: "self", label: "Tự điều chỉnh (Self-Regulating)" },
        { value: "int", label: "Tích phân (Integrating / Level)" },
      ],
      onChange: resetSim,
    });
    const modeTog = S.toggle({ label: "Chế độ AUTO (bỏ tích = MANUAL)", checked: true });
    const manS = S.slider({ label: "MV tay (Manual Output)", min: 0, max: 100, step: 1, value: 45, unit: "%" });

    let pv = 40, mv = 40, integ = 40, prevErr = 0, prevPv = 40, loadDist = 0, maxOs = 0;
    let delayBuf = [], hist = [], running = true, visible = false, raf = null;

    function resetSim() {
      pv = 40; mv = 40; integ = 40; prevErr = 0; prevPv = 40; loadDist = 0; maxOs = 0;
      delayBuf = Array(200).fill(40);
      hist = [];
      for (let i = 0; i < 200; i++) hist.push({ sp: spS.value, pv, mv });
      render();
    }
    const preset = (lbl, kp, ti, td, sp) => S.btn(lbl, () => {
      kpS.setValue(kp); tiS.setValue(ti); tdS.setValue(td); if (sp != null) spS.setValue(sp); maxOs = 0;
    });
    const btnPlay = S.btn("⏸ Tạm dừng", () => {
      running = !running;
      btnPlay.textContent = running ? "⏸ Tạm dừng" : "▶ Tiếp tục";
      if (running && visible && !raf) loop();
    });

    const stPv = S.stat("PV", "40.0%");
    const stSp = S.stat("SP", "60.0%");
    const stMv = S.stat("MV (Output)", "40.0%");
    const stErr = S.stat("Sai số e", "20.0%");
    const stOs = S.stat("Vọt lố max", "0.0%");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [
      preset("Chỉ P (Offset)", 1.5, 0, 0),
      preset("PI êm", 1.2, 8.0, 0),
      preset("PID tối ưu", 2.0, 5.5, 1.0),
      preset("Dao động gắt", 5.2, 1.8, 0),
      S.btn("⚡ Nhiễu +15%", () => { loadDist += 15; }),
      S.btn("⚡ Nhiễu −15%", () => { loadDist -= 15; }),
      btnPlay,
      S.btn("↺ Reset", resetSim),
    ]));
    body.appendChild(S.el("div", { class: "sim-controls" }, [spS.el, kpS.el, tiS.el, tdS.el, lagS.el, dtS.el, procSel.el, manS.el, modeTog.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stPv.el, stSp.el, stMv.el, stErr.el, stOs.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Thử bấm “Chỉ P (Offset)” để thấy sai lệch tĩnh không bao giờ về 0, sau đó bấm “PID tối ưu” hoặc tăng thời gian chết θd để cảm nhận rõ lý do chỉnh định PID cần hiểu động lực học quá trình!" }));

    function step() {
      const dt = 0.08;
      const sp = spS.value, kp = kpS.value, ti = tiS.value, td = tdS.value;
      const tau = lagS.value, deadSteps = Math.max(1, Math.min(180, Math.round(dtS.value / dt)));
      const err = sp - pv;

      if (modeTog.checked) {
        const pTerm = kp * err;
        const dTerm = -kp * td * ((pv - prevPv) / dt); // derivative on PV (no kick)
        if (ti > 0) {
          // Anti-windup clamping
          const tentMv = pTerm + integ + dTerm;
          if (!((tentMv >= 100 && err > 0) || (tentMv <= 0 && err < 0))) {
            integ += (kp / ti) * err * dt;
          }
        }
        mv = Math.max(0, Math.min(100, pTerm + integ + dTerm));
      } else {
        mv = manS.value;
        integ = mv; // bumpless transfer tracking
      }

      delayBuf.push(mv);
      const uDelay = delayBuf.length > deadSteps ? delayBuf[delayBuf.length - deadSteps] : delayBuf[0];
      if (delayBuf.length > 210) delayBuf.shift();

      prevPv = pv;
      prevErr = err;
      if (procSel.value === "self") {
        const gain = 1.0;
        pv += ((gain * uDelay + loadDist - pv) / tau) * dt;
      } else {
        pv += ((uDelay - 50 + loadDist) / (tau * 2.5)) * dt;
      }
      pv = Math.max(0, Math.min(100, pv));

      if (pv > sp && pv - sp > maxOs) maxOs = pv - sp;
      hist.push({ sp, pv, mv });
      if (hist.length > 220) hist.shift();
    }

    function render() {
      const c = S.colors();
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const gx = 48, gy = 26, gw = W - 68, gh = H - 52;
      S.drawGrid(ctx, gx, gy, gw, gh, 10, 5, c.grid);

      const draw = (key, col, dash) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.setLineDash(dash || []);
        ctx.beginPath();
        hist.forEach((h, i) => {
          const x = gx + (i / Math.max(1, hist.length - 1)) * gw;
          const y = gy + gh - (h[key] / 100) * gh;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke(); ctx.setLineDash([]);
      };
      draw("sp", c.cGreen, [6, 4]);
      draw("mv", c.cOrange);
      draw("pv", c.cBlue);

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Bộ ghi xu hướng PID thời gian thực: PV (xanh) · SP (lục đứt) · MV (cam)", gx, 16);
      ctx.fillStyle = c.muted; ctx.font = "11px Segoe UI, sans-serif";
      [0, 20, 40, 60, 80, 100].forEach((v) => ctx.fillText(v + "%", 8, gy + gh - (v / 100) * gh + 4));

      const err = spS.value - pv;
      stPv.set(pv.toFixed(1) + "%", c.cBlue);
      stSp.set(spS.value.toFixed(0) + "%", c.cGreen);
      stMv.set(mv.toFixed(1) + "%", c.cOrange);
      stErr.set((err >= 0 ? "+" : "") + err.toFixed(1) + "%", Math.abs(err) < 1 ? c.cGreen : c.cRed);
      stOs.set(maxOs.toFixed(1) + "%", maxOs > 10 ? c.cRed : c.accent);
    }

    function loop() {
      if (!running || !visible) { raf = null; return; }
      step();
      render();
      raf = requestAnimationFrame(loop);
    }
    resetSim();
    S.observeVisibility(body, (v) => { visible = v; if (v && running && !raf) loop(); });
    return { render };
  });

  // 20. Ch.32 — SIS Voting Architectures (1oo1, 1oo2, 2oo2, 2oo3) & SIL Calculator
  S.register("sis_voting", function (body) {
    const archSel = S.select({
      label: "Kiến trúc bỏ phiếu (Voting)",
      value: "2oo3",
      options: [
        { value: "1oo1", label: "1oo1 (1 cảm biến — cơ bản)" },
        { value: "1oo2", label: "1oo2 (ưu tiên an toàn)" },
        { value: "2oo2", label: "2oo2 (ưu tiên độ sẵn sàng)" },
        { value: "2oo3", label: "2oo3 (cân bằng an toàn & sẵn sàng)" },
      ],
      onChange: render,
    });
    const pfdS = S.slider({ label: "PFD mỗi cảm biến (×10⁻³)", min: 1, max: 50, step: 1, value: 10, unit: "×10⁻³", onInput: render });
    const txStates = [false, false, false];
    const txBtns = [0, 1, 2].map((i) => {
      const b = S.btn("Bình thường (0)", () => {
        txStates[i] = !txStates[i];
        b.textContent = txStates[i] ? "⚠ TRIP (1)" : "Bình thường (0)";
        b.className = "btn " + (txStates[i] ? "btn-done-active" : "");
        b.style.background = txStates[i] ? "#dc2626" : "";
        b.style.borderColor = txStates[i] ? "#dc2626" : "";
        render();
      });
      return S.el("div", { class: "tx-card" }, [S.el("strong", { text: "Transmitter PT-" + (101 + i) }), b]);
    });

    const outBox = S.el("div", { class: "sim-ok-box", text: "" });
    const stPfd = S.stat("PFD hệ thống", "—");
    const stRrf = S.stat("RRF", "—");
    const stSil = S.stat("Cấp SIL (IEC 61508)", "—");

    body.appendChild(S.el("div", { class: "sim-controls" }, [archSel.el, pfdS.el]));
    body.appendChild(S.el("div", { class: "tx-card-row" }, txBtns));
    body.appendChild(outBox);
    body.appendChild(S.el("div", { class: "sim-stats" }, [stPfd.el, stRrf.el, stSil.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Bấm chuyển từng cảm biến sang trạng thái TRIP để xem bộ giải logic (Logic Solver) phản ứng thế nào theo kiến trúc 1oo1, 1oo2, 2oo2 hoặc 2oo3." }));

    function silOf(pfd) {
      if (pfd < 1e-4) return "SIL 4";
      if (pfd < 1e-3) return "SIL 3";
      if (pfd < 1e-2) return "SIL 2";
      if (pfd < 1e-1) return "SIL 1";
      return "Dưới SIL 1";
    }

    function render() {
      const c = S.colors();
      const arch = archSel.value;
      const p = pfdS.value * 1e-3;
      const activeCount = arch === "1oo1" ? (txStates[0] ? 1 : 0)
        : (arch === "1oo2" || arch === "2oo2") ? ((txStates[0] ? 1 : 0) + (txStates[1] ? 1 : 0))
        : ((txStates[0] ? 1 : 0) + (txStates[1] ? 1 : 0) + (txStates[2] ? 1 : 0));

      let tripped = false, pfdSys = p;
      if (arch === "1oo1") { tripped = txStates[0]; pfdSys = p; }
      else if (arch === "1oo2") { tripped = activeCount >= 1; pfdSys = p * p; }
      else if (arch === "2oo2") { tripped = activeCount >= 2; pfdSys = 2 * p - p * p; }
      else { tripped = activeCount >= 2; pfdSys = 3 * p * p - 2 * p * p * p; }

      // Highlight used cards
      txBtns.forEach((card, i) => {
        const used = arch === "1oo1" ? i === 0 : (arch === "1oo2" || arch === "2oo2") ? i < 2 : true;
        card.style.opacity = used ? "1" : "0.4";
      });

      const rrf = 1 / Math.max(1e-9, pfdSys);
      const sil = silOf(pfdSys);
      outBox.className = tripped ? "sim-warn-box" : "sim-ok-box";
      outBox.textContent = tripped
        ? "🚨 NGÕ RA SIS: ĐÃ CẮT AN TOÀN (SAFE TRIP — " + activeCount + " phiếu đồng ý theo " + arch + ")"
        : "✓ NGÕ RA SIS: DUY TRÌ VẬN HÀNH BÌNH THƯỜNG (" + activeCount + " phiếu theo " + arch + ")";

      stPfd.set(pfdSys.toExponential(2), c.accent);
      stRrf.set(Math.round(rrf).toLocaleString("vi-VN"), c.cBlue);
      stSil.set(sil, sil === "SIL 3" || sil === "SIL 4" ? c.cGreen : sil === "SIL 2" ? c.cBlue : c.cOrange);
    }
    render();
    return { render };
  });
})();
