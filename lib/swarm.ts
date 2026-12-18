// SwarmForge core math — pure functions, unit-tested in test-lib.mts

export interface Boid { x: number; y: number; vx: number; vy: number; hue: number }
export interface BoidParams { separation: number; alignment: number; cohesion: number; perception: number; maxSpeed: number; predator: boolean }

export function makeBoids(n: number, w: number, h: number, rand: () => number = Math.random): Boid[] {
  return Array.from({ length: n }, (_, i) => {
    const a = rand() * Math.PI * 2;
    return { x: rand() * w, y: rand() * h, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, hue: 160 + (i % 60) };
  });
}

export function stepBoids(boids: Boid[], p: BoidParams, w: number, h: number, predator: { x: number; y: number } | null): Boid[] {
  return boids.map((b, i) => {
    let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, count = 0;
    for (let j = 0; j < boids.length; j++) {
      if (i === j) continue;
      const o = boids[j];
      const dx = b.x - o.x, dy = b.y - o.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > p.perception * p.perception || d2 === 0) continue;
      count++;
      ax += o.vx; ay += o.vy; cx += o.x; cy += o.y;
      const d = Math.sqrt(d2);
      if (d < p.perception * 0.45) { sx += dx / (d * d + 0.01); sy += dy / (d * d + 0.01); }
    }
    let vx = b.vx, vy = b.vy;
    if (count > 0) {
      vx += (ax / count - b.vx) * 0.05 * p.alignment;
      vy += (ay / count - b.vy) * 0.05 * p.alignment;
      vx += (cx / count - b.x) * 0.002 * p.cohesion;
      vy += (cy / count - b.y) * 0.002 * p.cohesion;
    }
    vx += sx * 18 * p.separation;
    vy += sy * 18 * p.separation;
    if (p.predator && predator) {
      const dx = b.x - predator.x, dy = b.y - predator.y;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 0.1) { const f = (130 - d) / 130 * 1.6; vx += (dx / d) * f; vy += (dy / d) * f; }
    }
    // soft walls
    const m = 46;
    if (b.x < m) vx += 0.22; if (b.x > w - m) vx -= 0.22;
    if (b.y < m) vy += 0.22; if (b.y > h - m) vy -= 0.22;
    const sp = Math.hypot(vx, vy) || 0.001;
    const target = Math.max(1.2, Math.min(p.maxSpeed, sp));
    vx = (vx / sp) * target; vy = (vy / sp) * target;
    return { ...b, vx, vy, x: Math.max(4, Math.min(w - 4, b.x + vx)), y: Math.max(4, Math.min(h - 4, b.y + vy)) };
  });
}

/** Polarization 0..1 — 1 means every boid flies the same direction (true flock). */
export function polarization(boids: Boid[]): number {
  if (!boids.length) return 0;
  let x = 0, y = 0;
  for (const b of boids) { const s = Math.hypot(b.vx, b.vy) || 1; x += b.vx / s; y += b.vy / s; }
  return Math.hypot(x, y) / boids.length;
}

export function avgSpeed(boids: Boid[]): number {
  if (!boids.length) return 0;
  return boids.reduce((s, b) => s + Math.hypot(b.vx, b.vy), 0) / boids.length;
}

// ---- Particle Swarm Optimization ----
export type Benchmark = "rastrigin" | "ackley" | "rosenbrock" | "sphere";
export function benchmark(name: Benchmark, x: number, y: number): number {
  switch (name) {
    case "sphere": return x * x + y * y;
    case "rastrigin": return 20 + x * x - 10 * Math.cos(2 * Math.PI * x) + y * y - 10 * Math.cos(2 * Math.PI * y);
    case "ackley": return -20 * Math.exp(-0.2 * Math.sqrt(0.5 * (x * x + y * y))) - Math.exp(0.5 * (Math.cos(2 * Math.PI * x) + Math.cos(2 * Math.PI * y))) + Math.E + 20;
    case "rosenbrock": return (1 - x) * (1 - x) + 100 * (y - x * x) * (y - x * x);
  }
}
export const BENCH_RANGE: Record<Benchmark, number> = { sphere: 5, rastrigin: 5.12, ackley: 5, rosenbrock: 2 };

export interface Particle { x: number; y: number; vx: number; vy: number; bx: number; by: number; bf: number }
export function makeParticles(n: number, range: number, fn: Benchmark, rand: () => number = Math.random): Particle[] {
  return Array.from({ length: n }, () => {
    const x = (rand() * 2 - 1) * range, y = (rand() * 2 - 1) * range;
    return { x, y, vx: (rand() - 0.5) * range * 0.2, vy: (rand() - 0.5) * range * 0.2, bx: x, by: y, bf: benchmark(fn, x, y) };
  });
}
export interface PsoParams { inertia: number; cognitive: number; social: number }
export function stepPso(parts: Particle[], fn: Benchmark, range: number, p: PsoParams, rand: () => number = Math.random): { parts: Particle[]; best: Particle } {
  const g = parts.reduce((a, b) => (b.bf < a.bf ? b : a), parts[0]);
  const next = parts.map((pt) => {
    let vx = p.inertia * pt.vx + p.cognitive * rand() * (pt.bx - pt.x) + p.social * rand() * (g.bx - pt.x);
    let vy = p.inertia * pt.vy + p.cognitive * rand() * (pt.by - pt.y) + p.social * rand() * (g.by - pt.y);
    const vmax = range * 0.35;
    vx = Math.max(-vmax, Math.min(vmax, vx)); vy = Math.max(-vmax, Math.min(vmax, vy));
    const x = Math.max(-range, Math.min(range, pt.x + vx));
    const y = Math.max(-range, Math.min(range, pt.y + vy));
    const f = benchmark(fn, x, y);
    return f < pt.bf ? { x, y, vx, vy, bx: x, by: y, bf: f } : { ...pt, x, y, vx, vy };
  });
  return { parts: next, best: next.reduce((a, b) => (b.bf < a.bf ? b : a), next[0]) };
}

// ---- Ant colony helpers ----
export interface Ant { x: number; y: number; a: number; carrying: boolean }
export function makeAnts(n: number, nest: { x: number; y: number }, rand: () => number = Math.random): Ant[] {
  return Array.from({ length: n }, () => ({ x: nest.x, y: nest.y, a: rand() * Math.PI * 2, carrying: false }));
}
/** Evaporate a pheromone grid in place; returns total remaining. */
export function evaporate(grid: Float32Array, rate: number): number {
  let total = 0;
  for (let i = 0; i < grid.length; i++) { grid[i] *= 1 - rate; if (grid[i] < 0.001) grid[i] = 0; total += grid[i]; }
  return total;
}
export function verdict(pol: number): string {
  if (pol > 0.85) return "One mind, many wings — a true flock";
  if (pol > 0.6) return "Flocking nicely";
  if (pol > 0.35) return "Loose groups forming";
  return "Chaos — no shared direction yet";
}
