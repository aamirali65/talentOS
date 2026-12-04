"use client";

import AOS from "aos";
import { useEffect } from "react";

/**
 * Boots AOS on the marketing page.
 *
 * The reveal itself is deliberately small and owned by our CSS, not the
 * library's defaults: a 12px rise at the design system's 320ms enter duration
 * with the standard ease-out curve (`cubic-bezier(0.22, 1, 0.36, 1)`). AOS
 * only toggles the `.aos-animate` class; the transitions in
 * `src/app/globals.css` do the moving. Under `prefers-reduced-motion` we do
 * not initialise at all, and a plain CSS override in globals.css keeps every
 * `[data-aos="rise"]` element fully visible instead of hiding it.
 *
 * The hero and the product preview are never animated: the hero is the one
 * load-time entrance (design system §6) and must render fully in the
 * prerendered HTML. Scroll reveals are for the sections below the fold.
 */
let initialized = false;

export function AosInit() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!initialized) {
      AOS.init({
        once: true,
        duration: 320,
        easing: "ease-out-cubic",
        offset: 48,
      });
      initialized = true;
    } else {
      // A client-side return to the page mounts fresh DOM; rescan it.
      AOS.refresh();
    }
  }, []);

  return null;
}
