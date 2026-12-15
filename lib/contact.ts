/**
 * Contact form: shared payload validation + outgoing message builder.
 * Pure (no Worker bindings) so it can be reused by the client for limits.
 */

import { z } from "zod";

export const CONTACT_TOPICS = ["general", "speaking"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_LIMITS = {
  name: 100,
  message: 5000,
  event: 200,
  date: 100,
} as const;

export const ContactPayloadSchema = z.object({
  topic: z.enum(CONTACT_TOPICS),
  name: z.string().trim().min(1).max(CONTACT_LIMITS.name),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(1).max(CONTACT_LIMITS.message),
  event: z.string().trim().max(CONTACT_LIMITS.event).optional().default(""),
  date: z.string().trim().max(CONTACT_LIMITS.date).optional().default(""),
  /** Honeypot: real visitors never see or fill this. */
  website: z.string().max(500).optional().default(""),
  turnstileToken: z.string().min(1).max(2048),
});

export type ContactPayload = z.infer<typeof ContactPayloadSchema>;

/** Strip control characters (incl. CR/LF) so values can't inject headers. */
export function singleLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

export interface MailRoute {
  from: string;
  to: string;
}

export interface OutgoingEmail {
  from: { email: string; name: string };
  to: string;
  replyTo: { email: string; name: string };
  subject: string;
  text: string;
}

/**
 * The real From address must stay on the sending domain (SPF/DMARC), so the
 * visitor shows up as the display name, and Reply-To points back at them.
 */
export function buildContactEmail(payload: ContactPayload, route: MailRoute): OutgoingEmail {
  const name = singleLine(payload.name);
  const email = singleLine(payload.email);
  const speaking = payload.topic === "speaking";
  const event = singleLine(payload.event);
  const date = singleLine(payload.date);

  const lead = speaking && event ? event : singleLine(payload.message).slice(0, 60);
  const subject = `[${speaking ? "Speaking" : "Contact"}] ${name}: ${lead}`.slice(0, 200);

  const lines = [`From: ${name} <${email}>`];
  if (speaking) {
    if (event) lines.push(`Event: ${event}`);
    if (date) lines.push(`Date: ${date}`);
  }
  lines.push("", payload.message);

  return {
    from: { email: route.from, name },
    to: route.to,
    replyTo: { email, name },
    subject,
    text: lines.join("\n"),
  };
}
