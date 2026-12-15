"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Resets scroll to the top after a client-side navigation.
 *
 * Next.js only scrolls the new page into view when its top is *outside* the
 * viewport. If the reader had scrolled less than the sticky Nav's height (~72px)
 * before clicking a link, the new page's top is still "in view", so Next does not
 * scroll and the Nav ends up covering the first rows (tape, back link, headings).
 *
 * Back/forward (popstate) navigation and `#hash` URLs are left to the browser so
 * scroll restoration and in-page anchors keep working.
 */
export function ScrollToTopOnNavigate() {
  const pathname = usePathname();
  const previous = useRef(pathname);
  /** Path the browser is traversing to; set by popstate, consumed on the matching route change. */
  const poppedToRef = useRef<string | null>(null);

  useEffect(() => {
    const onPop = () => {
      poppedToRef.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;

    // Only skip when this route change is the history traversal itself. Comparing paths
    // (instead of a bare flag) keeps a same-path popstate, such as leaving a #hash, from
    // swallowing the next link click.
    const traversed = poppedToRef.current === pathname;
    poppedToRef.current = null;
    if (traversed) return;
    if (window.location.hash) return;

    // "instant" overrides `html { scroll-behavior: smooth }`; a smooth scroll would
    // visibly animate from the old position while the new page is already showing.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
