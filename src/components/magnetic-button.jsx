// Adapted from https://freedesignmd.com/r/magnetic-button.json
import { useEffect, useRef } from "react";

export function MagneticButton({
  children,
  href,
  strength = 0.2,
  radius = 28,
  className = "",
  disabled,
  type = "button",
  ...rest
}) {
  const button = useRef(null);
  const shell = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    const host = button.current;
    const surface = shell.current;
    const text = label.current;
    const motion = window.matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
    if (disabled || !motion.matches) return;

    const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0;
    let last = 0;
    const K = 380;
    const C = 30;

    const apply = () => {
      surface.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
      text.style.transform = `translate3d(${(s.x * 0.55).toFixed(2)}px,${(s.y * 0.55).toFixed(2)}px,0)`;
    };

    const tick = (t) => {
      const dt = Math.min((t - last) / 1000 || 0.016, 0.032);
      last = t;
      // semi-implicit Euler, two substeps for stability
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        s.vx += (-K * (s.x - s.tx) - C * s.vx) * h;
        s.vy += (-K * (s.y - s.ty) - C * s.vy) * h;
        s.x += s.vx * h;
        s.y += s.vy * h;
      }
      const atRest = Math.abs(s.x - s.tx) < 0.05 && Math.abs(s.y - s.ty) < 0.05
        && Math.abs(s.vx) < 0.05 && Math.abs(s.vy) < 0.05;
      if (atRest) {
        s.x = s.tx;
        s.y = s.ty;
        s.vx = s.vy = 0;
        raf = 0;
      } else raf = requestAnimationFrame(tick);
      apply();
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e) => {
      if (e.pointerType === "touch" || !motion.matches) return;
      const r = host.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      // Taper the pull in the gap between buttons and keep wide buttons in bounds.
      const outside = Math.max(0, Math.abs(dx) - r.width / 2, Math.abs(dy) - r.height / 2);
      const weight = outside === 0 ? 1 : Math.max(0, 1 - outside / radius);
      const pull = weight * Math.min(strength, 12 / Math.max(1, Math.hypot(dx, dy)));
      const nx = dx * pull;
      const ny = dy * pull;
      if (nx !== s.tx || ny !== s.ty) {
        s.tx = nx;
        s.ty = ny;
        kick();
      }
    };
    const onLeave = () => {
      if (!s.tx && !s.ty) return;
      s.tx = s.ty = 0;
      kick();
    };

    // Don't measure offscreen buttons on every pointer movement.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("pointermove", onMove, { passive: true });
      } else {
        window.removeEventListener("pointermove", onMove);
        onLeave();
      }
    });
    observer.observe(host);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      if (raf) cancelAnimationFrame(raf);
      surface.style.transform = "";
      text.style.transform = "";
    };
  }, [strength, radius, disabled]);

  const inner = (
    <>
      <span ref={shell} className="fd-mag-shell" aria-hidden="true" />
      <span ref={label} className="fd-mag-label">{children}</span>
    </>
  );
  const cls = `fd-mag-btn ${className}`;

  return href ? (
    <a ref={button} className={cls} href={href} {...rest}>{inner}</a>
  ) : (
    <button ref={button} type={type} className={cls} disabled={disabled} {...rest}>{inner}</button>
  );
}
