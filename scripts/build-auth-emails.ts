/**
 * Generates the Supabase Auth email templates in supabase/templates/ from one shared layout.
 *
 * Supabase (Go) templates have no includes, so the common header, footer and support contact live
 * here and each template is emitted as a standalone file. Run: `bun run build:auth-emails`.
 * Output is committed; auth-email-templates.test.ts fails if it drifts from this generator.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { legalConfig } from "../apps/web/src/lib/site/legal-config";
import { siteConfig, systemEmail, systemSenderName } from "../apps/web/src/lib/site/site-identity";

const COLORS = {
  page: "#f7f6ef",
  surface: "#ffffff",
  ink: "#1d2c26",
  muted: "#65756d",
  brand: "#123d32",
  line: "#e5e6dc",
  codeBg: "#edf0e7",
} as const;

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export type EmailKind = "confirmation" | "magic_link" | "recovery" | "invite" | "email_change" | "reauthentication";

export type EmailDefinition = {
  subject: string;
  preheader: string;
  heading: string;
  intro: string;
  /** Show the one-time code block. */
  code?: boolean;
  /** Button label for the {{ .ConfirmationURL }} link; omit for code-only emails. */
  cta?: string;
  /** Text shown above the fallback link / after the code. */
  afterCode?: string;
  outro: string;
};

export const emails: Record<EmailKind, EmailDefinition> = {
  confirmation: {
    subject: "Confirm your email address",
    preheader: "Use this code to finish creating your account.",
    heading: "Confirm your email address",
    intro: `Welcome to ${siteConfig.name}. Use this code to finish signing in:`,
    code: true,
    cta: "Confirm your email address",
    afterCode: "Or open this link on the same device:",
    outro: "If you did not request this, you can safely ignore this email.",
  },
  magic_link: {
    subject: "Your sign-in code",
    preheader: "Your one-time code to sign in.",
    heading: "Your sign-in code",
    intro: `Use this code to sign in to ${siteConfig.name}:`,
    code: true,
    cta: "Sign in",
    afterCode: "Or open this link on the same device:",
    outro: "If you did not request this, you can safely ignore this email.",
  },
  recovery: {
    subject: "Reset your password",
    preheader: "Choose a new password for your account.",
    heading: "Reset your password",
    intro: `We received a request to reset the password for your ${siteConfig.name} account. Use the button below to choose a new one.`,
    cta: "Reset password",
    outro: "If you did not ask for this, ignore this email; your password will not change.",
  },
  invite: {
    subject: `You have been invited to ${siteConfig.name}`,
    preheader: "Accept your invitation to create an account.",
    heading: "You have been invited",
    intro: `You have been invited to create an account on ${siteConfig.name}. Use the button below to accept the invitation.`,
    cta: "Accept invitation",
    outro: "If you were not expecting this invitation, you can ignore this email.",
  },
  email_change: {
    subject: "Confirm your new email address",
    preheader: "Confirm the change of your account email.",
    heading: "Confirm your new email address",
    intro: "We received a request to change the email address on your account from {{ .Email }} to {{ .NewEmail }}. Use the button below to confirm.",
    cta: "Confirm email change",
    outro: "If you did not request this change, ignore this email and consider changing your password.",
  },
  reauthentication: {
    subject: "Confirm it is you",
    preheader: "Your confirmation code.",
    heading: "Confirm it is you",
    intro: "Enter this code to confirm a sensitive change to your account:",
    code: true,
    outro: "If you did not request this, do not share the code and consider changing your password.",
  },
};

const supportEmail = legalConfig.supportEmail;

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Shared layout: every email goes through this so header, footer and support contact stay identical. */
export function layout(def: EmailDefinition): string {
  const p = (text: string, extra = "") =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:${COLORS.ink};${extra}">${text}</p>`;

  const code = def.code
    ? `<p style="margin:8px 0 24px;padding:16px;background:${COLORS.codeBg};border-radius:8px;text-align:center;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:28px;line-height:32px;letter-spacing:6px;font-weight:700;color:${COLORS.brand};">{{ .Token }}</p>`
    : "";

  const button = def.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td style="background:${COLORS.brand};border-radius:8px;"><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 24px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">${esc(def.cta)}</a></td></tr></table>`
    : "";

  // With a code, the link is the secondary path: introduce it before the button.
  const body = def.code && def.cta
    ? `${p(esc(def.intro))}${code}${p(esc(def.afterCode ?? ""))}${button}`
    : `${p(esc(def.intro))}${code}${button}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(def.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(def.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLORS.page};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td style="padding:0 0 16px;font-size:22px;font-weight:700;letter-spacing:0.2px;color:${COLORS.brand};font-family:${FONT};">${esc(siteConfig.name)}</td></tr>
<tr><td style="background:${COLORS.surface};border:1px solid ${COLORS.line};border-radius:12px;padding:32px;font-family:${FONT};">
<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;color:${COLORS.ink};">${esc(def.heading)}</h1>
${body}
<p style="margin:0;font-size:14px;line-height:22px;color:${COLORS.muted};">${esc(def.outro)}</p>
</td></tr>
<tr><td style="padding:24px 8px 0;font-size:13px;line-height:20px;color:${COLORS.muted};font-family:${FONT};">
<p style="margin:0 0 8px;">Need help? Contact support at <a href="mailto:${supportEmail}" style="color:${COLORS.brand};text-decoration:underline;">${supportEmail}</a>.</p>
<p style="margin:0;">${esc(siteConfig.name)} &middot; <a href="{{ .SiteURL }}" style="color:${COLORS.muted};">{{ .SiteURL }}</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

export function renderAll(): Record<EmailKind, string> {
  return Object.fromEntries(
    (Object.keys(emails) as EmailKind[]).map((kind) => [kind, layout(emails[kind])]),
  ) as Record<EmailKind, string>;
}

/** Rewrites the identity-derived values in supabase/config.toml (sender and per-email subjects). */
export function syncConfigToml(toml: string): string {
  let out = toml
    .replace(/^admin_email = ".*"$/m, `admin_email = "${systemEmail}"`)
    .replace(/^sender_name = ".*"$/m, `sender_name = "${systemSenderName}"`);
  for (const kind of Object.keys(emails) as EmailKind[]) {
    const re = new RegExp(`(\\[auth\\.email\\.template\\.${kind}\\]\\r?\\nsubject = )".*"`);
    out = out.replace(re, `$1"${emails[kind].subject}"`);
  }
  return out;
}

const scriptPath = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  const outDir = path.resolve(path.dirname(scriptPath), "../supabase/templates");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [kind, html] of Object.entries(renderAll())) {
    fs.writeFileSync(path.join(outDir, `${kind}.html`), html);
    console.log(`wrote supabase/templates/${kind}.html`);
  }
  const tomlPath = path.resolve(path.dirname(scriptPath), "../supabase/config.toml");
  fs.writeFileSync(tomlPath, syncConfigToml(fs.readFileSync(tomlPath, "utf8")));
  console.log("synced supabase/config.toml");
}
