import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const config = fs.readFileSync(
  path.join(REPO_ROOT, "supabase/config.toml"),
  "utf8",
);

// The email OTP form asks for a 6-digit code, and magic link shares the same Supabase emails
// (`confirmation` for a new address, `magic_link` for an existing one). Supabase's default
// templates carry only a link, so these templates must include the code as well (#10).
describe("local auth email templates (#10)", () => {
  for (const name of ["confirmation", "magic_link"]) {
    it(`${name} carries both the one-time code and the link`, () => {
      expect(config).toContain(`[auth.email.template.${name}]`);
      expect(config).toContain(
        `content_path = "./supabase/templates/${name}.html"`,
      );
      const html = fs.readFileSync(
        path.join(REPO_ROOT, "supabase/templates", `${name}.html`),
        "utf8",
      );
      expect(html).toContain("{{ .Token }}");
      expect(html).toContain("{{ .ConfirmationURL }}");
    });
  }

  it("keeps the OTP length the templates and form assume", () => {
    expect(config).toMatch(/otp_length = 6/);
  });
});
