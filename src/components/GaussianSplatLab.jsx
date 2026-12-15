import React, { useEffect, useRef, useState } from "react";

const MODES = [
  {
    id: "anatomy",
    label: "1. 59 维椭球解剖与拍扁",
    sliderLabel: "椭球形态与旋转",
    secondaryLabel: "视线高光角 (SH)",
    defaultVal: 38,
    defaultSecondary: 55
  },
  {
    id: "vsnerf",
    label: "2. NeRF 采样 vs 3DGS 光栅化",
    sliderLabel: "渲染推进进度",
    defaultVal: 68
  },
  {
    id: "densify",
    label: "3. 克隆 / 分裂 / 剪枝生长",
    sliderLabel: "训练迭代步",
    defaultVal: 74
  },
  {
    id: "temporal",
    label: "4. 4D 动态高斯四路线对照",
    sliderLabel: "查询时刻 t",
    defaultVal: 45
  }
];

function cssColor(el, prop, fallback) {
  if (typeof window === "undefined") return fallback;
  const val = getComputedStyle(el).getPropertyValue(prop).trim();
  return val || fallback;
}

function toRgba(probeCtx, color, alpha) {
  probeCtx.clearRect(0, 0, 1, 1);
  probeCtx.fillStyle = color;
  probeCtx.fillRect(0, 0, 1, 1);
  const d = probeCtx.getImageData(0, 0, 1, 1).data;
  return `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${alpha})`;
}

