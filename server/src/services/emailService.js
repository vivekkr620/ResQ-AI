import nodemailer from "nodemailer";

const MAILTRAP_DEFAULT_HOST = "live.smtp.mailtrap.io";
const MAILTRAP_DEFAULT_PORT = 587;

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function asNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function cleanEnv(value) {
  if (value === undefined || value === null) {
    return value;
  }
  const trimmed = String(value).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getSmtpConfig() {
  const provider = cleanEnv(
    firstDefined(
      process.env.EMAIL_PROVIDER,
      process.env.SMTP_PROVIDER,
      process.env.MAIL_PROVIDER,
      "mailtrap",
    ),
  )?.toLowerCase();

  const host = firstDefined(
    cleanEnv(process.env.MAILTRAP_SMTP_HOST),
    cleanEnv(process.env.MAILTRAP_HOST),
    cleanEnv(process.env.SMTP_HOST),
    provider === "mailtrap" ? MAILTRAP_DEFAULT_HOST : undefined,
  );

  const port = asNumber(
    firstDefined(
      cleanEnv(process.env.MAILTRAP_SMTP_PORT),
      cleanEnv(process.env.MAILTRAP_PORT),
      cleanEnv(process.env.SMTP_PORT),
    ),
    provider === "mailtrap" ? MAILTRAP_DEFAULT_PORT : 587,
  );

  const user = firstDefined(
    cleanEnv(process.env.MAILTRAP_SMTP_LOGIN),
    cleanEnv(process.env.MAILTRAP_SMTP_USER),
    cleanEnv(process.env.MAILTRAP_USERNAME),
    cleanEnv(process.env.SMTP_USER),
  );

  const pass = firstDefined(
    cleanEnv(process.env.MAILTRAP_SMTP_PASS),
    cleanEnv(process.env.MAILTRAP_SMTP_PASSWORD),
    cleanEnv(process.env.MAILTRAP_PASSWORD),
    cleanEnv(process.env.MAILTRAP_TOKEN),
    cleanEnv(process.env.SMTP_PASS),
  );

  const secure = port === 465;
  const from = firstDefined(
    cleanEnv(process.env.MAIL_FROM),
    cleanEnv(process.env.MAILTRAP_MAIL_FROM),
    user ? `ResQ AI <${user}>` : undefined,
  );

  return {
    provider,
    host,
    port,
    secure,
    user,
    pass,
    from,
  };
}

export function isEmailConfigured() {
  const config = getSmtpConfig();
  return Boolean(config.host && config.user && config.pass && config.from);
}

export function getEmailDebugConfig() {
  const config = getSmtpConfig();
  return {
    provider: config.provider,
    host: config.host,
    port: config.port,
    secure: config.secure,
    user: config.user,
    from: config.from,
    configured: isEmailConfigured(),
  };
}

let cachedTransporter = null;
let cachedTransportKey = null;

function getTransporter() {
  const config = getSmtpConfig();
  if (!config.host || !config.user || !config.pass) {
    return null;
  }

  const transportKey = JSON.stringify({
    host: config.host,
    port: config.port,
    secure: config.secure,
    user: config.user,
  });

  if (cachedTransporter && cachedTransportKey === transportKey) {
    return cachedTransporter;
  }

  cachedTransportKey = transportKey;
  cachedTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    requireTLS: !config.secure,
    tls: {
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  return cachedTransporter;
}

export async function sendEmail({ to, subject, text, html, replyTo }) {
  const config = getSmtpConfig();
  const transporter = getTransporter();

  if (!transporter || !config.from) {
    console.warn("[mail] SMTP is not fully configured. Email delivery skipped.");
    return { skipped: true };
  }

  const info = await transporter.sendMail({
    from: config.from,
    to: Array.isArray(to) ? to.join(", ") : to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
  });

  console.log(`[mail] ${config.provider} SMTP delivered message ${info.messageId}`);
  return info;
}

export async function verifyEmailTransport() {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error("SMTP is not configured. Check Mailtrap/SMTP environment variables.");
  }

  await transporter.verify();
  return getEmailDebugConfig();
}

export default {
  getEmailDebugConfig,
  isEmailConfigured,
  sendEmail,
  verifyEmailTransport,
};
