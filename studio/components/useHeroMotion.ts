"use client";

import { useEffect, useRef } from "react";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Drives the hero's parallax by writing CSS custom properties, so all the actual
 * animation happens in CSS on the compositor. Never touches layout properties.
 *
 * Returns a ref to attach to the hero element.
 */
export function useHeroMotion<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;

    let frame = 0;
    // Pointer parallax is eased toward its target rather than snapped, so the badge
    // trails the cursor instead of twitching with it.
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    // One frame handles scroll AND pointer. Giving them separate rAF slots that share a
    // single `frame` guard means whichever schedules first swallows the other's update,
    // which strands --hero-progress at a stale value.
    const update = () => {
      frame = 0;

      // 0 at the top, 1 once the hero has scrolled a full viewport away.
      // innerHeight can read 0 mid-resize; 0/0 would emit NaN into the custom property,
      // which poisons every calc() downstream and collapses the wordmark.
      const vh = window.innerHeight || 1;
      const raw = window.scrollY / vh;
      const progress = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
      el.style.setProperty("--hero-progress", progress.toFixed(4));

      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      el.style.setProperty("--goa-px", `${curX.toFixed(2)}px`);
      el.style.setProperty("--goa-py", `${curY.toFixed(2)}px`);

      // Keep running only while the pointer easing is still catching up.
      if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) schedule();
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const onPointer = (e: PointerEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      targetX = ((e.clientX - cx) / cx) * 10;
      targetY = ((e.clientY - cy) / cy) * 8;
      schedule();
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (finePointer) window.removeEventListener("pointermove", onPointer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}

/** Smooth-scrolls to a selector, respecting the user's motion preference. */
export function scrollToSection(selector: string) {
  document.querySelector(selector)?.scrollIntoView({
    behavior: reduced() ? "auto" : "smooth",
    block: "start",
  });
}