export default function GaussianSplatLab() {
  const [modeId, setModeId] = useState("anatomy");
  const [primary, setPrimary] = useState(38);
  const [secondary, setSecondary] = useState(55);
  const [readout, setReadout] = useState({ summary: "", metric: "" });
  const canvasRef = useRef(null);

  const activeMode = MODES.find((m) => m.id === modeId) || MODES[0];

  function selectMode(nextId) {
    const target = MODES.find((m) => m.id === nextId) || MODES[0];
    setModeId(target.id);
    setPrimary(target.defaultVal);
    if (target.defaultSecondary !== undefined) setSecondary(target.defaultSecondary);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    const probeCtx = probe.getContext("2d");

    function drawEllipsoid(cx, cy, rx, ry, angle, color, alpha, strokeColor, highlightShift = 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const hx = (-0.25 + highlightShift * 0.5) * rx;
      const hy = -0.22 * ry;
      const grad = ctx.createRadialGradient(hx, hy, Math.min(rx, ry) * 0.08, 0, 0, Math.max(rx, ry));
      grad.addColorStop(0, toRgba(probeCtx, "#ffffff", Math.min(0.65, alpha * (0.25 + Math.abs(highlightShift) * 0.45))));
      grad.addColorStop(0.28, toRgba(probeCtx, color, Math.min(0.95, alpha)));
      grad.addColorStop(0.65, toRgba(probeCtx, color, alpha * 0.5));
      grad.addColorStop(1, toRgba(probeCtx, color, 0.02));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, rx), Math.max(4, ry), 0, 0, Math.PI * 2);
      ctx.fill();
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(3, rx * 0.72), Math.max(3, ry * 0.72), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    function render() {
      const root = document.documentElement;
      const isDark = root.classList.contains("dark");
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = w < 520 ? 276 : 252;
      if (canvas.style.height !== `${h}px`) canvas.style.height = `${h}px`;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const fg = cssColor(root, "--color-fd-foreground", isDark ? "#f1f5f9" : "#0f172a");
      const muted = cssColor(root, "--color-fd-muted-foreground", isDark ? "#94a3b8" : "#475569");
      const border = cssColor(root, "--color-fd-border", isDark ? "#334155" : "#cbd5e1");
      const surface = isDark ? "rgba(15, 23, 42, 0.55)" : "rgba(248, 250, 252, 0.85)";
      const blue = isDark ? "#60a5fa" : "#2563eb";
      const emerald = isDark ? "#34d399" : "#059669";
      const amber = isDark ? "#fbbf24" : "#d97706";
      const rose = isDark ? "#fb7185" : "#e11d48";
      const violet = isDark ? "#a78bfa" : "#7c3aed";

      ctx.fillStyle = surface;
      ctx.fillRect(0, 0, w, h);

      const t = primary / 100;
      const s2 = (secondary - 50) / 50;

      if (modeId === "anatomy") {
        const angle = (t - 0.5) * 1.9;
        const sx = (w < 520 ? 26 : 34) + t * (w < 520 ? 34 : 46);
        const sy = (w < 520 ? 40 : 50) - t * (w < 520 ? 20 : 26);
        const alpha = 0.52 + 0.38 * Math.sin(t * Math.PI * 0.85 + 0.3);
        const leftX = w * 0.27;
        const rightX = w * 0.75;
        const midY = h * 0.53;

        ctx.fillStyle = muted;
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillText("3D 显式椭球 G(x)", 12, 20, w * 0.46);
        ctx.fillText(w < 520 ? "2D 瓦片投影 (Splat)" : "2D 瓦片投影 (16×16 Tile Splat)", w * 0.52, 20, w * 0.45);

        ctx.strokeStyle = toRgba(probeCtx, border, 0.85);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX - 48, midY + 38);
        ctx.lineTo(leftX, midY + 16);
        ctx.lineTo(leftX + 48, midY + 36);
        ctx.moveTo(leftX, midY + 16);
        ctx.lineTo(leftX, midY - 56);
        ctx.stroke();

        drawEllipsoid(leftX, midY - 4, sx, sy, angle, blue, alpha, toRgba(probeCtx, fg, 0.45), s2);

        ctx.save();
        ctx.translate(leftX, midY - 4);
        ctx.rotate(angle);
        ctx.strokeStyle = emerald;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sx * 0.75, 0);
        ctx.stroke();
        ctx.strokeStyle = amber;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -sy * 0.75);
        ctx.stroke();
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = toRgba(probeCtx, blue, 0.5);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(leftX + sx * 0.55, midY - 20);
        ctx.lineTo(rightX - 48, midY - 28);
        ctx.moveTo(leftX + sx * 0.55, midY + 16);
        ctx.lineTo(rightX - 48, midY + 26);
        ctx.stroke();
        ctx.setLineDash([]);

        if (w >= 460) {
          ctx.fillStyle = blue;
          ctx.font = "12px ui-monospace, monospace";
          ctx.fillText("Σ' = J W Σ Wᵀ Jᵀ", w * 0.4, midY - 32);
        }

        const gridN = 5;
        const cell = Math.min(24, Math.max(16, Math.floor((w * 0.34) / gridN)));
        const gx0 = rightX - (gridN * cell) / 2;
        const gy0 = midY - (gridN * cell) / 2;
        const pRx = sx * 0.78;
        const pRy = sy * 0.68;
        const cosA = Math.cos(angle * 0.8);
        const sinA = Math.sin(angle * 0.8);

        for (let r = 0; r < gridN; r += 1) {
          for (let col = 0; col < gridN; col += 1) {
            const px = gx0 + (col + 0.5) * cell - rightX;
            const py = gy0 + (r + 0.5) * cell - midY;
            const ux = (px * cosA + py * sinA) / pRx;
            const uy = (-px * sinA + py * cosA) / pRy;
            const wgt = alpha * Math.exp(-1.35 * (ux * ux + uy * uy));
            const tint = s2 > 0.15 ? violet : blue;
            ctx.fillStyle = toRgba(probeCtx, tint, Math.min(0.9, wgt));
            ctx.fillRect(gx0 + col * cell + 1, gy0 + r * cell + 1, cell - 2, cell - 2);
            ctx.strokeStyle = toRgba(probeCtx, border, 0.75);
            ctx.strokeRect(gx0 + col * cell, gy0 + r * cell, cell, cell);
          }
        }

        ctx.fillStyle = muted;
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(
          w < 560
            ? "59 维 = μ(3) + s(3) + q(4) + α(1) + SH球谐(48)"
            : "59 维参数 = 位置 μ(3) + 尺度 s(3) + 旋转四元数 q(4) + 不透明度 α(1) + 3 阶球谐颜色 SH(48)",
          12,
          h - 12,
          w - 24
        );

        setReadout({
          summary: "无需任何神经网络推理：协方差 Σ=RSSᵀRᵀ 决定三维形状，球谐函数 SH 决定随视角变化的金属车漆高光，雅可比矩阵 J 将其拍扁到屏幕瓦片直接混合。",
          metric: `s=(${(sx / 28).toFixed(1)}, ${(sy / 28).toFixed(1)}) · rot=${Math.round((angle * 180) / Math.PI)}° · α=${alpha.toFixed(2)}`
        });
      } else if (modeId === "vsnerf") {
        const midX = w * 0.5;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(midX, 12);
        ctx.lineTo(midX, h - 12);
        ctx.stroke();

        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillStyle = rose;
        ctx.fillText(
          w < 540 ? "NeRF: 光线查MLP (~0.2FPS)" : "NeRF：逐光线步进查 MLP (~0.2 FPS)",
          10,
          20,
          midX - 18
        );
        ctx.fillStyle = emerald;
        ctx.fillText(
          w < 540 ? "3DGS: 瓦片并行 (100+FPS)" : "3DGS：跳过空气·瓦片并行 (100+ FPS)",
          midX + 10,
          20,
          midX - 18
        );

        const camX = 24;
        const camY = h * 0.54;
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(camX, camY, 4, 0, Math.PI * 2);
        ctx.fill();

        const rays = [-0.28, 0, 0.28];
        const maxSamples = 9;
        rays.forEach((ang, ri) => {
          const endX = midX - 18;
          const endY = camY + Math.tan(ang) * (endX - camX) * 0.52;
          ctx.strokeStyle = toRgba(probeCtx, muted, 0.45);
          ctx.beginPath();
          ctx.moveTo(camX, camY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          for (let s = 1; s <= maxSamples; s += 1) {
            const u = s / (maxSamples + 1);
            const sx = camX + (endX - camX) * u;
            const sy = camY + (endY - camY) * u;
            const done = ri * maxSamples + s <= Math.max(1, Math.round(t * 27));
            ctx.fillStyle = done ? rose : toRgba(probeCtx, border, 0.65);
            ctx.beginPath();
            ctx.arc(sx, sy, done ? 3 : 2, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        ctx.fillStyle = muted;
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(
          w < 540 ? "空气也逐点跑 MLP" : "空旷空气也要逐点跑 MLP 前向",
          10,
          h - 12,
          midX - 18
        );

        const rCx = midX + (w - midX) * 0.52;
        const rCy = h * 0.52;
        const sc = w < 520 ? 0.76 : 1;
        const splats = [
          { dx: -32 * sc, dy: -14 * sc, rx: 36 * sc, ry: 21 * sc, a: 0.3, col: blue },
          { dx: 18 * sc, dy: -16 * sc, rx: 32 * sc, ry: 23 * sc, a: -0.45, col: amber },
          { dx: -6 * sc, dy: 14 * sc, rx: 44 * sc, ry: 22 * sc, a: 0.14, col: emerald },
          { dx: 30 * sc, dy: 16 * sc, rx: 26 * sc, ry: 17 * sc, a: 0.7, col: violet }
        ];
        const visibleCount = Math.max(1, Math.ceil(t * splats.length));
        for (let i = 0; i < visibleCount; i += 1) {
          const sp = splats[i];
          drawEllipsoid(rCx + sp.dx, rCy + sp.dy, sp.rx, sp.ry, sp.a, sp.col, 0.8);
        }

        const tw = 26;
        ctx.strokeStyle = toRgba(probeCtx, fg, 0.2);
        for (let gx = midX + 16; gx < w - 16; gx += tw) {
          for (let gy = 34; gy < h - 30; gy += tw) {
            ctx.strokeRect(gx, gy, tw, tw);
          }
        }
        ctx.fillStyle = muted;
        ctx.fillText(
          w < 540 ? "非空椭球前向 α 叠色" : "仅非空椭球按深度前向 α 叠色",
          midX + 10,
          h - 12,
          midX - 18
        );

        setReadout({
          summary: "NeRF 画 1 个像素要沿射线串行查询上百次神经网络且场景黑盒不可挪动；3DGS 直接把显式椭球拍上屏幕瓦片并行 α-blending，速度提升两个数量级。",
          metric: `单像素约 ${Math.max(2, Math.round(t * 192))} 次 MLP vs ${visibleCount} 次显式 α 混合`
        });
      } else if (modeId === "densify") {
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillStyle = muted;
        ctx.fillText(
          w < 540
            ? "目标轮廓（虚线）vs 分裂 / 克隆 / 剪枝"
            : "真实车身轮廓（虚线） vs 自适应分裂 (Split) · 克隆 (Clone) · 剪枝 (Prune)",
          12,
          20,
          w - 24
        );

        const cx = w * 0.5;
        const cy = h * 0.55;
        const scale = Math.min(w * 0.34, 128);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = toRgba(probeCtx, fg, 0.55);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(-scale, -10, scale * 2, 40, 11);
        ctx.roundRect(-scale * 0.55, -40, scale * 1.05, 34, 9);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        if (t < 0.34) {
          drawEllipsoid(cx - scale * 0.45, cy + 6, 54, 34, 0.1, blue, 0.62, toRgba(probeCtx, fg, 0.35));
          drawEllipsoid(cx + scale * 0.38, cy + 4, 58, 32, -0.15, emerald, 0.58, toRgba(probeCtx, fg, 0.35));
          drawEllipsoid(cx + scale * 0.78, cy - 48, 25, 18, 0.4, rose, 0.44, toRgba(probeCtx, rose, 0.8));
          ctx.fillStyle = rose;
          ctx.font = "12px system-ui, sans-serif";
          ctx.fillText("低 α 漂浮鬼影 (待剪枝)", Math.min(w - 148, Math.max(12, cx + scale * 0.1)), cy - 66, 138);
        } else if (t < 0.68) {
          const pts = [
            [-0.72, 10, 32, 17, 0, blue],
            [-0.25, 12, 36, 18, 0, blue],
            [0.25, 12, 36, 18, 0, emerald],
            [0.72, 10, 32, 17, 0, emerald],
            [-0.28, -21, 30, 17, -0.2, amber],
            [0.18, -21, 30, 17, 0.2, amber]
          ];
          pts.forEach(([px, py, rx, ry, a, col]) => drawEllipsoid(cx + px * scale, cy + py, rx, ry, a, col, 0.74));
          drawEllipsoid(cx + scale * 0.78, cy - 48, 20, 13, 0.4, rose, 0.14);
          ctx.fillStyle = amber;
          ctx.font = "12px system-ui, sans-serif";
          ctx.fillText(
            w < 540
              ? "大球过重建 → 分裂 ÷1.6；小球欠重建 → 克隆"
              : "位置梯度大：大球过重建 → 分裂 ÷1.6；小球欠重建 → 原地克隆",
            12,
            h - 12,
            w - 24
          );
        } else {
          const fine = [
            [-0.82, 11, 21, 14, 0, blue], [-0.52, 11, 23, 15, 0, blue],
            [-0.2, 11, 25, 15, 0, blue], [0.15, 11, 25, 15, 0, emerald],
            [0.48, 11, 23, 15, 0, emerald], [0.8, 11, 21, 14, 0, emerald],
            [-0.38, -21, 21, 14, -0.24, amber], [-0.06, -24, 23, 14, 0, amber],
            [0.26, -21, 21, 14, 0.24, amber],
            [-0.58, 30, 14, 14, 0, fg], [0.56, 30, 14, 14, 0, fg]
          ];
          fine.forEach(([px, py, rx, ry, a, col]) => drawEllipsoid(cx + px * scale, cy + py, rx, ry, a, col, 0.85));
          ctx.fillStyle = emerald;
          ctx.font = "12px system-ui, sans-serif";
          ctx.fillText(
            w < 540
              ? "低 α 废球已剪枝，精细车身几何贴合收敛"
              : "α < εα 的漂浮球已被剪枝清除，精细车顶与车轮几何收敛",
            12,
            h - 12,
            w - 24
          );
        }

        const iter = Math.round(t * 30000);
        const countK = t < 0.34 ? 22 : t < 0.68 ? 115 : 260;
        setReadout({
          summary: "COLMAP 初始只有稀疏特征点；训练中每隔 100 步检查视图空间位置梯度，自动在复杂边缘分裂大球、在空白处克隆小球，并定期重置/剪除透明废球。",
          metric: `Iter ${iter.toLocaleString()} / 30,000 · ~${countK}k 高斯`
        });
      } else {
        // 4-way temporal comparison
        const lanes = [
          { name: "持久刚体跟踪 (Dynamic 3DGS)", col: blue, note: "固定颜色尺寸，逐帧更新位姿" },
          { name: "规范场 + HexPlane 形变 (Wu 4D-GS)", col: emerald, note: "查时空平面经 MLP 预测 Δx,Δr,Δs" },
          { name: "原生 xyz-t 联合切片 (Yang 4DGS)", col: amber, note: "四维协方差按时刻 t 条件切片" },
          { name: "连续速度流式占据 (StreamOcc)", col: violet, note: "无球谐色，带 (μt,st,vx,vy) 并行查体素" }
        ];
        const topPad = 14;
        const laneH = (h - topPad - 10) / 4;
        const trackX0 = w < 520 ? 158 : 225;
        const trackW = Math.max(90, w - trackX0 - 22);

        lanes.forEach((lane, idx) => {
          const ly = topPad + idx * laneH + laneH * 0.5;
          if (idx > 0) {
            ctx.strokeStyle = toRgba(probeCtx, border, 0.55);
            ctx.beginPath();
            ctx.moveTo(12, topPad + idx * laneH);
            ctx.lineTo(w - 12, topPad + idx * laneH);
            ctx.stroke();
          }
          ctx.fillStyle = fg;
          ctx.font = "600 12px system-ui, sans-serif";
          const labelText = w < 520 ? lane.name.split(" (")[0] : lane.name;
          ctx.fillText(labelText, 12, ly - 3);
          ctx.fillStyle = muted;
          ctx.font = "12px system-ui, sans-serif";
          if (w >= 420) ctx.fillText(lane.note, 12, ly + 13);

          // Timeline rail
          ctx.strokeStyle = toRgba(probeCtx, border, 0.85);
          ctx.beginPath();
          ctx.moveTo(trackX0, ly);
          ctx.lineTo(trackX0 + trackW, ly);
          ctx.stroke();

          const xPos = trackX0 + 18 + t * (trackW - 36);
          if (idx === 0) {
            drawEllipsoid(xPos, ly, 18, 11, 0, lane.col, 0.85, toRgba(probeCtx, fg, 0.4));
          } else if (idx === 1) {
            drawEllipsoid(trackX0 + 18, ly, 14, 10, 0, muted, 0.28);
            ctx.strokeStyle = lane.col;
            ctx.setLineDash([3, 2]);
            ctx.beginPath();
            ctx.moveTo(trackX0 + 26, ly);
            ctx.lineTo(xPos - 10, ly);
            ctx.stroke();
            ctx.setLineDash([]);
            drawEllipsoid(xPos, ly, 18 + 4 * Math.sin(t * 3), 11, t * 0.4, lane.col, 0.85);
          } else if (idx === 2) {
            const timeGate = Math.exp(-Math.pow((t - 0.52) / 0.34, 2));
            drawEllipsoid(xPos, ly, 22, 11, -0.18, lane.col, Math.max(0.15, 0.9 * timeGate));
          } else {
            // Voxel grid cells activated around moving 4D Gaussian
            const cells = 7;
            const cw = (trackW - 12) / cells;
            for (let ci = 0; ci < cells; ci += 1) {
              const cxCell = trackX0 + 6 + (ci + 0.5) * cw;
              const occ = Math.exp(-Math.pow((cxCell - xPos) / (cw * 1.15), 2));
              ctx.fillStyle = toRgba(probeCtx, lane.col, Math.min(0.88, occ * 0.88));
              ctx.fillRect(trackX0 + 6 + ci * cw + 1, ly - 10, cw - 2, 20);
              ctx.strokeStyle = toRgba(probeCtx, border, 0.7);
              ctx.strokeRect(trackX0 + 6 + ci * cw + 1, ly - 10, cw - 2, 20);
            }
          }
        });

        setReadout({
          summary: "前三条路线服务『动态画面渲染』（刚体追踪、规范形变、四维切片）；第四条路线删掉球谐颜色，直接拿连续 4D 高斯并行采样未来任意时刻的三维语义占据与规划特征。",
          metric: `查询时刻 t = ${(t * 3).toFixed(2)} s`
        });
      }
    }

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [modeId, primary, secondary]);

  return (
    <div className="review-interactive-lab" aria-label="3D 与 4D 高斯泼溅交互直觉沙盒">
      <div className="review-lab-header">
        <span className="review-lab-eyebrow">交互原理图解 · 动手拖参数建立物理直觉</span>
        <div className="review-lab-tabs" role="tablist" aria-label="高斯原理演示模式">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={modeId === m.id}
              className={`review-lab-tab${modeId === m.id ? " is-active" : ""}`}
              onClick={() => selectMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="review-lab-controls">
        <label className="review-lab-slider">
          <span>{activeMode.sliderLabel}</span>
          <input
            type="range"
            min="0"
            max="100"
            value={primary}
            onChange={(e) => setPrimary(Number(e.target.value))}
          />
        </label>
        {activeMode.secondaryLabel && (
          <label className="review-lab-slider">
            <span>{activeMode.secondaryLabel}</span>
            <input
              type="range"
              min="0"
              max="100"
              value={secondary}
              onChange={(e) => setSecondary(Number(e.target.value))}
            />
          </label>
        )}
        <span className="review-lab-metric">{readout.metric}</span>
      </div>

      <canvas ref={canvasRef} className="review-lab-canvas" />
      <p className="review-lab-caption">{readout.summary}</p>
    </div>
  );
}
