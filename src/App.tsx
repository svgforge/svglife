import { useRef, useEffect, useState, useCallback } from "react";

// ============================================================
// Types & Constants
// ============================================================

type Mode = "flowfield" | "mandala" | "tree" | "particles" | "circles";

interface Settings {
  count: number;
  speed: number;
  opacity: number;
  palette: string;
  bg: string;
}

const PALETTES: Record<string, string[]> = {
  ocean: ["#0077b6", "#00b4d8", "#90e0ef", "#caf0f8", "#023e8a", "#48cae4"],
  sunset: ["#ff6b6b", "#feca57", "#ff9ff3", "#f368e0", "#ee5a24", "#ffd32a"],
  forest: ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#95d5b2", "#b7e4c7"],
  neon: ["#6c63ff", "#ff6584", "#00d2ff", "#7b2ff7", "#f72585", "#4cc9f0"],
  pastel: ["#a8dadc", "#f1faee", "#ffd6a5", "#caffbf", "#bdb2ff", "#ffc6ff"],
  monochrome: ["#ffffff", "#cccccc", "#999999", "#666666", "#e0e0e0", "#444444"],
};

const MODES: { id: Mode; icon: string; label: string }[] = [
  { id: "flowfield", icon: "🌊", label: "Flow Fields" },
  { id: "mandala", icon: "🔮", label: "Mandalas" },
  { id: "tree", icon: "🌿", label: "L-Systeme" },
  { id: "particles", icon: "✨", label: "Partikel" },
  { id: "circles", icon: "◎", label: "Kreise" },
];

const SVG_NS = "http://www.w3.org/2000/svg";

// ============================================================
// Noise
// ============================================================

class SimplexNoise {
  private perm: Uint8Array;

  constructor(seed = Math.random()) {
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let s = seed * 2147483647;
    for (let i = 255; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  noise2D(x: number, y: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = x * x * x * (x * (x * 6 - 15) + 10);
    const v = y * y * y * (y * (y * 6 - 15) + 10);
    const a = this.perm[X] + Y;
    const b = this.perm[X + 1] + Y;
    return this.lerp(
      this.lerp(this.grad(this.perm[a], x, y), this.grad(this.perm[b], x - 1, y), u),
      this.lerp(this.grad(this.perm[a + 1], x, y - 1), this.grad(this.perm[b + 1], x - 1, y - 1), u),
      v
    );
  }

  private grad(hash: number, x: number, y: number): number {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }

  private lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }
}

// ============================================================
// Helpers
// ============================================================

function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function createSVGElement(tag: string, attrs: Record<string, string | number> = {}): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

// ============================================================
// Generators
// ============================================================

function generateFlowField(svg: SVGSVGElement, settings: Settings) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const count = settings.count;
  const speedFactor = settings.speed / 50;
  const opacity = settings.opacity / 100;
  const palette = PALETTES[settings.palette];

  const group = createSVGElement("g", { opacity });
  svg.appendChild(group);

  const noise = new SimplexNoise();
  const noiseScale = 0.003;

  interface FlowLine {
    x: number;
    y: number;
    path: SVGElement;
    color: string;
    age: number;
    maxAge: number;
  }

  const lines: FlowLine[] = [];

  for (let i = 0; i < count; i++) {
    const x = randomRange(0, w);
    const y = randomRange(0, h);
    const color = palette[Math.floor(Math.random() * palette.length)];
    const path = createSVGElement("path", {
      d: `M ${x} ${y}`,
      fill: "none",
      stroke: color,
      "stroke-width": randomRange(0.5, 2.5),
      "stroke-linecap": "round",
    });
    group.appendChild(path);
    lines.push({ x, y, path, color, age: 0, maxAge: randomRange(50, 200) });
  }

  let frame = 0;
  let animId = 0;

