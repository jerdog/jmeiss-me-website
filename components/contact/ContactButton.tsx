import type { ReactNode } from "react";
import { siteConfig } from "@/content/site";
import type { ContactTopic } from "@/lib/contact";
import { ContactTrigger } from "./ContactTrigger";

/** Server wrapper: injects the public Turnstile site key from `site.yaml`. */
export function ContactButton({
  topic = "general",
  className,
  children,
}: {
  topic?: ContactTopic;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ContactTrigger
      topic={topic}
      siteKey={siteConfig.contact.turnstileSiteKey}
      className={className}
    >
      {children}
    </ContactTrigger>
  );
}
