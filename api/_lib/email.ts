import nodemailer from "nodemailer";

/**
 * Sends one plain-text email through Gmail SMTP (Google Workspace) with an
 * app password. Variables: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS,
 * SUMMARY_EMAIL_FROM (defaults to SMTP_USER).
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) throw new Error("SMTP is not configured");
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
  });
  await transport.sendMail({
    from: process.env.SUMMARY_EMAIL_FROM || user,
    to,
    subject,
    text,
  });
}