  function animate() {
    const t = frame * 0.001 * speedFactor;

    lines.forEach((line) => {
      line.age++;
      if (line.age > line.maxAge) {
        line.x = randomRange(0, w);
        line.y = randomRange(0, h);
        line.age = 0;
        line.path.setAttribute("d", `M ${line.x} ${line.y}`);
        line.color = palette[Math.floor(Math.random() * palette.length)];
        line.path.setAttribute("stroke", line.color);
      }

      const angle = noise.noise2D(line.x * noiseScale + t, line.y * noiseScale + t) * Math.PI * 4;
      line.x += Math.cos(angle) * speedFactor * 2;
      line.y += Math.sin(angle) * speedFactor * 2;

      if (line.x < 0) line.x = w;
      if (line.x > w) line.x = 0;
      if (line.y < 0) line.y = h;
      if (line.y > h) line.y = 0;

      const currentD = line.path.getAttribute("d") || "";
      line.path.setAttribute("d", currentD + ` L ${line.x.toFixed(1)} ${line.y.toFixed(1)}`);

      if (line.age % 50 === 0) {
        const parts = currentD.split(" L ");
        if (parts.length > 30) {
          line.path.setAttribute("d", `M ${line.x} ${line.y}`);
        }
      }
    });

    frame++;
    animId = requestAnimationFrame(animate);
  }

  animate();
  return () => cancelAnimationFrame(animId);
}

function generateMandala(svg: SVGSVGElement, settings: Settings) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w / 2;
  const cy = h / 2;
  const count = settings.count;
  const opacity = settings.opacity / 100;
  const palette = PALETTES[settings.palette];
  const segments = Math.floor(randomRange(6, 16));
  const layers = Math.floor(count / 20) + 3;

  const group = createSVGElement("g", { opacity });
  svg.appendChild(group);

  const getColor = () => palette[Math.floor(Math.random() * palette.length)];

  for (let layer = 0; layer < layers; layer++) {
    const radius = (layer + 1) * (Math.min(w, h) / (layers * 2.5));
    const layerGroup = createSVGElement("g", { transform: `translate(${cx}, ${cy})` });

    for (let seg = 0; seg < segments; seg++) {
      const angle = (seg / segments) * Math.PI * 2;
      const segGroup = createSVGElement("g", { transform: `rotate(${(angle * 180) / Math.PI})` });

      const shapeType = Math.floor(randomRange(0, 4));
      const color = getColor();
      const size = randomRange(5, radius * 0.4);

      if (shapeType === 0) {
        segGroup.appendChild(createSVGElement("circle", { cx: radius, cy: 0, r: size * 0.3, fill: "none", stroke: color, "stroke-width": randomRange(0.5, 2) }));
      } else if (shapeType === 1) {
        segGroup.appendChild(createSVGElement("ellipse", { cx: radius, cy: 0, rx: size * 0.5, ry: size * 0.2, fill: color, "fill-opacity": 0.3, stroke: color, "stroke-width": 1 }));
      } else if (shapeType === 2) {
        segGroup.appendChild(createSVGElement("line", { x1: radius - size * 0.3, y1: 0, x2: radius + size * 0.3, y2: 0, stroke: color, "stroke-width": randomRange(0.5, 2), "stroke-linecap": "round" }));
      } else {
        segGroup.appendChild(createSVGElement("polygon", { points: `${radius},${-size * 0.2} ${radius + size * 0.15},0 ${radius},${size * 0.2} ${radius - size * 0.15},0`, fill: color, "fill-opacity": 0.2, stroke: color, "stroke-width": 0.8 }));
      }

      layerGroup.appendChild(segGroup);
    }

    const animTransform = createSVGElement("animateTransform", {
      attributeName: "transform",
      type: "rotate",
      from: "0",
      to: `${layer % 2 === 0 ? 360 : -360}`,
      dur: `${20 + layer * 5}s`,
      repeatCount: "indefinite",
    });
    layerGroup.appendChild(animTransform);
    group.appendChild(layerGroup);
  }

  group.appendChild(createSVGElement("circle", { cx, cy, r: randomRange(8, 20), fill: getColor(), "fill-opacity": 0.5 }));

  return () => {};
}

