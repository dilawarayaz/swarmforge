"use client";
import { useEffect, useRef, useState } from "react";
import { makeBoids, stepBoids, polarization, avgSpeed, verdict, makeParticles, stepPso, benchmark, BENCH_RANGE, makeAnts, evaporate, type Boid, type Particle, type Ant, type Benchmark } from "../lib/swarm";

type Mode = "boids" | "ants" | "pso";
const W = 920, H = 540;
const NEST = { x: 90, y: H / 2 };
const CELL = 8, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("boids");
  const [running, setRunning] = useState(true);
  const [stats, setStats] = useState<string[]>([]);
  // boids controls
  const [count, setCount] = useState(140);
  const [sep, setSep] = useState(1); const [ali, setAli] = useState(1.4); const [coh, setCoh] = useState(1);
  const [predator, setPredator] = useState(true); const [trails, setTrails] = useState(true);
  // ants
  const [antCount, setAntCount] = useState(160); const [evap, setEvap] = useState(0.6);
  // pso
  const [fn, setFn] = useState<Benchmark>("rastrigin");
  const [inertia, setInertia] = useState(0.72); const [cog, setCog] = useState(1.5); const [soc, setSoc] = useState(1.5);

  const state = useRef({
    boids: [] as Boid[], mouse: null as { x: number; y: number } | null,
    ants: [] as Ant[], food: { x: W - 110, y: H / 2 }, collected: 0, trips: 0,
    pher: new Float32Array(GW * GH), homePher: new Float32Array(GW * GH),
    parts: [] as Particle[], iter: 0, bestHist: [] as number[],
  });
  const cfg = useRef({ mode, running, count, sep, ali, coh, predator, trails, antCount, evap, fn, inertia, cog, soc });
  cfg.current = { mode, running, count, sep, ali, coh, predator, trails, antCount, evap, fn, inertia, cog, soc };

  const reset = (m: Mode) => {
    const s = state.current, c = cfg.current;
    if (m === "boids") s.boids = makeBoids(c.count, W, H);
    if (m === "ants") { s.ants = makeAnts(c.antCount, NEST); s.pher = new Float32Array(GW * GH); s.homePher = new Float32Array(GW * GH); s.collected = 0; s.trips = 0; }
    if (m === "pso") { s.parts = makeParticles(48, BENCH_RANGE[c.fn], c.fn); s.iter = 0; s.bestHist = []; }
  };

  useEffect(() => { reset(mode); /* eslint-disable-next-line */ }, [mode, count, antCount, fn]);

  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let raf = 0, frame = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = cfg.current, s = state.current;
      frame++;
      if (c.mode === "boids") {
        if (c.trails) { ctx.fillStyle = "rgba(7,11,18,0.22)"; ctx.fillRect(0, 0, W, H); }
        else { ctx.fillStyle = "#070b12"; ctx.fillRect(0, 0, W, H); }
        if (c.running) s.boids = stepBoids(s.boids, { separation: c.sep, alignment: c.ali, cohesion: c.coh, perception: 68, maxSpeed: 3.6, predator: c.predator }, W, H, s.mouse);
        for (const b of s.boids) {
          const a = Math.atan2(b.vy, b.vx);
          ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
          ctx.fillStyle = `hsl(${b.hue} 90% 65%)`;
          ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, 3.6); ctx.lineTo(-3, 0); ctx.lineTo(-5, -3.6); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        if (c.predator && s.mouse) {
          ctx.strokeStyle = "rgba(248,113,113,.9)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(s.mouse.x, s.mouse.y, 14, 0, 7); ctx.stroke();
          ctx.beginPath(); ctx.arc(s.mouse.x, s.mouse.y, 4, 0, 7); ctx.fillStyle = "#f87171"; ctx.fill();
          ctx.fillStyle = "#fca5a5"; ctx.font = "12px sans-serif"; ctx.fillText("predator (your mouse)", s.mouse.x + 18, s.mouse.y + 4);
        }
        if (frame % 15 === 0) { const p = polarization(s.boids); setStats([`Polarization ${(p * 100).toFixed(0)}%`, verdict(p), `Avg speed ${avgSpeed(s.boids).toFixed(1)}`, `${s.boids.length} boids · 3 rules each`]); }
      } else if (c.mode === "ants") {
        ctx.fillStyle = "#0a0f0a"; ctx.fillRect(0, 0, W, H);
        // pheromone glow
        for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
          const v = s.pher[gy * GW + gx]; if (v < 0.15) continue;
          ctx.fillStyle = `rgba(52,211,153,${Math.min(0.75, v / 6)})`;
          ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
        }
        // wall with a gap
        ctx.fillStyle = "#334155"; ctx.fillRect(W / 2 - 8, 0, 16, H / 2 - 70); ctx.fillRect(W / 2 - 8, H / 2 + 70, 16, H / 2 - 70);
        // nest + food
        ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(NEST.x, NEST.y, 20, 0, 7); ctx.fill();
        ctx.fillStyle = "#111"; ctx.font = "bold 11px sans-serif"; ctx.fillText("NEST", NEST.x - 15, NEST.y + 4);
        ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(s.food.x, s.food.y, 20, 0, 7); ctx.fill();
        ctx.fillStyle = "#111"; ctx.fillText("FOOD", s.food.x - 16, s.food.y + 4);
        if (c.running) {
          evaporate(s.pher, 0.002 + c.evap * 0.004); evaporate(s.homePher, 0.002 + c.evap * 0.004);
          for (const ant of s.ants) {
            const sense = (grid: Float32Array, ang: number) => {
              const x = Math.floor((ant.x + Math.cos(ang) * 22) / CELL), y = Math.floor((ant.y + Math.sin(ang) * 22) / CELL);
              if (x < 0 || y < 0 || x >= GW || y >= GH) return -1;
              return grid[y * GW + x];
            };
            const grid = ant.carrying ? s.homePher : s.pher;
            const l = sense(grid, ant.a - 0.55), m = sense(grid, ant.a), r = sense(grid, ant.a + 0.55);
            if (m >= l && m >= r && m > 0.05) ant.a += (Math.random() - 0.5) * 0.12;
            else if (l > r) ant.a -= 0.32; else if (r > l) ant.a += 0.32;
            else ant.a += (Math.random() - 0.5) * 0.5;
            let nx = ant.x + Math.cos(ant.a) * 2.1, ny = ant.y + Math.sin(ant.a) * 2.1;
            if (Math.abs(nx - W / 2) < 12 && Math.abs(ny - H / 2) > 66) { ant.a += Math.PI * (0.7 + Math.random() * 0.6); nx = ant.x; ny = ant.y; }
            ant.x = Math.max(6, Math.min(W - 6, nx)); ant.y = Math.max(6, Math.min(H - 6, ny));
            const gx = Math.floor(ant.x / CELL), gy = Math.floor(ant.y / CELL);
            if (ant.carrying) s.pher[gy * GW + gx] = Math.min(9, s.pher[gy * GW + gx] + 0.55);
            else s.homePher[gy * GW + gx] = Math.min(9, s.homePher[gy * GW + gx] + 0.35);
            if (!ant.carrying && Math.hypot(ant.x - s.food.x, ant.y - s.food.y) < 26) { ant.carrying = true; ant.a += Math.PI; }
            if (ant.carrying && Math.hypot(ant.x - NEST.x, ant.y - NEST.y) < 26) { ant.carrying = false; ant.a += Math.PI; s.collected++; s.trips++; }
          }
        }
        for (const ant of s.ants) {
          ctx.fillStyle = ant.carrying ? "#4ade80" : "#e2e8f0";
          ctx.beginPath(); ctx.arc(ant.x, ant.y, ant.carrying ? 3 : 2.2, 0, 7); ctx.fill();
        }
        if (frame % 15 === 0) setStats([`Food delivered ${s.collected}`, `${s.ants.filter(a => a.carrying).length} ants carrying food`, "Green trail = pheromone highway", "Click anywhere to move the food"]);
      } else {
        // PSO contour
        const range = BENCH_RANGE[c.fn], cell = 14;
        for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
          const fx = (x / W * 2 - 1) * range, fy = (1 - y / H * 2) * range;
          const v = Math.log1p(benchmark(c.fn, fx, fy));
          const t = Math.min(1, v / 4.2);
          ctx.fillStyle = `hsl(${265 - t * 70} 65% ${8 + t * 26}%)`;
          ctx.fillRect(x, y, cell, cell);
        }
        if (c.running && frame % 3 === 0) {
          const r = stepPso(s.parts, c.fn, range, { inertia: c.inertia, cognitive: c.cog, social: c.soc });
          s.parts = r.parts; s.iter++; s.bestHist.push(r.best.bf);
        }
        const best = s.parts.reduce((a, b) => (b.bf < a.bf ? b : a), s.parts[0] || { bx: 0, by: 0, bf: 0 });
        const px = (v: number) => (v / range * 0.5 + 0.5) * W, py = (v: number) => (0.5 - v / range * 0.5) * H;
        ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px(best.bx), py(best.by), 13, 0, 7); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "12px sans-serif"; ctx.fillText("swarm best", px(best.bx) + 16, py(best.by));
        for (const p of s.parts) { ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 3.4, 0, 7); ctx.fill(); }
        if (frame % 15 === 0) setStats([`Iteration ${s.iter}`, `Best fitness ${best.bf.toFixed(4)} (0 = perfect)`, `Best point x=${best.bx.toFixed(2)}, y=${best.by.toFixed(2)}`, `${s.parts.length} particles, no gradient used`]);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    state.current.mouse = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  };
  const onClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (mode === "ants") { state.current.food = { x, y }; }
    if (mode === "boids") { // scatter burst
      state.current.boids = state.current.boids.map(b => { const d = Math.hypot(b.x - x, b.y - y); return d < 170 && d > 1 ? { ...b, vx: b.vx + (b.x - x) / d * 3, vy: b.vy + (b.y - y) / d * 3 } : b; });
    }
  };
  const snapshot = () => {
    const a = document.createElement("a");
    a.download = `swarmforge-${mode}.png`;
    a.href = canvasRef.current?.toDataURL("image/png") || "";
    a.click();
  };
  const preset = (name: string) => {
    if (name === "flock") { setSep(1); setAli(1.8); setCoh(1.2); }
    if (name === "chaos") { setSep(2.2); setAli(0.1); setCoh(0.1); }
    if (name === "school") { setSep(0.7); setAli(2.4); setCoh(2); }
    if (name === "explore") { setInertia(0.95); setCog(2.2); setSoc(0.6); }
    if (name === "converge") { setInertia(0.45); setCog(1.2); setSoc(2.2); }
  };

  const Slider = ({ label, value, set, min, max, step }: any) => (
    <label className="block text-sm">
      <span className="flex justify-between text-slate-300"><span>{label}</span><b className="text-emerald-300">{Number(value).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} className="w-full accent-emerald-400" />
    </label>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="text-center">
        <p className="text-emerald-300 font-semibold tracking-widest text-sm">TOOL #51 · BUILD IN PUBLIC</p>
        <h1 className="text-4xl md:text-6xl font-black mt-2">Swarm<span className="text-emerald-400">Forge</span></h1>
        <p className="text-slate-300 mt-3 max-w-2xl mx-auto text-lg">Nobody is in charge here. No leader, no plan — just simple rules repeated by many small agents, and intelligence <em>emerges</em>. Three real swarm labs, live in your browser.</p>
      </header>

      <div className="flex flex-wrap justify-center gap-2 mt-7">
        {([["boids", "🐦 Boids Flocking"], ["ants", "🐜 Ant Colony"], ["pso", "✨ Particle Swarm Solver"]] as [Mode, string][]).map(([m, label]) => (
          <button key={m} onClick={() => setMode(m)} className={`px-4 py-2 rounded-full font-semibold ${mode === m ? "bg-emerald-400 text-slate-950" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>{label}</button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-4 mt-5">
        <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl">
          <canvas ref={canvasRef} width={W} height={H} onPointerMove={onMove} onPointerLeave={() => (state.current.mouse = null)} onClick={onClick} className="w-full h-auto block cursor-crosshair touch-none" />
        </div>
        <aside className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 space-y-4">
          <div className="flex gap-2">
            <button onClick={() => setRunning(!running)} className="flex-1 bg-emerald-400 text-slate-950 font-bold rounded-lg py-2">{running ? "⏸ Pause" : "▶ Play"}</button>
            <button onClick={() => reset(mode)} className="flex-1 bg-slate-700 font-bold rounded-lg py-2">↺ Restart</button>
            <button onClick={snapshot} className="flex-1 bg-slate-700 font-bold rounded-lg py-2">📸 PNG</button>
          </div>
          <ul className="text-sm bg-slate-950/60 rounded-xl p-3 space-y-1 text-slate-200 min-h-[96px]">
            {stats.map((s, i) => <li key={i} className={i === 0 ? "text-emerald-300 font-bold text-base" : ""}>{s}</li>)}
          </ul>
          {mode === "boids" && <>
            <Slider label="Boids" value={count} set={setCount} min={30} max={260} step={10} />
            <Slider label="Separation (don't crash)" value={sep} set={setSep} min={0} max={2.5} step={0.1} />
            <Slider label="Alignment (match direction)" value={ali} set={setAli} min={0} max={2.5} step={0.1} />
            <Slider label="Cohesion (stay together)" value={coh} set={setCoh} min={0} max={2.5} step={0.1} />
            <div className="flex gap-2 text-sm">
              <button onClick={() => preset("flock")} className="flex-1 bg-slate-800 rounded-lg py-1.5">Flock</button>
              <button onClick={() => preset("chaos")} className="flex-1 bg-slate-800 rounded-lg py-1.5">Chaos</button>
              <button onClick={() => preset("school")} className="flex-1 bg-slate-800 rounded-lg py-1.5">Fish school</button>
            </div>
            <label className="flex gap-2 text-sm items-center"><input type="checkbox" checked={predator} onChange={e => setPredator(e.target.checked)} className="accent-red-400" /> Predator follows my mouse</label>
            <label className="flex gap-2 text-sm items-center"><input type="checkbox" checked={trails} onChange={e => setTrails(e.target.checked)} className="accent-emerald-400" /> Motion trails</label>
            <p className="text-xs text-slate-400">Click the sky to scatter the flock. Each boid only sees its neighbours — the flock shape is never programmed.</p>
          </>}
          {mode === "ants" && <>
            <Slider label="Ants" value={antCount} set={setAntCount} min={40} max={320} step={20} />
            <Slider label="Pheromone evaporation" value={evap} set={setEvap} min={0} max={2} step={0.1} />
            <p className="text-xs text-slate-400">Ants that find food drop pheromone on the way home. Shorter paths get reinforced, longer ones evaporate — the colony <b>discovers</b> the best route through the wall gap. Click to move the food and watch the highway rebuild.</p>
          </>}
          {mode === "pso" && <>
            <label className="block text-sm text-slate-300">Hard math problem
              <select value={fn} onChange={e => setFn(e.target.value as Benchmark)} className="w-full mt-1 bg-slate-800 rounded-lg p-2">
                <option value="rastrigin">Rastrigin — hundreds of traps</option>
                <option value="ackley">Ackley — needle in a haystack</option>
                <option value="rosenbrock">Rosenbrock — narrow banana valley</option>
                <option value="sphere">Sphere — easy warm-up</option>
              </select>
            </label>
            <Slider label="Inertia (keep flying)" value={inertia} set={setInertia} min={0.1} max={1.1} step={0.01} />
            <Slider label="Cognitive (trust myself)" value={cog} set={setCog} min={0} max={3} step={0.1} />
            <Slider label="Social (trust the swarm)" value={soc} set={setSoc} min={0} max={3} step={0.1} />
            <div className="flex gap-2 text-sm">
              <button onClick={() => preset("explore")} className="flex-1 bg-slate-800 rounded-lg py-1.5">Explore more</button>
              <button onClick={() => preset("converge")} className="flex-1 bg-slate-800 rounded-lg py-1.5">Converge fast</button>
            </div>
            <p className="text-xs text-slate-400">48 particles hunt the lowest point of a nasty function — no calculus, no gradient. Dark purple = low. Watch them escape local traps together.</p>
          </>}
        </aside>
      </div>

      <section className="grid md:grid-cols-3 gap-4 mt-8 text-sm">
        {[["🐦 Boids (1986)", "Craig Reynolds proved 3 local rules — separation, alignment, cohesion — are enough to simulate a flock. Film studios still use it for crowds and swarms."],
          ["🐜 Ant Colony Optimization", "Real ants lay pheromone; computer scientists copied it to route trucks, schedule jobs and design networks. Evaporation is the forgetting that keeps the colony honest."],
          ["✨ Particle Swarm (1995)", "Kennedy & Eberhart modelled birds searching for food and accidentally built an optimizer now used in engineering, finance and machine-learning tuning."]]
          .map(([t, d]) => <div key={t} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4"><h3 className="font-bold text-base mb-1">{t}</h3><p className="text-slate-400">{d}</p></div>)}
      </section>
      <footer className="text-center text-slate-500 text-sm mt-10 pb-4">Built by Dilawar Ayaz · Next.js + TypeScript + Tailwind + Canvas · 100% client-side, no API keys, no sign-up</footer>
    </main>
  );
}
