/** Minimal typing for the Worker bindings this site reads at request time. */
declare module "cloudflare:workers" {
  interface SendEmailAddress {
    email: string;
    name: string;
  }
  interface SendEmailBuilder {
    from: string | SendEmailAddress;
    to: string | SendEmailAddress | Array<string | SendEmailAddress>;
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string | SendEmailAddress;
  }
  export const env: {
    EMAIL: { send(message: SendEmailBuilder): Promise<{ messageId: string }> };
    TURNSTILE_SECRET_KEY: string;
  };
}
