"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";

const SearchModal = dynamic(() => import("./SearchModal"), { ssr: false });

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape" && open) close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open search"
        className="search-trigger"
      >
        <span aria-hidden>⌕</span>
        <span>Search</span>
        <span className="search-trigger__kbd">⌘K</span>
      </button>

      {/* Portal to <body>: below the md breakpoint the trigger's container is
          display:none, and a modal <dialog> inside it opens invisibly while
          still making #main inert (⌘/Ctrl+K on a narrow window). */}
      {open ? createPortal(<SearchModal onClose={close} />, document.body) : null}
    </>
  );
}
