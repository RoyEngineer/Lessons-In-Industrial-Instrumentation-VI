// Interactive Simulations Part 1: Sims 1–7 (Ch.1, Ch.2, Ch.4, Ch.5, Ch.6, Ch.9, Ch.11)
(function () {
  const S = window.LIII_SIMS;
  if (!S) return;

  // 1. Ch.1 — Calculus: Differentiation & Integration
  S.register("calculus", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 310;
    const ctx = S.setupCanvas(canvas, W, H);
    const waveSel = S.select({
      label: "Dạng lưu lượng W(t)",
      value: "sine",
      options: [
        { value: "const", label: "Hằng số (Constant)" },
        { value: "step", label: "Bậc thang (Step)" },
        { value: "sine", label: "Điều chế sin (Throttling)" },
      ],
      onChange: render,
    });
    const tSlider = S.slider({ label: "Thời điểm t", min: 0.5, max: 10, step: 0.1, value: 6.2, unit: "phút", onInput: render });
    const stW = S.stat("W(t) tức thời", "—");
    const stSlope = S.stat("Độ dốc dm/dt", "—");
    const stMass = S.stat("Tích phân ∫W dt", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [waveSel.el, tSlider.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stW.el, stSlope.el, stMass.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Đồ thị trên biểu diễn lưu lượng W(t) (vùng tô màu là tích phân ∫W dt = tổng khối lượng tiêu thụ). Đồ thị dưới là khối lượng tích lũy m(t) với đường tiếp tuyến thể hiện đạo hàm dm/dt = W(t)." }));

    function flowFn(t, mode) {
      if (mode === "const") return 5;
      if (mode === "step") return t < 3 ? 2 : t < 6.5 ? 8 : 3.5;
      return 5 + 3.2 * Math.sin(t * 0.85);
    }
    function render() {
      const c = S.colors();
      const mode = waveSel.value;
      const tCur = tSlider.value;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg;
      ctx.fillRect(0, 0, W, H);

      const px = 56, pw = W - 80;
      const g1y = 22, g1h = 112;
      const g2y = 172, g2h = 112;

      S.drawGrid(ctx, px, g1y, pw, g1h, 10, 5, c.grid);
      S.drawGrid(ctx, px, g2y, pw, g2h, 10, 5, c.grid);

      const N = 240;
      const dt = 10 / N;
      const ts = [], ws = [], ms = [];
      let acc = 0;
      for (let i = 0; i <= N; i++) {
        const ti = i * dt;
        const wi = flowFn(ti, mode);
        if (i > 0) acc += 0.5 * (ws[i - 1] + wi) * dt;
        ts.push(ti); ws.push(wi); ms.push(acc);
      }
      const wMax = 10;
      const mMax = Math.max(60, Math.ceil(acc / 10) * 10);

      // Shaded integral area on top graph
      ctx.fillStyle = c.dark ? "rgba(56,189,248,0.22)" : "rgba(2,132,199,0.18)";
      ctx.beginPath();
      ctx.moveTo(px, g1y + g1h);
      for (let i = 0; i <= N && ts[i] <= tCur; i++) {
        ctx.lineTo(px + (ts[i] / 10) * pw, g1y + g1h - (ws[i] / wMax) * g1h);
      }
      const wCur = flowFn(tCur, mode);
      ctx.lineTo(px + (tCur / 10) * pw, g1y + g1h - (wCur / wMax) * g1h);
      ctx.lineTo(px + (tCur / 10) * pw, g1y + g1h);
      ctx.closePath();
      ctx.fill();

      // W(t) curve
      ctx.strokeStyle = c.cBlue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const x = px + (ts[i] / 10) * pw;
        const y = g1y + g1h - (ws[i] / wMax) * g1h;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Compute m(tCur)
      const idx = Math.min(N, Math.floor(tCur / dt));
      const mCur = ms[idx] + (idx < N ? (tCur - ts[idx]) * (ws[idx] + wCur) * 0.5 : 0);

      // m(t) curve
      ctx.strokeStyle = c.cGreen;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const x = px + (ts[i] / 10) * pw;
        const y = g2y + g2h - (ms[i] / mMax) * g2h;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Tangent line on m(t)
      const tx0 = Math.max(0, tCur - 1.3), tx1 = Math.min(10, tCur + 1.3);
      ctx.strokeStyle = c.cOrange;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(px + (tx0 / 10) * pw, g2y + g2h - ((mCur + wCur * (tx0 - tCur)) / mMax) * g2h);
      ctx.lineTo(px + (tx1 / 10) * pw, g2y + g2h - ((mCur + wCur * (tx1 - tCur)) / mMax) * g2h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active dots & vertical guide
      const cx = px + (tCur / 10) * pw;
      ctx.strokeStyle = c.muted;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cx, g1y); ctx.lineTo(cx, g2y + g2h); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = c.cBlue;
      ctx.beginPath(); ctx.arc(cx, g1y + g1h - (wCur / wMax) * g1h, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.cOrange;
      ctx.beginPath(); ctx.arc(cx, g2y + g2h - (mCur / mMax) * g2h, 5, 0, Math.PI * 2); ctx.fill();

      // Labels
      ctx.fillStyle = c.text;
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Lưu lượng W(t) [kg/phút] — Tích phân = diện tích tô màu", px + 6, g1y - 6);
      ctx.fillText("Khối lượng tích lũy m(t) [kg] — Đạo hàm = độ dốc tiếp tuyến", px + 6, g2y - 6);
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillStyle = c.muted;
      ctx.fillText("0", px - 18, g1y + g1h + 4);
      ctx.fillText(wMax.toString(), px - 22, g1y + 8);
      ctx.fillText("0", px - 18, g2y + g2h + 4);
      ctx.fillText(mMax.toString(), px - 24, g2y + 8);
      ctx.fillText("0", px - 3, g2y + g2h + 15);
      ctx.fillText("5 phút", px + pw / 2 - 16, g2y + g2h + 15);
      ctx.fillText("10 phút", px + pw - 22, g2y + g2h + 15);

      stW.set(wCur.toFixed(2) + " kg/phút", c.cBlue);
      stSlope.set(wCur.toFixed(2) + " kg/phút", c.cOrange);
      stMass.set(mCur.toFixed(1) + " kg", c.cGreen);
    }
    render();
    return { render };
  });

  // 2. Ch.2 — Hydrostatic Pressure & Buoyancy
  S.register("hydrostatic", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 290;
    const ctx = S.setupCanvas(canvas, W, H);
    const fluidSel = S.select({
      label: "Chất lỏng mẫu",
      value: "1.00",
      options: [
        { value: "0.85", label: "Dầu (SG = 0.85)" },
        { value: "1.00", label: "Nước (SG = 1.00)" },
        { value: "1.84", label: "Axit H₂SO₄ (SG = 1.84)" },
        { value: "13.6", label: "Thủy ngân (SG = 13.6)" },
      ],
      onChange: (v) => { sgSlider.setValue(parseFloat(v), true); render(); },
    });
    const sgSlider = S.slider({ label: "Tỷ trọng SG", min: 0.5, max: 13.6, step: 0.05, value: 1.0, dec: 2, onInput: render });
    const hSlider = S.slider({ label: "Chiều cao cột chất lỏng h", min: 0, max: 10, step: 0.1, value: 6.5, unit: "m", onInput: render });
    const blkSlider = S.slider({ label: "Độ sâu vật nổi (0.05 m³)", min: 0, max: 10, step: 0.1, value: 3.0, unit: "m", onInput: render });

    const stKpa = S.stat("Áp suất (kPa)", "—");
    const stPsi = S.stat("Áp suất (PSI)", "—");
    const stInH2o = S.stat("Áp suất (inH₂O)", "—");
    const stFb = S.stat("Lực đẩy nổi Fb", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [fluidSel.el, sgSlider.el, hSlider.el, blkSlider.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stKpa.el, stPsi.el, stInH2o.el, stFb.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Công thức: P = ρ·g·h = (SG × 1000)·9.81·h. Lực đẩy nổi Archimedes: Fb = ρ·g·V_chìm (với khối vật mẫu có thể tích 0.05 m³, cao 1 m)." }));

    function render() {
      const c = S.colors();
      const sg = sgSlider.value, h = hSlider.value, d = blkSlider.value;
      const rho = sg * 1000;
      const pPa = rho * 9.81 * h;
      const pKpa = pPa / 1000;
      const pPsi = pKpa * 0.1450377;
      const pInH2o = pKpa * 4.01463;

      // Submerged fraction of 1m-tall block centered at depth d above tank bottom
      const blockBot = Math.max(0, d - 0.5), blockTop = blockBot + 1.0;
      const subH = Math.max(0, Math.min(h, blockTop) - blockBot);
      const vSub = 0.05 * subH;
      const fb = rho * 9.81 * vSub;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg;
      ctx.fillRect(0, 0, W, H);

      const tx = 140, ty = 30, tw = 220, th = 220;
      const fillH = (h / 10) * th;
      // Liquid color by SG
      const liqCol = sg > 5 ? "rgba(148,163,184,0.72)" : sg > 1.3 ? "rgba(234,179,8,0.42)" : sg < 0.92 ? "rgba(245,158,11,0.38)" : "rgba(14,165,233,0.42)";
      ctx.fillStyle = liqCol;
      ctx.fillRect(tx, ty + th - fillH, tw, fillH);

      // Tank walls
      ctx.strokeStyle = c.text;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.lineTo(tx + tw, ty);
      ctx.stroke();

      // Depth ticks
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillStyle = c.muted;
      for (let m = 0; m <= 10; m += 2) {
        const y = ty + th - (m / 10) * th;
        ctx.fillText(m + " m", tx - 36, y + 4);
        ctx.beginPath(); ctx.moveTo(tx - 6, y); ctx.lineTo(tx, y); ctx.strokeStyle = c.muted; ctx.lineWidth = 1; ctx.stroke();
      }

      // Submerged block
      const bx = tx + tw / 2 - 26;
      const byTop = ty + th - (blockTop / 10) * th;
      const bh = (1.0 / 10) * th;
      ctx.fillStyle = c.cOrange;
      ctx.fillRect(bx, byTop, 52, bh);
      ctx.strokeStyle = c.text;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, byTop, 52, bh);
      // Buoyancy vector
      if (fb > 1) {
        const len = Math.min(72, Math.max(18, Math.log10(fb + 10) * 18));
        ctx.strokeStyle = c.cGreen; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx + 26, byTop); ctx.lineTo(bx + 26, byTop - len); ctx.stroke();
        ctx.fillStyle = c.cGreen;
        ctx.beginPath(); ctx.moveTo(bx + 26, byTop - len - 8); ctx.lineTo(bx + 20, byTop - len + 2); ctx.lineTo(bx + 32, byTop - len + 2); ctx.closePath(); ctx.fill();
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.fillText("Fb = " + fb.toFixed(0) + " N", bx + 36, byTop - len / 2);
      }

      // Bottom pressure gauge
      const gx = 510, gy = 140, gr = 74;
      ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx + tw, ty + th - 16); ctx.lineTo(gx - gr, ty + th - 16); ctx.lineTo(gx - gr, gy); ctx.stroke();
      ctx.fillStyle = c.surface;
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();

      const maxScale = sg > 5 ? 1400 : 200;
      const frac = Math.min(1, pKpa / maxScale);
      const ang = (Math.PI * 0.75) + frac * (Math.PI * 1.5);
      ctx.strokeStyle = c.cRed; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(ang) * (gr - 16), gy + Math.sin(ang) * (gr - 16)); ctx.stroke();
      ctx.fillStyle = c.text;
      ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = "bold 14px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pKpa.toFixed(1) + " kPa", gx, gy + 36);
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillStyle = c.muted;
      ctx.fillText("Thang đo 0–" + maxScale + " kPa", gx, gy + 54);
      ctx.fillText("Áp suất đáy bồn", gx, gy - gr - 12);
      ctx.textAlign = "left";

      // Title
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Bồn chứa (SG = " + sg.toFixed(2) + ", ρ = " + rho.toFixed(0) + " kg/m³)", tx, ty - 10);

      stKpa.set(pKpa.toFixed(2) + " kPa", c.cBlue);
      stPsi.set(pPsi.toFixed(2) + " PSI", c.accent);
      stInH2o.set(pInH2o.toFixed(1) + " inH₂O", c.cTeal);
      stFb.set(fb.toFixed(0) + " N", c.cGreen);
    }
    render();
    return { render };
  });

  // 3. Ch.4 — Wheatstone Bridge
  S.register("wheatstone", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 290;
    const ctx = S.setupCanvas(canvas, W, H);
    const vs = S.slider({ label: "Nguồn Vs", min: 1, max: 24, step: 0.5, value: 10, unit: "V", onInput: render });
    const r1 = S.slider({ label: "Điện trở R1", min: 50, max: 500, step: 5, value: 100, unit: "Ω", onInput: render });
    const r2 = S.slider({ label: "Điện trở R2", min: 50, max: 500, step: 5, value: 100, unit: "Ω", onInput: render });
    const r3 = S.slider({ label: "Biến trở cân bằng R3", min: 50, max: 500, step: 1, value: 100, unit: "Ω", onInput: render });
    const rx = S.slider({ label: "Cảm biến Rx", min: 50, max: 500, step: 1, value: 120, unit: "Ω", onInput: render });

    const btnNull = S.btn("⚖ Cân bằng tự động (Null)", () => {
      const target = (r2.value / r1.value) * rx.value;
      r3.setValue(Math.max(50, Math.min(500, Math.round(target))));
    }, "btn-primary");

    const stVa = S.stat("Điện áp nút A", "—");
    const stVb = S.stat("Điện áp nút B", "—");
    const stVab = S.stat("Chênh áp V_AB", "—");
    const stStat = S.stat("Trạng thái cầu", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [vs.el, r1.el, r2.el, r3.el, rx.el]));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnNull]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stVa.el, stVb.el, stVab.el, stStat.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Cầu cân bằng (V_AB = 0 V) khi R1 / R2 = Rx / R3, tức Rx = R3 · (R1 / R2)." }));

    function drawResistor(x1, y1, x2, y2, label, col) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx - ux * 28, my - uy * 28);
      for (let i = 0; i < 6; i++) {
        const s = -24 + i * 9;
        const off = i % 2 === 0 ? 9 : -9;
        ctx.lineTo(mx + ux * s + nx * off, my + uy * s + ny * off);
      }
      ctx.lineTo(mx + ux * 28, my + uy * 28);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, mx + nx * 24, my + ny * 22);
      ctx.textAlign = "left";
    }

    function render() {
      const c = S.colors();
      const V = vs.value, R1 = r1.value, R2 = r2.value, R3 = r3.value, Rx = rx.value;
      const Va = V * (R3 / (R1 + R3));
      const Vb = V * (Rx / (R2 + Rx));
      const Vab = Va - Vb;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      const top = [360, 36], bot = [360, 254], left = [200, 145], right = [520, 145];
      // Battery on left
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(top[0], top[1]); ctx.lineTo(80, top[1]); ctx.lineTo(80, 132);
      ctx.moveTo(80, 158); ctx.lineTo(80, bot[1]); ctx.lineTo(bot[0], bot[1]);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(64, 132); ctx.lineTo(96, 132); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(72, 158); ctx.lineTo(88, 158); ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.fillText("Vs = " + V.toFixed(1) + " V", 20, 150);

      drawResistor(top[0], top[1], left[0], left[1], "R1=" + R1 + "Ω", c.text);
      drawResistor(top[0], top[1], right[0], right[1], "R2=" + R2 + "Ω", c.text);
      drawResistor(left[0], left[1], bot[0], bot[1], "R3=" + R3 + "Ω", c.cBlue);
      drawResistor(right[0], right[1], bot[0], bot[1], "Rx=" + Rx + "Ω", c.cOrange);

      // Center voltmeter
      ctx.strokeStyle = Math.abs(Vab) < 0.03 ? c.cGreen : c.cRed; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(left[0], left[1]); ctx.lineTo(318, 145); ctx.moveTo(402, 145); ctx.lineTo(right[0], right[1]); ctx.stroke();
      ctx.fillStyle = c.surface;
      ctx.beginPath(); ctx.arc(360, 145, 42, 0, Math.PI * 2); ctx.fill();
      ctx.stroke();
      ctx.fillStyle = Math.abs(Vab) < 0.03 ? c.cGreen : c.cRed;
      ctx.font = "bold 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText((Vab >= 0 ? "+" : "") + Vab.toFixed(3) + " V", 360, 149);
      ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = c.muted;
      ctx.fillText("V_AB", 360, 166);
      ctx.fillText("A", left[0] - 14, left[1] + 4);
      ctx.fillText("B", right[0] + 14, right[1] + 4);
      ctx.textAlign = "left";

      stVa.set(Va.toFixed(3) + " V", c.cBlue);
      stVb.set(Vb.toFixed(3) + " V", c.cOrange);
      stVab.set((Vab >= 0 ? "+" : "") + Vab.toFixed(3) + " V", Math.abs(Vab) < 0.03 ? c.cGreen : c.cRed);
      stStat.set(Math.abs(Vab) < 0.03 ? "CÂN BẰNG (NULL)" : "LỆCH CẦU", Math.abs(Vab) < 0.03 ? c.cGreen : c.cRed);
    }
    render();
    return { render };
  });

  // 4. Ch.5 — Phasor & RLC Resonance
  S.register("phasor_rlc", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 280;
    const ctx = S.setupCanvas(canvas, W, H);
    const rS = S.slider({ label: "Điện trở R", min: 5, max: 200, step: 5, value: 50, unit: "Ω", onInput: render });
    const lS = S.slider({ label: "Độ tự cảm L", min: 10, max: 500, step: 5, value: 150, unit: "mH", onInput: render });
    const cS = S.slider({ label: "Điện dung C", min: 1, max: 100, step: 1, value: 47, unit: "µF", onInput: render });
    const fS = S.slider({ label: "Tần số f", min: 10, max: 200, step: 1, value: 60, unit: "Hz", onInput: render });

    let playing = true, visible = false, phase = 0, raf = null;
    const btnPlay = S.btn("⏸ Tạm dừng", () => {
      playing = !playing;
      btnPlay.textContent = playing ? "⏸ Tạm dừng" : "▶ Chạy pha-zơ";
      if (playing && visible) loop();
    });
    const btnRes = S.btn("🎯 Điểm cộng hưởng (f_r)", () => {
      const fr = 1 / (2 * Math.PI * Math.sqrt((lS.value / 1000) * (cS.value / 1e6)));
      fS.setValue(Math.max(10, Math.min(200, Math.round(fr))));
    }, "btn-primary");

    const stZ = S.stat("Tổng trở Z", "—");
    const stAng = S.stat("Góc lệch pha θ", "—");
    const stXL = S.stat("XL / XC", "—");
    const stFr = S.stat("Tần số cộng hưởng fr", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [rS.el, lS.el, cS.el, fS.el]));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnPlay, btnRes]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stZ.el, stAng.el, stXL.el, stFr.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Mạch RLC nối tiếp (Vs = 120 V hiệu dụng). Tại tần số cộng hưởng fr = 1/(2π√LC), cảm kháng XL = XC, tổng trở cực tiểu Z = R và dòng điện cùng pha với áp (θ = 0°)." }));

    function arrow(x0, y0, x1, y1, col, lbl) {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      const a = Math.atan2(y1 - y0, x1 - x0);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 8 * Math.cos(a - 0.4), y1 - 8 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 8 * Math.cos(a + 0.4), y1 - 8 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
      if (lbl) { ctx.font = "bold 11px Segoe UI, sans-serif"; ctx.fillText(lbl, x1 + 5, y1 + 4); }
    }

    function render() {
      const c = S.colors();
      const R = rS.value, L = lS.value / 1000, C = cS.value / 1e6, f = fS.value;
      const w = 2 * Math.PI * f;
      const XL = w * L, XC = 1 / (w * C);
      const X = XL - XC;
      const Z = Math.hypot(R, X);
      const theta = Math.atan2(X, R);
      const fr = 1 / (2 * Math.PI * Math.sqrt(L * C));
      const I = 120 / Z;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // Left: Rotating phasor diagram
      const cx = 135, cy = 145, rad = 92;
      ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - rad - 12, cy); ctx.lineTo(cx + rad + 12, cy); ctx.moveTo(cx, cy - rad - 12); ctx.lineTo(cx, cy + rad + 12); ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Giản đồ Pha-zơ (Phasor)", cx - 72, 22);

      const vScale = rad / Math.max(120, Math.hypot(I * R, I * XL, I * XC) * 0.9);
      const angI = -phase;
      const angV = angI - theta;
      arrow(cx, cy, cx + Math.cos(angI) * 62, cy + Math.sin(angI) * 62, c.cGreen, "I");
      arrow(cx, cy, cx + Math.cos(angV) * (120 * vScale * 0.85), cy + Math.sin(angV) * (120 * vScale * 0.85), c.cBlue, "Vs");
      arrow(cx, cy, cx + Math.cos(angI - Math.PI / 2) * Math.min(rad, I * XL * vScale * 0.5), cy + Math.sin(angI - Math.PI / 2) * Math.min(rad, I * XL * vScale * 0.5), c.cOrange, "VL");
      arrow(cx, cy, cx + Math.cos(angI + Math.PI / 2) * Math.min(rad, I * XC * vScale * 0.5), cy + Math.sin(angI + Math.PI / 2) * Math.min(rad, I * XC * vScale * 0.5), c.cPurple, "VC");

      // Right: Sine waves v(t), i(t)
      const gx = 290, gy = 38, gw = 405, gh = 205;
      S.drawGrid(ctx, gx, gy, gw, gh, 8, 6, c.grid);
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Sóng sin theo thời gian — v(t) (xanh) & i(t) (lục)", gx, 22);

      const midY = gy + gh / 2;
      ctx.strokeStyle = c.cBlue; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = gx + (gw * i) / 160;
        const a = (i / 160) * Math.PI * 4 + phase;
        const y = midY - Math.sin(a + theta) * (gh * 0.42);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = c.cGreen; ctx.lineWidth = 2.4; ctx.beginPath();
      const iAmp = Math.min(0.42, (I / (120 / R)) * 0.36 + 0.08);
      for (let i = 0; i <= 160; i++) {
        const x = gx + (gw * i) / 160;
        const a = (i / 160) * Math.PI * 4 + phase;
        const y = midY - Math.sin(a) * (gh * iAmp);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      stZ.set(Z.toFixed(1) + " Ω", c.accent);
      const deg = (theta * 180) / Math.PI;
      stAng.set((deg >= 0 ? "+" : "") + deg.toFixed(1) + "°", Math.abs(deg) < 2 ? c.cGreen : c.cOrange);
      stXL.set(XL.toFixed(1) + " / " + XC.toFixed(1) + " Ω", c.cBlue);
      stFr.set(fr.toFixed(1) + " Hz", c.cPurple);
    }

    function loop() {
      if (!playing || !visible) { raf = null; return; }
      phase += 0.045;
      render();
      raf = requestAnimationFrame(loop);
    }
    S.observeVisibility(body, (v) => {
      visible = v;
      if (visible && playing && !raf) loop();
    });
    render();
    return { render };
  });

  // 5. Ch.6 — Direct vs Reverse Controller Action
  S.register("control_loop", function (body) {
    const canvas = S.el("canvas");
    const W = 720, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    const procSel = S.select({
      label: "Loại quá trình",
      value: "heater",
      options: [
        { value: "heater", label: "Lò gia nhiệt (MV tăng → PV tăng)" },
        { value: "reactor", label: "Làm mát bình phản ứng (MV tăng → PV giảm)" },
      ],
      onChange: resetSim,
    });
    const actSel = S.select({
      label: "Tác động bộ điều khiển",
      value: "reverse",
      options: [
        { value: "reverse", label: "Nghịch (Reverse: PV↑ → MV↓)" },
        { value: "direct", label: "Thuận (Direct: PV↑ → MV↑)" },
      ],
      onChange: resetSim,
    });
    const statusBox = S.el("div", { class: "sim-ok-box", text: "Ổn định (Hồi tiếp âm)" });
    let hist = [], pv = 50, mv = 50, sp = 55, dist = 0, visible = false, raf = null;

    function resetSim() {
      pv = 50; mv = 50; sp = 58; dist = 0; hist = [];
      for (let i = 0; i < 120; i++) hist.push({ sp, pv, mv });
      updateStatus();
      render();
    }
    function updateStatus() {
      const correct = (procSel.value === "heater" && actSel.value === "reverse") || (procSel.value === "reactor" && actSel.value === "direct");
      statusBox.className = correct ? "sim-ok-box" : "sim-warn-box";
      statusBox.textContent = correct
        ? "✓ ĐÚNG CẤU HÌNH: Hồi tiếp âm (Negative Feedback) — Hệ thống tự ổn định về SP!"
        : "⚠ SAI TÁC ĐỘNG: Hồi tiếp dương (Positive Feedback) — Hệ thống sẽ mất kiểm soát (Runaway)!";
    }

    const btnDist = S.btn("⚡ Gây nhiễu tải (+15%)", () => { dist = 15; setTimeout(() => { dist = 0; }, 2200); });
    const btnReset = S.btn("↺ Đặt lại", resetSim);
    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(statusBox);
    body.appendChild(S.el("div", { class: "sim-controls" }, [procSel.el, actSel.el]));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnDist, btnReset]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Thử đảo sai tác động Direct/Reverse để quan sát ngay hiện tượng hồi tiếp dương (nhiệt độ vọt lên 100% hoặc tụt về 0% ngoài tầm kiểm soát)." }));

    function step() {
      const dirSign = actSel.value === "direct" ? 1 : -1;
      const err = pv - sp;
      mv = Math.max(0, Math.min(100, 50 + dirSign * err * 2.2));
      const procSign = procSel.value === "heater" ? 1 : -1;
      const targetPv = 50 + procSign * (mv - 50) * 0.95 + dist;
      pv += (targetPv - pv) * 0.08;
      pv = Math.max(0, Math.min(100, pv));
      hist.push({ sp, pv, mv });
      if (hist.length > 160) hist.shift();
    }

    function render() {
      const c = S.colors();
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const gx = 52, gy = 26, gw = W - 76, gh = H - 56;
      S.drawGrid(ctx, gx, gy, gw, gh, 8, 5, c.grid);

      const drawLine = (key, col, dash) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.setLineDash(dash || []);
        ctx.beginPath();
        hist.forEach((h, i) => {
          const x = gx + (i / Math.max(1, hist.length - 1)) * gw;
          const y = gy + gh - (h[key] / 100) * gh;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke(); ctx.setLineDash([]);
      };
      drawLine("sp", c.cGreen, [6, 4]);
      drawLine("mv", c.cOrange);
      drawLine("pv", c.cBlue);

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Đồ thị xu hướng: PV (xanh) · SP (lục đứt) · MV (cam)", gx, 16);
      ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = c.muted;
      ctx.fillText("100%", 10, gy + 8); ctx.fillText("50%", 16, gy + gh / 2 + 4); ctx.fillText("0%", 22, gy + gh + 4);
      ctx.fillText("PV=" + pv.toFixed(1) + "%  SP=" + sp + "%  MV=" + mv.toFixed(1) + "%", gx + gw - 210, gy + gh + 18);
    }

    function loop() {
      if (!visible) { raf = null; return; }
      step(); render();
      raf = requestAnimationFrame(loop);
    }
    resetSim();
    S.observeVisibility(body, (v) => { visible = v; if (v && !raf) loop(); });
    return { render };
  });

  // 6. Ch.9 — Switch Normal State & Hysteresis (Deadband)
  S.register("switch_hysteresis", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    let swClosed = false;
    const pSlider = S.slider({ label: "Áp suất quá trình P", min: 0, max: 100, step: 0.5, value: 45, unit: "PSI", onInput: update });
    const spSlider = S.slider({ label: "Điểm tác động (Trip SP)", min: 20, max: 90, step: 1, value: 60, unit: "PSI", onInput: update });
    const dbSlider = S.slider({ label: "Dải chết (Deadband)", min: 1, max: 25, step: 1, value: 10, unit: "PSI", onInput: update });
    const modeSel = S.select({
      label: "Loại tiếp điểm",
      value: "NO",
      options: [
        { value: "NO", label: "Thường mở (NO — đóng khi P ≥ SP)" },
        { value: "NC", label: "Thường đóng (NC — mở khi P ≥ SP)" },
      ],
      onChange: update,
    });
    const stState = S.stat("Trạng thái tiếp điểm", "—");
    const stTrip = S.stat("Ngưỡng đóng / nhả", "—");

    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-controls" }, [pSlider.el, spSlider.el, dbSlider.el, modeSel.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stState.el, stTrip.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Kéo áp suất vượt qua Trip SP để kích hoạt công tắc, sau đó kéo lùi lại: công tắc chỉ trở về trạng thái bình thường khi P giảm xuống dưới (Trip SP − Deadband). Cơ chế này chống rung giật tiếp điểm (chatter)." }));

    let active = false;
    function update() {
      const p = pSlider.value, sp = spSlider.value, db = dbSlider.value;
      if (p >= sp) active = true;
      else if (p <= sp - db) active = false;
      swClosed = modeSel.value === "NO" ? active : !active;
      render();
    }
    function render() {
      const c = S.colors();
      const p = pSlider.value, sp = spSlider.value, db = dbSlider.value, reset = sp - db;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);
      const gx = 72, gy = 38, gw = 430, gh = 175;
      S.drawGrid(ctx, gx, gy, gw, gh, 10, 4, c.grid);

      const px = (val) => gx + (val / 100) * gw;
      // Deadband zone highlight
      ctx.fillStyle = c.dark ? "rgba(250,204,21,0.14)" : "rgba(234,179,8,0.18)";
      ctx.fillRect(px(reset), gy, px(sp) - px(reset), gh);

      // Hysteresis loop path
      const yLow = gy + gh - 28, yHigh = gy + 28;
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(0), yLow); ctx.lineTo(px(sp), yLow); ctx.lineTo(px(sp), yHigh); ctx.lineTo(px(100), yHigh);
      ctx.stroke();
      ctx.strokeStyle = c.cOrange; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(px(sp), yHigh); ctx.lineTo(px(reset), yHigh); ctx.lineTo(px(reset), yLow);
      ctx.stroke(); ctx.setLineDash([]);

      // Current point
      const curY = active ? yHigh : yLow;
      ctx.fillStyle = active ? c.cRed : c.cGreen;
      ctx.beginPath(); ctx.arc(px(p), curY, 8, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("Biểu đồ vòng trễ (Hysteresis / Deadband)", gx, 20);
      ctx.font = "11px Segoe UI, sans-serif"; ctx.fillStyle = c.muted;
      ctx.fillText("0 PSI", gx - 10, gy + gh + 18);
      ctx.fillText("Reset " + reset.toFixed(0), px(reset) - 22, gy + gh + 18);
      ctx.fillText("Trip " + sp.toFixed(0), px(sp) - 12, gy + gh + 32);
      ctx.fillText("100 PSI", gx + gw - 28, gy + gh + 18);
      ctx.fillText("Tác động", 12, yHigh + 4);
      ctx.fillText("Bình thường", 6, yLow + 4);

      // Right lamp indicator
      const lx = 605, ly = 125;
      ctx.fillStyle = swClosed ? c.cGreen : c.surfaceAlt;
      ctx.beginPath(); ctx.arc(lx, ly, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c.text; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = swClosed ? "#ffffff" : c.text;
      ctx.font = "bold 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(swClosed ? "ĐÓNG" : "MỞ", lx, ly + 5);
      ctx.fillStyle = c.muted; ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillText("Tiếp điểm " + modeSel.value, lx, ly + 62);
      ctx.textAlign = "left";

      stState.set(swClosed ? "ĐÓNG (CLOSED)" : "MỞ (OPEN)", swClosed ? c.cGreen : c.muted);
      stTrip.set("Đóng " + sp + " / Nhả " + reset, c.accent);
    }
    update();
    return { render };
  });

  // 7. Ch.11 — Seal-in Relay Circuit (Start/Stop/Overload)
  S.register("relay_seal_in", function (body) {
    const canvas = S.el("canvas");
    const W = 700, H = 260;
    const ctx = S.setupCanvas(canvas, W, H);
    let cr1 = false, startPressed = false, stopPressed = false;
    const olTog = S.toggle({ label: "Quá tải (Overload OL trip)", checked: false, onChange: evalLogic });
    const btnStart = S.btn("▶ Nhấn giữ / Bấm START (NO)", () => {}, "btn-primary");
    const btnStop = S.btn("■ Bấm STOP (NC)", () => {});

    btnStart.addEventListener("mousedown", () => { startPressed = true; evalLogic(); });
    btnStart.addEventListener("mouseup", () => { startPressed = false; evalLogic(); });
    btnStart.addEventListener("mouseleave", () => { if (startPressed) { startPressed = false; evalLogic(); } });
    btnStart.addEventListener("click", () => { startPressed = true; evalLogic(); setTimeout(() => { startPressed = false; evalLogic(); }, 250); });

    btnStop.addEventListener("mousedown", () => { stopPressed = true; evalLogic(); });
    btnStop.addEventListener("mouseup", () => { stopPressed = false; evalLogic(); });
    btnStop.addEventListener("click", () => { stopPressed = true; evalLogic(); setTimeout(() => { stopPressed = false; evalLogic(); }, 250); });

    const stCR = S.stat("Cuộn hút CR1", "OFF");
    const stM = S.stat("Động cơ M", "DỪNG");
    body.appendChild(S.el("div", { class: "sim-canvas-wrap" }, canvas));
    body.appendChild(S.el("div", { class: "sim-btn-row" }, [btnStart, btnStop, olTog.el]));
    body.appendChild(S.el("div", { class: "sim-stats" }, [stCR.el, stM.el]));
    body.appendChild(S.el("p", { class: "sim-note", text: "Nhấn START (NO) cấp điện cho cuộn hút CR1 → tiếp điểm tự giữ CR1-1 đóng song song với START. Thả tay ra động cơ vẫn chạy cho tới khi nhấn STOP (NC) hoặc rơ-le quá tải OL tác động." }));

    function evalLogic() {
      const stopClosed = !stopPressed;
      const olClosed = !olTog.checked;
      cr1 = stopClosed && olClosed && (startPressed || cr1);
      render();
    }

    function drawContact(x, y, closed, label, hot) {
      ctx.strokeStyle = hot ? "#16a34a" : S.colors().text;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 10, y - 16); ctx.lineTo(x - 10, y + 16); ctx.moveTo(x + 10, y - 16); ctx.lineTo(x + 10, y + 16); ctx.stroke();
      if (closed) {
        ctx.beginPath(); ctx.moveTo(x - 14, y + 12); ctx.lineTo(x + 14, y - 12); ctx.stroke();
      }
      ctx.fillStyle = S.colors().text; ctx.font = "bold 11px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(label, x, y - 22);
      ctx.textAlign = "left";
    }

    function render() {
      const c = S.colors();
      const hotCol = c.cGreen, coldCol = c.muted;
      const stopClosed = !stopPressed, olClosed = !olTog.checked;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = c.canvasBg; ctx.fillRect(0, 0, W, H);

      // L1 & L2 rails
      ctx.strokeStyle = c.cRed; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 28); ctx.lineTo(60, 232); ctx.stroke();
      ctx.strokeStyle = c.cBlue;
      ctx.beginPath(); ctx.moveTo(640, 28); ctx.lineTo(640, 232); ctx.stroke();
      ctx.fillStyle = c.text; ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText("L1 (120VAC)", 30, 20); ctx.fillText("L2 (N)", 622, 20);

      // Rung 1: STOP -> (START || CR1-1) -> OL -> Coil CR1
      const y1 = 80, ySeal = 148;
      ctx.strokeStyle = hotCol; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(60, y1); ctx.lineTo(145, y1); ctx.stroke();
      drawContact(155, y1, stopClosed, "STOP (NC)", stopClosed);

      ctx.strokeStyle = stopClosed ? hotCol : coldCol;
      ctx.beginPath(); ctx.moveTo(165, y1); ctx.lineTo(270, y1); ctx.moveTo(220, y1); ctx.lineTo(220, ySeal); ctx.lineTo(270, ySeal); ctx.stroke();
      drawContact(280, y1, startPressed, "START (NO)", stopClosed && startPressed);
      drawContact(280, ySeal, cr1, "CR1-1 (Tự giữ)", stopClosed && cr1);

      const midHot = stopClosed && (startPressed || cr1);
      ctx.strokeStyle = midHot ? hotCol : coldCol;
      ctx.beginPath(); ctx.moveTo(290, y1); ctx.lineTo(420, y1); ctx.moveTo(290, ySeal); ctx.lineTo(350, ySeal); ctx.lineTo(350, y1); ctx.stroke();
      drawContact(430, y1, olClosed, "OL (NC)", midHot && olClosed);

      ctx.strokeStyle = cr1 ? hotCol : coldCol;
      ctx.beginPath(); ctx.moveTo(440, y1); ctx.lineTo(525, y1); ctx.moveTo(575, y1); ctx.lineTo(640, y1); ctx.stroke();
      ctx.fillStyle = cr1 ? c.cGreen : c.surfaceAlt;
      ctx.beginPath(); ctx.arc(550, y1, 25, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = c.text; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = cr1 ? "#fff" : c.text; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("CR1", 550, y1 + 4); ctx.textAlign = "left";

      // Rung 2: CR1-2 -> Motor M
      const y2 = 205;
      ctx.strokeStyle = hotCol; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(60, y2); ctx.lineTo(270, y2); ctx.stroke();
      drawContact(280, y2, cr1, "CR1-2 (NO)", cr1);
      ctx.strokeStyle = cr1 ? hotCol : coldCol;
      ctx.beginPath(); ctx.moveTo(290, y2); ctx.lineTo(525, y2); ctx.moveTo(575, y2); ctx.lineTo(640, y2); ctx.stroke();
      ctx.fillStyle = cr1 ? c.cOrange : c.surfaceAlt;
      ctx.beginPath(); ctx.arc(550, y2, 23, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = c.text; ctx.stroke();
      ctx.fillStyle = cr1 ? "#fff" : c.text; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(cr1 ? "M ON" : "M", 550, y2 + 4); ctx.textAlign = "left";

      stCR.set(cr1 ? "CÓ ĐIỆN (ENERGIZED)" : "MẤT ĐIỆN (OFF)", cr1 ? c.cGreen : c.muted);
      stM.set(cr1 ? "ĐANG CHẠY" : "ĐÃ DỪNG", cr1 ? c.cOrange : c.muted);
    }
    evalLogic();
    return { render };
  });
})();