function generateTree(svg: SVGSVGElement, settings: Settings) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const opacity = settings.opacity / 100;
  const palette = PALETTES[settings.palette];
  const getColor = () => palette[Math.floor(Math.random() * palette.length)];

  const group = createSVGElement("g", { opacity });
  svg.appendChild(group);

  const rules: Record<string, string> = { F: "FF+[+F-F-F]-[-F+F+F]" };
  const iterations = Math.min(Math.floor(settings.count / 40) + 2, 5);
  const angle = randomRange(18, 30);

  let current = "F";
  for (let i = 0; i < iterations; i++) {
    let next = "";
    for (const char of current) {
      next += rules[char] || char;
    }
    current = next;
  }

  const stack: { x: number; y: number; a: number; depth: number }[] = [];
  let x = w / 2;
  let y = h * 0.85;
  let a = -90;
  let len = Math.min(w, h) * 0.012 * (6 - iterations);
  let currentPath = `M ${x} ${y}`;
  let depth = 0;

  for (const char of current) {
    if (char === "F") {
      const rad = (a * Math.PI) / 180;
      const nx = x + Math.cos(rad) * len;
      const ny = y + Math.sin(rad) * len;
      currentPath += ` L ${nx.toFixed(1)} ${ny.toFixed(1)}`;
      x = nx;
      y = ny;
    } else if (char === "+") {
      a += angle + randomRange(-3, 3);
    } else if (char === "-") {
      a -= angle + randomRange(-3, 3);
    } else if (char === "[") {
      stack.push({ x, y, a, depth });
      depth++;
      if (currentPath.length > 3) {
        const color = getColor();
        const strokeWidth = Math.max(0.3, 2.5 - depth * 0.4);
        group.appendChild(createSVGElement("path", { d: currentPath, fill: "none", stroke: color, "stroke-width": strokeWidth, "stroke-linecap": "round" }));
      }
      currentPath = `M ${x} ${y}`;
    } else if (char === "]") {
      if (currentPath.length > 3) {
        const color = getColor();
        const strokeWidth = Math.max(0.3, 2.5 - depth * 0.4);
        group.appendChild(createSVGElement("path", { d: currentPath, fill: "none", stroke: color, "stroke-width": strokeWidth, "stroke-linecap": "round" }));
      }
      currentPath = `M ${x} ${y}`;
      const state = stack.pop();
      if (state) { x = state.x; y = state.y; a = state.a; depth = state.depth; }
    }
  }

  if (currentPath.length > 3) {
    group.appendChild(createSVGElement("path", { d: currentPath, fill: "none", stroke: getColor(), "stroke-width": 2, "stroke-linecap": "round" }));
  }

  const leafCount = Math.floor(settings.count / 5);
  for (let i = 0; i < leafCount; i++) {
    group.appendChild(createSVGElement("circle", {
      cx: randomRange(w * 0.2, w * 0.8),
      cy: randomRange(h * 0.1, h * 0.6),
      r: randomRange(1, 4),
      fill: getColor(),
      "fill-opacity": randomRange(0.2, 0.6),
    }));
  }

  return () => {};
}

function generateParticles(svg: SVGSVGElement, settings: Settings) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const count = settings.count;
  const speedFactor = settings.speed / 50;
  const opacity = settings.opacity / 100;
  const palette = PALETTES[settings.palette];

  const group = createSVGElement("g", { opacity });
  svg.appendChild(group);
  const linesGroup = createSVGElement("g", { opacity: opacity * 0.3 });
  svg.appendChild(linesGroup);

  interface Particle { x: number; y: number; vx: number; vy: number; r: number; circle: SVGElement; color: string; }
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const x = randomRange(0, w);
    const y = randomRange(0, h);
    const color = palette[Math.floor(Math.random() * palette.length)];
    const circle = createSVGElement("circle", { cx: x, cy: y, r: randomRange(1.5, 5), fill: color, "fill-opacity": randomRange(0.3, 0.9) });
    group.appendChild(circle);
    particles.push({ x, y, vx: randomRange(-1, 1) * speedFactor, vy: randomRange(-1, 1) * speedFactor, r: 0, circle, color });
  }

  let animId = 0;

  function animate() {
    while (linesGroup.firstChild) linesGroup.removeChild(linesGroup.firstChild);

    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      p.x = Math.max(0, Math.min(w, p.x));
      p.y = Math.max(0, Math.min(h, p.y));
      p.vx += randomRange(-0.05, 0.05) * speedFactor;
      p.vy += randomRange(-0.05, 0.05) * speedFactor;
      const maxV = 3 * speedFactor;
      p.vx = Math.max(-maxV, Math.min(maxV, p.vx));
      p.vy = Math.max(-maxV, Math.min(maxV, p.vy));
      p.circle.setAttribute("cx", p.x.toFixed(1));
      p.circle.setAttribute("cy", p.y.toFixed(1));

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          linesGroup.appendChild(createSVGElement("line", {
            x1: p.x, y1: p.y, x2: p2.x, y2: p2.y,
            stroke: p.color, "stroke-width": 0.5, "stroke-opacity": 1 - dist / 100,
          }));
        }
      }
    });

    animId = requestAnimationFrame(animate);
  }

  animate();
  return () => cancelAnimationFrame(animId);
}

