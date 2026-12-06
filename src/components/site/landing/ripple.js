"use client";

import { useEffect } from "react";

// Material-style press ripple for any element with the .btn-ripple class
// (cx.btnPrimary / cx.btnSecondary). One delegated listener, no per-button state.
export function useRipple() {
  useEffect(() => {
    const onDown = (e) => {
      if (e.button > 0) return;
      const el = e.target.closest?.(".btn-ripple");
      if (!el || el.disabled) return;
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const dot = document.createElement("span");
      dot.className = "ripple-dot";
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - rect.left - size / 2}px`;
      dot.style.top = `${e.clientY - rect.top - size / 2}px`;
      el.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
}
