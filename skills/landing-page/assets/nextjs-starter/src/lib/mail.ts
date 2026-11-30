import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import nodemailer, { type Transporter } from 'nodemailer';

// Lead email over SMTP with nodemailer, configured from the environment (the same names as the PHP landing
// boilerplate). MAIL_DRY_RUN=1, or local work without SMTP_HOST, writes each message to .mail-dry-run/ instead.

export type Message = {
  to: string;
  cc?: string;
  bcc?: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
};

export const isDryRun = () =>
  process.env.MAIL_DRY_RUN === '1' || (process.env.NODE_ENV !== 'production' && !process.env.SMTP_HOST);

export const mailReady = () => isDryRun() || !!process.env.SMTP_HOST;

let transport: Transporter | null = null;

function getTransport(): Transporter {
  if (transport) return transport;
  if (isDryRun()) {
    transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
    return transport;
  }
  const encryption = (process.env.SMTP_ENCRYPTION || 'tls').toLowerCase();
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || (encryption === 'ssl' ? 465 : 587)),
    secure: encryption === 'ssl',
    requireTLS: encryption === 'tls',
    ignoreTLS: encryption === 'none',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

/** Sends one message from the site's own address. Throws on an SMTP failure. */
export async function sendMail(message: Message, from: { name: string; address: string }): Promise<void> {
  const info = await getTransport().sendMail({
    from,
    to: message.to,
    cc: message.cc || undefined,
    bcc: message.bcc || undefined,
    replyTo: message.replyTo || undefined,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
  if (isDryRun()) {
    const dir = path.join(process.cwd(), '.mail-dry-run');
    await mkdir(dir, { recursive: true });
    const base = path.join(dir, `${Date.now()}-${randomUUID().slice(0, 8)}`);
    // The raw message to open in a mail client, and its parts as JSON for tests.
    await writeFile(`${base}.eml`, (info as unknown as { message: Buffer }).message);
    await writeFile(`${base}.json`, JSON.stringify({ from, ...message }, null, 2));
    console.info(`MAIL_DRY_RUN: ${path.relative(process.cwd(), base)}.eml`);
  }
}
