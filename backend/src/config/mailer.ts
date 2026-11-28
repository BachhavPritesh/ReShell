import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  if (env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
  } else {
    // No SMTP configured: keep the email architecture functional without sending.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return transporter;
}

interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

async function sendMail(options: MailOptions): Promise<void> {
  try {
    await getTransporter().sendMail({
      from: env.MAIL_FROM,
      ...options,
    });
    if (!env.SMTP_HOST && !env.isTest) {
      console.log(`[mail] (no SMTP configured) "${options.subject}" -> ${options.to}`);
    }
  } catch (error) {
    // Email delivery must never break the API request that triggered it.
    console.error('[mail] failed to send email:', (error as Error).message);
  }
}

export async function sendVerificationEmail(to: string, name: string, token: string): Promise<void> {
  const url = `${env.CLIENT_URL.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`;
  await sendMail({
    to,
    subject: 'Verify your ReSell email',
    text: `Hi ${name},\n\nVerify your email address to activate your ReSell account:\n${url}\n\nThis link expires in 24 hours.`,
    html: `<p>Hi ${name},</p><p>Verify your email address to activate your ReSell account:</p><p><a href="${url}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  token: string,
): Promise<void> {
  const url = `${env.CLIENT_URL.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
  await sendMail({
    to,
    subject: 'Reset your ReSell password',
    text: `Hi ${name},\n\nReset your password using this link:\n${url}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
    html: `<p>Hi ${name},</p><p>Reset your password using the link below:</p><p><a href="${url}">Reset password</a></p><p>This link expires in 1 hour. If you did not request this, ignore this email.</p>`,
  });
}
