import nodemailer from 'nodemailer';
import type { MailDraft } from './contact';

export type SendResult = { ok: true; transport: 'smtp' | 'log' } | { ok: false; error: 'not_configured' | 'send' };

const configured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

/** Sends one plain-text message. `MAIL_TRANSPORT=log` prints it only outside production. */
export async function sendMail(mail: MailDraft): Promise<SendResult> {
  if (process.env.MAIL_TRANSPORT === 'log' && process.env.NODE_ENV !== 'production') {
    console.info(`[kontakt] log-only subject="${mail.subject}" bytes=${Buffer.byteLength(mail.text)}`);
    return { ok: true, transport: 'log' };
  }
  if (!configured()) return { ok: false, error: 'not_configured' };

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE !== 'false' : port === 465;
  const user = process.env.SMTP_USER as string;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: { user, pass: process.env.SMTP_PASS },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  });

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || user,
      to: process.env.MAIL_TO || 'hallo@dcentral.at',
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
    });
    return { ok: true, transport: 'smtp' };
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : 'error';
    console.error(`[kontakt] versand fehlgeschlagen (${code})`);
    return { ok: false, error: 'send' };
  }
}
