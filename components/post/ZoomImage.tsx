"use client";

import { useRef, type ReactNode } from "react";

interface ZoomImageProps {
  /** Full-size image shown in the overlay (the original file, not the optimized one). */
  src: string;
  alt?: string;
  /** The in-page image, rendered by the server component. */
  children: ReactNode;
}

/**
 * Wraps a post image so a click opens it full size in a native modal `<dialog>`.
 * The dialog gives focus trapping, Escape-to-close and focus return for free.
 * Clicking the image, the backdrop or the Close button also closes it.
 */
export function ZoomImage({ src, alt = "", children }: ZoomImageProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className="image-zoom__trigger"
        onClick={() => dialogRef.current?.showModal()}
      >
        {children}
        <span className="sr-only">(opens a larger view)</span>
      </button>
      <dialog
        ref={dialogRef}
        className="image-zoom"
        aria-label={alt || "Larger view of image"}
        onClick={() => dialogRef.current?.close()}
      >
        <button
          type="button"
          className="image-zoom__close"
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="image-zoom__image" />
      </dialog>
    </>
  );
}