function generateCircles(svg: SVGSVGElement, settings: Settings) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const count = settings.count;
  const opacity = settings.opacity / 100;
  const palette = PALETTES[settings.palette];
  const getColor = () => palette[Math.floor(Math.random() * palette.length)];

  const group = createSVGElement("g", { opacity });
  svg.appendChild(group);

  const centerX = w / 2 + randomRange(-100, 100);
  const centerY = h / 2 + randomRange(-100, 100);

  for (let i = 0; i < count; i++) {
    const radius = randomRange(10, Math.min(w, h) * 0.45);
    const cx = centerX + randomRange(-150, 150);
    const cy = centerY + randomRange(-150, 150);
    const color = getColor();
    const fillOrStroke = Math.random() > 0.5;

    group.appendChild(createSVGElement("circle", {
      cx, cy, r: radius,
      fill: fillOrStroke ? "none" : color,
      "fill-opacity": fillOrStroke ? 0 : randomRange(0.02, 0.15),
      stroke: color,
      "stroke-width": randomRange(0.3, 2.5),
      "stroke-opacity": randomRange(0.3, 0.9),
    }));
  }

  for (let i = 0; i < Math.floor(count / 3); i++) {
    group.appendChild(createSVGElement("circle", {
      cx: randomRange(0, w), cy: randomRange(0, h),
      r: randomRange(0.5, 3), fill: getColor(), "fill-opacity": randomRange(0.3, 0.8),
    }));
  }

  return () => {};
}

// ============================================================
// App Component
// ============================================================

