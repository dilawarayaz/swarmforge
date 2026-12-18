import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SwarmForge — AI Swarm Intelligence Lab",
  description: "No leader. No plan. Just simple rules. Watch boids flock, ants find food with pheromones, and particles solve hard math — three swarm intelligence labs live in your browser. Free, no sign-up.",
  keywords: ["swarm intelligence", "boids", "ant colony optimization", "particle swarm optimization", "AI simulation"],
  openGraph: { title: "SwarmForge — Nobody is in charge here", description: "Boids, ants and particle swarms: intelligence that emerges from simple rules, live in your browser.", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-[#070b12] text-slate-100 antialiased">{children}</body></html>);
}
