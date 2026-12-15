# Contact form overlay + editable header nav (short design)

Branch: stacked on `cloudflare-migration-2` (PR #8).

## Intent
Replace the three `mailto:` links with one contact form in an overlay, so
visitors don't need a mail client and speaking requests arrive structured.
Make the header menu editable from YAML (like the footer) and add a
"photos" entry that opens `photos.jmeiss.me` in a new tab.

## Goals
- One form in a native `<dialog>`, opened from the three existing links:
  - `/speaking` empty state "email me about a speaking slot" → topic = speaking
  - `/speaking` CTA "send the note →" → topic = speaking
  - `/about` "Email me" → topic = general
- Fields: name, email, message, topic (general | speaking request).
  Choosing speaking reveals optional event + date fields.
- Sends via Cloudflare Email Sending (`send_email` binding). From
  `speaking@contact.jmeiss.me` for speaking, `contact@contact.jmeiss.me` for general
  (sending domain `contact.jmeiss.me`; revised after the apex was not onboarded).
  Recipient = the same address; Email Routing forwards to Gmail.
  Reply-To = the visitor's email. From display name = the visitor's name
  (`"Jane Doe" <speaking@jmeiss.me>`) so it reads as from them; the real
  From address can't be the visitor's (SPF/DMARC). Subject is
  `[Speaking] Name: …` / `[Contact] Name: …`; body opens with name + email.
- On success the overlay shows a confirmation; visitor closes it.
  No confirmation email.
- Spam: Turnstile + honeypot.
- Header nav items come from `content/data/site.yaml` (`nav:`); an item may
  set `external: true` (new tab, `rel=noopener`, existing `NewTabHint`).
  Add "photos" → `https://photos.jmeiss.me`. Footer already YAML-driven; unchanged.

## Non-goals / anti-goals
- No `/contact` page, no shareable form URL (user's call).
- No JS-off fallback (user chose modal-only); do not leave dead links
  — the triggers are real `<button>`s.
- No confirmation email, no database, no auto-reply.
- Must stay keyboard/screen-reader accessible (focus trap, Esc, labelled
  fields, announced errors/success) — site has WCAG 2.2 checks in CI.

## Approaches considered
- A. Modal only (chosen by user).
- B. Modal over a real `/contact` page (my recommendation; declined).
- C. Page only.

## Constraints and my calls
- Worker route handler `POST /api/contact`; reads `env` via
  `cloudflare:workers`; add `send_email` binding `EMAIL` to the Worker config
  (`cloudflare.config.ts` uses the `cf/config` helper — if it has no
  send-email binding helper, fall back to wrangler-style config; verify).
- Sender/recipient addresses and topics live in `site.yaml`, Zod-validated.
- Server-side validation and length limits; header-injection safe (names
  never go into headers unescaped).
- Turnstile needs a site key (public) + secret (Worker secret). I'll
  wire the code; user must create the widget and set the secret.
- Risk: From == To with Routing forwarding may be filtered/looped. If a real
  test shows that, switch recipient to a verified Gmail destination.
- Local dev uses the send simulator (no real delivery); real delivery can
  only be verified on a deployed preview.

## Left to the builder
Dialog component structure, styling to match existing tokens, test setup,
exact error copy.
