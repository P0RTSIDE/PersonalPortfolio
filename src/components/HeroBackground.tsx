import { useEffect, useId, useRef } from "react";
import { heroParticlesConfig } from "../particles-config";

declare global {
  interface Window {
    particlesJS?: (tagId: string, params?: object) => void;
    pJSDom?: { pJS: ParticlesInstance }[];
  }
}

interface Particle {
  x: number;
  y: number;
}

interface ParticlesInstance {
  canvas: { pxratio: number; h: number; el: HTMLCanvasElement };
  tmp: { retina: boolean };
  interactivity: {
    mouse: { pos_x: number | null; pos_y: number | null };
  };
  particles: {
    move: { speed: number };
    line_linked: { opacity: number };
    array: Particle[];
  };
}

/** Drift the dots inside the canvas so the layer itself never leaves the screen. */
const SCROLL_DRIFT = 0.35;
const CLICK_RADIUS = 150;
const CLICK_FORCE = 36;

function destroyParticles(containerId: string) {
  const el = document.getElementById(containerId);
  el?.querySelectorAll(".particles-js-canvas-el").forEach((node) => node.remove());
  window.pJSDom = [];
}

function getScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, window.scrollY / max));
}

/** Full-page particles.js background. Subtle, mouse-driven, shifts with scroll. */
export function HeroBackground() {
  const reactId = useId();
  const containerId = `particles-${reactId.replace(/:/g, "")}`;
  const rafRef = useRef(0);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const driftRef = useRef(0);

  useEffect(() => {
    if (!window.particlesJS) {
      console.warn("particles.js did not load — background skipped.");
      return;
    }

    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      window.pJSDom = window.pJSDom ?? [];
      window.particlesJS(containerId, heroParticlesConfig);
      const pJS = window.pJSDom?.[window.pJSDom.length - 1]?.pJS;
      if (pJS) pJS.particles.move.speed = 0;
    } catch (error) {
      console.error("particles.js failed to initialize:", error);
      return;
    }

    const getInstance = () => window.pJSDom?.[window.pJSDom.length - 1]?.pJS;

    const pixelRatio = (pJS: ParticlesInstance) =>
      pJS.tmp.retina ? pJS.canvas.pxratio || 1 : 1;

    const correctMouse = () => {
      const pointer = pointerRef.current;
      const pJS = getInstance();
      if (!pointer || !pJS || pJS.interactivity.mouse.pos_x == null) return;
      const ratio = pixelRatio(pJS);
      pJS.interactivity.mouse.pos_x = pointer.x * ratio;
      pJS.interactivity.mouse.pos_y = pointer.y * ratio;
    };

    const driftParticles = (pJS: ParticlesInstance) => {
      const height = pJS.canvas.h || pJS.canvas.el.height;
      if (height <= 0) return;
      const shift = window.scrollY * SCROLL_DRIFT * pixelRatio(pJS);
      const delta = shift - driftRef.current;
      driftRef.current = shift;
      if (delta === 0) return;
      for (const particle of pJS.particles.array) {
        particle.y = ((particle.y - delta) % height + height) % height;
      }
    };

    const syncWithScroll = () => {
      const progress = getScrollProgress();
      const pJS = getInstance();

      container.style.opacity = String(0.9 - progress * 0.28);
      container.style.transform = "none";
      container.style.setProperty("--scroll-progress", String(progress));

      if (pJS) {
        pJS.particles.line_linked.opacity = 0.16 * (1 - progress * 0.35);
        driftParticles(pJS);
      }
      correctMouse();
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(syncWithScroll);
    };

    const onMouseMove = (event: MouseEvent) => {
      pointerRef.current = { x: event.clientX, y: event.clientY };
      correctMouse();
    };

    const onMouseLeave = () => {
      pointerRef.current = null;
    };

    const onClick = (event: MouseEvent) => {
      const pJS = getInstance();
      if (!pJS) return;
      const ratio = pixelRatio(pJS);
      const mx = event.clientX * ratio;
      const my = event.clientY * ratio;
      const radius = CLICK_RADIUS * ratio;

      for (const particle of pJS.particles.array) {
        const dx = particle.x - mx;
        const dy = particle.y - my;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0 || dist >= radius) continue;
        const force = (1 - dist / radius) * CLICK_FORCE * ratio;
        particle.x += (dx / dist) * force;
        particle.y += (dy / dist) * force;
      }
    };

    syncWithScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("click", onClick);
      destroyParticles(containerId);
    };
  }, [containerId]);

  return <div id={containerId} className="page-particles" aria-hidden />;
}
