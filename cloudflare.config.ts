import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "jmeiss-me-website",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-07",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    // Workers Logs + Tracing, kept in code so a deploy never turns them off.
    // Personal-site traffic is low, so sample everything.
    observability: {
      logs: { enabled: true, invocationLogs: true, persist: true, headSamplingRate: 1 },
      traces: { enabled: true, persist: true, headSamplingRate: 1 },
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      // Contact form: Email Sending (sending domain contact.jmeiss.me) + Turnstile verification.
      // Set the secret with `wrangler secret put TURNSTILE_SECRET_KEY`.
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: ["speaking@contact.jmeiss.me", "contact@contact.jmeiss.me"],
      }),
      TURNSTILE_SECRET_KEY: bindings.secret(),
    },
  }),
});
