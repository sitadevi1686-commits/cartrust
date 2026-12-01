// Sends one proposal from your own mailbox over SMTP, with an unsubscribe link and one-click unsubscribe headers. Server-only.
import nodemailer, { type Transporter } from "nodemailer";
import { outreachSender } from "./proposal";

export const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SITE_URL);
export const sendingLive = () => process.env.OUTREACH_SEND_LIVE === "true"; // dry run unless explicitly switched on
export const dailyCap = () => Math.max(1, Math.min(500, Number(process.env.OUTREACH_DAILY_CAP) || 40));

let transport: Transporter | null = null;

export function unsubscribeUrl(token: string) {
  return `${process.env.SITE_URL!.replace(/\/$/, "")}/unsubscribe?t=${token}`;
}

export function composeFooter(dealerName: string, token: string) {
  const s = outreachSender();
  return [
    "",
    "--",
    `${s.name}, ${s.org}${process.env.SENDER_ADDRESS ? ` · ${process.env.SENDER_ADDRESS}` : ""}`,
    `You're receiving this because ${dealerName} is listed as a car dealer on OpenStreetMap.`,
    `Not interested? Unsubscribe in one click: ${unsubscribeUrl(token)}`,
  ].join("\n");
}

export async function sendProposal(to: string, subject: string, body: string, dealerName: string, token: string) {
  if (!mailConfigured()) throw new Error("SMTP is not configured: set SMTP_HOST, SMTP_USER, SMTP_PASS and SITE_URL");
  const port = Number(process.env.SMTP_PORT) || 465;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const s = outreachSender();
  const unsub = unsubscribeUrl(token);
  await transport.sendMail({
    from: { name: `${s.name} · ${s.org}`, address: process.env.SMTP_FROM || process.env.SMTP_USER! }, // Resend's SMTP user is "resend", not an address
    to,
    subject,
    text: `${body}\n${composeFooter(dealerName, token)}`,
    headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}
