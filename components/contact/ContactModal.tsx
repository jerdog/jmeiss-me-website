"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CONTACT_LIMITS, type ContactTopic } from "@/lib/contact";

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ): string;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let turnstileLoading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  turnstileLoading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SRC;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing"));
    script.onerror = () => {
      turnstileLoading = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return turnstileLoading;
}

const ERROR_COPY: Record<string, string> = {
  verification: "The spam check didn't pass. Please try again.",
  invalid: "Something in the form isn't valid. Please check it and try again.",
  send: "Your message couldn't be sent right now. Please try again in a bit.",
};

interface Props {
  initialTopic: ContactTopic;
  siteKey: string;
  onClose: () => void;
}

export default function ContactModal({ initialTopic, siteKey, onClose }: Props) {
  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const widgetBoxRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const successRef = useRef<HTMLHeadingElement>(null);

  const [speaking, setSpeaking] = useState(initialTopic === "speaking");
  const [token, setToken] = useState("");
  const [widgetError, setWidgetError] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    const main = document.getElementById("main");
    if (!dialog) return;
    dialog.showModal();
    main?.setAttribute("inert", "");
    return () => {
      main?.removeAttribute("inert");
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !widgetBoxRef.current) return;
        widgetIdRef.current = api.render(widgetBoxRef.current, {
          sitekey: siteKey,
          action: "contact",
          callback: (t) => {
            setToken(t);
            setWidgetError(false);
          },
          "expired-callback": () => setToken(""),
          "error-callback": () => setWidgetError(true),
        });
      })
      .catch(() => setWidgetError(true));
    return () => {
      cancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
    };
  }, [siteKey]);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
  }, [status]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    if (!token) {
      setError("Please wait for the spam check to finish, then send again.");
      return;
    }
    const data = new FormData(e.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "");
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: speaking ? "speaking" : "general",
          name: field("name"),
          email: field("email"),
          message: field("message"),
          event: speaking ? field("event") : "",
          date: speaking ? field("date") : "",
          website: field("website"),
          turnstileToken: token,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        code?: string;
      };
      if (res.ok && body.ok) {
        setStatus("sent");
        return;
      }
      if (body.code) console.error("[contact] send failed:", body.code);
      setError(ERROR_COPY[body.error ?? ""] ?? ERROR_COPY.send);
    } catch {
      setError(ERROR_COPY.send);
    }
    // Tokens are single-use: get a fresh one before another attempt.
    setToken("");
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
    setStatus("idle");
  }

  const titleId = `${uid}-title`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="contact-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="contact-modal__panel">
        <div className="contact-modal__header">
          <h2 id={titleId} className="contact-modal__title">
            {status === "sent" ? "message sent" : "send me a note"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact form"
            className="search-modal__close"
          >
            <span aria-hidden>Esc</span>
          </button>
        </div>

        {status === "sent" ? (
          <div className="contact-modal__body" role="status">
            <h3 ref={successRef} tabIndex={-1} className="contact-modal__success-title">
              Thanks. It&apos;s on its way.
            </h3>
            <p>I&apos;ll reply to the email address you gave. You can close this now.</p>
            <button type="button" onClick={onClose} className="btn-primary">
              Close
            </button>
          </div>
        ) : (
          <form className="contact-modal__body" onSubmit={onSubmit}>
            <div className="contact-field">
              <label htmlFor={`${uid}-name`}>Name</label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                required
                maxLength={CONTACT_LIMITS.name}
                autoComplete="name"
              />
            </div>
            <div className="contact-field">
              <label htmlFor={`${uid}-email`}>Email</label>
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
              />
            </div>

            <div className="contact-check">
              <input
                id={`${uid}-speaking`}
                type="checkbox"
                checked={speaking}
                onChange={(e) => setSpeaking(e.target.checked)}
              />
              <label htmlFor={`${uid}-speaking`}>This is a speaking request</label>
            </div>

            {speaking ? (
              <>
                <div className="contact-field">
                  <label htmlFor={`${uid}-event`}>
                    Event <span className="contact-optional">(optional)</span>
                  </label>
                  <input
                    id={`${uid}-event`}
                    name="event"
                    type="text"
                    maxLength={CONTACT_LIMITS.event}
                  />
                </div>
                <div className="contact-field">
                  <label htmlFor={`${uid}-date`}>
                    Date <span className="contact-optional">(optional)</span>
                  </label>
                  <input
                    id={`${uid}-date`}
                    name="date"
                    type="text"
                    maxLength={CONTACT_LIMITS.date}
                    placeholder="e.g. March 2027"
                  />
                </div>
              </>
            ) : null}

            <div className="contact-field">
              <label htmlFor={`${uid}-message`}>
                {speaking ? "Format, audience, and what you want them to walk away with" : "Message"}
              </label>
              <textarea
                id={`${uid}-message`}
                name="message"
                required
                rows={6}
                maxLength={CONTACT_LIMITS.message}
              />
            </div>

            {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
            <div inert className="contact-hp">
              <label>
                Website
                <input name="website" type="text" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <div ref={widgetBoxRef} className="contact-turnstile" />
            {widgetError ? (
              <p className="contact-error">
                The spam check couldn&apos;t load. Reload the page and try again.
              </p>
            ) : null}

            <div aria-live="polite" className="contact-error-region">
              {error ? <p className="contact-error">{error}</p> : null}
            </div>

            <button type="submit" disabled={status === "sending"} className="btn-primary">
              {status === "sending" ? "Sending…" : "Send"}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
