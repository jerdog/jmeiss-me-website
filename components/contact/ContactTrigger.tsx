"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import type { ContactTopic } from "@/lib/contact";

const ContactModal = dynamic(() => import("./ContactModal"), { ssr: false });

export function ContactTrigger({
  topic,
  siteKey,
  className,
  children,
}: {
  topic: ContactTopic;
  siteKey: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open
        ? createPortal(
            <ContactModal initialTopic={topic} siteKey={siteKey} onClose={close} />,
            document.body,
          )
        : null}
    </>
  );
}
