"use client";
import { useEffect, useRef } from "react";

/**
 * هالة نيون تفاعلية تملأ الخلفية.
 * تبدأ ثابتة منبعثة من أعلى منتصف الصفحة، وبمجرد دخول الماوس
 * تنزلق بنعومة لتتمركز على المؤشّر (تأثير سبوت-لايت).
 */
export default function InteractiveGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // الموضع الابتدائي: أعلى المنتصف
    let curX = window.innerWidth / 2;
    let curY = -window.innerHeight * 0.05;
    let tgtX = curX;
    let tgtY = curY;
    let active = false;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      tgtX = e.clientX;
      tgtY = e.clientY;
      if (!active) {
        active = true;
        el.style.setProperty("--glow-opacity", "1");
      }
    };

    const onLeave = () => {
      // عند خروج الماوس: ارجع للأعلى تدريجياً
      tgtX = window.innerWidth / 2;
      tgtY = -window.innerHeight * 0.05;
    };

    const tick = () => {
      // انزلاق ناعم (lerp) نحو الهدف
      curX += (tgtX - curX) * 0.08;
      curY += (tgtY - curY) * 0.08;
      el.style.setProperty("--glow-x", `${curX}px`);
      el.style.setProperty("--glow-y", `${curY}px`);
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      style={
        {
          "--glow-x": "50%",
          "--glow-y": "-5%",
          "--glow-opacity": "0.85",
          background:
            "radial-gradient(680px circle at var(--glow-x) var(--glow-y), rgba(34,227,211,0.16), rgba(52,208,255,0.08) 35%, transparent 70%)",
          opacity: "var(--glow-opacity)",
          transition: "opacity 600ms ease",
        } as React.CSSProperties
      }
    />
  );
}
