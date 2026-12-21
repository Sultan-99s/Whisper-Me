import "server-only";
import { adminEnabled } from "./admin-access";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  get appSecret() {
    const secret = required("APP_SECRET");
    if (secret.length < 32) throw new Error("APP_SECRET must be at least 32 characters long.");
    return secret;
  },
  get adminUsername() {
    return required("ADMIN_USERNAME");
  },
  get adminPassword() {
    return process.env.ADMIN_PASSWORD ?? "";
  },
  get cronSecret() {
    return required("CRON_SECRET");
  },
  get appUrl() {
    return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  },
  /** Where the admin panel opens: on the owner's computer, unless it is enabled online. */
  get adminUrl() {
    return adminEnabled() ? `${this.appUrl}/admin` : "http://localhost:3000/admin";
  },
  get smtpUser() {
    return process.env.SMTP_USER ?? "";
  },
  get smtpPass() {
    return process.env.SMTP_PASS ?? "";
  },
};