export default function App() {
  const svgRef = useRef<SVGSVGElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentMode, setCurrentMode] = useState<Mode>("flowfield");
  const [settings, setSettings] = useState<Settings>({
    count: 150,
    speed: 50,
    opacity: 60,
    palette: "ocean",
    bg: "dark",
  });

  const clearCanvas = useCallback(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    if (svgRef.current) {
      while (svgRef.current.firstChild) {
        svgRef.current.removeChild(svgRef.current.firstChild);
      }
    }
  }, []);

  const regenerate = useCallback(() => {
    if (!svgRef.current) return;
    clearCanvas();

    const svg = svgRef.current;
    let cleanup: () => void;

    switch (currentMode) {
      case "flowfield": cleanup = generateFlowField(svg, settings); break;
      case "mandala": cleanup = generateMandala(svg, settings); break;
      case "tree": cleanup = generateTree(svg, settings); break;
      case "particles": cleanup = generateParticles(svg, settings); break;
      case "circles": cleanup = generateCircles(svg, settings); break;
    }

    cleanupRef.current = cleanup;
  }, [currentMode, settings, clearCanvas]);

  // Initial generation
  useEffect(() => {
    regenerate();
    return () => clearCanvas();
  }, []);

  // Keyboard shortcut
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.key === "p" || e.key === "P") && !dialogRef.current?.open) {
        e.preventDefault();
        dialogRef.current?.showModal();
        setDialogOpen(true);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Dialog events
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setDialogOpen(false);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  const handleModeChange = (mode: Mode) => {
    setCurrentMode(mode);
    setTimeout(() => regenerate(), 0);
  };

  const handleSettingChange = (key: keyof Settings, value: number | string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegenerate = () => {
    regenerate();
  };

  const handleExport = () => {
    if (!svgRef.current) return;
    const svgData = svgRef.current.outerHTML;
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `svg-art-${currentMode}-${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Re-generate when settings change (for non-animated modes)
  useEffect(() => {
    if (currentMode !== "flowfield" && currentMode !== "particles") {
      regenerate();
    }
  }, [settings.palette]);

  const bgClass = settings.bg === "light" ? "bg-[#f0f0f5]" : settings.bg === "transparent" ? "bg-transparent" : "bg-[#0a0a0f]";

  return (
    <div className="h-screen w-screen overflow-hidden relative">
      {/* SVG Canvas */}
      <div className="fixed inset-0 flex items-center justify-center">
        <svg
          ref={svgRef}
          xmlns={SVG_NS}
          className={`w-full h-full ${bgClass} transition-colors duration-500`}
        />
      </div>

      {/* Shortcut Hint */}
      <div className="fixed bottom-5 right-5 flex items-center gap-2 px-4 py-2.5 bg-[rgba(26,26,46,0.85)] backdrop-blur-md border border-[#2a2a4a] rounded-[10px] text-[13px] text-[#a0a0b0] z-10 select-none hover:opacity-100 hover:-translate-y-0.5 transition-all">
        <kbd className="inline-flex items-center justify-center min-w-[24px] h-[24px] px-1.5 bg-[#16213e] border border-[#2a2a4a] rounded-[5px] text-[12px] font-semibold text-[#6c63ff] shadow-[0_2px_0_rgba(0,0,0,0.3)]">
          P
        </kbd>
        Einstellungen
      </div>

      {/* Settings Dialog */}
      <dialog
        ref={dialogRef}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(520px,90vw)] max-h-[85vh] p-0 bg-[#1a1a2e] border border-[#2a2a4a] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] text-[#e0e0e0] overflow-hidden z-50 open:animate-[dialogIn_0.25s_ease-out]"
        onClick={(e) => {
          const rect = dialogRef.current?.getBoundingClientRect();
          if (rect && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) {
            dialogRef.current?.close();
          }
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2a2a4a]">
          <h2 className="text-lg font-semibold tracking-tight">SVG Art Generator</h2>
          <button
            onClick={() => dialogRef.current?.close()}
            className="flex items-center justify-center w-8 h-8 bg-transparent border border-[#2a2a4a] rounded-lg text-[#a0a0b0] text-base cursor-pointer transition-all hover:bg-white/5 hover:text-white hover:border-[#6c63ff]"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto max-h-[calc(85vh-160px)] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#2a2a4a] [&::-webkit-scrollbar-thumb]:rounded-sm [&::-webkit-scrollbar-thumb]:hover:bg-[#6c63ff]">
          {/* Mode Selector */}
          <fieldset className="border border-[#2a2a4a] rounded-[10px] p-4 mb-4">
            <legend className="text-[11px] font-semibold uppercase tracking-[1px] text-[#6c63ff] px-2">Modus</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(90px,1fr))] gap-2 mt-3">
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => handleModeChange(mode.id)}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border cursor-pointer transition-all text-xs ${
                    currentMode === mode.id
                      ? "border-[#6c63ff] bg-[rgba(108,99,255,0.15)] text-white shadow-[0_0_12px_rgba(108,99,255,0.2)]"
                      : "border-[#2a2a4a] bg-[#16213e] text-[#a0a0b0] hover:border-[#6c63ff] hover:bg-[rgba(108,99,255,0.1)] hover:text-white"
                  }`}
                >
                  <span className="text-[22px]">{mode.icon}</span>
                  <span className="text-[11px] font-medium">{mode.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* General Options */}
          <fieldset className="border border-[#2a2a4a] rounded-[10px] p-4 mb-4">
            <legend className="text-[11px] font-semibold uppercase tracking-[1px] text-[#6c63ff] px-2">Allgemein</legend>

            <div className="flex items-center gap-3 mt-3">
              <label className="flex-[0_0_130px] text-[13px] text-[#a0a0b0]">Anzahl Elemente</label>
              <input
                type="range" min={10} max={500} value={settings.count}
                onChange={(e) => handleSettingChange("count", Number(e.target.value))}
                className="flex-1 h-1.5 appearance-none bg-[#16213e] border border-[#2a2a4a] rounded-sm outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-[#6c63ff] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-120 [&::-webkit-slider-thumb]:transition-transform"
              />
              <span className="flex-[0_0_32px] text-right text-xs font-semibold text-[#6c63ff] tabular-nums">{settings.count}</span>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <label className="flex-[0_0_130px] text-[13px] text-[#a0a0b0]">Geschwindigkeit</label>
              <input
                type="range" min={1} max={100} value={settings.speed}
                onChange={(e) => handleSettingChange("speed", Number(e.target.value))}
                className="flex-1 h-1.5 appearance-none bg-[#16213e] border border-[#2a2a4a] rounded-sm outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-[#6c63ff] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-120 [&::-webkit-slider-thumb]:transition-transform"
              />
              <span className="flex-[0_0_32px] text-right text-xs font-semibold text-[#6c63ff] tabular-nums">{settings.speed}</span>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <label className="flex-[0_0_130px] text-[13px] text-[#a0a0b0]">Deckkraft</label>
              <input
                type="range" min={5} max={100} value={settings.opacity}
                onChange={(e) => handleSettingChange("opacity", Number(e.target.value))}
                className="flex-1 h-1.5 appearance-none bg-[#16213e] border border-[#2a2a4a] rounded-sm outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-[#6c63ff] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-120 [&::-webkit-slider-thumb]:transition-transform"
              />
              <span className="flex-[0_0_32px] text-right text-xs font-semibold text-[#6c63ff] tabular-nums">{settings.opacity}</span>
            </div>
          </fieldset>

          {/* Color Options */}
          <fieldset className="border border-[#2a2a4a] rounded-[10px] p-4 mb-4">
            <legend className="text-[11px] font-semibold uppercase tracking-[1px] text-[#6c63ff] px-2">Farben</legend>

            <div className="flex items-center gap-3 mt-3">
              <label className="flex-[0_0_130px] text-[13px] text-[#a0a0b0]">Farbpalette</label>
              <select
                value={settings.palette}
                onChange={(e) => handleSettingChange("palette", e.target.value)}
                className="flex-1 px-3 py-2 bg-[#16213e] border border-[#2a2a4a] rounded-md text-[13px] text-white cursor-pointer outline-none transition-colors hover:border-[#6c63ff] focus:border-[#6c63ff]"
              >
                <option value="ocean">🌊 Ozean</option>
                <option value="sunset">🌅 Sonnenuntergang</option>
                <option value="forest">🌲 Wald</option>
                <option value="neon">💜 Neon</option>
                <option value="pastel">🌸 Pastell</option>
                <option value="monochrome">⚫ Monochrom</option>
              </select>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <label className="flex-[0_0_130px] text-[13px] text-[#a0a0b0]">Hintergrund</label>
              <select
                value={settings.bg}
                onChange={(e) => handleSettingChange("bg", e.target.value)}
                className="flex-1 px-3 py-2 bg-[#16213e] border border-[#2a2a4a] rounded-md text-[13px] text-white cursor-pointer outline-none transition-colors hover:border-[#6c63ff] focus:border-[#6c63ff]"
              >
                <option value="dark">Dunkel</option>
                <option value="light">Hell</option>
                <option value="transparent">Transparent</option>
              </select>
            </div>
          </fieldset>

          {/* Actions */}
          <div className="flex gap-2.5 mt-5">
            <button
              onClick={handleRegenerate}
              className="flex-1 py-3 px-4 bg-[#6c63ff] border-none rounded-lg text-sm font-medium text-white cursor-pointer transition-all hover:bg-[#8b83ff] hover:-translate-y-px hover:shadow-[0_4px_16px_rgba(108,99,255,0.3)]"
            >
              🎲 Neu generieren
            </button>
            <button
              onClick={handleExport}
              className="flex-1 py-3 px-4 bg-[#16213e] border border-[#2a2a4a] rounded-lg text-sm font-medium text-white cursor-pointer transition-all hover:border-[#6c63ff] hover:bg-[rgba(108,99,255,0.1)]"
            >
              💾 SVG exportieren
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
