# SwarmForge — AI Swarm Intelligence Lab

**Live demo:** https://swarmforge-dilawars-projects-825d5766.vercel.app/

Nobody is in charge here. SwarmForge is three real swarm-intelligence labs in one page — intelligence that *emerges* from simple local rules, with no leader and no central plan.

## The three labs

- **🐦 Boids Flocking** — up to 260 boids, each following only separation, alignment and cohesion. Tune the three rules, try Flock / Chaos / Fish-school presets, watch the live polarization score, scatter them with a click, or hunt them with a mouse predator.
- **🐜 Ant Colony** — ants search for food, drop pheromone on the way home, and the colony discovers the shortest route through a wall gap by itself. Evaporation forgets bad paths. Click to move the food and watch the pheromone highway rebuild.
- **✨ Particle Swarm Solver** — 48 particles solve nasty benchmark functions (Rastrigin, Ackley, Rosenbrock, Sphere) with no calculus and no gradient. Tune inertia / cognitive / social weights and watch them escape local traps.

Plus: pause/restart, PNG snapshot export, live metrics for every lab, and short explainers on the real algorithms (Reynolds 1986, Ant Colony Optimization, Kennedy & Eberhart 1995).

## Tech stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS
- Canvas 2D rendering, pure TypeScript swarm engine in `lib/swarm.ts`
- 100% client-side — no API keys, no backend, no sign-up
- Core math unit-tested (`test-lib.mts`, 16 checks incl. PSO converging on Rastrigin)

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

## Author

Built by [Dilawar Ayaz](https://github.com/dilawarayaz) — Tool #51 of a daily build-in-public portfolio series.
