import React, { useEffect, useRef } from "react";

/** Subtle drifting dots with faint links between near neighbours. Sits behind all content. */
export const Particles: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0;
    let dots: { x: number; y: number; vx: number; vy: number; r: number }[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // ~1 dot per 22k px²: about 17 on a phone, 60 on a 1080p screen (capped)
      const count = Math.max(14, Math.min(60, Math.round((w * h) / 22000)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        r: Math.random() * 1.2 + 0.6,
      }));
    };

    const linkDist = () => (w < 640 ? 90 : 130);

    const draw = () => {
      const dark = document.documentElement.classList.contains("dark");
      const rgb = dark ? "165, 180, 252" : "99, 102, 241"; // indigo-300 / indigo-500
      const dotAlpha = dark ? 0.35 : 0.3;
      const maxD = linkDist();
      ctx.clearRect(0, 0, w, h);

      for (const d of dots) {
        if (!reduceMotion) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < 0 || d.x > w) d.vx *= -1;
          if (d.y < 0 || d.y > h) d.vy *= -1;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${dotAlpha})`;
        ctx.fill();
      }

      ctx.lineWidth = 0.6;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x;
          const dy = dots[i].y - dots[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxD) {
            ctx.strokeStyle = `rgba(${rgb}, ${(1 - dist / maxD) * 0.12})`;
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.stroke();
          }
        }
      }

      if (!reduceMotion) raf = requestAnimationFrame(draw);
    };

    resize();
    draw();

    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        resize();
        if (reduceMotion) draw();
      }, 150);
    };
    window.addEventListener("resize", onResize);

    // Redraw the static frame when the theme toggles (animated mode picks it up on the next frame)
    const themeObserver = new MutationObserver(() => reduceMotion && draw());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
      themeObserver.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
};
