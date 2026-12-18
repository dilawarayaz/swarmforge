import { makeBoids, stepBoids, polarization, benchmark, makeParticles, stepPso, evaporate, verdict } from "./lib/swarm.ts";
let pass = 0, fail = 0;
const ok = (c: boolean, name: string) => { c ? pass++ : (fail++, console.log("FAIL", name)); };
// seeded rand
let seed = 42; const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const boids = makeBoids(80, 900, 520, rand);
ok(boids.length === 80, "boid count");
let cur = boids;
for (let i = 0; i < 240; i++) cur = stepBoids(cur, { separation: 1, alignment: 1.4, cohesion: 1, perception: 70, maxSpeed: 3.4, predator: false }, 900, 520, null);
ok(cur.every(b => b.x >= 0 && b.x <= 900 && b.y >= 0 && b.y <= 520), "boids stay in bounds");
ok(cur.every(b => Math.hypot(b.vx, b.vy) <= 3.41), "speed capped");
const pol = polarization(cur);
ok(pol > 0.25, `flock polarizes (${pol.toFixed(2)})`);
ok(polarization([{x:0,y:0,vx:1,vy:0,hue:0},{x:0,y:0,vx:1,vy:0,hue:0}]) === 1, "polarization aligned = 1");
ok(Math.abs(polarization([{x:0,y:0,vx:1,vy:0,hue:0},{x:0,y:0,vx:-1,vy:0,hue:0}])) < 0.001, "polarization opposite = 0");
// predator scatters: nearest boid moves away
const near = [{ x: 450, y: 260, vx: 0.1, vy: 0, hue: 0 }];
const after = stepBoids(near, { separation: 1, alignment: 1, cohesion: 1, perception: 60, maxSpeed: 4, predator: true }, 900, 520, { x: 430, y: 260 });
ok(after[0].x > 450, "predator pushes boid away");

ok(Math.abs(benchmark("sphere", 0, 0)) < 1e-9, "sphere min 0");
ok(Math.abs(benchmark("rastrigin", 0, 0)) < 1e-9, "rastrigin min 0");
ok(Math.abs(benchmark("ackley", 0, 0)) < 1e-6, "ackley min 0");
ok(Math.abs(benchmark("rosenbrock", 1, 1)) < 1e-9, "rosenbrock min at (1,1)");
ok(benchmark("rastrigin", 2, 2) > 5, "rastrigin local minima exist");

let parts = makeParticles(40, 5.12, "rastrigin", rand);
let best = Infinity;
for (let i = 0; i < 160; i++) { const r = stepPso(parts, "rastrigin", 5.12, { inertia: 0.72, cognitive: 1.5, social: 1.5 }, rand); parts = r.parts; best = r.best.bf; }
ok(best < 1.5, `PSO finds near-global min on Rastrigin (best=${best.toFixed(3)})`);
ok(parts.every(p => Math.abs(p.x) <= 5.12 && Math.abs(p.y) <= 5.12), "particles in range");

const grid = new Float32Array([10, 0.0005, 5]);
const total = evaporate(grid, 0.1);
ok(Math.abs(grid[0] - 9) < 1e-6 && grid[1] === 0 && Math.abs(total - 13.5) < 1e-5, "evaporation + cutoff");
ok(verdict(0.95).includes("true flock") && verdict(0.1).includes("Chaos"), "verdict bands");
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
